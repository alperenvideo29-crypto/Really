import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://algundem.com";
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "AlGündem";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Son Dakika, Gündem ve Güncel Haberler`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "AlGündem dijital haber portalı: son dakika gelişmeleri, Türkiye ve dünya gündemi, ekonomi, teknoloji, spor ve video haberler.",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Dijital Haber Portalı`,
    description:
      "Güncel haberler, canlı son dakika akışı ve özel video içerikler AlGündem'de.",
    images: [{ url: "/logo-ag.png", width: 512, height: 512, alt: "AlGündem Logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Dijital Haber Portalı`,
    description:
      "Son dakika gelişmeleri ve güncel haber akışı AlGündem'de.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A2540",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let categories: { id: string; name: string; slug: string }[] = [];

  try {
    categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      select: { id: true, name: true, slug: true },
    });
  } catch {
    categories = [
      { id: "1", name: "Son Dakika", slug: "son-dakika" },
      { id: "2", name: "Türkiye", slug: "turkiye" },
      { id: "3", name: "Dünya", slug: "dunya" },
      { id: "4", name: "Gündem", slug: "gundem" },
      { id: "5", name: "Ekonomi", slug: "ekonomi" },
      { id: "6", name: "Spor", slug: "spor" },
      { id: "7", name: "Teknoloji", slug: "teknoloji" },
      { id: "8", name: "Video Haber", slug: "video-haber" },
    ];
  }

  return (
    <html lang="tr" className={inter.variable}>
      <body className="font-sans bg-white text-brand-navy min-h-screen flex flex-col">
        <Header categories={categories} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-10">
          {children}
        </main>
        <Footer categories={categories} />
      </body>
    </html>
  );
}
