document.addEventListener('DOMContentLoaded', async () => {
    const chartContainer = document.getElementById('chartContainer');
    
    if (!chartContainer) return;

    try {
        // 한국 아이튠즈 스토어는 서비스 제한으로 4곡만 나옵니다. 
        // 따라서 아시아/글로벌 K-Pop TOP 100 차트(일본/미국 K-Pop 장르)를 가져오도록 수정합니다.
        const res = await fetch('https://itunes.apple.com/jp/rss/topsongs/limit=100/genre=51/json');
        const data = await res.json();
        const entries = data.feed.entry;

        if (!entries || entries.length === 0) {
            chartContainer.innerHTML = '<div class="loading-chart">현재 차트 정보를 불러올 수 없습니다.</div>';
            return;
        }

        let html = '';
        entries.forEach((item, index) => {
            const rank = index + 1;
            const title = item['im:name'].label;
            const artist = item['im:artist'].label;
            
            // Get highest resolution image available (usually index 2 is 170x170)
            const images = item['im:image'];
            const cover = images && images.length > 0 ? images[images.length - 1].label : 'https://via.placeholder.com/60/333333/ffffff?text=Music';
            
            // Get preview URL
            const links = item.link;
            let previewUrl = null;
            if (Array.isArray(links)) {
                const audioLink = links.find(l => l.attributes && l.attributes.type && l.attributes.type.includes('audio'));
                if (audioLink) previewUrl = audioLink.attributes.href;
            }

            let rankClass = 'chart-rank';
            if (rank === 1) rankClass += ' rank-1';
            else if (rank === 2) rankClass += ' rank-2';
            else if (rank === 3) rankClass += ' rank-3';

            const safeTitle = title.replace(/'/g, "\\'");
            const safeArtist = artist.replace(/'/g, "\\'");
            const highResCover = window.getHighResCover ? window.getHighResCover(cover) : cover;

            html += `
                <div class="chart-row">
                    <div class="${rankClass}">${rank}</div>
                    <img src="${cover}" class="chart-cover" alt="Cover">
                    <div class="chart-info" style="cursor: pointer;" onclick="window.showSongInfo('${safeTitle}', '${safeArtist}', '${highResCover}')">
                        <h4>${title}</h4>
                        <p>${artist}</p>
                    </div>
                    <div class="btn-play-chart" onclick="window.playMusic('${safeTitle}', '${safeArtist}', '${highResCover}', '${previewUrl}')">
                        <i class="fa-solid fa-play"></i>
                    </div>
                </div>
            `;
        });

        chartContainer.innerHTML = html;

    } catch (err) {
        console.error("차트 로딩 오류:", err);
        chartContainer.innerHTML = '<div class="loading-chart">차트 서버 통신 중 오류가 발생했습니다.</div>';
    }
});
