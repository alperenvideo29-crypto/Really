import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const SettingsSchema = z.object({
  autoFetchEnabled: z.boolean().optional(),
  autoPublishEnabled: z.boolean().optional(),
  minAutoPublishTrust: z.number().min(50).max(100).optional(),
  aiSystemPrompt: z.string().min(10).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
  }

  const settings = await prisma.systemSetting.findUnique({
    where: { id: "default" },
  });

  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Sadece yöneticiler ayar değiştirebilir." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz ayar verisi." }, { status: 400 });
  }

  const updated = await prisma.systemSetting.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: {
      id: "default",
      autoFetchEnabled: parsed.data.autoFetchEnabled ?? true,
      autoPublishEnabled: parsed.data.autoPublishEnabled ?? false,
      minAutoPublishTrust: parsed.data.minAutoPublishTrust ?? 85,
      aiSystemPrompt:
        parsed.data.aiSystemPrompt ||
        "Sen AlGündem dijital haber portalının yapay zekâ haber editörüsün.",
    },
  });

  await prisma.systemLog.create({
    data: {
      level: "INFO",
      module: "SYSTEM",
      message: "Sistem otomasyon ayarları güncellendi.",
      userId: session.userId,
    },
  });

  return NextResponse.json({ settings: updated });
}
