"use client";

import React from "react";
import Link from "next/link";
import { Radio, BellRing } from "lucide-react";

export interface TickerItem {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | Date | null;
}

interface BreakingTickerProps {
  items: TickerItem[];
  onSubscribeClick?: () => void;
}

function formatTime(dateInput: string | Date | null): string {
  if (!dateInput) return "ŞİMDİ";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "ŞİMDİ";
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function BreakingTicker({
  items,
  onSubscribeClick,
}: BreakingTickerProps) {
  const safeItems =
    items.length > 0
      ? items
      : [
          {
            id: "placeholder-1",
            title:
              "AlGündem Canlı Haber Merkezi aktif — Son dakika gelişmeleri anlık olarak bu bantta yayınlanır.",
            slug: "",
            publishedAt: new Date(),
          },
        ];

  const repeated = [...safeItems, ...safeItems];

  return (
    <div className="w-full bg-brand-red text-white border-b border-brand-redDark shadow-xs">
      <div className="max-w-7xl mx-auto flex items-stretch h-10 overflow-hidden">
        {/* Sol Kırmızı/Lacivert Rozet */}
        <Link
          href="/kategori/son-dakika"
          className="bg-brand-navyDark hover:bg-brand-navy px-3 sm:px-4 flex items-center gap-2 font-black text-xs tracking-wider uppercase shrink-0 z-10 transition"
        >
          <Radio className="w-4 h-4 text-red-400 animate-pulse" />
          <span>SON DAKİKA</span>
        </Link>

        {/* Kayan Haber Akışı */}
        <div className="relative flex-1 overflow-hidden flex items-center">
          <div className="animate-ticker flex items-center gap-8 px-4">
            {repeated.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="flex items-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <span className="bg-white/15 px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums">
                  {formatTime(item.publishedAt)}
                </span>
                {item.slug ? (
                  <Link
                    href={`/haber/${item.slug}`}
                    className="hover:underline underline-offset-2 font-semibold"
                  >
                    {item.title}
                  </Link>
                ) : (
                  <span>{item.title}</span>
                )}
                <span className="text-red-200 font-black">•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bildirim Abonelik Butonu */}
        {onSubscribeClick && (
          <button
            type="button"
            onClick={onSubscribeClick}
            className="hidden sm:flex items-center gap-1.5 bg-brand-redDark hover:bg-brand-navyDark px-3 text-xs font-semibold shrink-0 transition"
            title="Son Dakika Bildirimlerine Abone Ol"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Bildirim Al</span>
          </button>
        )}
      </div>
    </div>
  );
}
