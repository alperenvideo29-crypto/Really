import { NextResponse } from "next/server";
import { NewsStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://algundem.com";
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "AlGündem";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  let items: { title: string; slug: string; publishedAt: Date | null }[] = [];
  try {
    items = await prisma.newsItem.findMany({
      where: {
        status: NewsStatus.PUBLISHED,
        publishedAt: { gte: twoDaysAgo },
      },
      orderBy: { publishedAt: "desc" },
      take: 200,
      select: { title: true, slug: true, publishedAt: true },
    });
  } catch {
    items = [];
  }

  const urlNodes = items
    .map((item) => {
      const pubDate = (item.publishedAt || new Date()).toISOString();
      return `
  <url>
    <loc>${escapeXml(`${SITE_URL}/haber/${item.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>tr</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(item.title)}</news:title>
    </news:news>
  </url>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urlNodes}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
