const fs = require('fs');
const path = require('path');
const Parser = require('rss-parser');

const parser = new Parser();
const DB_PATH = path.join(__dirname, '..', 'data', 'news.json');

const FEEDS = [
    { url: 'https://www.trthaber.com/sondakika.rss', category: 'Son Dakika', source: 'TRT Haber' },
    { url: 'https://www.trthaber.com/ekonomi_articles.rss', category: 'Ekonomi', source: 'TRT Haber' },
    { url: 'https://www.trthaber.com/spor_articles.rss', category: 'Spor', source: 'TRT Haber' },
    { url: 'https://www.trthaber.com/bilim_teknoloji_articles.rss', category: 'Teknoloji', source: 'TRT Haber' }
];

async function runBotCycle() {
    console.log('[AlHaber Bot] RSS kaynakları taranıyor...');
    let existing = [];
    if (fs.existsSync(DB_PATH)) {
        existing = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    }

    const freshItems = [];
    for (const feed of FEEDS) {
        try {
            const parsed = await parser.parseURL(feed.url);
            for (const item of parsed.items.slice(0, 4)) {
                const cleanDesc = (item.contentSnippet || item.content || '').trim();
                freshItems.push({
                    id: 'node-' + Buffer.from(item.title).toString('base64').slice(0, 12),
                    title: item.title,
                    spot: cleanDesc.slice(0, 180) + (cleanDesc.length > 180 ? '...' : ''),
                    content: [cleanDesc || item.title],
                    category: feed.category,
                    isBreaking: feed.category === 'Son Dakika',
                    image: (item.enclosure && item.enclosure.url) || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80',
                    source: feed.source,
                    publishedAt: new Date().toISOString(),
                    time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
                    views: Math.floor(1000 + Math.random() * 5000)
                });
            }
        } catch (e) {
            console.error(`RSS hatası (${feed.url}):`, e.message);
        }
    }

    if (freshItems.length > 0) {
        const seen = new Set();
        const merged = [];
        for (const art of [...freshItems, ...existing]) {
            const key = art.title.toLowerCase().slice(0, 45);
            if (!seen.has(key)) {
                seen.add(key);
                merged.push(art);
            }
        }
        fs.writeFileSync(DB_PATH, JSON.stringify(merged.slice(0, 45), null, 2), 'utf-8');
        console.log(`[AlHaber Bot] ${merged.slice(0, 45).length} haber güncellendi.`);
    }
}

module.exports = { runBotCycle };
