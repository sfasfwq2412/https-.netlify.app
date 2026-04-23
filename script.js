// ДАННЫЕ
const OWNER = { login: "admin", password: "dd22575ddd" };
let users = [];
let messages = [];
let currentUser = null;
let onlineUsers = new Set();
let userStartTimes = new Map();
let activityLog = [];
let isFlying = false;
let flyingElement = null;
let callActive = false;
let callInterval = null;
let callSeconds = 0;

function loadData() {
    const savedUsers = localStorage.getItem('ew_users');
    if(savedUsers) {
        users = JSON.parse(savedUsers);
    } else {
        users = [
            { id: 1, login: "admin", name: "👑 Владелец", password: "dd22575ddd", avatar: "👑", isOwner: true },
            { id: 2, login: "alice", name: "Алиса", password: "123", avatar: "👩", isOwner: false },
            { id: 3, login: "bob", name: "Боб", password: "123", avatar: "👨", isOwner: false }
        ];
    }
    
    const savedMessages = localStorage.getItem('ew_messages');
    if(savedMessages) {
        messages = JSON.parse(savedMessages);
    } else {
        messages = [
            { id: 1, userId: 1, text: "👑 Добро пожаловать в ExplosiveWaveforms9366!", type: "text", media: "", date: new Date().toISOString() }
        ];
    }
    
    const savedLog = localStorage.getItem('ew_activity');
    if(savedLog) {
        activityLog = JSON.parse(savedLog);
    }
}

function saveAll() {
    localStorage.setItem('ew_users', JSON.stringify(users));
    localStorage.setItem('ew_messages', JSON.stringify(messages));
    localStorage.setItem('ew_activity', JSON.stringify(activityLog));
}

function addActivity(action) {
    const entry = { action, time: new Date().toISOString(), userId: currentUser?.id };
    activityLog.unshift(entry);
    if(activityLog.length > 50) activityLog.pop();
    saveAll();
    renderStats();
}

function register(login, name, password) {
    if (!login || !password) return { success: false, error: 'Заполните поля!' };
    if (login === OWNER.login) return { success: false, error: 'Логин занят!' };
    if (users.find(u => u.login === login)) return { success: false, error: 'Логин уже есть!' };
    const newId = users.length ? Math.max(...users.map(u => u.id)) + 1 : 4;
    users.push({ id: newId, login, name: name || login, password, avatar: "👤", isOwner: false });
    saveAll();
    addActivity(`📝 Зарегистрировался ${name || login}`);
    return { success: true, user: users[users.length-1] };
}

function loginUser(login, password) {
    if(login === OWNER.login && password === OWNER.password) {
        const owner = users.find(u => u.id === 1);
        if(owner) return { success: true, user: owner };
    }
    const user = users.find(u => u.login === login && u.password === password);
    if(user) return { success: true, user };
    return { success: false, error: 'Неверный логин или пароль!' };
}

function sendMessage(text, type, media) {
    if(!text.trim() && !media) return;
    messages.push({
        id: Date.now(),
        userId: currentUser.id,
        text: text.trim() || "",
        type: type || "text",
        media: media || "",
        date: new Date().toISOString()
    });
    saveAll();
    renderMessages();
    addActivity(`💬 ${currentUser.name} написал сообщение`);
}

function getMessages() {
    return messages.sort((a,b) => new Date(a.date) - new Date(b.date));
}

function getOnlineUsers() {
    return users.filter(u => onlineUsers.has(u.id));
}

function getMonthName(month) {
    const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    return months[month];
}

function updateOnlineTime() {
    if(currentUser && userStartTimes.has(currentUser.id)) {
        const seconds = Math.floor((Date.now() - userStartTimes.get(currentUser.id)) / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        document.getElementById('onlineTime').innerHTML = `${mins} мин ${secs} сек`;
    }
    
    const now = new Date();
    document.getElementById('currentDate').innerHTML = `${now.getDate()} ${getMonthName(now.getMonth())} ${now.getFullYear()}, ${now.getHours()}:${now.getMinutes().toString().padStart(2,'0')}`;
}

function startFlying() {
    if(flyingElement) {
        flyingElement.remove();
        flyingElement = null;
        isFlying = false;
        document.getElementById('flyStatus').innerHTML = 'Летать: Выкл';
        addActivity(`🕊️ ${currentUser.name} перестал летать`);
    } else {
        isFlying = true;
        flyingElement = document.createElement('div');
        flyingElement.className = 'flying-character';
        flyingElement.innerHTML = currentUser.avatar || '🕊️';
        document.body.appendChild(flyingElement);
        
        let angle = 0;
        let radius = 100;
        let centerX = window.innerWidth / 2;
        let centerY = window.innerHeight / 2;
        
        const flyInterval = setInterval(() => {
            if(!isFlying || !flyingElement) {
                clearInterval(flyInterval);
                return;
            }
            angle += 0.05;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle * 1.5) * radius;
            flyingElement.style.left = x + 'px';
            flyingElement.style.top = y + 'px';
            flyingElement.style.transform = `rotate(${angle * 180 / Math.PI}deg)`;
        }, 50);
        
        document.getElementById('flyStatus').innerHTML = 'Летать: Вкл';
        addActivity(`🕊️ ${currentUser.name} начал летать!`);
    }
}

function startCall(targetUser = null) {
    if(callActive) return;
    callActive = true;
    const overlay = document.getElementById('callOverlay');
    const callerName = targetUser ? targetUser.name : "Всем пользователям";
    document.getElementById('callerName').innerHTML = `📞 Звонок от ${callerName}`;
    overlay.style.display = 'flex';
    callSeconds = 0;
    if(callInterval) clearInterval(callInterval);
    callInterval = setInterval(() => {
        if(callActive) {
            callSeconds++;
            const mins = Math.floor(callSeconds / 60);
            const secs = callSeconds % 60;
            document.getElementById('callTimer').innerHTML = `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;
        }
    }, 1000);
    
    addActivity(`📞 ${currentUser.name} начал звонок`);
    const callBtn = document.getElementById('globalCallBtn');
    callBtn.classList.add('ringing');
}

function answerCall() {
    document.getElementById('callOverlay').style.display = 'none';
    if(callInterval) clearInterval(callInterval);
    addActivity(`✅ ${currentUser.name} ответил на звонок`);
    alert("📞 Звонок подключен!");
    setTimeout(() => {
        callActive = false;
        document.getElementById('globalCallBtn').classList.remove('ringing');
    }, 1000);
}

function declineCall() {
    document.getElementById('callOverlay').style.display = 'none';
    if(callInterval) clearInterval(callInterval);
    callActive = false;
    document.getElementById('globalCallBtn').classList.remove('ringing');
    addActivity(`❌ ${currentUser.name} отклонил звонок`);
}

function renderMessages() {
    const container = document.getElementById('messagesContainer');
    const allMessages = getMessages();
    if(!allMessages.length) {
        container.innerHTML = '<div style="text-align:center; padding:20px;">💬 Нет сообщений</div>';
        return;
    }
    
    container.innerHTML = allMessages.map(msg => {
        const author = users.find(u => u.id === msg.userId);
        const isMy = msg.userId === currentUser.id;
        let mediaHtml = '';
        if(msg.type === 'image' && msg.media) {
            mediaHtml = `<img src="${msg.media}" class="message-media" onclick="viewMedia('${msg.media}', 'image')">`;
        } else if(msg.type === 'video' && msg.media) {
            mediaHtml = `<video src="${msg.media}" class="message-media" controls onclick="event.stopPropagation()"></video>`;
        }
        
        return `
            <div class="message ${isMy ? 'my-message' : ''}">
                <div class="message-avatar">${author?.avatar || '👤'}</div>
                <div class="message-bubble">
                    <div class="message-name">${escapeHtml(author?.name || 'Unknown')} ${author?.isOwner ? '<span class="admin-badge">Владелец</span>' : ''}</div>
                    <div class="message-text">${escapeHtml(msg.text)}</div>
                    ${mediaHtml}
                    <div class="message-date">${new Date(msg.date).toLocaleString()}</div>
                </div>
            </div>
        `;
    }).join('');
    container.scrollTop = container.scrollHeight;
}

function renderUsers() {
    const container = document.getElementById('usersList');
    const online = getOnlineUsers();
    document.getElementById('onlineNow').innerHTML = online.length;
    
    container.innerHTML = online.map(u => `
        <div class="user-card">
            <div>
                <span class="online-dot"></span>
                <span>${escapeHtml(u.name)} ${u.isOwner ? '<span class="admin-badge">Вл</span>' : ''}</span>
            </div>
            ${u.id !== currentUser.id ? `<button class="call-user-btn" onclick="callUser(${u.id})">📞</button>` : ''}
        </div>
    `).join('');
}

function renderStats() {
    document.getElementById('totalUsers').innerHTML = users.length;
    document.getElementById('onlineNow').innerHTML = getOnlineUsers().length;
    
    const logContainer = document.getElementById('activityLog');
    logContainer.innerHTML = activityLog.slice(0, 15).map(log => `
        <div class="activity-item">${new Date(log.time).toLocaleTimeString()} - ${escapeHtml(log.action)}</div>
    `).join('');
}

function escapeHtml(str) {
    if(!str) return '';
    return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
}

function uploadFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const type = file.type.startsWith('image/') ? 'image' : 'video';
            resolve({ type, data: e.target.result });
        };
        reader.readAsDataURL(file);
    });
}

window.viewMedia = function(src, type) {
    const viewer = document.getElementById('mediaViewer');
    const img = document.getElementById('viewerImage');
    const video = document.getElementById('viewerVideo');
    if(type === 'image') {
        img.style.display = 'block';
        video.style.display = 'none';
        img.src = src;
    } else {
        img.style.display = 'none';
        video.style.display = 'block';
        video.src = src;
        video.load();
    }
    viewer.style.display = 'flex';
};

window.closeMediaViewer = function() {
    document.getElementById('mediaViewer').style.display = 'none';
    const video = document.getElementById('viewerVideo');
    video.pause();
};

window.callUser = function(userId) {
    const user = users.find(u => u.id === userId);
    if(user) startCall(user);
};

function updateOnlineStatus() {
    if(currentUser) {
        onlineUsers.add(currentUser.id);
        if(!userStartTimes.has(currentUser.id)) {
            userStartTimes.set(currentUser.id, Date.now());
            addActivity(`🟢 ${currentUser.name} зашёл на сайт`);
        }
    }
    
    setInterval(() => {
        if(currentUser) onlineUsers.add(currentUser.id);
        renderUsers();
        renderStats();
    }, 5000);
    
    setInterval(() => {
        renderUsers();
        renderStats();
        updateOnlineTime();
    }, 1000);
}

function logout() {
    if(currentUser) {
        onlineUsers.delete(currentUser.id);
        addActivity(`🔴 ${currentUser.name} вышел из сайта`);
    }
    if(flyingElement) {
        flyingElement.remove();
        flyingElement = null;
    }
    currentUser = null;
    localStorage.removeItem('ew_currentUser');
    document.getElementById('app').style.display = 'none';
    document.getElementById('authOverlay').style.display = 'flex';
}

function startApp() {
    document.getElementById('authOverlay').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    onlineUsers.add(currentUser.id);
    if(!userStartTimes.has(currentUser.id)) {
        userStartTimes.set(currentUser.id, Date.now());
    }
    renderMessages();
    renderUsers();
    renderStats();
    updateOnlineStatus();
    addActivity(`🟢 ${currentUser.name} зашёл на сайт`);
}

// СОБЫТИЯ
document.getElementById('loginBtn').onclick = () => {
    const result = loginUser(document.getElementById('loginInput').value.trim(), document.getElementById('passwordInput').value.trim());
    const msgDiv = document.getElementById('authMessage');
    if(result.success) {
        msgDiv.innerHTML = '<span style="color:#22c55e;">✅ Успешно!</span>';
        currentUser = result.user;
        localStorage.setItem('ew_currentUser', JSON.stringify({ id: currentUser.id }));
        setTimeout(startApp, 500);
    } else {
        msgDiv.innerHTML = `<span style="color:#ef4444;">❌ ${result.error}</span>`;
    }
};

document.getElementById('registerBtn').onclick = () => {
    const result = register(
        document.getElementById('regLogin').value.trim(),
        document.getElementById('regName').value.trim(),
        document.getElementById('regPassword').value.trim()
    );
    const msgDiv = document.getElementById('authMessage');
    if(result.success) {
        msgDiv.innerHTML = '<span style="color:#22c55e;">✅ Регистрация успешна! Войдите.</span>';
    } else {
        msgDiv.innerHTML = `<span style="color:#ef4444;">❌ ${result.error}</span>`;
    }
};

document.getElementById('sendBtn').onclick = () => {
    const input = document.getElementById('messageInput');
    if(input.value.trim()) {
        sendMessage(input.value, "text", "");
        input.value = '';
    }
};

document.getElementById('messageInput').onkeypress = (e) => {
    if(e.key === 'Enter') document.getElementById('sendBtn').click();
};

document.getElementById('attachBtn').onclick = () => {
    document.getElementById('fileInput').click();
};

document.getElementById('fileInput').onchange = async (e) => {
    const file = e.target.files[0];
    if(file) {
        const result = await uploadFile(file);
        sendMessage("", result.type, result.data);
    }
    e.target.value = '';
};

document.getElementById('flyToggleBtn').onclick = startFlying;
document.getElementById('globalCallBtn').onclick = () => startCall();
document.getElementById('answerCallBtn').onclick = answerCall;
document.getElementById('declineCallBtn').onclick = declineCall;
document.getElementById('logoutBtn').onclick = logout;

// ЗАПУСК
loadData();
const saved = localStorage.getItem('ew_currentUser');
if(saved) {
    const { id } = JSON.parse(saved);
    currentUser = users.find(u => u.id === id);
    if(currentUser) startApp();
    else { document.getElementById('app').style.display = 'none'; document.getElementById('authOverlay').style.display = 'flex'; }
} else {
    document.getElementById('app').style.display = 'none';
    document.getElementById('authOverlay').style.display = 'flex';
}