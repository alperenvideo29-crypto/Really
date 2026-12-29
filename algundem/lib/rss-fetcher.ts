import crypto from "crypto";
import Parser from "rss-parser";
import { NewsStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { editNewsWithAI, generateNewsSlug } from "@/lib/ai-editor";

const parser = new Parser({
  timeout: 15000,
  headers: {
    "User-Agent": "AlGundemBot/1.0 (+https://algundem.com)",
  },
});

export interface FetchSummary {
  processedSources: number;
  addedNews: number;
  publishedDirectly: number;
  sentToReview: number;
  skippedDuplicates: number;
  errors: number;
}

function createContentHash(title: string, link: string): string {
  const normalized = `${title.trim().toLowerCase()}|${link.trim().toLowerCase()}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function extractImageFromItem(item: any): {
  imageUrl: string | null;
  imageLicenseOk: boolean;
} {
  const enclosureUrl = item?.enclosure?.url;
  const enclosureType = item?.enclosure?.type || "";
  if (
    enclosureUrl &&
    typeof enclosureUrl === "string" &&
    enclosureUrl.startsWith("http") &&
    (!enclosureType || enclosureType.startsWith("image/"))
  ) {
    return { imageUrl: enclosureUrl, imageLicenseOk: true };
  }

  const mediaContentUrl = item?.["media:content"]?.$?.url;
  if (mediaContentUrl && typeof mediaContentUrl === "string") {
    return { imageUrl: mediaContentUrl, imageLicenseOk: true };
  }

  const mediaThumbUrl = item?.["media:thumbnail"]?.$?.url;
  if (mediaThumbUrl && typeof mediaThumbUrl === "string") {
    return { imageUrl: mediaThumbUrl, imageLicenseOk: true };
  }

  // Harici görsel izni doğrulanmadıysa telifsiz/güvenli varsayılan marka görseli kullanılır
  return { imageUrl: "/logo-ag.png", imageLicenseOk: false };
}

export async function runAutoNewsCycle(): Promise<FetchSummary> {
  const summary: FetchSummary = {
    processedSources: 0,
    addedNews: 0,
    publishedDirectly: 0,
    sentToReview: 0,
    skippedDuplicates: 0,
    errors: 0,
  };

  const settings = await prisma.systemSetting.findUnique({
    where: { id: "default" },
  });

  if (settings && !settings.autoFetchEnabled) {
    await prisma.systemLog.create({
      data: {
        level: "INFO",
        module: "RSS",
        message: "Otomatik haber toplama kapalı olduğu için döngü atlandı.",
      },
    });
    return summary;
  }

  const [sources, categories] = await Promise.all([
    prisma.rssSource.findMany({
      where: { isActive: true },
      include: { category: true },
    }),
    prisma.category.findMany({
      where: { isActive: true },
    }),
  ]);

  if (sources.length === 0 || categories.length === 0) {
    return summary;
  }

  const categoryMap = new Map(categories.map((c) => [c.name, c.id]));
  const availableCategoryNames = categories.map((c) => c.name);
  const autoPublishAllowed =
    Boolean(settings?.autoPublishEnabled) ||
    process.env.AUTO_PUBLISH_ENABLED === "true";
  const minTrustThreshold = settings?.minAutoPublishTrust ?? 85;

  for (const source of sources) {
    summary.processedSources += 1;

    try {
      const feed = await parser.parseURL(source.url);
      const feedItems = Array.isArray(feed.items) ? feed.items.slice(0, 15) : [];

      for (const item of feedItems) {
        const rawTitle = (item.title || "").trim();
        const rawLink = (item.link || "").trim();

        if (!rawTitle || !rawLink) continue;

        const hash = createContentHash(rawTitle, rawLink);

        // Mükerrer haber kontrolü (hash veya orijinal link)
        const existing = await prisma.newsItem.findFirst({
          where: {
            OR: [{ contentHash: hash }, { sourceUrl: rawLink }],
          },
          select: { id: true },
        });

        if (existing) {
          summary.skippedDuplicates += 1;
          continue;
        }

        const edited = await editNewsWithAI({
          title: rawTitle,
          link: rawLink,
          contentSnippet: item.contentSnippet || item.summary || "",
          contentHtml: item["content:encoded"] || item.content || "",
          sourceName: source.name,
          sourceTrustScore: source.trustScore,
          categoryHint: source.category?.name || null,
          availableCategories: availableCategoryNames,
          customSystemPrompt: settings?.aiSystemPrompt || null,
        });

        const targetCategoryId =
          categoryMap.get(edited.categoryName) ||
          source.categoryId ||
          categories[0].id;

        const canAutoPublish =
          autoPublishAllowed &&
          !edited.needsEditorReview &&
          edited.reliabilityScore >= minTrustThreshold;

        const status: NewsStatus = canAutoPublish
          ? NewsStatus.PUBLISHED
          : NewsStatus.PENDING_REVIEW;

        const imageInfo = extractImageFromItem(item);
        const now = new Date();

        await prisma.newsItem.create({
          data: {
            title: edited.title,
            slug: generateNewsSlug(edited.title),
            summary: edited.summary,
            content: edited.content,
            imageUrl: imageInfo.imageUrl,
            imageLicenseOk: imageInfo.imageLicenseOk,
            sourceName: source.name,
            sourceUrl: rawLink,
            contentHash: hash,
            status,
            importance: edited.importance,
            isBreaking: canAutoPublish ? edited.isBreaking : false,
            reliabilityNote: edited.reliabilityNote,
            seoTitle: edited.seoTitle,
            seoDescription: edited.seoDescription,
            publishedAt: canAutoPublish ? now : null,
            categoryId: targetCategoryId,
            rssSourceId: source.id,
          },
        });

        summary.addedNews += 1;
        if (canAutoPublish) {
          summary.publishedDirectly += 1;
        } else {
          summary.sentToReview += 1;
        }
      }

      await prisma.rssSource.update({
        where: { id: source.id },
        data: { lastFetched: new Date(), lastError: null },
      });
    } catch (err: any) {
      summary.errors += 1;
      const errMsg = err?.message || "Bilinmeyen RSS hatası";

      await prisma.rssSource.update({
        where: { id: source.id },
        data: { lastFetched: new Date(), lastError: errMsg },
      });

      await prisma.systemLog.create({
        data: {
          level: "ERROR",
          module: "RSS",
          message: `RSS kaynağı işlenemedi: ${source.name}`,
          details: errMsg,
        },
      });
    }
  }

  await prisma.systemLog.create({
    data: {
      level: summary.errors > 0 ? "WARN" : "INFO",
      module: "RSS",
      message: `Otomatik haber döngüsü tamamlandı: +${summary.addedNews} yeni haber (${summary.publishedDirectly} yayında, ${summary.sentToReview} onay bekliyor, ${summary.skippedDuplicates} mükerrer atlandı).`,
      details: JSON.stringify(summary),
    },
  });

  return summary;
}
