import React from "react";
import Link from "next/link";
import { NewsStatus } from "@prisma/client";
import { TrendingUp, Newspaper, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import BreakingTicker from "@/components/BreakingTicker";
import MainHero from "@/components/MainHero";
import NewsCard from "@/components/NewsCard";
import YouTubeSection, { type YouTubeVideoItem } from "@/components/YouTubeSection";

export const dynamic = "force-dynamic";

async function fetchLatestYouTubeVideos(): Promise<YouTubeVideoItem[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const channelId = process.env.YOUTUBE_CHANNEL_ID;

  if (!apiKey || !channelId) {
    return [];
  }

  try {
    const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${encodeURIComponent(
      channelId
    )}&maxResults=4&order=date&type=video&key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, { next: { revalidate: 300 } });
    if (!res.ok) return [];

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];

    return items.map((v: any) => {
      const videoId = v.id?.videoId || "";
      const snippet = v.snippet || {};
      const thumb =
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.medium?.url ||
        "/logo-ag.png";

      return {
        id: videoId || Math.random().toString(36).slice(2),
        title: snippet.title || "AlGündem Video Haber",
        thumbnailUrl: thumb,
        publishedAt: snippet.publishedAt || "",
        url: videoId
          ? `https://www.youtube.com/watch?v=${videoId}`
          : "https://www.youtube.com/@alg%C3%BCndem2134",
      };
    });
  } catch {
    return [];
  }
}

export default async function HomePage() {
  let breakingNews: any[] = [];
  let headlineNews: any[] = [];
  let latestNews: any[] = [];
  let mostReadNews: any[] = [];

  try {
    const [breaking, headlines, latest, mostRead] = await Promise.all([
      prisma.newsItem.findMany({
        where: { status: NewsStatus.PUBLISHED, isBreaking: true },
        orderBy: { publishedAt: "desc" },
        take: 10,
        select: {
          id: true,
          title: true,
          slug: true,
          publishedAt: true,
        },
      }),
      prisma.newsItem.findMany({
        where: { status: NewsStatus.PUBLISHED },
        orderBy: [{ importance: "desc" }, { publishedAt: "desc" }],
        take: 5,
        include: { category: { select: { name: true, slug: true } } },
      }),
      prisma.newsItem.findMany({
        where: { status: NewsStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
        take: 12,
        include: { category: { select: { name: true, slug: true } } },
      }),
      prisma.newsItem.findMany({
        where: { status: NewsStatus.PUBLISHED },
        orderBy: [{ views: "desc" }, { publishedAt: "desc" }],
        take: 6,
        include: { category: { select: { name: true, slug: true } } },
      }),
    ]);

    breakingNews = breaking;
    headlineNews = headlines;
    latestNews = latest;
    mostReadNews = mostRead;
  } catch {
    // Veritabanı henüz bağlanmamışsa boş güvenli dizi ile devam eder
  }

  const leadNews = headlineNews[0] || latestNews[0] || null;
  const sideNews =
    headlineNews.length > 1 ? headlineNews.slice(1, 5) : latestNews.slice(1, 5);
  const ytVideos = await fetchLatestYouTubeVideos();

  return (
    <div className="space-y-10">
      {/* 1. Kırmızı Son Dakika Bandı */}
      <div className="-mx-4 -mt-6">
        <BreakingTicker items={breakingNews} />
      </div>

      {/* 2. Büyük Manşet ve Öne Çıkan Manşetler */}
      <MainHero leadNews={leadNews} sideNews={sideNews} />

      {/* 3. Güncel Haber Akışı (Sol 8 Kolon) + En Çok Okunanlar (Sağ 4 Kolon) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between border-b-2 border-brand-navy pb-2.5">
            <h2 className="text-lg sm:text-xl font-black text-brand-navy flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-brand-red" />
              <span>Güncel Haber Akışı</span>
            </h2>
            <Link
              href="/kategori/gundem"
              className="text-xs font-bold text-brand-navy hover:text-brand-red flex items-center gap-1"
            >
              <span>Tüm Haberler</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {latestNews.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {latestNews.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="bg-brand-surface border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="font-bold text-brand-navy">
                Henüz yayında haber bulunmuyor.
              </p>
              <p className="text-sm text-slate-600">
                Veritabanı bağlantısını tamamlayıp yönetim panelinden ilk haberini ekleyebilir veya RSS otomasyonunu başlatabilirsin.
              </p>
              <div className="pt-2">
                <Link
                  href="/admin"
                  className="inline-block bg-brand-navy hover:bg-brand-navyLight text-white text-xs font-bold px-4 py-2 rounded-lg transition"
                >
                  Yönetim Paneline Git
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* En Çok Okunan Haberler */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-brand-surface border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b-2 border-brand-red pb-2.5 mb-2">
              <h2 className="text-base font-black text-brand-navy uppercase tracking-wide flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-red" />
                <span>En Çok Okunanlar</span>
              </h2>
            </div>

            {mostReadNews.length > 0 ? (
              <div>
                {mostReadNews.map((item, idx) => (
                  <div key={item.id} className="flex items-start gap-2.5">
                    <span className="mt-3.5 w-6 h-6 rounded bg-brand-navy text-white text-xs font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <NewsCard item={item} compact />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">
                Okunma istatistikleri haberler yayınlandıkça burada sıralanacaktır.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* 4. AlGündem YouTube Video Haberler Bölümü */}
      <YouTubeSection videos={ytVideos} />
    </div>
  );
}
