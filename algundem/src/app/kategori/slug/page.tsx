import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import NewsCard from "@/components/NewsCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) return { title: "Kategori Bulunamadı" };

  return {
    title: `${category.name} Haberleri`,
    description:
      category.description ||
      `${category.name} kategorisindeki en güncel gelişmeler ve haberler AlGündem'de.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category || !category.isActive) {
    notFound();
  }

  const newsItems = await prisma.newsItem.findMany({
    where: {
      categoryId: category.id,
      status: NewsStatus.PUBLISHED,
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 30,
    include: { category: { select: { name: true, slug: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="bg-brand-navy text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-4 border-brand-red">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red-300">
            AlGündem Kategori Akışı
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {category.name}
          </h1>
        </div>
        <span className="text-xs bg-white/10 px-3 py-1.5 rounded-lg font-semibold self-start sm:self-center">
          {newsItems.length} Yayında Haber
        </span>
      </div>

      {newsItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {newsItems.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="bg-brand-surface border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-bold text-brand-navy">
            {category.name} kategorisinde henüz yayımlanmış haber bulunmuyor.
          </p>
        </div>
      )}
    </div>
  );
}
