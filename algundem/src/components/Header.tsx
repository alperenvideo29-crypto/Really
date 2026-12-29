"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Menu,
  X,
  Youtube,
  Share2,
  ShieldCheck,
} from "lucide-react";

export interface HeaderCategory {
  id: string;
  name: string;
  slug: string;
}

interface HeaderProps {
  categories: HeaderCategory[];
}

export default function Header({ categories }: HeaderProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setMenuOpen(false);
    router.push(`/arama?q=${encodeURIComponent(trimmed)}`);
  };

  const todayFormatted = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  }).format(new Date());

  return (
    <header className="w-full sticky top-0 z-50 bg-white shadow-sm border-b border-slate-200">
      {/* Üst Kurumsal Bilgi Şeridi */}
      <div className="bg-brand-navy text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 truncate">
            <span className="capitalize text-slate-200">{todayFormatted}</span>
            <span className="hidden sm:inline text-slate-500">|</span>
            <span className="hidden sm:inline text-amber-300 font-medium">
              Dijital Haber Merkezi
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://www.youtube.com/@alg%C3%BCndem2134"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-brand-red hover:bg-brand-redDark text-white px-2.5 py-1 rounded text-[11px] font-semibold transition"
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>YouTube Canlı & Videolar</span>
            </a>

            <Link
              href="/admin"
              className="hidden md:flex items-center gap-1 text-slate-200 hover:text-white transition"
              title="Yönetim Paneli"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Yönetim</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Logo, Arama ve Sosyal Bağlantılar Alanı */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-md text-brand-navy hover:bg-brand-surface transition"
            aria-label="Menüyü Aç veya Kapat"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center overflow-hidden shadow-xs">
              <img
                src="/logo-ag.png"
                alt="AlGündem AG Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-brand-navy">
                  Al<span className="text-brand-red">Gündem</span>
                </span>
              </div>
              <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
                Tarafsız • Hızlı • Dijital
              </span>
            </div>
          </Link>
        </div>

        {/* Arama Kutusu (Masaüstü) */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex items-center flex-1 max-w-md bg-brand-surface border border-slate-300 focus-within:border-brand-navy rounded-lg overflow-hidden"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="AlGündem'de haber, konu veya etiket ara..."
            className="w-full bg-transparent px-3.5 py-2 text-sm text-brand-navy placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-brand-navy hover:bg-brand-navyLight text-white transition flex items-center justify-center"
            aria-label="Ara"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Sosyal Medya Kısayolları */}
        <div className="flex items-center gap-2">
          <a
            href="https://www.youtube.com/@alg%C3%BCndem2134"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="AlGündem YouTube Kanalı"
            className="p-2 rounded-lg bg-brand-surface hover:bg-brand-red hover:text-white text-brand-navy transition"
          >
            <Youtube className="w-4 h-4" />
          </a>
          <Link
            href="/iletisim"
            aria-label="Sosyal Medya ve İletişim"
            className="p-2 rounded-lg bg-brand-surface hover:bg-brand-navy hover:text-white text-brand-navy transition"
          >
            <Share2 className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Kategori Navigasyon Şeridi */}
      <nav
        aria-label="Haber Kategorileri"
        className="bg-brand-navyDark text-white border-t border-brand-navyLight/30"
      >
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <Link
            href="/"
            className="px-3 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap hover:bg-brand-red transition rounded-t-sm"
          >
            ANA SAYFA
          </Link>
          {categories.map((cat) => {
            const isBreaking = cat.slug === "son-dakika";
            return (
              <Link
                key={cat.id}
                href={`/kategori/${cat.slug}`}
                className={`px-3 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  isBreaking
                    ? "text-red-300 hover:bg-brand-red hover:text-white"
                    : "text-slate-100 hover:bg-brand-navyLight hover:text-white"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobil Açılır Menü ve Arama */}
      {menuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-4">
          <form
            onSubmit={handleSearch}
            className="flex items-center bg-brand-surface border border-slate-300 rounded-lg overflow-hidden"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Haber ara..."
              className="w-full bg-transparent px-3 py-2 text-sm text-brand-navy focus:outline-none"
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-brand-navy text-white"
              aria-label="Mobil Ara"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/kategori/${cat.slug}`}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded bg-brand-surface hover:bg-brand-navy hover:text-white text-xs font-semibold text-brand-navy transition"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/admin"
              onClick={() => setMenuOpen(false)}
              className="font-bold text-brand-navy flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-brand-red" />
              <span>Mobil Yönetim Paneli</span>
            </Link>
            <a
              href="https://www.youtube.com/@alg%C3%BCndem2134"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-brand-red"
            >
              @algündem2134 →
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
