import React from "react";
import Link from "next/link";
import { Youtube, PlayCircle, ExternalLink } from "lucide-react";

export interface YouTubeVideoItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string;
  url: string;
}

interface YouTubeSectionProps {
  videos: YouTubeVideoItem[];
}

const CHANNEL_URL = "https://www.youtube.com/@alg%C3%BCndem2134";

export default function YouTubeSection({ videos }: YouTubeSectionProps) {
  return (
    <section className="bg-brand-navy text-white rounded-2xl p-5 sm:p-7 shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-red flex items-center justify-center shrink-0">
            <Youtube className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              AlGündem Video Haberler
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Resmi YouTube kanalımız{" "}
              <span className="font-semibold text-white">@algündem2134</span>{" "}
              üzerindeki son yayınlar ve özel bültenler
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/kategori/video-haber"
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition"
          >
            Tüm Video Haberler
          </Link>
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-brand-red hover:bg-brand-redDark text-white text-xs font-black flex items-center gap-1.5 transition shadow-xs"
          >
            <Youtube className="w-4 h-4" />
            <span>Kanala Abone Ol</span>
          </a>
        </div>
      </div>

      {videos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {videos.slice(0, 4).map((video) => (
            <a
              key={video.id}
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-brand-navyDark/90 hover:bg-brand-navyDark border border-white/10 rounded-xl overflow-hidden transition flex flex-col"
            >
              <div className="relative aspect-video bg-black overflow-hidden">
                <img
                  src={video.thumbnailUrl || "/logo-ag.png"}
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <PlayCircle className="w-12 h-12 text-white/90 group-hover:text-brand-red group-hover:scale-110 transition" />
                </div>
              </div>
              <div className="p-3.5 flex flex-col justify-between flex-1 gap-2">
                <h3 className="text-sm font-bold text-white line-clamp-2 group-hover:text-red-200 transition-colors">
                  {video.title}
                </h3>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                  YouTube&apos;da İzle
                </span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="bg-brand-navyDark/70 border border-white/10 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-bold text-sm sm:text-base">
              YouTube kanal akışı (@algündem2134) bağlantıya hazır
            </p>
            <p className="text-xs text-slate-300">
              API anahtarını eklediğinizde en son yüklenen videolar burada otomatik listelenir. Dilerseniz kanalımıza doğrudan ulaşabilirsiniz.
            </p>
          </div>
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-lg bg-brand-red hover:bg-brand-redDark text-white text-xs font-black whitespace-nowrap transition"
          >
            Kanalı Aç →
          </a>
        </div>
      )}
    </section>
  );
}
