"use client";

import React, { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import AdminDashboard from "@/components/AdminDashboard";

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [authenticatedUser, setAuthenticatedUser] = useState<{
    name: string;
    email: string;
    role: string;
  } | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [panelData, setPanelData] = useState<any>(null);

  const loadPanelData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticatedUser(null);
        setPanelData(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setAuthenticatedUser(data.user);
        setPanelData(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPanelData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Giriş başarısız.");
        return;
      }
      await loadPanelData();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm font-semibold text-slate-600">
        AlGündem Yönetim Paneli yükleniyor...
      </div>
    );
  }

  if (!authenticatedUser || !panelData) {
    return (
      <div className="max-w-md mx-auto my-8 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-brand-navy text-white p-6 text-center space-y-2 border-b-4 border-brand-red">
          <div className="w-14 h-14 mx-auto rounded-xl bg-white p-1.5 flex items-center justify-center">
            <img
              src="/logo-ag.png"
              alt="AlGündem Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-black flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-red-300" />
            <span>AlGündem Yönetim Girişi</span>
          </h1>
          <p className="text-xs text-slate-300">
            Yönetici veya editör hesabınızla oturum açın
          </p>
        </div>

        <form onSubmit={handleLogin} className="p-6 space-y-4">
          {loginError && (
            <div className="bg-red-50 border border-red-200 text-brand-red text-xs font-bold p-3 rounded-lg">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-brand-navy mb-1">
              E-posta Adresi
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@algundem.com"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-navy mb-1">
              Şifre
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-navy hover:bg-brand-navyLight text-white font-black text-sm py-2.5 rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? "Giriş Yapılıyor..." : "Güvenli Giriş Yap"}</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <AdminDashboard
      user={authenticatedUser}
      stats={panelData.stats}
      initialSettings={panelData.settings}
      categories={panelData.categories}
      pendingNews={panelData.pendingNews}
      recentNews={panelData.recentNews}
      recentLogs={panelData.recentLogs}
    />
  );
}
