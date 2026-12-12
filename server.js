const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { runBotCycle } = require('./bot');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, '..', 'data', 'news.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.get('/api/news', (req, res) => {
    try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        res.json(JSON.parse(raw));
    } catch (err) {
        res.status(500).json({ error: 'Veritabanı okunamadı' });
    }
});

app.listen(PORT, () => {
    console.log(`AlHaber sunucusu http://localhost:${PORT} adresinde yayında!`);
    runBotCycle();
    setInterval(runBotCycle, 2 * 60 * 1000); // Her 2 dakikada bir otomatik güncelle
});
