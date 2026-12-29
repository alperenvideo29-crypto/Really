import OpenAI from "openai";
import { ImportanceLevel } from "@prisma/client";
import { z } from "zod";

export interface RawNewsInput {
  title: string;
  link: string;
  contentSnippet?: string;
  contentHtml?: string;
  sourceName: string;
  sourceTrustScore: number;
  categoryHint?: string | null;
  availableCategories: string[];
  customSystemPrompt?: string | null;
}

export interface EditedNewsOutput {
  title: string;
  summary: string;
  content: string;
  categoryName: string;
  importance: ImportanceLevel;
  isBreaking: boolean;
  seoTitle: string;
  seoDescription: string;
  reliabilityScore: number; // 0-100
  reliabilityNote: string;
  needsEditorReview: boolean;
}

const AiResponseSchema = z.object({
  title: z.string().min(8).max(180),
  summary: z.string().min(20).max(500),
  content: z.string().min(50),
  categoryName: z.string().min(2),
  importance: z.enum(["NORMAL", "FEATURED", "HEADLINE", "BREAKING"]),
  isBreaking: z.boolean(),
  seoTitle: z.string().min(10).max(120),
  seoDescription: z.string().min(20).max(200),
  reliabilityScore: z.number().min(0).max(100),
  reliabilityNote: z.string().min(5),
  needsEditorReview: z.boolean(),
});

function stripHtml(html?: string): string {
  if (!html) return "";
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function createSlugBase(title: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    ş: "s",
    ü: "u",
  };
  return title
    .toLowerCase()
    .replace(/[çğıİöşü]/g, (ch) => map[ch] || ch)
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 90);
}

export function generateNewsSlug(title: string, uniqueSuffix?: string): string {
  const base = createSlugBase(title) || "algundem-haber";
  const suffix =
    uniqueSuffix ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return `${base}-${suffix}`;
}

export async function editNewsWithAI(
  input: RawNewsInput
): Promise<EditedNewsOutput> {
  const cleanText =
    stripHtml(input.contentHtml) ||
    (input.contentSnippet || "").trim() ||
    input.title;

  const trimmedSourceText = cleanText.slice(0, 6000);
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const baseURL = process.env.AI_BASE_URL || "https://api.openai.com/v1";

  // API anahtarı henüz girilmemişse deterministik ve güvenli editör yedeği çalışır
  if (!apiKey || apiKey.startsWith("sk-...")) {
    const fallbackCategory =
      input.categoryHint && input.availableCategories.includes(input.categoryHint)
        ? input.categoryHint
        : input.availableCategories.includes("Gündem")
          ? "Gündem"
          : input.availableCategories[0] || "Gündem";

    const safeScore = Math.max(20, Math.min(80, input.sourceTrustScore));
    const summary =
      trimmedSourceText.length > 220
        ? `${trimmedSourceText.slice(0, 217).trim()}...`
        : trimmedSourceText;

    return {
      title: input.title.trim(),
      summary,
      content: `${summary}\n\nBu haber ${input.sourceName} kaynağından alınan bilgilere dayanarak AlGündem editör standartlarına göre derlenmiştir. Orijinal kaynak bağlantısı haber detayında yer almaktadır.`,
      categoryName: fallbackCategory,
      importance: ImportanceLevel.NORMAL,
      isBreaking: false,
      seoTitle: `${input.title.trim().slice(0, 58)} | AlGündem`,
      seoDescription: summary.slice(0, 158),
      reliabilityScore: safeScore,
      reliabilityNote:
        "AI_API_KEY henüz yapılandırılmadığı için temel kaynak doğrulaması uygulandı; editör onayı önerilir.",
      needsEditorReview: true,
    };
  }

  const client = new OpenAI({ apiKey, baseURL });

  const systemInstruction = `
${
  input.customSystemPrompt ||
  "Sen AlGündem dijital haber portalının kıdemli yapay zekâ haber editörüsün."
}

Kesin kurallar:
- Kaynak metni birebir kopyalama; tarafsız, net ve akıcı gazetecilik Türkçesiyle özgün bir haber metni üret.
- Kaynakta yer almayan iddiaları, rakamları veya kesin yargıları asla uydurma.
- Haberin önem derecesini belirle: NORMAL, FEATURED, HEADLINE veya BREAKING. Gerçek bir acil/kritik gelişme değilse BREAKING seçme.
- Kaynak zayıfsa, iddia doğrulanmaya muhtaçsa veya güvenilirlik skoru 85'in altındaysa needsEditorReview değerini true yap ve reliabilityNote içinde sebebini açıkla.
- categoryName değerini mutlaka şu listeden seç: ${input.availableCategories.join(", ")}.
- Yanıtı SADECE geçerli JSON olarak döndür.
`.trim();

  const userPrompt = `
Kaynak Adı: ${input.sourceName}
Kaynak Güven Puanı: ${input.sourceTrustScore}/100
Kaynak Bağlantısı: ${input.link}
Kategori İpucu: ${input.categoryHint || "Belirtilmedi"}
Ham Başlık: ${input.title}
Ham İçerik:
${trimmedSourceText}

İstenen JSON alanları:
{
  "title": "Profesyonel haber başlığı",
  "summary": "2-3 cümlelik haber özeti",
  "content": "Paragraflara ayrılmış özgün haber metni (düz metin veya temiz paragraflar)",
  "categoryName": "Seçilen kategori adı",
  "importance": "NORMAL | FEATURED | HEADLINE | BREAKING",
  "isBreaking": true/false,
  "seoTitle": "SEO uyumlu başlık",
  "seoDescription": "SEO meta açıklaması (en fazla 160 karakter)",
  "reliabilityScore": 0-100 arası sayı,
  "reliabilityNote": "Kaynak ve doğrulama değerlendirme notu",
  "needsEditorReview": true/false
}
`.trim();

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content: userPrompt },
    ],
  });

  const rawJson = completion.choices[0]?.message?.content || "{}";
  const parsed = AiResponseSchema.safeParse(JSON.parse(rawJson));

  if (!parsed.success) {
    throw new Error(`AI çıktı şeması doğrulanamadı: ${parsed.error.message}`);
  }

  const data = parsed.data;
  const validCategory = input.availableCategories.includes(data.categoryName)
    ? data.categoryName
    : input.categoryHint && input.availableCategories.includes(input.categoryHint)
      ? input.categoryHint
      : input.availableCategories.includes("Gündem")
        ? "Gündem"
        : input.availableCategories[0] || "Gündem";

  const finalScore = Math.round(
    Math.min(100, Math.max(0, (data.reliabilityScore + input.sourceTrustScore) / 2))
  );

  const shouldReview =
    data.needsEditorReview ||
    finalScore < 85 ||
    input.sourceTrustScore < 75;

  return {
    title: data.title,
    summary: data.summary,
    content: data.content,
    categoryName: validCategory,
    importance: data.importance as ImportanceLevel,
    isBreaking: data.importance === "BREAKING" ? data.isBreaking : false,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    reliabilityScore: finalScore,
    reliabilityNote: `${data.reliabilityNote} (Birleşik Güven Skoru: ${finalScore}/100)`,
    needsEditorReview: shouldReview,
  };
}
