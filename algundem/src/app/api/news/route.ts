import crypto from "crypto";
import { NextResponse } from "next/server";
import { ImportanceLevel, NewsStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { generateNewsSlug } from "@/lib/ai-editor";

const CreateNewsSchema = z.object({
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(600),
  content: z.string().min(20),
  categoryId: z.string().min(1),
  imageUrl: z.string().optional().nullable(),
  youtubeUrl: z.string().optional().nullable(),
  sourceName: z.string().min(2).default("AlGündem Haber Merkezi"),
  sourceUrl: z.string().optional().default("https://algundem.com"),
  importance: z.nativeEnum(ImportanceLevel).default(ImportanceLevel.NORMAL),
  isBreaking: z.boolean().default(false),
  status: z.nativeEnum(NewsStatus).default(NewsStatus.PUBLISHED),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 20));

  const session = await getSession();
  const where: any = {};

  if (session) {
    if (statusParam && Object.values(NewsStatus).includes(statusParam as NewsStatus)) {
      where.status = statusParam as NewsStatus;
    }
  } else {
    where.status = NewsStatus.PUBLISHED;
  }

  const items = await prisma.newsItem.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreateNewsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Haber bilgileri eksik veya geçersiz.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const contentHash = crypto
      .createHash("sha256")
      .update(`${d.title.trim().toLowerCase()}|${Date.now()}`)
      .digest("hex");

    const news = await prisma.newsItem.create({
      data: {
        title: d.title.trim(),
        slug: generateNewsSlug(d.title),
        summary: d.summary.trim(),
        content: d.content.trim(),
        categoryId: d.categoryId,
        imageUrl: d.imageUrl?.trim() || "/logo-ag.png",
        imageLicenseOk: Boolean(d.imageUrl),
        youtubeUrl: d.youtubeUrl?.trim() || null,
        sourceName: d.sourceName.trim(),
        sourceUrl: d.sourceUrl?.trim() || "https://algundem.com",
        contentHash,
        importance: d.importance,
        isBreaking: d.isBreaking,
        status: d.status,
        publishedAt: d.status === NewsStatus.PUBLISHED ? new Date() : null,
        seoTitle: d.seoTitle?.trim() || `${d.title.trim()} | AlGündem`,
        seoDescription: d.seoDescription?.trim() || d.summary.trim().slice(0, 158),
        authorId: session.userId,
      },
      include: { category: { select: { name: true, slug: true } } },
    });

    await prisma.systemLog.create({
      data: {
        level: "INFO",
        module: "PUBLISHER",
        message: `Yeni haber oluşturuldu: "${news.title}" (${news.status})`,
        userId: session.userId,
      },
    });

    return NextResponse.json({ item: news }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Haber kaydedilirken hata oluştu." },
      { status: 500 }
    );
  }
}
