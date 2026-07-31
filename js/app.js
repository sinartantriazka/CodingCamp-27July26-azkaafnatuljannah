/* ============================================================
   LIFE DASHBOARD — app.js
   Features:
     MVP  : Clock/Date, Greeting, Focus Timer, To-Do List,
            Quick Links — all persisted in LocalStorage
   Challenges implemented (3/5):
     [1] Light / Dark mode
     [2] Custom name in greeting
     [3] Sort tasks
     + Bonus: Prevent duplicate tasks
   ============================================================ */

'use strict';

/* ===================================================================
   STORAGE HELPERS
   =================================================================== */
const Storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

/* ===================================================================
   TOAST NOTIFICATIONS
   =================================================================== */
function showToast(message, type = 'info', duration = 2800) {
  // Remove existing toast if any
  document.querySelectorAll('.toast').forEach(t => t.remove());

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'none';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'opacity .25s, transform .25s';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ===================================================================
   1. CLOCK & DATE
   =================================================================== */
function initClock() {
  const clockEl = document.getElementById('clock');
  const dateEl  = document.getElementById('date-display');

  function tick() {
    const now = new Date();

    // Time
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}:${ss}`;

    // Date
    const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June',
                    'July','August','September','October','November','December'];
    dateEl.textContent =
      `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  tick();
  setInterval(tick, 1000);
}

/* ===================================================================
   2. GREETING  (Challenge: custom name)
   =================================================================== */
function initGreeting() {
  const greetingEl = document.getElementById('greeting-text');
  const nameDisplay = document.getElementById('name-display');
  const modal       = document.getElementById('name-modal');
  const nameInput   = document.getElementById('name-input');
  const saveBtn     = document.getElementById('name-save-btn');
  const cancelBtn   = document.getElementById('name-cancel-btn');
  const editBtn     = document.getElementById('name-edit-btn');

  function getGreeting() {
    const h = new Date().getHours();
    if (h >= 5  && h < 12) return 'Good morning';
    if (h >= 12 && h < 17) return 'Good afternoon';
    if (h >= 17 && h < 21) return 'Good evening';
    return 'Good night';
  }

  function renderGreeting() {
    const name = Storage.get('userName', '');
    greetingEl.textContent = getGreeting() + (name ? `, ${name}` : '') + '! 👋';
    nameDisplay.textContent = name ? `Welcome back, ${name}` : 'Set your name ➜';
  }

  // Update greeting text every minute so it changes with time
  renderGreeting();
  setInterval(renderGreeting, 60_000);

  // Open modal
  editBtn.addEventListener('click', () => {
    nameInput.value = Storage.get('userName', '');
    modal.removeAttribute('hidden');
    nameInput.focus();
  });

  // Save
  function saveName() {
    const val = nameInput.value.trim();
    Storage.set('userName', val);
    renderGreeting();
    modal.setAttribute('hidden', '');
    if (val) showToast(`Name saved: ${val}`, 'success');
  }

  saveBtn.addEventListener('click', saveName);
  nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });

  // Cancel
  cancelBtn.addEventListener('click', () => modal.setAttribute('hidden', ''));
  modal.addEventListener('click', e => { if (e.target === modal) modal.setAttribute('hidden', ''); });
}

/* ===================================================================
   3. THEME TOGGLE  (Challenge: light / dark mode)
   =================================================================== */
function initTheme() {
  const btn  = document.getElementById('theme-toggle');
  const html = document.documentElement;

  function apply(theme) {
    html.setAttribute('data-theme', theme);
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    Storage.set('theme', theme);
  }

  // Load saved preference, or detect system
  const saved  = Storage.get('theme');
  const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  apply(saved || system);

  btn.addEventListener('click', () => {
    apply(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
}

/* ===================================================================
   4. FOCUS TIMER  (Challenge: change Pomodoro time)
   =================================================================== */
function initTimer() {
  const display    = document.getElementById('timer-display');
  const startBtn   = document.getElementById('timer-start');
  const stopBtn    = document.getElementById('timer-stop');
  const resetBtn   = document.getElementById('timer-reset');
  const minutesIn  = document.getElementById('timer-minutes');
  const setBtn     = document.getElementById('timer-set-btn');
  const sessionLbl = document.getElementById('timer-session-label');

  let totalSeconds  = 25 * 60;
  let remaining     = totalSeconds;
  let intervalId    = null;
  let running       = false;
  let sessionCount  = Storage.get('timerSessions', 0);

  function format(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function render() {
    display.textContent = format(remaining);
    // Update page title with timer when running
    if (running) {
      document.title = `⏱ ${format(remaining)} — Life Dashboard`;
    } else {
      document.title = 'Life Dashboard';
    }
  }

  function updateSessionLabel() {
    sessionLbl.textContent = sessionCount > 0
      ? `🏆 Sessions completed: ${sessionCount}`
      : '';
  }

  function start() {
    if (running) return;
    running = true;
    display.classList.add('running');
    startBtn.disabled = true;

    intervalId = setInterval(() => {
      remaining--;
      render();
      if (remaining <= 0) {
        clearInterval(intervalId);
        running = false;
        display.classList.remove('running');
        startBtn.disabled = false;
        sessionCount++;
        Storage.set('timerSessions', sessionCount);
        updateSessionLabel();
        document.title = 'Life Dashboard';
        showToast('🎉 Focus session complete! Take a break.', 'success', 4000);
        // Browser notification if permission granted
        if (Notification.permission === 'granted') {
          new Notification('Focus session done!', {
            body: 'Time to take a break. 🎉',
            icon: ''
          });
        }
      }
    }, 1000);
  }

  function stop() {
    if (!running) return;
    clearInterval(intervalId);
    running = false;
    display.classList.remove('running');
    startBtn.disabled = false;
    document.title = 'Life Dashboard';
  }

  function reset() {
    stop();
    remaining = totalSeconds;
    render();
  }

  function setDuration() {
    const mins = parseInt(minutesIn.value, 10);
    if (isNaN(mins) || mins < 1 || mins > 120) {
      showToast('Enter a duration between 1 and 120 minutes.', 'error');
      return;
    }
    stop();
    totalSeconds = mins * 60;
    remaining    = totalSeconds;
    render();
    showToast(`Timer set to ${mins} minutes.`, 'success');
  }

  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click',  stop);
  resetBtn.addEventListener('click', reset);
  setBtn.addEventListener('click',   setDuration);
  minutesIn.addEventListener('keydown', e => { if (e.key === 'Enter') setDuration(); });

  // Request notification permission quietly on first start
  startBtn.addEventListener('click', () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, { once: true });

  render();
  updateSessionLabel();
}

/* ===================================================================
   5. TO-DO LIST
      Challenge: Sort tasks + Prevent duplicate tasks
   =================================================================== */
function initTodo() {
  const input     = document.getElementById('todo-input');
  const addBtn    = document.getElementById('todo-add-btn');
  const list      = document.getElementById('todo-list');
  const countEl   = document.getElementById('todo-count');
  const sortSel   = document.getElementById('sort-select');

  let tasks = Storage.get('tasks', []);

  /* ---- helpers ---- */
  function save() {
    Storage.set('tasks', tasks);
  }

  function updateCount() {
    const done  = tasks.filter(t => t.done).length;
    countEl.textContent = tasks.length === 0
      ? '0 tasks'
      : `${tasks.length} task${tasks.length > 1 ? 's' : ''} · ${done} done`;
  }

  function getSortedTasks() {
    const mode = sortSel.value;
    const copy = [...tasks];
    if (mode === 'az')   copy.sort((a, b) => a.text.localeCompare(b.text));
    if (mode === 'za')   copy.sort((a, b) => b.text.localeCompare(a.text));
    if (mode === 'done') copy.sort((a, b) => Number(a.done) - Number(b.done));
    return copy;
  }

  /* ---- render ---- */
  function render() {
    list.innerHTML = '';
    const sorted = getSortedTasks();

    if (sorted.length === 0) {
      list.innerHTML = '<li class="empty-state">No tasks yet. Add one above! ✨</li>';
      updateCount();
      return;
    }

    sorted.forEach(task => {
      const li = document.createElement('li');
      li.className = `todo-item${task.done ? ' todo-item--done' : ''}`;
      li.dataset.id = task.id;

      li.innerHTML = `
        <input type="checkbox" class="todo-item__check" ${task.done ? 'checked' : ''} aria-label="Mark done">
        <span class="todo-item__text">${escapeHtml(task.text)}</span>
        <div class="todo-item__actions">
          <button class="btn btn--secondary edit-btn" title="Edit task">✏️</button>
          <button class="btn btn--danger delete-btn" title="Delete task">🗑</button>
        </div>
      `;

      // Checkbox — mark done
      li.querySelector('.todo-item__check').addEventListener('change', e => {
        const t = tasks.find(x => x.id === task.id);
        if (t) { t.done = e.target.checked; save(); render(); }
      });

      // Edit
      li.querySelector('.edit-btn').addEventListener('click', () => {
        startEdit(li, task);
      });

      // Delete
      li.querySelector('.delete-btn').addEventListener('click', () => {
        tasks = tasks.filter(x => x.id !== task.id);
        save();
        render();
        showToast('Task deleted.', 'info', 1800);
      });

      list.appendChild(li);
    });

    updateCount();
  }

  /* ---- inline edit ---- */
  function startEdit(li, task) {
    const textSpan   = li.querySelector('.todo-item__text');
    const actionsDiv = li.querySelector('.todo-item__actions');

    const editInput = document.createElement('input');
    editInput.type      = 'text';
    editInput.className = 'todo-item__edit-input';
    editInput.value     = task.text;
    editInput.maxLength = 120;

    const saveEditBtn   = document.createElement('button');
    saveEditBtn.className = 'btn btn--primary';
    saveEditBtn.textContent = '✔';
    saveEditBtn.title = 'Save';

    const cancelEditBtn = document.createElement('button');
    cancelEditBtn.className = 'btn btn--ghost';
    cancelEditBtn.textContent = '✖';
    cancelEditBtn.title = 'Cancel';

    // Replace text with input
    textSpan.replaceWith(editInput);
    actionsDiv.innerHTML = '';
    actionsDiv.appendChild(saveEditBtn);
    actionsDiv.appendChild(cancelEditBtn);
    editInput.focus();
    editInput.select();

    function confirmEdit() {
      const newText = editInput.value.trim();
      if (!newText) { showToast('Task cannot be empty.', 'error'); return; }

      // Duplicate check (excluding self)
      const duplicate = tasks.find(
        x => x.id !== task.id && x.text.toLowerCase() === newText.toLowerCase()
      );
      if (duplicate) {
        showToast('A task with that name already exists.', 'error');
        return;
      }

      const t = tasks.find(x => x.id === task.id);
      if (t) { t.text = newText; save(); render(); }
    }

    function cancelEdit() { render(); }

    saveEditBtn.addEventListener('click', confirmEdit);
    cancelEditBtn.addEventListener('click', cancelEdit);
    editInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') confirmEdit();
      if (e.key === 'Escape') cancelEdit();
    });
  }

  /* ---- add ---- */
  function addTask() {
    const text = input.value.trim();
    if (!text) { showToast('Please enter a task.', 'error'); return; }

    // Challenge: prevent duplicate tasks
    const duplicate = tasks.find(t => t.text.toLowerCase() === text.toLowerCase());
    if (duplicate) {
      showToast('That task already exists!', 'error');
      input.select();
      return;
    }

    tasks.push({ id: Date.now().toString(), text, done: false });
    save();
    input.value = '';
    render();
    showToast('Task added!', 'success', 1500);
  }

  addBtn.addEventListener('click', addTask);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
  sortSel.addEventListener('change', render);

  render();
}

/* ===================================================================
   6. QUICK LINKS
   =================================================================== */
function initLinks() {
  const nameIn  = document.getElementById('link-name-input');
  const urlIn   = document.getElementById('link-url-input');
  const addBtn  = document.getElementById('link-add-btn');
  const list    = document.getElementById('links-list');

  let links = Storage.get('quickLinks', []);

  function save() { Storage.set('quickLinks', links); }

  function getFaviconUrl(url) {
    try {
      const origin = new URL(url).origin;
      return `https://www.google.com/s2/favicons?domain=${origin}&sz=32`;
    } catch {
      return '';
    }
  }

  function render() {
    list.innerHTML = '';

    if (links.length === 0) {
      list.innerHTML = '<li class="empty-state">No links yet. Add your favourites! 🌐</li>';
      return;
    }

    links.forEach(link => {
      const li = document.createElement('li');
      li.className = 'link-item';
      li.dataset.id = link.id;

      const favicon = getFaviconUrl(link.url);

      li.innerHTML = `
        ${favicon ? `<img src="${favicon}" class="link-item__favicon" alt="" onerror="this.style.display='none'">` : ''}
        <a href="${escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer"
           class="link-item__anchor" title="${escapeAttr(link.url)}">
          ${escapeHtml(link.name)}
        </a>
        <div class="link-item__actions">
          <button class="btn btn--danger delete-btn" title="Remove link">🗑</button>
        </div>
      `;

      li.querySelector('.delete-btn').addEventListener('click', () => {
        links = links.filter(x => x.id !== link.id);
        save();
        render();
        showToast('Link removed.', 'info', 1800);
      });

      list.appendChild(li);
    });
  }

  function addLink() {
    const name = nameIn.value.trim();
    let   url  = urlIn.value.trim();

    if (!name) { showToast('Enter a label for the link.', 'error'); nameIn.focus(); return; }
    if (!url)  { showToast('Enter a URL.', 'error');                urlIn.focus();  return; }

    // Auto-prefix https if missing
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

    try { new URL(url); } catch {
      showToast('That doesn\'t look like a valid URL.', 'error');
      return;
    }

    links.push({ id: Date.now().toString(), name, url });
    save();
    nameIn.value = '';
    urlIn.value  = '';
    render();
    showToast(`Link "${name}" added!`, 'success', 1800);
  }

  addBtn.addEventListener('click', addLink);
  urlIn.addEventListener('keydown',  e => { if (e.key === 'Enter') addLink(); });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') urlIn.focus(); });

  render();
}

/* ===================================================================
   UTILITY — XSS-safe escape helpers
   =================================================================== */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ===================================================================
   BOOT
   =================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initClock();
  initGreeting();
  initTimer();
  initTodo();
  initLinks();
});
