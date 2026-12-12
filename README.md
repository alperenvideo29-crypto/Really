# AlHaber — Tam Otomatik Haber Portalı (GitHub Pages Uyumlu)

Sözcü.com.tr tarzında yüksek tempolu, kurumsal lacivert (`#0A2E52`), haber kırmızısı (`#E30A17`) ve temiz beyaz (`#FFFFFF`) renk paletiyle tasarlanmış, **7/24 tam otomatik** çalışan haber portalı.

## Klasör Yapısı (Çoklu Dosya Mimarisi)
```
AlHaber/
├── index.html                  # Ana sayfa (GitHub Pages kök dizini)
├── haber-detay.html            # Haber okuma sayfası
├── css/
│   ├── style.css               # Kurumsal tasarım ve grid stilleri
│   └── responsive.css          # Mobil ve tablet uyumluluk
├── js/
│   ├── api.js                  # Canlı RSS + JSON veritabanı + Döviz/Hava durumu
│   └── main.js                 # 15'li numaralı manşet slider, ticker ve filtreler
├── images/
│   └── logo.png                # AlHaber kurumsal logosu
├── data/
│   └── news.json               # Otomatik güncellenen haber veritabanı
├── scripts/
│   └── auto_fetch.py           # GitHub Actions 7/24 RSS + OpenAI özgünleştirici bot
├── .github/workflows/
│   └── auto-news.yml           # Otomatik zamanlanmış güncelleme iş akışı
└── server/                     # Yerel çalıştırma için Node.js/Express alternatifi
    ├── server.js
    ├── bot.js
    └── package.json
```

## GitHub Pages Üzerinde 2 Dakikada Yayınlama
1. GitHub'da yeni bir repo oluşturun (örneğin `alhaber`) ve `AlHaber` klasörünün **içindeki** tüm dosyaları (`index.html` kök dizinde olacak şekilde) yükleyin.
2. Repo ayarlarından **Settings > Pages > Source** bölümünde **Deploy from a branch** seçip `main` dalını ve `/ (root)` klasörünü kaydedin.
3. (İsteğe bağlı) Yapay zeka ile haber özgünleştirmeyi aktifleştirmek için **Settings > Secrets and variables > Actions** bölümüne `OPENAI_API_KEY` ekleyin. Eklenmezse bile sistem yerleşik RSS motoruyla 7/24 otomatik çalışmaya devam eder.
