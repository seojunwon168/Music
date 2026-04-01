const API_BASE = window.location.protocol === 'file:' || window.location.hostname !== 'localhost' ? 'http://localhost:3000' : '';
let currentUser = JSON.parse(localStorage.getItem('kUser')) || null;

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
                
                <div class="music-info">
                    <img src="${post.album_cover_url || 'https://via.placeholder.com/60/333333/ffffff?text=Music'}" class="album-cover" alt="Album Cover">
                    <div class="music-details">
                        <h5>${post.music_title}</h5>
                        <p>${post.artist}</p>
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

    openBtn.addEventListener('click', () => {
        if (!currentUser) {
            authModal.classList.add('active');
            return;
        }
        modal.classList.add('active');
    });
    
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) return;
        
        const newPost = {
            user_id: currentUser.user_id,
            music_title: document.getElementById('musicTitle').value,
            artist: document.getElementById('artistName').value,
            post_title: document.getElementById('postTitle').value,
            content: document.getElementById('postContent').value,
            mood_tag: document.getElementById('moodTag').value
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
                fetchPosts(); 
            } else {
                alert("게시물 등록에 실패했습니다.");
            }
        } catch (error) {
            alert("서버 통신 중 오류가 발생했습니다.");
        }
    });

    fetchPosts();
});

window.handleSocialLogin = async (provider) => {
    try {
        const res = await fetch(`${API_BASE}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider })
        });
        const data = await res.json();
        localStorage.setItem('kUser', JSON.stringify(data));
        currentUser = data;
        document.getElementById('authModal').classList.remove('active');
        updateNav();
    } catch (e) {
        alert("로그인 처리 중 오류가 발생했습니다.");
    }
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
            <a href="index.html" class="active">둘러보기</a>
            <a href="mypage.html">마이페이지</a>
            <a href="#" onclick="logout()" class="btn-login">로그아웃</a>
            <span style="color:var(--text-muted); margin-left:10px;">${currentUser.username}님</span>
        `;
    } else {
        nav.innerHTML = `
            <a href="#" class="active">둘러보기</a>
            <a href="#">차트 Top 10</a>
            <a href="#" class="btn-login" id="openAuthModalBtn">로그인</a>
            <a href="#" class="btn-signup" id="openAuthModalBtn2">회원가입</a>
        `;
        if (document.getElementById('openAuthModalBtn')) {
            document.getElementById('openAuthModalBtn').onclick = () => document.getElementById('authModal').classList.add('active');
            document.getElementById('openAuthModalBtn2').onclick = () => document.getElementById('authModal').classList.add('active');
        }
    }
}
