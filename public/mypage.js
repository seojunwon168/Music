const API_BASE = window.location.protocol === 'file:' || window.location.hostname !== 'localhost' ? 'http://localhost:3000' : '';

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('kUser'));
    if (!user) {
        alert('로그인이 필요합니다.');
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('userName').textContent = user.username;
    document.getElementById('userInitial').textContent = user.username.charAt(0).toUpperCase();

    const container = document.getElementById('myPostsContainer');
    const editModal = document.getElementById('editModal');
    const closeEditModalBtn = document.getElementById('closeEditModalBtn');
    const editForm = document.getElementById('editPostForm');

    const fetchMyPosts = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/posts?user_id=${user.user_id}`);
            const posts = await res.json();
            renderPosts(posts);
        } catch (e) {
            container.innerHTML = '<p class="text-center w-100">불러오기 실패</p>';
        }
    };

    const renderPosts = (posts) => {
        if (posts.length === 0) {
            container.innerHTML = '<p class="text-center w-100">작성한 추천글이 없습니다.<br>둘러보기 탭에서 첫번째 음악을 공유해보세요!</p>';
            return;
        }
        container.innerHTML = posts.map(post => `
            <div class="post-card">
                <div class="music-info">
                    <img src="${post.album_cover_url || 'https://via.placeholder.com/60/333333/ffffff?text=Music'}" class="album-cover" alt="Album Cover">
                    <div class="music-details">
                        <h5>${post.music_title}</h5>
                        <p>${post.artist}</p>
                    </div>
                </div>
                <div class="post-content mt-3">
                    <h4>${post.post_title}</h4>
                    <p>${post.content}</p>
                    <span class="post-tag">${post.mood_tag || ''}</span>
                </div>
                <div class="post-actions" style="margin-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem; justify-content:flex-end;">
                    <button class="btn-action edit-btn" onclick="openEdit(${post.post_id}, '${post.post_title.replace(/'/g, "\\'")}', '${post.content.replace(/\r?\n/g, '\\n').replace(/'/g, "\\'")}', '${post.mood_tag || ''}')">수정</button>
                    <button class="btn-action delete-btn" onclick="deletePost(${post.post_id})">삭제</button>
                </div>
            </div>
        `).join('');
    };

    window.openEdit = (id, title, content, tag) => {
        document.getElementById('editPostId').value = id;
        document.getElementById('editPostTitle').value = title;
        document.getElementById('editPostContent').value = content;
        document.getElementById('editMoodTag').value = tag;
        editModal.classList.add('active');
    };

    closeEditModalBtn.onclick = () => editModal.classList.remove('active');

    window.deletePost = async (id) => {
        if (!confirm('정말 삭제하시겠습니까?')) return;
        try {
            await fetch(`${API_BASE}/api/posts/${id}`, { method: 'DELETE' });
            fetchMyPosts();
        } catch (e) {
            alert('삭제 실패');
        }
    };

    editForm.onsubmit = async (e) => {
        e.preventDefault();
        const id = document.getElementById('editPostId').value;
        const body = {
            post_title: document.getElementById('editPostTitle').value,
            content: document.getElementById('editPostContent').value,
            mood_tag: document.getElementById('editMoodTag').value
        };
        try {
            await fetch(`${API_BASE}/api/posts/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            editModal.classList.remove('active');
            fetchMyPosts();
        } catch (e) {
            alert('수정 실패');
        }
    };

    fetchMyPosts();
});

window.logout = () => {
    localStorage.removeItem('kUser');
    window.location.href = 'index.html';
};
