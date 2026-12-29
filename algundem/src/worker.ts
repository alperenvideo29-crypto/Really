import cron from "node-cron";
import { runAutoNewsCycle } from "@/lib/rss-fetcher";
import { prisma } from "@/lib/prisma";

const scheduleExpr = process.env.RSS_CRON_SCHEDULE || "*/5 * * * *";

let isRunning = false;

async function safeExecuteCycle(trigger: string) {
  if (isRunning) {
    console.log(`[AlGündem Worker] Önceki döngü hâlâ sürüyor (${trigger}), atlandı.`);
    return;
  }

  isRunning = true;
  try {
    console.log(`[AlGündem Worker] Haber tarama döngüsü başladı (${trigger})...`);
    const result = await runAutoNewsCycle();
    console.log("[AlGündem Worker] Döngü tamamlandı:", result);
  } catch (error: any) {
    console.error("[AlGündem Worker] Kritik hata:", error);
    await prisma.systemLog.create({
      data: {
        level: "ERROR",
        module: "WORKER",
        message: "Zamanlanmış haber işçisinde beklenmeyen hata oluştu.",
        details: error?.message || String(error),
      },
    });
  } finally {
    isRunning = false;
  }
}

console.log(`AlGündem Otomatik Haber Worker başlatıldı. Zamanlama: ${scheduleExpr}`);

// İlk açılışta bir kez çalıştır
safeExecuteCycle("startup");

// Zamanlanmış görev
cron.schedule(scheduleExpr, () => {
  safeExecuteCycle("cron");
});
