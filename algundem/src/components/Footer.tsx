"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BellRing, CheckCircle2, Youtube, ShieldCheck } from "lucide-react";
import type { HeaderCategory } from "./Header";

interface FooterProps {
  categories: HeaderCategory[];
}

export default function Footer({ categories }: FooterProps) {
  const [subscribed, setSubscribed] = useState(false);

  const handleNotificationSubscribe = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setSubscribed(true);
      return;
    }

    if (Notification.permission === "granted") {
      setSubscribed(true);
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setSubscribed(true);
    }
  };

  return (
    <footer className="bg-brand-navyDark text-slate-200 border-t-4 border-brand-red mt-14">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Marka Kimliği */}
        <div className="md:col-span-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
              <img
                src="/logo-ag.png"
                alt="AlGündem Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-2xl font-black text-white">
                Al<span className="text-brand-red">Gündem</span>
              </span>
              <p className="text-xs text-slate-400">
                Dijital Haber & Yayın Platformu
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            AlGündem; gündem, ekonomi, siyaset, teknoloji, spor ve video haber alanlarında hızlı, doğrulanabilir ve özgün habercilik sunan dijital medya platformudur.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <a
              href="https://www.youtube.com/@alg%C3%BCndem2134"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-brand-red hover:bg-brand-redDark text-white text-xs font-bold px-3 py-2 rounded-lg transition"
            >
              <Youtube className="w-4 h-4" />
              <span>@algündem2134</span>
            </a>

            <button
              type="button"
              onClick={handleNotificationSubscribe}
              className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 rounded-lg transition"
            >
              {subscribed ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Bildirim Açık</span>
                </>
              ) : (
                <>
                  <BellRing className="w-4 h-4 text-amber-300" />
                  <span>Son Dakika Bildirimi</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Kategoriler */}
        <div className="md:col-span-5">
          <h3 className="text-xs font-black uppercase tracking-wider text-white mb-3 pb-2 border-b border-white/10">
            Haber Kategorileri
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/kategori/${cat.slug}`}
                className="text-xs text-slate-300 hover:text-white hover:underline py-1"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Kurumsal ve Yönetim */}
        <div className="md:col-span-3 space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-white mb-3 pb-2 border-b border-white/10">
            Kurumsal & Yayın
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <Link href="/kunye" className="hover:text-white hover:underline">
                Yayın İlkeleri ve Künye
              </Link>
            </li>
            <li>
              <Link href="/iletisim" className="hover:text-white hover:underline">
                İletişim ve Sosyal Medya
              </Link>
            </li>
            <li>
              <Link
                href="/news-sitemap.xml"
                className="hover:text-white hover:underline"
              >
                Google News Akışı (XML)
              </Link>
            </li>
            <li className="pt-1">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-semibold"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Editör & Admin Girişi</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-black/30 py-3.5 px-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} AlGündem Dijital Haber Portalı. Tüm hakları saklıdır.
          </span>
          <span>Kaynak gösterilerek ve telif kurallarına uygun yayınlanır.</span>
        </div>
      </div>
    </footer>
  );
}
