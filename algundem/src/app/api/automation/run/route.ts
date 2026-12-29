import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { runAutoNewsCycle } from "@/lib/rss-fetcher";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  try {
    const summary = await runAutoNewsCycle();
    return NextResponse.json({ ok: true, summary });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Otomatik haber döngüsü çalıştırılamadı." },
      { status: 500 }
    );
  }
}
