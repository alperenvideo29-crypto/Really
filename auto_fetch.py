#!/usr/bin/env python3
"""
AlHaber 7/24 Tam Otomatik RSS Toplayıcı & Yapay Zeka İçerik Özgünleştirici Bot
GitHub Actions tarafından düzenli aralıklarla çalıştırılır ve data/news.json dosyasını günceller.
OpenAI API anahtarı (OPENAI_API_KEY) tanımlıysa haberleri GPT-4o-mini ile özgünleştirir;
anahtar yoksa yerleşik Türkçe editör algoritmasıyla temizleyip yayınlar.
"""

import os
import re
import json
import hashlib
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "news.json")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "").strip()

RSS_SOURCES = [
    {"url": "https://www.trthaber.com/sondakika.rss", "category": "Son Dakika", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/gundem_articles.rss", "category": "Gündem", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/ekonomi_articles.rss", "category": "Ekonomi", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/spor_articles.rss", "category": "Spor", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/bilim_teknoloji_articles.rss", "category": "Teknoloji", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/dunya_articles.rss", "category": "Dünya", "source": "TRT Haber"},
    {"url": "https://www.trthaber.com/yasam_articles.rss", "category": "Yaşam", "source": "TRT Haber"},
]

FALLBACK_IMAGES = {
    "Gündem": "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1000&q=80",
    "Ekonomi": "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1000&q=80",
    "Spor": "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1000&q=80",
    "Teknoloji": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80",
    "Dünya": "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1000&q=80",
    "Yaşam": "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=80",
    "Son Dakika": "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1000&q=80",
}

def clean_html(raw_text):
    if not raw_text:
        return ""
    text = re.sub(r"<[^>]+>", " ", raw_text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def rewrite_with_openai(title, description, category):
    if not OPENAI_API_KEY:
        spot = description[:180] + ("..." if len(description) > 180 else "")
        is_breaking = category == "Son Dakika" or any(
            k in title.lower() for k in ["son dakika", "acil", "flaş", "kritik", "deprem", "karar"]
        )
        return title, spot, [description or title, "Gelişmeler AlHaber otomatik haber merkezi tarafından anlık olarak takip ediliyor."], is_breaking

    prompt = (
        f"Sen profesyonel bir Türk haber editörüsün. Aşağıdaki ham haberi telif haklarına uygun şekilde "
        f"özgünleştir. Sadece geçerli bir JSON döndür: "
        f'{{"title": "SEO uyumlu dikkat çekici başlık", "spot": "2 cümlelik çarpıcı özet", '
        f'"paragraphs": ["1. paragraf", "2. paragraf"], "isBreaking": true/false}}\n'
        f"Kategori: {category}\nHam Başlık: {title}\nHam Metin: {description}"
    )

    payload = json.dumps({
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.5,
        "response_format": {"type": "json_object"}
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {OPENAI_API_KEY}"
        }
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            parsed = json.loads(result["choices"][0]["message"]["content"])
            return (
                parsed.get("title", title),
                parsed.get("spot", description[:180]),
                parsed.get("paragraphs", [description]),
                bool(parsed.get("isBreaking", category == "Son Dakika"))
            )
    except Exception as e:
        print(f"OpenAI fallback kullanıldı: {e}")
        return title, description[:180], [description or title], (category == "Son Dakika")

def fetch_rss_feed(feed):
    articles = []
    tr_tz = timezone(timedelta(hours=3))
    now_tr = datetime.now(tr_tz)

    try:
        req = urllib.request.Request(feed["url"], headers={"User-Agent": "AlHaberBot/1.0"})
        with urllib.request.urlopen(req, timeout=12) as response:
            xml_bytes = response.read()
        root = ET.fromstring(xml_bytes)

        for item in root.findall(".//item")[:5]:
            raw_title = clean_html(item.findtext("title", ""))
            raw_desc = clean_html(item.findtext("description", ""))
            if not raw_title:
                continue

            img_url = ""
            enclosure = item.find("enclosure")
            if enclosure is not None and enclosure.attrib.get("url"):
                img_url = enclosure.attrib["url"]
            if not img_url:
                img_match = re.search(r'<img[^>]+src="([^"]+)"', item.findtext("description", ""))
                if img_match:
                    img_url = img_match.group(1)
            if not img_url:
                img_url = FALLBACK_IMAGES.get(feed["category"], FALLBACK_IMAGES["Gündem"])

            title, spot, paragraphs, is_breaking = rewrite_with_openai(raw_title, raw_desc, feed["category"])
            art_id = "ah-" + hashlib.md5(raw_title.encode("utf-8")).hexdigest()[:10]

            articles.append({
                "id": art_id,
                "title": title,
                "spot": spot or title,
                "content": paragraphs,
                "category": feed["category"],
                "isBreaking": is_breaking,
                "image": img_url,
                "source": feed["source"],
                "publishedAt": now_tr.isoformat(),
                "time": now_tr.strftime("%H:%M"),
                "views": 1500
            })
    except Exception as e:
        print(f"RSS hatası ({feed['url']}): {e}")

    return articles

def main():
    existing = []
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                existing = json.load(f)
        except Exception:
            existing = []

    fetched = []
    for src in RSS_SOURCES:
        fetched.extend(fetch_rss_feed(src))

    if fetched:
        seen = set()
        merged = []
        for item in fetched + existing:
            key = item.get("title", "").strip().lower()[:50]
            if key and key not in seen:
                seen.add(key)
                merged.append(item)
        merged = merged[:45]

        with open(DATA_FILE, "w", encoding="utf-8") as f:
            json.dump(merged, f, ensure_ascii=False, indent=2)
        print(f"Toplam {len(merged)} haber güncellendi.")
    else:
        print("Yeni RSS verisi alınamadı, mevcut veritabanı korundu.")

if __name__ == "__main__":
    main()
