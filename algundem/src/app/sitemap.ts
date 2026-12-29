import type { MetadataRoute } from "next";
import { NewsStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://algundem.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "always",
      priority: 1,
    },
  ];

  try {
    const [categories, newsList] = await Promise.all([
      prisma.category.findMany({ where: { isActive: true } }),
      prisma.newsItem.findMany({
        where: { status: NewsStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
        take: 500,
        select: { slug: true, updatedAt: true },
      }),
    ]);

    for (const cat of categories) {
      entries.push({
        url: `${SITE_URL}/kategori/${cat.slug}`,
        lastModified: new Date(),
        changeFrequency: "hourly",
        priority: 0.8,
      });
    }

    for (const item of newsList) {
      entries.push({
        url: `${SITE_URL}/haber/${item.slug}`,
        lastModified: item.updatedAt,
        changeFrequency: "daily",
        priority: 0.9,
      });
    }
  } catch {
    // Veritabanı bağlantısı yoksa ana sayfa girişiyle döner
  }

  return entries;
}
