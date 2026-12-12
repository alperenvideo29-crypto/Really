/**
 * AlHaber - Ön Yüz Kontrolcüsü (Slider, Son Dakika Bandı, Kategori Filtreleme & Detay Sayfası)
 */

let allArticles = [];
let sliderArticles = [];
let currentSlideIndex = 0;
let sliderTimer = null;
let activeCategory = 'Tümü';

document.addEventListener('DOMContentLoaded', async () => {
    updateDateHeader();
    AlHaberAPI.fetchLiveMarketAndWeather();

    allArticles = await AlHaberAPI.fetchAllNews();
    updateLastUpdatedStamp();

    // Hangi sayfadayız? (Ana sayfa mı Haber Detay mı?)
    const isDetailPage = window.location.pathname.includes('haber-detay.html');

    renderBreakingTicker(allArticles);

    if (isDetailPage) {
        initDetailPage(allArticles);
    } else {
        initHomePage(allArticles);
    }

    // Her 90 saniyede bir sayfayı yenilemeden arka plandan taze haber kontrolü yap
    setInterval(async () => {
        const fresh = await AlHaberAPI.fetchAllNews();
        if (fresh && fresh.length > 0) {
            allArticles = fresh;
            renderBreakingTicker(allArticles);
            if (!isDetailPage) {
                renderFilteredGrid();
            }
            updateLastUpdatedStamp();
        }
    }, 90000);
});

function updateDateHeader() {
    const dateEl = document.getElementById('current-date');
    if (!dateEl) return;
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        weekday: 'long'
    });
}

function updateLastUpdatedStamp() {
    const el = document.getElementById('last-updated-text');
    if (!el) return;
    const now = new Date();
    el.textContent = 'Son Güncelleme: ' + now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function renderBreakingTicker(articles) {
    const track = document.getElementById('breaking-ticker-list');
    if (!track) return;

    const breaking = articles.filter(a => a.isBreaking || a.category === 'Son Dakika').slice(0, 10);
    const list = breaking.length > 0 ? breaking : articles.slice(0, 8);

    const html = list.map(item => `
        <a href="haber-detay.html?id=${encodeURIComponent(item.id)}" class="ticker-item">
            <span class="ticker-time">${item.time || 'CANLI'}</span>
            <span>${escapeHtml(item.title)}</span>
        </a>
    `).join('');

    // Kesintisiz kayan yazı döngüsü için içeriği iki kez ekle
    track.innerHTML = html + html;
}

/* ==========================================================================
   ANA SAYFA FONKSİYONLARI
   ========================================================================== */
function initHomePage(articles) {
    // URL parametresinde kategori varsa (?cat=Ekonomi)
    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('cat');

    setupSlider(articles.slice(0, 15));
    renderSideHeadlines(articles.slice(15, 18).length >= 3 ? articles.slice(15, 18) : articles.slice(1, 4));
    renderHotStrip(articles.slice(3, 7));

    if (urlCat) {
        selectCategory(urlCat);
    } else {
        renderFilteredGrid();
    }

    bindNavigationEvents();
}

function setupSlider(items) {
    sliderArticles = items;
    const numbersContainer = document.getElementById('slider-numbers');
    if (!numbersContainer || sliderArticles.length === 0) return;

    numbersContainer.innerHTML = sliderArticles.map((_, idx) => `
        <button class="slider-num-btn ${idx === 0 ? 'active' : ''}" data-index="${idx}">${idx + 1}</button>
    `).join('');

    numbersContainer.querySelectorAll('.slider-num-btn').forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            goToSlide(parseInt(btn.dataset.index, 10));
        });
        btn.addEventListener('click', () => {
            goToSlide(parseInt(btn.dataset.index, 10));
        });
    });

    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');
    if (prevBtn) prevBtn.addEventListener('click', () => goToSlide((currentSlideIndex - 1 + sliderArticles.length) % sliderArticles.length));
    if (nextBtn) nextBtn.addEventListener('click', () => goToSlide((currentSlideIndex + 1) % sliderArticles.length));

    goToSlide(0);
    startSliderAutoplay();
}

function goToSlide(index) {
    if (!sliderArticles[index]) return;
    currentSlideIndex = index;
    const article = sliderArticles[index];
    const viewport = document.getElementById('main-slider-viewport');
    if (!viewport) return;

    viewport.innerHTML = `
        <a href="haber-detay.html?id=${encodeURIComponent(article.id)}" class="slide-card">
            <img src="${article.image}" alt="${escapeHtml(article.title)}" class="slide-img" onerror="this.src='https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80'">
            <div class="slide-overlay">
                <div class="slide-badges">
                    ${article.isBreaking ? '<span class="badge-red">SON DAKİKA</span>' : ''}
                    <span class="badge-navy">${escapeHtml(article.category)}</span>
                </div>
                <h1 class="slide-title">${escapeHtml(article.title)}</h1>
                <p class="slide-spot">${escapeHtml(article.spot)}</p>
            </div>
        </a>
    `;

    document.querySelectorAll('.slider-num-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === index);
    });
}

function startSliderAutoplay() {
    if (sliderTimer) clearInterval(sliderTimer);
    sliderTimer = setInterval(() => {
        if (sliderArticles.length > 0) {
            goToSlide((currentSlideIndex + 1) % sliderArticles.length);
        }
    }, 5000);
}

function renderSideHeadlines(items) {
    const container = document.getElementById('side-headlines');
    if (!container) return;

    container.innerHTML = items.map(item => `
        <a href="haber-detay.html?id=${encodeURIComponent(item.id)}" class="side-card">
            <img src="${item.image}" alt="${escapeHtml(item.title)}" class="side-card-img" onerror="this.src='https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=600&q=80'">
            <div class="side-card-body">
                <span class="side-card-cat">${escapeHtml(item.category)}</span>
                <h3 class="side-card-title">${escapeHtml(item.title)}</h3>
                <span class="side-card-time">🕒 ${item.time || 'Az önce'}</span>
            </div>
        </a>
    `).join('');
}

function renderHotStrip(items) {
    const grid = document.getElementById('hot-strip-grid');
    if (!grid) return;
    grid.innerHTML = items.map(createNewsCardHTML).join('');
}

function renderFilteredGrid(searchQuery = '') {
    const grid = document.getElementById('main-news-grid');
    if (!grid) return;

    let filtered = allArticles;

    if (activeCategory !== 'Tümü') {
        if (activeCategory === 'Son Dakika') {
            filtered = filtered.filter(a => a.isBreaking || a.category === 'Son Dakika');
        } else {
            filtered = filtered.filter(a => (a.category || '').toLowerCase() === activeCategory.toLowerCase());
        }
    }

    if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(a =>
            (a.title || '').toLowerCase().includes(q) ||
            (a.spot || '').toLowerCase().includes(q)
        );
    }

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1/-1; padding: 24px; background: #fff; border-radius: 6px;">Bu kriterlere uygun haber bulunamadı.</p>`;
        return;
    }

    grid.innerHTML = filtered.map(createNewsCardHTML).join('');
}

function createNewsCardHTML(item) {
    return `
        <a href="haber-detay.html?id=${encodeURIComponent(item.id)}" class="news-card">
            <div class="news-card-img-wrap">
                <img src="${item.image}" alt="${escapeHtml(item.title)}" class="news-card-img" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80'">
                <span class="card-cat-tag ${item.isBreaking ? 'breaking' : ''}">
                    ${item.isBreaking ? 'SON DAKİKA' : escapeHtml(item.category)}
                </span>
            </div>
            <div class="news-card-body">
                <div>
                    <h3 class="news-card-title">${escapeHtml(item.title)}</h3>
                    <p class="news-card-spot">${escapeHtml(item.spot)}</p>
                </div>
                <div class="news-card-footer">
                    <span>${escapeHtml(item.source || 'AlHaber')}</span>
                    <span>${item.time || 'Güncel'}</span>
                </div>
            </div>
        </a>
    `;
}

function selectCategory(category) {
    activeCategory = category;

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.category === category);
    });

    document.querySelectorAll('.pill').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.category === category);
    });

    const banner = document.getElementById('active-filter-banner');
    const bannerTitle = document.getElementById('active-filter-title');
    const feedTitle = document.getElementById('feed-section-title');
    const heroSection = document.getElementById('hero-section');
    const hotStripSection = document.getElementById('hot-strip-section');

    if (category === 'Tümü') {
        if (banner) banner.classList.add('hidden');
        if (heroSection) heroSection.classList.remove('hidden');
        if (hotStripSection) hotStripSection.classList.remove('hidden');
        if (feedTitle) feedTitle.innerHTML = `<span class="title-accent navy"></span> GÜNDEM AKIŞI`;
    } else {
        if (banner) banner.classList.remove('hidden');
        if (bannerTitle) bannerTitle.textContent = `${category.toUpperCase()} HABERLERİ`;
        if (heroSection) heroSection.classList.add('hidden');
        if (hotStripSection) hotStripSection.classList.add('hidden');
        if (feedTitle) feedTitle.innerHTML = `<span class="title-accent red"></span> ${category.toUpperCase()} AKIŞI`;
    }

    renderFilteredGrid();
}

function bindNavigationEvents() {
    document.querySelectorAll('[data-category]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            selectCategory(el.dataset.category);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    const clearBtn = document.getElementById('clear-filter-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => selectCategory('Tümü'));
    }

    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            renderFilteredGrid(e.target.value);
        });
    }
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => renderFilteredGrid(searchInput.value));
    }

    const refreshBtn = document.getElementById('manual-refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            refreshBtn.textContent = '↻ Yenileniyor...';
            allArticles = await AlHaberAPI.fetchAllNews();
            setupSlider(allArticles.slice(0, 15));
            renderSideHeadlines(allArticles.slice(15, 18).length >= 3 ? allArticles.slice(15, 18) : allArticles.slice(1, 4));
            renderHotStrip(allArticles.slice(3, 7));
            renderFilteredGrid(searchInput ? searchInput.value : '');
            updateLastUpdatedStamp();
            refreshBtn.textContent = '↻ Yenile';
        });
    }
}

/* ==========================================================================
   HABER DETAY SAYFASI FONKSİYONLARI
   ========================================================================== */
function initDetailPage(articles) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const article = articles.find(a => String(a.id) === String(id)) || articles[0];

    if (!article) return;

    document.title = `${article.title} - AlHaber`;
    document.getElementById('detail-category-crumb').textContent = article.category;
    document.getElementById('detail-category').textContent = article.category;
    document.getElementById('detail-title').textContent = article.title;
    document.getElementById('detail-spot').textContent = article.spot;
    document.getElementById('detail-source').textContent = article.source || 'AlHaber Merkezi';
    document.getElementById('detail-time').textContent = article.time || 'Bugün';

    const imgEl = document.getElementById('detail-image');
    imgEl.src = article.image;
    imgEl.alt = article.title;

    if (article.isBreaking) {
        document.getElementById('detail-breaking-badge').classList.remove('hidden');
    }

    const bodyEl = document.getElementById('detail-content');
    const paragraphs = Array.isArray(article.content) ? article.content : [article.content || article.spot];
    bodyEl.innerHTML = paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');

    // Sağ yan menü: Son Dakika Akışı
    const breakingList = document.getElementById('sidebar-breaking-list');
    if (breakingList) {
        breakingList.innerHTML = articles.slice(0, 6).map(item => `
            <li class="timeline-item">
                <span class="timeline-time">${item.time || 'YENİ'}</span>
                <a href="haber-detay.html?id=${encodeURIComponent(item.id)}" class="timeline-link">${escapeHtml(item.title)}</a>
            </li>
        `).join('');
    }

    // Sağ yan menü: En Çok Okunanlar
    const mostReadList = document.getElementById('sidebar-most-read');
    if (mostReadList) {
        const sorted = [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
        mostReadList.innerHTML = sorted.map(item => `
            <li class="most-read-item">
                <a href="haber-detay.html?id=${encodeURIComponent(item.id)}" class="most-read-link">${escapeHtml(item.title)}</a>
            </li>
        `).join('');
    }

    const copyBtn = document.getElementById('copy-link-btn');
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(window.location.href);
            copyBtn.textContent = '✓ Kopyalandı!';
            setTimeout(() => copyBtn.textContent = '🔗 Bağlantıyı Kopyala', 2000);
        });
    }
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
