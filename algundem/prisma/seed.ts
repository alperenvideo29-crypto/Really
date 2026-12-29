import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Son Dakika", slug: "son-dakika", order: 1 },
  { name: "Türkiye", slug: "turkiye", order: 2 },
  { name: "Dünya", slug: "dunya", order: 3 },
  { name: "Gündem", slug: "gundem", order: 4 },
  { name: "Siyaset", slug: "siyaset", order: 5 },
  { name: "Ekonomi", slug: "ekonomi", order: 6 },
  { name: "Spor", slug: "spor", order: 7 },
  { name: "Teknoloji", slug: "teknoloji", order: 8 },
  { name: "Sağlık", slug: "saglik", order: 9 },
  { name: "Eğitim", slug: "egitim", order: 10 },
  { name: "Yaşam", slug: "yasam", order: 11 },
  { name: "Kültür ve Sanat", slug: "kultur-ve-sanat", order: 12 },
  { name: "Video Haber", slug: "video-haber", order: 13 },
];

const DEFAULT_AI_PROMPT = `Sen AlGündem dijital haber portalının kıdemli yapay zekâ haber editörüsün.
Kuralların:
1. Kaynak metni birebir kopyalama; tarafsız, net, akıcı ve profesyonel Türkçeyle özgün bir haber metni hazırla.
2. Asla uydurma bilgi, doğrulanmamış iddia veya kaynakta olmayan detay ekleme.
3. Şüpheli, çelişkili veya yüksek riskli iddialarda güvenilirlik notunda editör onayına dikkat çek.
4. SEO başlığı ve açıklaması üret; uygun kategoriyi belirle.`;

async function main() {
  console.log("AlGündem başlangıç verileri oluşturuluyor...");

  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, order: cat.order, isActive: true },
      create: {
        name: cat.name,
        slug: cat.slug,
        order: cat.order,
        description: `${cat.name} kategorisine ait güncel haberler ve analizler - AlGündem`,
      },
    });
  }

  await prisma.systemSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      autoFetchEnabled: true,
      autoPublishEnabled: false,
      minAutoPublishTrust: 85,
      aiSystemPrompt: DEFAULT_AI_PROMPT,
    },
  });

  const adminEmail = process.env.ADMIN_EMAIL || "admin@algundem.com";
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || "ChangeMe!2026";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "AlGündem Genel Yayın Yönetmeni",
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  await prisma.systemLog.create({
    data: {
      level: "INFO",
      module: "SYSTEM",
      message: "AlGündem veritabanı ve 13 kategori başarıyla başlatıldı.",
    },
  });

  console.log("Tamamlandı! Yönetici e-postası:", adminEmail);
}

main()
  .catch((e) => {
    console.error("Seed hatası:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
