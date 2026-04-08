const isLocal = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE = isLocal ? 'http://localhost:3000' : '';
let currentUser = JSON.parse(localStorage.getItem('kUser')) || null;

// 앨범 커버를 고해상도로 변환해주는 유틸리티
const getHighResCover = (url, size = '500x500') => {
    if (!url) return url;
    // iTunes URL 패턴(예: 100x100bb)을 찾아 원하는 사이즈로 치환
    return url.replace(/\d+x\d+bb/, size + 'bb');
};
window.getHighResCover = getHighResCover;

document.addEventListener('DOMContentLoaded', () => {
    const postsContainer = document.getElementById('postsContainer');
    const modal = document.getElementById('postModal');
    const openBtn = document.getElementById('openModalBtn');
    const closeBtn = document.getElementById('closeModalBtn');
    const form = document.getElementById('newPostForm');
    const authModal = document.getElementById('authModal');
    
    updateNav();

    if (document.getElementById('openAuthModalBtn')) {
        document.getElementById('openAuthModalBtn').onclick = () => authModal.classList.add('active');
        document.getElementById('openAuthModalBtn2').onclick = () => authModal.classList.add('active');
    }
    document.getElementById('closeAuthBtn').onclick = () => authModal.classList.remove('active');

    const fetchPosts = async () => {
        if (!postsContainer) return;
        try {
            const res = await fetch(`${API_BASE}/api/posts`);
            if (res.ok) {
                const posts = await res.json();
                renderPosts(posts);
            } else {
                postsContainer.innerHTML = '<p class="text-center">게시물을 불러오는데 실패했습니다.</p>';
            }
        } catch (error) {
            console.error(error);
            postsContainer.innerHTML = '<p class="text-center">서버 연결 오류가 발생했습니다.</p>';
        }
    };

    const renderPosts = (posts) => {
        if (!postsContainer) return;
        if (posts.length === 0) {
            postsContainer.innerHTML = '<p class="text-center w-100">아직 등록된 음악 추천이 없습니다.<br>첫 번째 추천글을 남겨보세요!</p>';
            return;
        }

        postsContainer.innerHTML = posts.map(post => `
            <div class="post-card">
                <div class="post-user">
                    <div class="avatar">${(post.username || 'U').charAt(0).toUpperCase()}</div>
                    <div class="user-info">
                        <h4>${post.username || '익명'}</h4>
                        <span>${new Date(post.created_at).toLocaleDateString('ko-KR')}</span>
                    </div>
                </div>
                
                <div class="music-info clickable-info" onclick="window.showSongInfo('${(post.music_title || '').replace(/'/g, "\\'")}', '${(post.artist || '').replace(/'/g, "\\'")}', '${post.album_cover_url}')">
                    <img src="${post.album_cover_url || 'https://via.placeholder.com/60/333333/ffffff?text=Music'}" class="album-cover" alt="Album Cover">
                    <div class="music-details">
                        <h5>${post.music_title}</h5>
                        <p>${post.artist}</p>
                    </div>
                    <div class="music-overlay-play" onclick="event.stopPropagation(); window.playMusic('${(post.music_title || '').replace(/'/g, "\\'")}', '${(post.artist || '').replace(/'/g, "\\'")}', '${post.album_cover_url}', '${post.preview_url}')">
                        <i class="fa-solid fa-play"></i>
                    </div>
                </div>

                <div class="post-content">
                    <h4>${post.post_title}</h4>
                    <p>${post.content}</p>
                </div>

                <div class="post-meta">
                    <div class="post-tag">${post.mood_tag || ''}</div>
                    <div class="post-actions">
                        <span><i class="fa-regular fa-heart"></i> ${post.views || 0}</span>
                        <span><i class="fa-regular fa-comment"></i> 0</span>
                    </div>
                </div>
            </div>
        `).join('');
    };

    if (openBtn) {
        openBtn.addEventListener('click', () => {
            if (!currentUser) {
                authModal.classList.add('active');
                return;
            }
            modal.classList.add('active');
        });
    }
    
    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.remove('active'));

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
        if (!currentUser) return;
        
        const rawTitle = document.getElementById('musicTitle').value;
        const rawArtist = document.getElementById('artistName').value;
        const postTitle = document.getElementById('postTitle').value;
        const content = document.getElementById('postContent').value;
        const moodTag = document.getElementById('moodTag').value;

        // 아이튠즈 API로 곡 검증 및 정보 수집
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn.innerText;
        submitBtn.innerText = '음원 확인 중...';
        submitBtn.disabled = true;

        let resolvedTitle = rawTitle;
        let resolvedArtist = rawArtist;
        let albumCoverUrl = null;
        let previewUrl = null;

        try {
            // 검색 한도를 5개로 늘려 더 정확한 매칭을 시도합니다.
            const searchRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(rawArtist + ' ' + rawTitle)}&entity=song&limit=5`);
            const searchData = await searchRes.json();

            if (searchData.resultCount === 0) {
                alert("입력하신 노래를 찾을 수 없습니다. (가수 이름과 제목을 정확히 입력해주세요!)");
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
                return; // 등록 차단
            }

            // 가장 적절한 트랙 찾기 (가수 이름 매칭 우선)
            let track = searchData.results[0]; // 기본값
            const inputArtistLower = rawArtist.toLowerCase().replace(/\s/g, '');
            
            for (const t of searchData.results) {
                const resultArtistLower = t.artistName.toLowerCase().replace(/\s/g, '');
                // 입력한 가수 이름이 결과에 포함되어 있거나, 결과의 가수 이름이 입력값과 유사한 경우 (한/영 대응 등)
                if (resultArtistLower.includes(inputArtistLower) || inputArtistLower.includes(resultArtistLower)) {
                    track = t;
                    break;
                }
            }

            resolvedTitle = track.trackName;
            resolvedArtist = track.artistName;
            albumCoverUrl = getHighResCover(track.artworkUrl100 || track.artworkUrl60); // 고화질 커버 변환
            previewUrl = track.previewUrl;
        } catch (err) {
            console.error("음원 검증 오류:", err);
            alert("노래 검색 서버에 문제가 발생했습니다. (잠시 후 다시 시도해주세요)");
            submitBtn.innerText = originalBtnText;
            submitBtn.disabled = false;
            return;
        }

        const newPost = {
            user_id: currentUser.user_id,
            music_title: resolvedTitle,
            artist: resolvedArtist,
            post_title: postTitle,
            content: content,
            mood_tag: moodTag,
            album_cover_url: albumCoverUrl,
            preview_url: previewUrl
        };

        try {
            const res = await fetch(`${API_BASE}/api/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPost)
            });
            if (res.ok) {
                modal.classList.remove('active');
                form.reset();
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
                fetchPosts(); 
            } else {
                alert("게시물 등록에 실패했습니다.");
                submitBtn.innerText = originalBtnText;
                submitBtn.disabled = false;
            }
        } catch (error) {
            alert("서버 통신 중 오류가 발생했습니다.");
            submitBtn.innerText = originalBtnText;
            submitBtn.disabled = false;
        }
    });
    }

    if (postsContainer) fetchPosts();

    // Player Event Listeners
    const audio = document.getElementById('audioElement');
    const playPauseBtn = document.getElementById('playPauseBtn');
    const closePlayerBtn = document.getElementById('closePlayerBtn');
    const progressBar = document.getElementById('progressBar');
    const progressContainer = document.getElementById('progressContainer');

    if (playPauseBtn && audio) {
        playPauseBtn.addEventListener('click', () => {
            if (audio.paused) {
                audio.play();
                playPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            } else {
                audio.pause();
                playPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            }
        });

        closePlayerBtn.addEventListener('click', () => {
            audio.pause();
            document.getElementById('stickyPlayer').classList.add('hidden');
        });

        audio.addEventListener('timeupdate', () => {
            const percent = (audio.currentTime / audio.duration) * 100 || 0;
            progressBar.style.width = percent + '%';
        });

        progressContainer.addEventListener('click', (e) => {
            const rect = progressContainer.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const percent = Math.max(0, Math.min(1, clickX / rect.width));
            if (!isNaN(audio.duration)) {
                audio.currentTime = percent * audio.duration;
            }
        });
    }
});

window.handleSocialLogin = async (provider) => {
    // 사용자가 요청한 실제 로그인 사이트 주소 연결
    let authUrl = '';
    if (provider === 'google') {
        authUrl = 'https://accounts.google.com/login?hl=ko';
    } else if (provider === 'naver') {
        authUrl = 'https://nid.naver.com/nidlogin.login';
    }

    // 실제 로그인 페이지를 팝업으로 띄워주기
    let popup;
    if (authUrl) {
        popup = window.open(authUrl, '_blank', 'width=500,height=600,top=100,left=100');
    }

    // 자동으로 로그인되지 않도록 팝업 창이 닫힐 때까지 계속 상태를 체크합니다.
    const checkPopup = setInterval(async () => {
        // 팝업을 수동으로 닫았을 때만 동작
        if (popup && popup.closed) {
            clearInterval(checkPopup);
            
            // 브라우저 보안 정책(CORS)으로 인해 실제 구글/네이버 창에 아이디/비밀번호를 입력했는지
            // 직접 확인할 수 없으므로, 방금 로그인한 이메일을 입력해야만 통과하도록 수정합니다.
            const userEmail = prompt(`로그인 확인을 위해 방금 사용한 ${provider === 'google' ? '구글' : '네이버'} 아이디(이메일)를 입력해주세요.\n(아이디를 입력하지 않으면 로그인이 취소됩니다.)`);
            
            if (userEmail && userEmail.trim() !== '') {
                try {
                    const res = await fetch(`${API_BASE}/api/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        // 입력받은 이메일 기반으로 가짜 유저 생성
                        body: JSON.stringify({ provider: userEmail.split('@')[0] || provider }) 
                    });
                    const data = await res.json();
                    
                    // 화면에 표시하기 위해 약간의 데이터 수정
                    data.username = userEmail.split('@')[0];
                    
                    localStorage.setItem('kUser', JSON.stringify(data));
                    currentUser = data;
                    document.getElementById('authModal').classList.remove('active');
                    updateNav();
                    alert(`${data.username}님, 환영합니다!`);
                } catch (e) {
                    alert("로그인 처리 중 오류가 발생했습니다.");
                }
            } else {
                alert("아이디가 입력되지 않아 로그인이 취소되었습니다.");
            }
        }
    }, 500);
};

window.logout = () => {
    localStorage.removeItem('kUser');
    currentUser = null;
    updateNav();
};

function updateNav() {
    const nav = document.getElementById('navLinks');
    if (currentUser) {
        nav.innerHTML = `
            <a href="index.html">둘러보기</a>
            <a href="chart.html">TOP 100 차트</a>
            <a href="mypage.html">마이페이지</a>
            <a href="#" onclick="logout()" class="btn-login">로그아웃</a>
            <span style="color:var(--text-muted); margin-left:10px;">${currentUser.username}님</span>
        `;
    } else {
        nav.innerHTML = `
            <a href="index.html">둘러보기</a>
            <a href="chart.html">TOP 100 차트</a>
            <a href="#" class="btn-login" id="openAuthModalBtn">로그인</a>
            <a href="#" class="btn-signup" id="openAuthModalBtn2">회원가입</a>
        `;
        if (document.getElementById('openAuthModalBtn')) {
            document.getElementById('openAuthModalBtn').onclick = () => document.getElementById('authModal').classList.add('active');
            document.getElementById('openAuthModalBtn2').onclick = () => document.getElementById('authModal').classList.add('active');
        }
    }
}

window.playMusic = (title, artist, cover, previewUrl) => {
    const player = document.getElementById('stickyPlayer');
    const audio = document.getElementById('audioElement');
    
    document.getElementById('playerTitle').innerText = title || 'Unknown Title';
    document.getElementById('playerArtist').innerText = artist || 'Unknown Artist';
    document.getElementById('playerCover').src = cover !== 'null' && cover && cover !== 'undefined' ? cover : 'https://via.placeholder.com/50/333333/ffffff?text=Music';
    
    if (previewUrl && previewUrl !== 'null' && previewUrl !== 'undefined') {
        audio.src = previewUrl;
    } else {
        audio.src = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
    }

    player.classList.remove('hidden');
    
    audio.play().catch(e => console.log('Autoplay blocked:', e));
    document.getElementById('playPauseBtn').innerHTML = '<i class="fa-solid fa-pause"></i>';
};

window.showSongInfo = async (title, artist, savedCover) => {
    const modal = document.getElementById('songInfoModal');
    const loading = document.getElementById('songInfoLoading');
    const content = document.getElementById('songInfoContent');
    
    if(!modal) return;
    
    // UI Reset - 이전 데이터가 남아있지 않도록 즉시 비웁니다.
    document.getElementById('infoTitle').innerText = title || 'Loading...';
    document.getElementById('infoArtist').innerText = artist || 'Loading...';
    document.getElementById('infoAlbum').innerText = '-';
    document.getElementById('infoDate').innerText = '-';
    document.getElementById('infoGenre').innerText = '-';
    
    modal.classList.add('active');
    
    // 이미 저장된 커버가 있다면 즉시 표시하여 버벅임을 방지합니다.
    if (savedCover && savedCover !== 'null' && savedCover !== 'undefined') {
        document.getElementById('infoCover').src = savedCover;
        loading.style.display = 'none';
        content.classList.remove('hidden');
    } else {
        document.getElementById('infoCover').src = 'https://via.placeholder.com/200/333333/ffffff?text=Loading';
        loading.style.display = 'block';
        content.classList.add('hidden');
    }

    try {
        // 검색 한도를 늘려서 정확한 곡 정보를 다시 가져옵니다 (앨범명, 발매일 등)
        const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(artist + ' ' + title)}&entity=song&limit=5`);
        const data = await res.json();
        
        // 검색 결과 중 가장 적절한 트랙 찾기 (가수명 비교 로직 재활용)
        let track = data.results[0];
        const inputArtistLower = artist.toLowerCase().replace(/\s/g, '');
        
        if (data.resultCount > 0) {
            for (const t of data.results) {
                const resultArtistLower = t.artistName.toLowerCase().replace(/\s/g, '');
                if (resultArtistLower.includes(inputArtistLower) || inputArtistLower.includes(resultArtistLower)) {
                    track = t;
                    break;
                }
            }
            
            document.getElementById('infoCover').src = getHighResCover(track.artworkUrl100 || track.artworkUrl60);
            document.getElementById('infoTitle').innerText = track.trackName || title;
            document.getElementById('infoArtist').innerText = track.artistName || artist;
            document.getElementById('infoAlbum').innerText = track.collectionName || '정보 없음';
            document.getElementById('infoDate').innerText = track.releaseDate ? new Date(track.releaseDate).toLocaleDateString('ko-KR') : '정보 없음';
            document.getElementById('infoGenre').innerText = track.primaryGenreName || '정보 없음';
        } else if (!savedCover) {
            // 정보가 없고 저장된 커버도 없을 경우 기본 표시
            document.getElementById('infoCover').src = 'https://via.placeholder.com/200/333333/ffffff?text=No+Data';
            document.getElementById('infoTitle').innerText = title;
            document.getElementById('infoArtist').innerText = artist;
            document.getElementById('infoAlbum').innerText = '미등록 앨범';
            document.getElementById('infoDate').innerText = '-';
            document.getElementById('infoGenre').innerText = '-';
        }
    } catch (err) {
        console.error("Info Fetch Error:", err);
        if (!savedCover) {
            document.getElementById('infoCover').src = 'https://via.placeholder.com/200/333333/ffffff?text=Error';
            document.getElementById('infoTitle').innerText = title;
            document.getElementById('infoArtist').innerText = artist;
            document.getElementById('infoAlbum').innerText = '오류 발생';
            document.getElementById('infoDate').innerText = '-';
            document.getElementById('infoGenre').innerText = '-';
        }
    } finally {
        loading.style.display = 'none';
        content.classList.remove('hidden');
    }
};
