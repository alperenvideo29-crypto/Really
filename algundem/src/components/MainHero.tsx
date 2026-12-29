import React from "react";
import Link from "next/link";
import { Clock, Flame } from "lucide-react";

export interface HeroNewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  imageUrl: string | null;
  isBreaking: boolean;
  publishedAt: string | Date | null;
  category: {
    name: string;
    slug: string;
  };
}

interface MainHeroProps {
  leadNews: HeroNewsItem | null;
  sideNews: HeroNewsItem[];
}

function formatDateShort(dateInput: string | Date | null): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function MainHero({ leadNews, sideNews }: MainHeroProps) {
  if (!leadNews) {
    return (
      <section className="bg-brand-surface border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-brand-navy font-bold text-lg">
          AlGündem Manşet Alanı Hazır
        </p>
        <p className="text-slate-600 text-sm mt-1">
          Yönetim panelinden haber ekleyerek veya otomatik RSS sistemini çalıştırarak manşet haberlerini yayınlayabilirsin.
        </p>
      </section>
    );
  }

  const fallbackImg = "/logo-ag.png";

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Ana Büyük Manşet (8 Kolon) */}
      <article className="lg:col-span-8 group relative rounded-xl overflow-hidden bg-brand-navyDark text-white shadow-md flex flex-col justify-end min-h-[360px] sm:min-h-[450px]">
        <Link href={`/haber/${leadNews.slug}`} className="block w-full h-full">
          <img
            src={leadNews.imageUrl || fallbackImg}
            alt={leadNews.title}
            className="w-full h-full object-cover object-center opacity-80 group-hover:scale-[1.02] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-navyDark via-brand-navyDark/65 to-transparent" />

          <div className="relative p-5 sm:p-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {leadNews.isBreaking && (
                <span className="bg-brand-red text-white text-[11px] font-black uppercase px-2.5 py-1 rounded">
                  SON DAKİKA
                </span>
              )}
              <span className="bg-white/15 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded">
                {leadNews.category.name}
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-300">
                <Clock className="w-3.5 h-3.5" />
                {formatDateShort(leadNews.publishedAt)}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight tracking-tight group-hover:text-red-200 transition-colors">
              {leadNews.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 line-clamp-2 max-w-3xl">
              {leadNews.summary}
            </p>
          </div>
        </Link>
      </article>

      {/* Sağ Yan Manşetler (4 Kolon) */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-brand-navy pb-2">
          <h2 className="text-base font-black text-brand-navy uppercase tracking-wide flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-brand-red" />
            <span>Öne Çıkan Manşetler</span>
          </h2>
          <Link
            href="/kategori/gundem"
            className="text-xs font-bold text-brand-red hover:underline"
          >
            Tümü →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 flex-1">
          {sideNews.slice(0, 4).map((item) => (
            <Link
              key={item.id}
              href={`/haber/${item.slug}`}
              className="group flex gap-3 bg-brand-surface hover:bg-slate-100 border border-slate-200/80 rounded-lg p-2.5 transition"
            >
              <div className="w-24 h-20 rounded-md overflow-hidden bg-white shrink-0 border border-slate-200">
                <img
                  src={item.imageUrl || fallbackImg}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex flex-col justify-between min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-brand-red uppercase truncate">
                    {item.category.name}
                  </span>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {formatDateShort(item.publishedAt)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-brand-navy leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">
                  {item.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
