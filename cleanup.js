const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('music_share.db');

db.all('SELECT p.post_id, m.music_id, m.title, m.artist FROM posts p JOIN music m ON p.music_id = m.music_id', async (err, rows) => {
    if (err) throw err;
    console.log(`Found ${rows.length} posts to analyze...`);

    for (let row of rows) {
        try {
            const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(row.artist + ' ' + row.title)}&entity=song&limit=1`);
            const data = await res.json();
            
            if (data.resultCount > 0) {
                const track = data.results[0];
                const cover = track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '500x500bb') : null;
                const preview = track.previewUrl;
                
                db.run('UPDATE music SET album_cover_url = ?, external_link = ? WHERE music_id = ?', [cover, preview, row.music_id], (err) => {
                    if(err) console.error(err);
                    console.log(`[UPDATED] ${row.title} - ${row.artist}`);
                });
            } else {
                db.run('DELETE FROM posts WHERE post_id = ?', [row.post_id], (err) => {
                    if(err) console.error(err);
                    console.log(`[DELETED] ${row.title} - ${row.artist} (Not found on iTunes)`);
                });
            }
        } catch(e) {
            console.error(`Error processing ${row.title}: ${e.message}`);
        }
    }
});
