const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const dbPath = process.env.VERCEL ? path.join('/tmp', 'music_share.db') : path.join(__dirname, 'music_share.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error("Database connection error:", err.message);
    else {
        console.log("Connected to music_share.db at", dbPath);
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS users (
                user_id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) NOT NULL UNIQUE,
                email VARCHAR(100) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                profile_image_url VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS music (
                music_id INTEGER PRIMARY KEY AUTOINCREMENT,
                title VARCHAR(200) NOT NULL,
                artist VARCHAR(100) NOT NULL,
                album_name VARCHAR(200),
                album_cover_url VARCHAR(255),
                release_date DATE,
                genre VARCHAR(50),
                external_link VARCHAR(255)
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS posts (
                post_id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                music_id INTEGER NOT NULL,
                title VARCHAR(100) NOT NULL,
                content TEXT NOT NULL,
                mood_tag VARCHAR(50),
                views INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )`, () => {
                seedData();
            });
        });
    }
});

function seedData() {
    db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (!err && row.count === 0) {
            db.serialize(() => {
                db.run(`INSERT INTO users (username, email, password_hash) VALUES ('kpop_fan', 'kpop@example.com', 'dummyhash')`);
                db.run(`INSERT INTO users (username, email, password_hash) VALUES ('indie_lover', 'indie@example.com', 'dummyhash')`, function(err) {
                    if (err) return;
                    db.run(`INSERT INTO music (title, artist, album_cover_url, genre) VALUES 
                        ('Supernova', 'aespa', 'https://upload.wikimedia.org/wikipedia/en/2/23/Aespa_-_Armageddon.png', 'K-Pop'),
                        ('Hype Boy', 'NewJeans', 'https://upload.wikimedia.org/wikipedia/en/e/eb/NewJeans_-_New-Jeans.png', 'K-Pop'),
                        ('사건의 지평선 (Event Horizon)', 'Younha', 'https://upload.wikimedia.org/wikipedia/en/5/5e/Younha_-_End_Theory.png', 'Ballad/Rock')`);
                    db.run(`INSERT INTO posts (user_id, music_id, title, content, mood_tag, views) VALUES 
                        (1, 1, '요즘 꽂힌 초신성 같은 노래!', '진짜 비트가 미쳤어요. 출근길에 들으면 우주로 날아가는 기분 🚀', '#출근길', 120),
                        (2, 2, '언제 들어도 산뜻한 곡', '여름이었다... 청량감 가득한 뉴진스 노래 추천합니다.', '#드라이브', 85),
                        (1, 3, '가사가 예술인 명곡', '모든 끝은 새로운 시작이라는 메시지가 너무 위로가 되네요.', '#위로가필요할때', 200)`);
                });
            });
        }
    });
}

// Auth API Mock
app.post('/api/login', (req, res) => {
    const { provider } = req.body; // 'google' or 'naver'
    const mockUsername = provider === 'naver' ? '네이버회원' : '구글회원';
    
    db.get('SELECT user_id, username FROM users WHERE username = ?', [mockUsername], (err, user) => {
        if (user) return res.json(user);
        
        db.run('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', 
            [mockUsername, `${provider}@test.com`, 'oauth'], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ user_id: this.lastID, username: mockUsername });
        });
    });
});

app.get('/api/posts', (req, res) => {
    const { user_id } = req.query;
    let query = `
        SELECT p.post_id, p.title as post_title, p.content, p.mood_tag, p.views, p.created_at,
               u.username, u.profile_image_url, u.user_id,
               m.title as music_title, m.artist, m.album_cover_url, m.genre, m.external_link as preview_url
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        JOIN music m ON p.music_id = m.music_id
    `;
    let params = [];
    if (user_id) {
        query += ` WHERE p.user_id = ? `;
        params.push(user_id);
    }
    query += ` ORDER BY p.created_at DESC`;
    
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/posts', (req, res) => {
    const { user_id, music_title, artist, post_title, content, mood_tag, album_cover_url, preview_url } = req.body;
    db.run('INSERT INTO music (title, artist, genre, album_cover_url, external_link) VALUES (?, ?, ?, ?, ?)', 
        [music_title, artist, 'User Added', album_cover_url || 'https://via.placeholder.com/150/333333/ffffff?text=Music', preview_url || null], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        const music_id = this.lastID;
        db.run('INSERT INTO posts (user_id, music_id, title, content, mood_tag) VALUES (?, ?, ?, ?, ?)', 
            [user_id || 1, music_id, post_title, content, mood_tag], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ success: true, post_id: this.lastID });
        });
    });
});

app.put('/api/posts/:id', (req, res) => {
    const { post_title, content, mood_tag } = req.body;
    db.run('UPDATE posts SET title = ?, content = ?, mood_tag = ? WHERE post_id = ?', 
        [post_title, content, mood_tag, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, changes: this.changes });
    });
});

app.delete('/api/posts/:id', (req, res) => {
    db.run('DELETE FROM posts WHERE post_id = ?', [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, changes: this.changes });
    });
});

if (require.main === module) {
    app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
}

module.exports = app;
