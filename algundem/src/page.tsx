import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsStatus } from "@prisma/client";
import {
  Clock,
  Eye,
  ExternalLink,
  Share2,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import NewsCard from "@/components/NewsCard";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://algundem.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const news = await prisma.newsItem.findUnique({
    where: { slug },
    include: { category: { select: { name: true } } },
  });

  if (!news || news.status !== NewsStatus.PUBLISHED) {
    return { title: "Haber Bulunamadı" };
  }

  const title = news.seoTitle || news.title;
  const description = news.seoDescription || news.summary;
  const canonicalUrl = `${SITE_URL}/haber/${news.slug}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title,
      description,
      publishedTime: news.publishedAt?.toISOString(),
      section: news.category.name,
      images: news.imageUrl ? [{ url: news.imageUrl }] : [{ url: "/logo-ag.png" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const news = await prisma.newsItem.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!news || news.status !== NewsStatus.PUBLISHED) {
    notFound();
  }

  // Okunma sayısını artır
  await prisma.newsItem.update({
    where: { id: news.id },
    data: { views: { increment: 1 } },
  });

  const relatedNews = await prisma.newsItem.findMany({
    where: {
      status: NewsStatus.PUBLISHED,
      categoryId: news.categoryId,
      id: { not: news.id },
    },
    orderBy: { publishedAt: "desc" },
    take: 4,
    include: { category: { select: { name: true, slug: true } } },
  });

  const shareUrl = `${SITE_URL}/haber/${news.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(news.title);

  const publishedDateStr = news.publishedAt
    ? new Intl.DateTimeFormat("tr-TR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(news.publishedAt))
    : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: news.title,
    description: news.summary,
    image: [news.imageUrl || `${SITE_URL}/logo-ag.png`],
    datePublished: news.publishedAt?.toISOString() || news.createdAt.toISOString(),
    dateModified: news.updatedAt.toISOString(),
    author: {
      "@type": "Organization",
      name: "AlGündem Haber Merkezi",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "AlGündem",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo-ag.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": shareUrl,
    },
  };

  const paragraphs = news.content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex items-center justify-between gap-4 text-xs">
        <Link
          href={`/kategori/${news.category.slug}`}
          className="inline-flex items-center gap-1.5 font-bold text-brand-navy hover:text-brand-red"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{news.category.name} Haberleri</span>
        </Link>

        {news.isBreaking && (
          <span className="bg-brand-red text-white font-black uppercase px-2.5 py-1 rounded">
            SON DAKİKA
          </span>
        )}
      </div>

      <header className="space-y-4 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <Link
            href={`/kategori/${news.category.slug}`}
            className="bg-brand-navy text-white font-bold px-2.5 py-1 rounded"
          >
            {news.category.name}
          </Link>

          {publishedDateStr && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-brand-red" />
              {publishedDateStr}
            </span>
          )}

          <span className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-brand-navy" />
            {(news.views + 1).toLocaleString("tr-TR")} okunma
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-brand-navy leading-tight">
          {news.title}
        </h1>

        <p className="text-base sm:text-lg font-semibold text-slate-700 leading-relaxed bg-brand-surface border-l-4 border-brand-red p-4 rounded-r-lg">
          {news.summary}
        </p>
      </header>

      {/* Haber Görseli */}
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-brand-surface max-h-[520px]">
        <img
          src={news.imageUrl || "/logo-ag.png"}
          alt={news.title}
          className="w-full h-full max-h-[520px] object-cover"
        />
      </div>

      {/* Haber Gövdesi */}
      <div className="max-w-3xl mx-auto space-y-4 text-base sm:text-[17px] leading-8 text-slate-800">
        {paragraphs.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>

      {/* Kaynak ve Sosyal Paylaşım Kutusu */}
      <div className="max-w-3xl mx-auto bg-brand-surface border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 text-xs">
          <div className="font-bold text-brand-navy">
            Kaynak: <span className="text-slate-700">{news.sourceName}</span>
          </div>
          {news.sourceUrl && news.sourceUrl.startsWith("http") && (
            <a
              href={news.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-red hover:underline font-semibold"
            >
              <span>Orijinal Kaynak Bağlantısı</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {!news.imageLicenseOk && (
            <div className="flex items-center gap-1 text-slate-500 pt-0.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Harici görsel izni doğrulanmadığı için kurumsal görsel kullanılmıştır.</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-brand-navy flex items-center gap-1 mr-1">
            <Share2 className="w-3.5 h-3.5" />
            Paylaş:
          </span>
          <a
            href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            WhatsApp
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded bg-brand-navy hover:bg-brand-navyLight text-white text-xs font-bold"
          >
            X
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
          >
            Facebook
          </a>
          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
          >
            Telegram
          </a>
        </div>
      </div>

      {/* İlgili Haberler */}
      {relatedNews.length > 0 && (
        <section className="pt-6 border-t border-slate-200 space-y-4">
          <h2 className="text-lg font-black text-brand-navy">
            {news.category.name} Kategorisinden Diğer Haberler
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedNews.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
