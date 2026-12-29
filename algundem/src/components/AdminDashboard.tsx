"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Trash2,
  RefreshCw,
  LogOut,
  PlusCircle,
  Zap,
  AlertTriangle,
  Newspaper,
  Clock,
  Radio,
  Eye,
} from "lucide-react";

interface AdminProps {
  user: { name: string; email: string; role: string };
  stats: {
    totalNews: number;
    publishedToday: number;
    pendingCount: number;
    breakingCount: number;
    totalViews: number;
  };
  initialSettings: {
    autoFetchEnabled: boolean;
    autoPublishEnabled: boolean;
    minAutoPublishTrust: number;
  };
  categories: { id: string; name: string }[];
  pendingNews: any[];
  recentNews: any[];
  recentLogs: any[];
}

export default function AdminDashboard({
  user,
  stats,
  initialSettings,
  categories,
  pendingNews,
  recentNews,
  recentLogs,
}: AdminProps) {
  const router = useRouter();
  const [autoFetch, setAutoFetch] = useState(initialSettings.autoFetchEnabled);
  const [autoPublish, setAutoPublish] = useState(
    initialSettings.autoPublishEnabled
  );
  const [runningCycle, setRunningCycle] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Yeni haber formu
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [imageUrl, setImageUrl] = useState("");
  const [isBreaking, setIsBreaking] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  const handleToggleSetting = async (
    key: "autoFetchEnabled" | "autoPublishEnabled",
    value: boolean
  ) => {
    if (key === "autoFetchEnabled") setAutoFetch(value);
    if (key === "autoPublishEnabled") setAutoPublish(value);

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: value }),
    });

    if (res.ok) {
      setFeedback("Otomasyon ayarı güncellendi.");
      router.refresh();
    } else {
      const err = await res.json();
      setFeedback(err.error || "Ayar güncellenemedi.");
    }
  };

  const handleRunAutomation = async () => {
    setRunningCycle(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/automation/run", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.summary) {
        setFeedback(
          `RSS taraması tamamlandı: +${data.summary.addedNews} yeni haber (${data.summary.publishedDirectly} yayında, ${data.summary.sentToReview} onay bekliyor).`
        );
        router.refresh();
      } else {
        setFeedback(data.error || "Tarama başarısız oldu.");
      }
    } finally {
      setRunningCycle(false);
    }
  };

  const handleApproveAndPublish = async (id: string) => {
    const res = await fetch(`/api/news/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });
    if (res.ok) {
      setFeedback("Haber onaylandı ve yayına alındı.");
      router.refresh();
    }
  };

  const handleToggleBreaking = async (id: string, current: boolean) => {
    const res = await fetch(`/api/news/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBreaking: !current, status: "PUBLISHED" }),
    });
    if (res.ok) {
      setFeedback(
        !current
          ? "Haber Son Dakika bandına eklendi."
          : "Son Dakika işareti kaldırıldı."
      );
      router.refresh();
    }
  };

  const handleDeleteNews = async (id: string) => {
    const res = await fetch(`/api/news/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback("Haber silindi.");
      router.refresh();
    }
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !content.trim() || !categoryId) {
      setFeedback("Lütfen başlık, özet, metin ve kategori alanlarını doldurun.");
      return;
    }

    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          content,
          categoryId,
          imageUrl: imageUrl.trim() || null,
          isBreaking,
          importance: isBreaking ? "BREAKING" : "HEADLINE",
          status: "PUBLISHED",
        }),
      });
      if (res.ok) {
        setTitle("");
        setSummary("");
        setContent("");
        setImageUrl("");
        setIsBreaking(false);
        setFeedback("Yeni haber yayına alındı!");
        router.refresh();
      } else {
        const err = await res.json();
        setFeedback(err.error || "Haber eklenemedi.");
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Üst Panel Başlığı */}
      <div className="bg-brand-navy text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-4 border-brand-red">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-red-300 font-bold">
            AlGündem Yayın & Otomasyon Kontrol Merkezi
          </span>
          <h1 className="text-xl sm:text-2xl font-black mt-0.5">
            Hoş geldin, {user.name}
          </h1>
          <p className="text-xs text-slate-300">
            {user.email} • Yetki: {user.role}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunAutomation}
            disabled={runningCycle}
            className="inline-flex items-center gap-1.5 bg-brand-red hover:bg-brand-redDark disabled:opacity-60 text-white text-xs font-black px-3.5 py-2.5 rounded-lg transition"
          >
            <RefreshCw
              className={`w-4 h-4 ${runningCycle ? "animate-spin" : ""}`}
            />
            <span>{runningCycle ? "Taranıyor..." : "Şimdi RSS Tara"}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2.5 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-brand-surface border-l-4 border-brand-navy text-brand-navy px-4 py-3 rounded-r-lg text-xs sm:text-sm font-semibold">
          {feedback}
        </div>
      )}

      {/* İstatistik Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-brand-surface border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>TOPLAM HABER</span>
            <Newspaper className="w-4 h-4 text-brand-navy" />
          </div>
          <p className="text-2xl font-black text-brand-navy mt-1">
            {stats.totalNews}
          </p>
        </div>

        <div className="bg-brand-surface border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>BUGÜN YAYINDA</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-brand-navy mt-1">
            {stats.publishedToday}
          </p>
        </div>

        <div className="bg-brand-surface border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>ONAY BEKLEYEN</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-700 mt-1">
            {stats.pendingCount}
          </p>
        </div>

        <div className="bg-brand-surface border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>SON DAKİKA</span>
            <Radio className="w-4 h-4 text-brand-red" />
          </div>
          <p className="text-2xl font-black text-brand-red mt-1">
            {stats.breakingCount}
          </p>
        </div>

        <div className="bg-brand-surface border border-slate-200 rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
            <span>TOPLAM OKUNMA</span>
            <Eye className="w-4 h-4 text-brand-navy" />
          </div>
          <p className="text-2xl font-black text-brand-navy mt-1">
            {stats.totalViews.toLocaleString("tr-TR")}
          </p>
        </div>
      </div>

      {/* Otomasyon Anahtarları */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-brand-navy flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-brand-red" />
              Otomatik Haber Toplama Sistemi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              RSS kaynaklarını düzenli tarar ve yapay zekâ editörüyle işler.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleToggleSetting("autoFetchEnabled", !autoFetch)}
            className={`px-3.5 py-2 rounded-lg text-xs font-black transition shrink-0 ${
              autoFetch
                ? "bg-emerald-600 text-white"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {autoFetch ? "AÇIK" : "KAPALI"}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-brand-navy">
              Otomatik Yayınlama Modu
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kapalıyken haberler önce editör onayına düşer (önerilen güvenli mod).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleToggleSetting("autoPublishEnabled", !autoPublish)
            }
            className={`px-3.5 py-2 rounded-lg text-xs font-black transition shrink-0 ${
              autoPublish
                ? "bg-brand-red text-white"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {autoPublish ? "OTOMATİK YAYIN" : "EDİTÖR ONAYLI"}
          </button>
        </div>
      </div>

      {/* Editör Onayı Bekleyen Haberler */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-black text-brand-navy">
          Editör Onayı Bekleyen Haberler ({pendingNews.length})
        </h2>

        {pendingNews.length > 0 ? (
          <div className="space-y-3">
            {pendingNews.map((item) => (
              <div
                key={item.id}
                className="bg-brand-surface border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold text-brand-red uppercase">
                      {item.category?.name}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600 font-semibold">
                      Kaynak: {item.sourceName}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-brand-navy">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.summary}
                  </p>
                  {item.reliabilityNote && (
                    <p className="text-[11px] text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded inline-block">
                      {item.reliabilityNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveAndPublish(item.id)}
                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Yayımla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNews(item.id)}
                    className="inline-flex items-center gap-1 bg-red-100 hover:bg-red-200 text-brand-red text-xs font-bold px-3 py-2 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Sil</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Şu anda onay bekleyen haber bulunmuyor.
          </p>
        )}
      </section>

      {/* Hızlı Yeni Haber Ekleme */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-black text-brand-navy flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-brand-red" />
          <span>Yeni Haber Oluştur ve Yayımla</span>
        </h2>

        <form onSubmit={handleCreateNews} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-brand-navy mb-1">
                Haber Başlığı
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Merkez Bankası yeni kararını açıkladı"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-navy mb-1">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-navy mb-1">
              Kısa Özet (Spot)
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Haberi özetleyen 1-2 cümlelik spot metni"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-navy mb-1">
              Haber Metni
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Haberin tam metnini buraya yazın..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-bold text-brand-navy mb-1">
                Görsel URL (İsteğe Bağlı)
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="w-4 h-4 accent-brand-red"
              />
              <span className="text-xs font-bold text-brand-red">
                Son Dakika Bandında Göster
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="bg-brand-navy hover:bg-brand-navyLight text-white text-xs sm:text-sm font-black px-5 py-2.5 rounded-lg transition disabled:opacity-60"
          >
            {creating ? "Yayımlanıyor..." : "Haberi Şimdi Yayımla"}
          </button>
        </form>
      </section>

      {/* Son Haberler ve Sistem Hata Kayıtları */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-black text-brand-navy">
            Son Haberler (Son Dakika & Silme)
          </h2>
          <div className="divide-y divide-slate-100">
            {recentNews.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-brand-navy truncate">
                    {item.title}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {item.category?.name} • {item.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleBreaking(item.id, Boolean(item.isBreaking))
                    }
                    className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                      item.isBreaking
                        ? "bg-brand-red text-white"
                        : "bg-brand-surface text-brand-navy"
                    }`}
                  >
                    {item.isBreaking ? "Son Dakika ✓" : "Son Dakika Yap"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNews(item.id)}
                    className="p-1.5 rounded bg-red-50 hover:bg-red-100 text-brand-red"
                    aria-label="Haberi Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-black text-brand-navy flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Sistem & Hata Kayıtları</span>
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-lg bg-brand-surface border border-slate-200/70 text-xs space-y-0.5"
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span
                    className={
                      log.level === "ERROR"
                        ? "text-brand-red"
                        : log.level === "WARN"
                          ? "text-amber-700"
                          : "text-brand-navy"
                    }
                  >
                    [{log.level}] {log.module}
                  </span>
                  <span className="text-slate-400">
                    {new Date(log.createdAt).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-slate-700 leading-snug">{log.message}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
