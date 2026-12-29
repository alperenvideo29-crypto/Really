import { NextResponse } from "next/server";
import { ImportanceLevel, NewsStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const UpdateNewsSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  summary: z.string().min(10).max(600).optional(),
  content: z.string().min(20).optional(),
  status: z.nativeEnum(NewsStatus).optional(),
  importance: z.nativeEnum(ImportanceLevel).optional(),
  isBreaking: z.boolean().optional(),
  categoryId: z.string().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = UpdateNewsSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz güncelleme verisi." }, { status: 400 });
  }

  const existing = await prisma.newsItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Haber bulunamadı." }, { status: 404 });
  }

  const dataToUpdate: any = { ...parsed.data };
  if (
    parsed.data.status === NewsStatus.PUBLISHED &&
    !existing.publishedAt
  ) {
    dataToUpdate.publishedAt = new Date();
  }

  const updated = await prisma.newsItem.update({
    where: { id },
    data: dataToUpdate,
    include: { category: { select: { name: true, slug: true } } },
  });

  await prisma.systemLog.create({
    data: {
      level: "INFO",
      module: "PUBLISHER",
      message: `Haber güncellendi: "${updated.title}" (Durum: ${updated.status})`,
      userId: session.userId,
    },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.newsItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Haber bulunamadı." }, { status: 404 });
  }

  await prisma.newsItem.delete({ where: { id } });

  await prisma.systemLog.create({
    data: {
      level: "WARN",
      module: "PUBLISHER",
      message: `Haber silindi: "${existing.title}"`,
      userId: session.userId,
    },
  });

  return NextResponse.json({ ok: true });
}
