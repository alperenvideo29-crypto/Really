import React from "react";
import Link from "next/link";
import { Clock, Eye } from "lucide-react";

export interface NewsCardItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  imageUrl: string | null;
  isBreaking: boolean;
  views: number;
  publishedAt: string | Date | null;
  category: {
    name: string;
    slug: string;
  };
}

interface NewsCardProps {
  item: NewsCardItem;
  compact?: boolean;
}

function formatNewsDate(dateInput: string | Date | null): string {
  if (!dateInput) return "Yeni";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Yeni";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function NewsCard({ item, compact = false }: NewsCardProps) {
  const fallbackImg = "/logo-ag.png";

  if (compact) {
    return (
      <Link
        href={`/haber/${item.slug}`}
        className="group flex items-start gap-3 py-3 border-b border-slate-200 last:border-b-0"
      >
        <div className="w-20 h-16 rounded-md overflow-hidden bg-brand-surface border border-slate-200 shrink-0">
          <img
            src={item.imageUrl || fallbackImg}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-bold text-brand-red uppercase">
              {item.category.name}
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500 flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {item.views.toLocaleString("tr-TR")}
            </span>
          </div>
          <h3 className="text-sm font-bold text-brand-navy leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">
            {item.title}
          </h3>
        </div>
      </Link>
    );
  }

  return (
    <article className="group bg-white border border-slate-200 hover:border-brand-navy/40 rounded-xl overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col">
      <Link href={`/haber/${item.slug}`} className="block relative aspect-video bg-brand-surface overflow-hidden">
        <img
          src={item.imageUrl || fallbackImg}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {item.isBreaking && (
          <span className="absolute top-2.5 left-2.5 bg-brand-red text-white text-[10px] font-black uppercase px-2 py-0.5 rounded shadow-xs">
            SON DAKİKA
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <Link
              href={`/kategori/${item.category.slug}`}
              className="font-bold text-brand-red hover:underline uppercase tracking-wide"
            >
              {item.category.name}
            </Link>
            <span className="text-slate-500 flex items-center gap-1 text-[11px]">
              <Clock className="w-3 h-3" />
              {formatNewsDate(item.publishedAt)}
            </span>
          </div>

          <Link href={`/haber/${item.slug}`}>
            <h3 className="text-base font-extrabold text-brand-navy leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">
              {item.title}
            </h3>
          </Link>

          <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {item.summary}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-brand-navy" />
            {item.views.toLocaleString("tr-TR")} okunma
          </span>
          <Link
            href={`/haber/${item.slug}`}
            className="font-bold text-brand-navy hover:text-brand-red transition"
          >
            Haberi Oku →
          </Link>
        </div>
      </div>
    </article>
  );
}
