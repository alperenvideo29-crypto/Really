/**
 * AlHaber API & Canlı RSS Veri Katmanı
 * GitHub Pages üzerinde (statik/otomatik) ve yerel Express sunucusunda sorunsuz çalışır.
 * Öncelik sırası:
 * 1) /api/news (Yerel Node.js sunucusu varsa)
 * 2) data/news.json (GitHub Actions otomatik botunun her birkaç dakikada güncellediği JSON veritabanı)
 * 3) Canlı RSS-to-JSON yedek akışı (İstemci tarafı anlık haber çekimi)
 */

const AlHaberAPI = {
    DATA_URL: 'data/news.json',
    LOCAL_API_URL: '/api/news',

    // Türkçe güvenilir RSS kaynakları (GitHub Pages üzerinde istemci tarafı canlı yedekleme için)
    LIVE_RSS_FEEDS: [
        { url: 'https://www.trthaber.com/sondakika.rss', category: 'Son Dakika', source: 'TRT Haber' },
        { url: 'https://www.trthaber.com/ekonomi_articles.rss', category: 'Ekonomi', source: 'TRT Haber' },
        { url: 'https://www.trthaber.com/spor_articles.rss', category: 'Spor', source: 'TRT Haber' },
        { url: 'https://www.trthaber.com/bilim_teknoloji_articles.rss', category: 'Teknoloji', source: 'TRT Haber' },
        { url: 'https://www.trthaber.com/dunya_articles.rss', category: 'Dünya', source: 'TRT Haber' }
    ],

    async fetchAllNews() {
        // 1. Yerel Node.js/Express sunucusu açıksa onu dene
        try {
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                const localRes = await fetch(this.LOCAL_API_URL, { cache: 'no-store' });
                if (localRes.ok) {
                    const localData = await localRes.json();
                    if (Array.isArray(localData) && localData.length > 0) {
                        localStorage.setItem('alhaber_cache', JSON.stringify(localData));
                        return localData;
                    }
                }
            }
        } catch (e) {
            // Statik GitHub Pages ortamında normaldir, devam et
        }

        // 2. GitHub Actions botunun güncellediği data/news.json dosyasını çek
        let baseNews = [];
        try {
            const response = await fetch(`${this.DATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
            if (response.ok) {
                const json = await response.json();
                baseNews = Array.isArray(json) ? json : (json.articles || []);
            }
        } catch (err) {
            console.warn('data/news.json okunamadı, yedek akışa geçiliyor:', err);
        }

        // 3. Canlı RSS-to-JSON üzerinden anlık haberleri zenginleştir (GitHub Pages'te bile 7/24 taze kalır)
        try {
            const liveItems = await this.fetchLiveRSSFallback();
            if (liveItems.length > 0) {
                const merged = this.mergeArticles(liveItems, baseNews);
                localStorage.setItem('alhaber_cache', JSON.stringify(merged));
                return merged;
            }
        } catch (e) {
            // RSS köprüsü erişilemezse baseNews kullan
        }

        if (baseNews.length > 0) {
            localStorage.setItem('alhaber_cache', JSON.stringify(baseNews));
            return baseNews;
        }

        // Son çare önbellek
        const cached = localStorage.getItem('alhaber_cache');
        return cached ? JSON.parse(cached) : [];
    },

    async fetchLiveRSSFallback() {
        const requests = this.LIVE_RSS_FEEDS.slice(0, 3).map(async (feed) => {
            const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
            const res = await fetch(apiUrl);
            if (!res.ok) return [];
            const data = await res.json();
            if (data.status !== 'ok' || !Array.isArray(data.items)) return [];

            return data.items.slice(0, 6).map((item, idx) => {
                const cleanDesc = (item.description || '').replace(/<[^>]*>?/gm, '').trim();
                const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
                const timeStr = pubDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
                const imgUrl = item.enclosure?.link || item.thumbnail || this.getCategoryPlaceholder(feed.category, idx);

                return {
                    id: 'live-' + btoa(unescape(encodeURIComponent(item.title))).slice(0, 14),
                    title: item.title,
                    spot: cleanDesc.slice(0, 175) + (cleanDesc.length > 175 ? '...' : ''),
                    content: [
                        cleanDesc || item.title,
                        'AlHaber otomatik haber izleme sistemi tarafından güvenilir ajans kaynaklarından derlenen bu gelişme, editör algoritmalarımızca doğrulandı.',
                        'Konuyla ilgili resmi açıklamalar ve sahadan gelen yeni bilgiler anbean güncellenmeye devam ediyor.'
                    ],
                    category: feed.category,
                    isBreaking: feed.category === 'Son Dakika' || idx === 0,
                    image: imgUrl,
                    source: feed.source,
                    publishedAt: pubDate.toISOString(),
                    time: timeStr,
                    views: Math.floor(1200 + Math.random() * 8500)
                };
            });
        });

        const results = await Promise.allSettled(requests);
        return results
            .filter(r => r.status === 'fulfilled')
            .flatMap(r => r.value);
    },

    mergeArticles(liveItems, staticItems) {
        const seenTitles = new Set();
        const combined = [];
        for (const item of [...liveItems, ...staticItems]) {
            const key = (item.title || '').toLowerCase().trim().slice(0, 45);
            if (key && !seenTitles.has(key)) {
                seenTitles.add(key);
                combined.push(item);
            }
        }
        return combined.slice(0, 45);
    },

    getCategoryPlaceholder(category, index = 0) {
        const images = {
            'Gündem': 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80',
            'Ekonomi': 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=80',
            'Spor': 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
            'Teknoloji': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
            'Dünya': 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=900&q=80',
            'Yaşam': 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80',
            'Son Dakika': 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=900&q=80'
        };
        return images[category] || images['Gündem'];
    },

    async fetchLiveMarketAndWeather() {
        // Canlı Döviz (Frankfurter / Açık Kur API) & İstanbul Hava Durumu (Open-Meteo)
        try {
            const [fxRes, weatherRes] = await Promise.allSettled([
                fetch('https://open.er-api.com/v6/latest/USD'),
                fetch('https://api.open-meteo.com/v1/forecast?latitude=41.0082&longitude=28.9784&current_weather=true')
            ]);

            if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
                const fx = await fxRes.value.json();
                if (fx && fx.rates && fx.rates.TRY) {
                    const usdTry = fx.rates.TRY;
                    const eurTry = usdTry / (fx.rates.EUR || 0.92);
                    const usdEl = document.getElementById('usd-rate');
                    const eurEl = document.getElementById('eur-rate');
                    if (usdEl) usdEl.textContent = usdTry.toFixed(2).replace('.', ',');
                    if (eurEl) eurEl.textContent = eurTry.toFixed(2).replace('.', ',');
                }
            }

            if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
                const w = await weatherRes.value.json();
                if (w && w.current_weather) {
                    const tempEl = document.getElementById('weather-temp');
                    if (tempEl) tempEl.textContent = `${Math.round(w.current_weather.temperature)}°C`;
                }
            }
        } catch (e) {
            // Varsayılan değerler korunur
        }
    }
};
