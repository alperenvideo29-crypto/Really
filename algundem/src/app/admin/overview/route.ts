import { NextResponse } from "next/server";
import { NewsStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalNews,
    publishedToday,
    pendingCount,
    breakingCount,
    viewsAgg,
    settings,
    categories,
    pendingNews,
    recentNews,
    recentLogs,
  ] = await Promise.all([
    prisma.newsItem.count(),
    prisma.newsItem.count({
      where: {
        status: NewsStatus.PUBLISHED,
        publishedAt: { gte: startOfToday },
      },
    }),
    prisma.newsItem.count({
      where: { status: NewsStatus.PENDING_REVIEW },
    }),
    prisma.newsItem.count({
      where: { status: NewsStatus.PUBLISHED, isBreaking: true },
    }),
    prisma.newsItem.aggregate({ _sum: { views: true } }),
    prisma.systemSetting.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      select: { id: true, name: true },
    }),
    prisma.newsItem.findMany({
      where: { status: NewsStatus.PENDING_REVIEW },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { category: { select: { name: true } } },
    }),
    prisma.newsItem.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { category: { select: { name: true } } },
    }),
    prisma.systemLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return NextResponse.json({
    user: {
      name: session.name,
      email: session.email,
      role: session.role,
    },
    stats: {
      totalNews,
      publishedToday,
      pendingCount,
      breakingCount,
      totalViews: viewsAgg._sum.views || 0,
    },
    settings: settings || {
      autoFetchEnabled: true,
      autoPublishEnabled: false,
      minAutoPublishTrust: 85,
    },
    categories,
    pendingNews,
    recentNews,
    recentLogs,
  });
}
