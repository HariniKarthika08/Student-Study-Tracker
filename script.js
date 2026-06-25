// ══════════════════════════════════════
// STATE
// ══════════════════════════════════════
let tasks = JSON.parse(localStorage.getItem('sf-tasks') || '[]');
let goals = JSON.parse(localStorage.getItem('sf-goals') || '[]');
let reminders = JSON.parse(localStorage.getItem('sf-reminders') || '[]');
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();
let taskFilter = 'all';
let currentPage = 'home';

// Seed reminders if empty
if (!reminders.length) {
  const y = new Date().getFullYear(), m = (new Date().getMonth()+1).toString().padStart(2,'0');
  reminders = [
    { id: 1, title: 'Data Structures Exam', date: `${y}-${m}-28`, type: 'exam' },
    { id: 2, title: 'OS Assignment Due', date: `${y}-${m}-30`, type: 'assignment' },
    { id: 3, title: 'Group Project Meeting', date: `${y}-${m}-26`, type: 'reminder' },
  ];
  saveReminders();
}

function saveAll() {
  localStorage.setItem('sf-tasks', JSON.stringify(tasks));
  localStorage.setItem('sf-goals', JSON.stringify(goals));
}
function saveReminders() { localStorage.setItem('sf-reminders', JSON.stringify(reminders)); }

// ══════════════════════════════════════
// AUTH
// ══════════════════════════════════════
function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  if (!email || !pass) { showErr('Please fill in both fields.'); return; }
  const name = email.split('@')[0].replace(/\./g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  document.getElementById('user-name-display').textContent = name;
  document.getElementById('user-avatar').textContent = name[0].toUpperCase();
  document.getElementById('login-page').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  init();
}
function showErr(msg) {
  const el = document.getElementById('login-err');
  el.textContent = msg; el.style.display = 'flex';
}
function doLogout() {
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-page').style.display = 'flex';
}

// ══════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════
const pageTitles = { home:'Overview', tasks:'Tasks', goals:'Goals', places:'Study Places', playlist:'Study Playlist', calendar:'Academic Calendar' };
function goto(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  document.getElementById('nav-'+page).classList.add('active');
  document.getElementById('page-title').textContent = pageTitles[page] || page;
  currentPage = page;
  if (page === 'calendar') renderCalendar();
  if (page === 'places') renderPlaces('cafes');
  if (page === 'playlist') renderPlaylist('music');
  if (page === 'home') updateHome();
}

// ══════════════════════════════════════
// TASKS
// ══════════════════════════════════════
function addTask() {
  const inp = document.getElementById('task-input');
  const text = inp.value.trim();
  if (!text) return;
  tasks.unshift({
    id: Date.now(), text, done: false,
    priority: document.getElementById('task-priority').value,
    due: document.getElementById('task-due').value
  });
  saveAll(); inp.value = '';
  renderTasks(); updateBadge(); updateHome();
  showToast('Task added!', 'success');
}
function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; saveAll(); renderTasks(); updateBadge(); updateHome(); }
}
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveAll(); renderTasks(); updateBadge(); updateHome();
  showToast('Task removed.', 'info');
}
function filterTasks(f, btn) {
  taskFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}
function renderTasks() {
  const el = document.getElementById('task-list');
  let filtered = tasks;
  if (taskFilter === 'pending') filtered = tasks.filter(t => !t.done);
  if (taskFilter === 'done') filtered = tasks.filter(t => t.done);
  if (taskFilter === 'high') filtered = tasks.filter(t => t.priority === 'high');
  if (!filtered.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-checkbox"></i><p>No tasks here yet.</p></div>';
    return;
  }
  el.innerHTML = filtered.map(t => `
    <div class="task-item ${t.done ? 'done' : ''}">
      <button class="task-check ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">
        <i class="ti ti-check"></i>
      </button>
      <span class="task-name">${escHtml(t.text)}</span>
      <span class="priority-badge ${t.priority}">${t.priority}</span>
      ${t.due ? `<span class="task-due"><i class="ti ti-calendar" style="font-size:12px;"></i> ${formatDate(t.due)}</span>` : ''}
      <button class="task-del" onclick="deleteTask(${t.id})"><i class="ti ti-trash"></i></button>
    </div>
  `).join('');
}
function updateBadge() {
  const pending = tasks.filter(t => !t.done).length;
  const badge = document.getElementById('task-badge');
  badge.textContent = pending;
  badge.style.display = pending ? 'inline' : 'none';
}

// ══════════════════════════════════════
// GOALS
// ══════════════════════════════════════
const goalColors = { academic: '#6c63ff', project: '#38bdf8', personal: '#34d399', fitness: '#f472b6' };
const goalIcons = { academic: 'ti-books', project: 'ti-code', personal: 'ti-leaf', fitness: 'ti-run' };
const goalEmoji = { academic: '📚', project: '💻', personal: '🌱', fitness: '🏃' };

function openGoalModal() { document.getElementById('goal-modal').classList.add('open'); }
function closeGoalModal() { document.getElementById('goal-modal').classList.remove('open'); }
function addGoal() {
  const title = document.getElementById('goal-title-input').value.trim();
  if (!title) return;
  goals.unshift({
    id: Date.now(), title,
    desc: document.getElementById('goal-desc-input').value.trim(),
    date: document.getElementById('goal-date-input').value,
    cat: document.getElementById('goal-cat-input').value,
    progress: 0, done: false
  });
  saveAll(); closeGoalModal(); renderGoals(); updateHome();
  document.getElementById('goal-title-input').value = '';
  document.getElementById('goal-desc-input').value = '';
  showToast('Goal created!', 'success');
}
function updateGoalProgress(id, val) {
  const g = goals.find(g => g.id === id);
  if (g) { g.progress = parseInt(val); saveAll(); document.getElementById('gp-val-'+id).textContent = val + '%'; updateHome(); }
}
function markGoalDone(id) {
  const g = goals.find(g => g.id === id);
  if (g) { g.done = !g.done; g.progress = g.done ? 100 : g.progress; saveAll(); renderGoals(); updateHome(); showToast(g.done ? 'Goal completed! 🎉' : 'Goal reopened.', 'success'); }
}
function deleteGoal(id) {
  goals = goals.filter(g => g.id !== id);
  saveAll(); renderGoals(); updateHome();
  showToast('Goal removed.', 'info');
}
function renderGoals() {
  const el = document.getElementById('goals-list');
  if (!goals.length) {
    el.innerHTML = '<div class="empty-state"><i class="ti ti-target"></i><p>No goals yet. Set one to get started!</p></div>';
    return;
  }
  el.innerHTML = goals.map(g => `
    <div class="goal-item ${g.done ? 'completed' : ''}">
      <div class="goal-head">
        <div class="goal-circle" style="background:${goalColors[g.cat]}22; color:${goalColors[g.cat]};">
          <i class="ti ${goalIcons[g.cat]}" style="font-size:20px;"></i>
        </div>
        <div class="goal-info">
          <div class="goal-title">${goalEmoji[g.cat]} ${escHtml(g.title)}</div>
          <div class="goal-desc">${escHtml(g.desc || 'No description')}${g.date ? ' · Due '+formatDate(g.date) : ''}</div>
        </div>
      </div>
      <div class="goal-progress-bar">
        <div class="goal-bar-fill" style="width:${g.progress}%; background:${goalColors[g.cat]};"></div>
      </div>
      <div class="goal-meta">
        <span>Progress</span>
        <span id="gp-val-${g.id}" style="color:${goalColors[g.cat]}; font-weight:600;">${g.progress}%</span>
      </div>
      <div class="progress-input-wrap" style="margin-top:8px;">
        <input type="range" min="0" max="100" value="${g.progress}" step="5"
          oninput="updateGoalProgress(${g.id}, this.value)"
          style="flex:1; accent-color:${goalColors[g.cat]};">
        <span style="color:${goalColors[g.cat]};">${g.progress}%</span>
      </div>
      <div class="goal-actions">
        <button class="btn-sm done-btn" onclick="markGoalDone(${g.id})">${g.done ? '<i class="ti ti-refresh"></i> Reopen' : '<i class="ti ti-check"></i> Mark done'}</button>
        <button class="btn-sm del-btn" onclick="deleteGoal(${g.id})"><i class="ti ti-trash"></i> Delete</button>
      </div>
    </div>
  `).join('');
}

// ══════════════════════════════════════
// HOME DASHBOARD UPDATE
// ══════════════════════════════════════
function updateHome() {
  document.getElementById('home-task-count').textContent = tasks.filter(t => !t.done).length;
  document.getElementById('home-goal-count').textContent = goals.filter(g => !g.done).length;
  // Tasks preview
  const tp = document.getElementById('home-tasks-preview');
  const pending = tasks.filter(t => !t.done).slice(0,4);
  if (!pending.length) {
    tp.innerHTML = '<div class="empty-state" style="padding:20px 0;"><p style="font-size:13px;">No pending tasks 🎉</p></div>';
  } else {
    tp.innerHTML = pending.map(t => `
      <div class="quick-task">
        <div class="task-dot ${t.priority}"></div>
        <span>${escHtml(t.text)}</span>
        ${t.due ? `<span class="due">${formatDate(t.due)}</span>` : ''}
      </div>
    `).join('');
  }
  // Goals preview
  const gp = document.getElementById('home-goals-preview');
  const activeGoals = goals.filter(g => !g.done).slice(0,3);
  if (!activeGoals.length) {
    gp.innerHTML = '<div class="empty-state" style="padding:20px 0;"><p style="font-size:13px;">No active goals yet!</p></div>';
  } else {
    gp.innerHTML = activeGoals.map(g => `
      <div style="margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:5px;">
          <span>${goalEmoji[g.cat]} ${escHtml(g.title)}</span>
          <span style="color:${goalColors[g.cat]}; font-weight:600;">${g.progress}%</span>
        </div>
        <div class="goal-progress-bar" style="margin-bottom:0;">
          <div class="goal-bar-fill" style="width:${g.progress}%; background:${goalColors[g.cat]};"></div>
        </div>
      </div>
    `).join('');
  }
}

// ══════════════════════════════════════
// CALENDAR
// ══════════════════════════════════════
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function changeMonth(d) { calMonth += d; if (calMonth > 11) { calMonth=0; calYear++; } if (calMonth < 0) { calMonth=11; calYear--; } renderCalendar(); }
function renderCalendar() {
  document.getElementById('cal-title').textContent = MONTHS[calMonth] + ' ' + calYear;
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth+1, 0).getDate();
  const daysInPrev = new Date(calYear, calMonth, 0).getDate();
  const today = new Date(); const tY=today.getFullYear(), tM=today.getMonth(), tD=today.getDate();
  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += `<div class="cal-day other-month"><div class="day-num">${daysInPrev - firstDay + i + 1}</div></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d===tD && calMonth===tM && calYear===tY;
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const dayRems = reminders.filter(r => r.date === dateStr);
    html += `<div class="cal-day ${isToday ? 'today' : ''}">
      <div class="day-num">${d}</div>
      ${dayRems.map(r => `<div class="cal-event ${r.type}">${escHtml(r.title)}</div>`).join('')}
    </div>`;
  }
  const total = firstDay + daysInMonth;
  const remaining = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let i = 1; i <= remaining; i++) {
    html += `<div class="cal-day other-month"><div class="day-num">${i}</div></div>`;
  }
  document.getElementById('cal-days').innerHTML = html;
  renderReminders();
}
function openReminderModal() { document.getElementById('reminder-modal').classList.add('open'); }
function closeReminderModal() { document.getElementById('reminder-modal').classList.remove('open'); }
function addReminder() {
  const title = document.getElementById('rem-title-input').value.trim();
  const date = document.getElementById('rem-date-input').value;
  const type = document.getElementById('rem-type-input').value;
  if (!title || !date) return;
  reminders.push({ id: Date.now(), title, date, type });
  saveReminders(); closeReminderModal(); renderCalendar();
  document.getElementById('rem-title-input').value = '';
  showToast('Reminder added!', 'success');
}
function deleteReminder(id) {
  reminders = reminders.filter(r => r.id !== id);
  saveReminders(); renderCalendar();
}
function renderReminders() {
  const el = document.getElementById('reminders-list');
  if (!reminders.length) { el.innerHTML = '<div class="empty-state"><p style="font-size:13px;">No reminders yet.</p></div>'; return; }
  const dotColors = { exam:'var(--red)', assignment:'var(--amber)', reminder:'var(--accent)' };
  el.innerHTML = reminders.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(r => `
    <div class="reminder-item">
      <div class="reminder-dot" style="background:${dotColors[r.type]||'var(--text2)'};"></div>
      <div style="flex:1;">
        <div class="reminder-text">${escHtml(r.title)}</div>
        <div class="reminder-date">${formatDate(r.date)} · ${r.type}</div>
      </div>
      <button class="reminder-del" onclick="deleteReminder(${r.id})"><i class="ti ti-x"></i></button>
    </div>
  `).join('');
}

// ══════════════════════════════════════
// PLACES
// ══════════════════════════════════════
const cafes = [
  { name:'Brewed Awakening', type:'Study Cafe', rating:4.8, addr:'12 College St, Chennai', hours:'7am – 11pm', wifi:'Free high-speed WiFi', noise:'Quiet zone available', bg:'#1a1030', emoji:'☕' },
  { name:'The Quiet Grind', type:'Study Cafe', rating:4.6, addr:'45 Anna Nagar, Chennai', hours:'8am – 10pm', wifi:'500 Mbps WiFi', noise:'Silent study floor', bg:'#0d1f2d', emoji:'📖' },
  { name:'Pixel & Pour', type:'Coworking Cafe', rating:4.5, addr:'78 OMR, Chennai', hours:'6am – 12am', wifi:'1 Gbps fiber', noise:'Separate call booths', bg:'#1a2010', emoji:'💻' },
  { name:'Chapter One', type:'Book Cafe', rating:4.9, addr:'21 T Nagar, Chennai', hours:'9am – 9pm', wifi:'Free WiFi', noise:'Library-style silence', bg:'#2d1a0d', emoji:'📚' },
];
const libraries = [
  { name:'Anna Centenary Library', type:'Public Library', rating:4.7, addr:'Kotturpuram, Chennai 600085', hours:'Mon–Sat 8am–8pm', wifi:'Free WiFi', noise:'Full silence', bg:'#0d1a2d', emoji:'🏛️' },
  { name:'Connemara Public Library', type:'Heritage Library', rating:4.5, addr:'Egmore, Chennai 600008', hours:'Mon–Sat 9am–7pm', wifi:'Available', noise:'Strict silence', bg:'#1a0d2d', emoji:'🏰' },
  { name:'IIT Madras Central Library', type:'University Library', rating:4.9, addr:'IIT Madras, Adyar, Chennai', hours:'24 × 7', wifi:'100 Mbps', noise:'Quiet throughout', bg:'#0d2d1a', emoji:'🎓' },
  { name:'British Council Library', type:'International Library', rating:4.6, addr:'Anna Salai, Chennai 600002', hours:'Tue–Sat 10am–6pm', wifi:'Free WiFi', noise:'Moderate', bg:'#2d1a1a', emoji:'🇬🇧' },
];
function showPlacesTab(tab, btn) {
  document.querySelectorAll('.places-tabs .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPlaces(tab);
}
function renderPlaces(tab) {
  const data = tab === 'cafes' ? cafes : libraries;
  document.getElementById('places-content').innerHTML = `
    <div class="places-grid">
      ${data.map(p => `
        <div class="place-card">
          <div class="place-header">
            <div class="place-icon" style="background:${p.bg}; font-size:26px;">${p.emoji}</div>
            <div>
              <div class="place-name">${p.name}</div>
              <div class="place-type">${p.type}</div>
            </div>
          </div>
          <div class="place-stars">${'★'.repeat(Math.round(p.rating))} <span style="color:var(--text2); font-size:12px;">${p.rating}</span></div>
          <div class="place-detail"><i class="ti ti-map-pin"></i> ${p.addr}</div>
          <div class="place-detail"><i class="ti ti-clock"></i> ${p.hours}</div>
          <div class="place-detail"><i class="ti ti-wifi"></i> ${p.wifi}</div>
          <div class="place-detail"><i class="ti ti-volume-2"></i> ${p.noise}</div>
          <div class="place-actions">
            <button class="place-btn" onclick="openMaps('${p.addr}')"><i class="ti ti-map"></i> Directions</button>
            <button class="place-btn primary"><i class="ti ti-bookmark"></i> Save</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
function openMaps(addr) {
  window.open('https://maps.google.com?q='+encodeURIComponent(addr), '_blank');
}

// ══════════════════════════════════════
// PLAYLIST
// ══════════════════════════════════════
const musicPlaylists = [
  { title:'Lo-Fi Study Beats', tracks:42, duration:'3h 12m', bg:'linear-gradient(135deg,#1a0d2d,#2d1a4a)', emoji:'🎵', desc:'Chill beats to focus and study' },
  { title:'Classical Focus', tracks:28, duration:'2h 45m', bg:'linear-gradient(135deg,#0d1a2d,#1a2d4a)', emoji:'🎻', desc:'Mozart, Bach & Beethoven' },
  { title:'Ambient Space', tracks:35, duration:'4h 00m', bg:'linear-gradient(135deg,#0d2d1a,#1a4a2d)', emoji:'🌌', desc:'Deep concentration ambient' },
  { title:'Jazz for Study', tracks:22, duration:'1h 58m', bg:'linear-gradient(135deg,#2d1a0d,#4a2d1a)', emoji:'🎷', desc:'Smooth jazz, no lyrics' },
  { title:'Nature Sounds', tracks:18, duration:'5h 20m', bg:'linear-gradient(135deg,#1a2d0d,#2d4a1a)', emoji:'🌿', desc:'Rain, forest, ocean waves' },
  { title:'Epic Study Mode', tracks:30, duration:'2h 30m', bg:'linear-gradient(135deg,#2d0d0d,#4a1a1a)', emoji:'🔥', desc:'Cinematic & orchestral' },
];
const studyVideos = [
  { title:'How to Study Effectively – Science-Backed', channel:'Thomas Frank', views:'12M views', duration:'14:32', bg:'#1a0d2d', emoji:'🧠' },
  { title:'Pomodoro Technique: Full 3-Hour Study Session', channel:'Study MD', views:'8.4M views', duration:'3:00:00', bg:'#0d1a2d', emoji:'⏱️' },
  { title:'Active Recall: The Best Learning Method', channel:'Ali Abdaal', views:'6.2M views', duration:'11:47', bg:'#0d2d1a', emoji:'📝' },
  { title:'How to Take Smart Notes (Zettelkasten)', channel:'Linking Your Thinking', views:'2.1M views', duration:'18:22', bg:'#2d1a0d', emoji:'🗂️' },
  { title:'Complete Data Structures & Algorithms', channel:'freeCodeCamp', views:'5.8M views', duration:'8:04:26', bg:'#1a2d0d', emoji:'💻' },
  { title:'MIT OpenCourseWare: Linear Algebra Lec 1', channel:'MIT OCW', views:'3.4M views', duration:'39:46', bg:'#1a0d1a', emoji:'📐' },
];
function showPlaylistTab(tab, btn) {
  document.querySelectorAll('.playlist-tabs .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPlaylist(tab);
}
function renderPlaylist(tab) {
  if (tab === 'music') {
    document.getElementById('playlist-content').innerHTML = `
      <div class="playlist-grid">
        ${musicPlaylists.map(p => `
          <div class="playlist-card">
            <div class="playlist-thumb" style="background:${p.bg};">
              <span style="font-size:38px;">${p.emoji}</span>
              <div class="playlist-play"><i class="ti ti-player-play-filled" style="font-size:14px; margin-left:2px;"></i></div>
            </div>
            <div class="playlist-body">
              <div class="playlist-title">${p.title}</div>
              <div style="font-size:11px; color:var(--text2); margin:2px 0 6px;">${p.desc}</div>
              <div class="playlist-meta">
                <span><i class="ti ti-music"></i> ${p.tracks} tracks</span>
                <span><i class="ti ti-clock"></i> ${p.duration}</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    document.getElementById('playlist-content').innerHTML = `
      <div class="playlist-grid">
        ${studyVideos.map(v => `
          <div class="video-card">
            <div class="video-thumb" style="background:${v.bg};">
              <span style="font-size:34px;">${v.emoji}</span>
              <div class="playlist-play" style="position:absolute; bottom:8px; right:8px;"><i class="ti ti-player-play-filled" style="font-size:14px; margin-left:2px;"></i></div>
            </div>
            <div class="video-body">
              <div class="video-title">${v.title}</div>
              <div class="video-channel">${v.channel}</div>
              <div class="video-stats">
                <span>${v.views}</span>
                <span><i class="ti ti-clock" style="font-size:11px;"></i> ${v.duration}</span>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }
}

// ══════════════════════════════════════
// UTILS
// ══════════════════════════════════════
function escHtml(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function formatDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
function showToast(msg, type='success') {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => t.className = 'toast', 2800);
}

// ══════════════════════════════════════
// TOPBAR DATE
// ══════════════════════════════════════
function setTopbarDate() {
  const now = new Date();
  document.getElementById('topbar-date').textContent = now.toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

// ══════════════════════════════════════
// INIT
// ══════════════════════════════════════
function init() {
  setTopbarDate();
  renderTasks(); updateBadge(); renderGoals();
  updateHome();
  document.getElementById('task-due').valueAsDate = null;
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  document.getElementById('task-due').value = '';
}

// Auto-login for demo purposes (remove in production)
// Pressing Enter on password field
document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('login-email').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
