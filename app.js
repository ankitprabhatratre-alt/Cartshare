// ===== CartShare App =====
// Collaborative shopping cart with real-time sync via BroadcastChannel + localStorage

const STORAGE_KEY = 'cartshare_rooms';
const FREE_SHIP_THRESHOLD = 75;

// ===== State =====
let state = {
  currentUser: null,
  currentRoom: null,
  roomData: null,
  tab: 'join',
  qty: 1,
};

// ===== BroadcastChannel for cross-tab sync =====
let channel = null;

function initChannel(roomCode) {
  if (channel) channel.close();
  channel = new BroadcastChannel(`cartshare_${roomCode}`);
  channel.onmessage = (e) => {
    if (e.data.type === 'update') {
      const rooms = loadRooms();
      if (rooms[state.currentRoom]) {
        state.roomData = rooms[state.currentRoom];
        renderCart();
        renderActivity();
        renderParticipants();
        renderSummary();
      }
    }
    if (e.data.type === 'join') {
      addLog(`${e.data.user} joined the room`, '👋', '#52B788');
      const rooms = loadRooms();
      if (rooms[state.currentRoom]) {
        state.roomData = rooms[state.currentRoom];
        renderParticipants();
        renderActivity();
      }
    }
  };
}

// ===== Storage Helpers =====
function loadRooms() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function saveRooms(rooms) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
}

function saveRoom() {
  const rooms = loadRooms();
  rooms[state.currentRoom] = state.roomData;
  saveRooms(rooms);
  if (channel) channel.postMessage({ type: 'update' });
}

// ===== Avatar Color =====
const AVATAR_COLORS = ['#2D6A4F','#8B5E3C','#5B4FCF','#B8363F','#2C7BB6','#6B4E9A','#C47B15'];
function avatarColor(name) {
  let h = 0;
  for (let c of name) h = (h * 31 + c.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.abs(h)];
}

function avatarInitial(name) { return name.trim()[0].toUpperCase(); }

function avatarEl(name, size = 28) {
  const el = document.createElement('div');
  el.className = 'avatar';
  el.style.cssText = `width:${size}px;height:${size}px;background:${avatarColor(name)};font-size:${Math.round(size*0.42)}px;`;
  el.textContent = avatarInitial(name);
  return el;
}

// ===== Emoji for items =====
const ITEM_EMOJIS = {
  milk: '🥛', bread: '🍞', eggs: '🥚', egg: '🥚', butter: '🧈',
  cheese: '🧀', apple: '🍎', banana: '🍌', orange: '🍊',
  water: '💧', juice: '🧃', coffee: '☕', tea: '🍵',
  rice: '🍚', pasta: '🍝', sugar: '🍬', salt: '🧂',
  chicken: '🍗', beef: '🥩', fish: '🐟', pork: '🥓',
  tomato: '🍅', potato: '🥔', onion: '🧅', garlic: '🧄',
  carrot: '🥕', spinach: '🥬', lettuce: '🥬', mushroom: '🍄',
  yogurt: '🫙', cream: '🥛', chocolate: '🍫', snack: '🍿',
  soap: '🧼', shampoo: '🧴', tissue: '🧻', paper: '📄',
  detergent: '🫧', bleach: '🧴', sponge: '🧽',
  default: '🛒'
};

function itemEmoji(name) {
  const lower = name.toLowerCase();
  for (const [key, val] of Object.entries(ITEM_EMOJIS)) {
    if (lower.includes(key)) return val;
  }
  return ITEM_EMOJIS.default;
}

// ===== Toast =====
function toast(msg, type = '') {
  const wrap = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✓', error: '✕', '': 'ℹ' };
  el.innerHTML = `<span>${icons[type]||'ℹ'}</span> ${msg}`;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ===== Timestamp =====
function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ===== Activity Log =====
function addLog(text, icon = '•', color = '#6B6560') {
  if (!state.roomData) return;
  state.roomData.log = state.roomData.log || [];
  state.roomData.log.unshift({ text, icon, color, time: timeNow(), id: Date.now() });
  if (state.roomData.log.length > 50) state.roomData.log.length = 50;
  renderActivity();
}

function renderActivity() {
  const el = document.getElementById('activity-log');
  const log = state.roomData?.log || [];
  if (!log.length) {
    el.innerHTML = '<p class="log-empty">No activity yet — start shopping!</p>';
    return;
  }
  el.innerHTML = log.map(entry => `
    <div class="log-entry">
      <div class="log-dot" style="background:${entry.color}"></div>
      <div class="log-text">${entry.text}</div>
      <div class="log-time">${entry.time}</div>
    </div>
  `).join('');
}

// ===== Participants =====
function renderParticipants() {
  const el = document.getElementById('participants-list');
  const participants = state.roomData?.participants || {};
  const entries = Object.entries(participants);
  if (!entries.length) { el.innerHTML = '<p style="color:var(--ink-muted);font-size:13px;text-align:center;padding:12px">No participants yet</p>'; return; }

  el.innerHTML = '';
  entries.forEach(([name, data]) => {
    const itemCount = (state.roomData?.items || []).filter(i => i.addedBy === name).length;
    const row = document.createElement('div');
    row.className = 'participant';
    row.appendChild(avatarEl(name, 32));
    const info = document.createElement('div');
    info.style.flex = '1';
    info.innerHTML = `<div class="participant-name">${name}${name === state.currentUser ? ' <span style="color:var(--ink-muted);font-weight:400;font-size:12px">(you)</span>' : ''}</div>`;
    row.appendChild(info);
    const dot = document.createElement('div');
    dot.className = 'online-dot';
    row.appendChild(dot);
    const badge = document.createElement('div');
    badge.className = 'participant-items';
    badge.textContent = `${itemCount} item${itemCount !== 1 ? 's' : ''}`;
    row.appendChild(badge);
    el.appendChild(row);
  });
}

// ===== Cart =====
function renderCart() {
  const el = document.getElementById('cart-items');
  const items = state.roomData?.items || [];

  if (!items.length) {
    el.innerHTML = `
      <div class="cart-empty">
        <div class="empty-icon">🛒</div>
        <p>Your shared cart is empty.<br>Add the first item above!</p>
      </div>`;
    return;
  }

  el.innerHTML = '';
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <div class="item-avatar">${itemEmoji(item.name)}</div>
      <div class="item-info">
        <div class="item-name">${escapeHtml(item.name)}</div>
        <div class="item-meta">
          <div class="item-added-by">
            <div class="avatar" style="width:16px;height:16px;background:${avatarColor(item.addedBy)};font-size:8px;">${avatarInitial(item.addedBy)}</div>
            ${escapeHtml(item.addedBy)}
          </div>
          ${item.price ? `<span class="item-price">$${(item.price * item.qty).toFixed(2)}</span>` : ''}
        </div>
      </div>
      <div class="item-qty-badge">×${item.qty}</div>
      <button class="btn btn-ghost btn-icon item-remove" data-idx="${idx}" title="Remove item" aria-label="Remove ${escapeHtml(item.name)}">✕</button>
    `;
    el.appendChild(row);
  });

  el.querySelectorAll('.item-remove').forEach(btn => {
    btn.addEventListener('click', () => removeItem(parseInt(btn.dataset.idx)));
  });
}

function renderSummary() {
  const items = state.roomData?.items || [];
  const total = items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  document.getElementById('summary-count').textContent = count;
  document.getElementById('summary-total').textContent = `$${total.toFixed(2)}`;

  const pct = Math.min((total / FREE_SHIP_THRESHOLD) * 100, 100);
  const bar = document.getElementById('threshold-bar');
  const fill = document.getElementById('threshold-fill');
  const label = document.getElementById('threshold-label');
  fill.style.width = `${pct}%`;

  if (total >= FREE_SHIP_THRESHOLD) {
    bar.className = 'threshold-bar met';
    label.textContent = '🎉 Free shipping unlocked!';
  } else {
    bar.className = 'threshold-bar';
    label.textContent = `$${(FREE_SHIP_THRESHOLD - total).toFixed(2)} away from free shipping`;
  }
}

function addItem() {
  const nameEl = document.getElementById('item-name');
  const priceEl = document.getElementById('item-price');
  const name = nameEl.value.trim();
  const price = parseFloat(priceEl.value) || 0;
  const qty = state.qty;

  if (!name) { toast('Please enter an item name', 'error'); nameEl.focus(); return; }

  const item = { id: Date.now(), name, price, qty, addedBy: state.currentUser, time: timeNow() };
  state.roomData.items.push(item);
  addLog(`<strong>${escapeHtml(state.currentUser)}</strong> added ${escapeHtml(name)} ×${qty}`, '➕', '#2D6A4F');
  saveRoom();
  renderCart();
  renderSummary();
  renderActivity();

  nameEl.value = '';
  priceEl.value = '';
  state.qty = 1;
  document.getElementById('qty-display').textContent = 1;
  toast(`${name} added to cart`, 'success');
  nameEl.focus();
}

function removeItem(idx) {
  const item = state.roomData.items[idx];
  if (!item) return;
  state.roomData.items.splice(idx, 1);
  addLog(`<strong>${escapeHtml(state.currentUser)}</strong> removed ${escapeHtml(item.name)}`, '➖', '#C44B4B');
  saveRoom();
  renderCart();
  renderSummary();
  renderActivity();
  toast(`${item.name} removed`);
}

// ===== Receipt =====
function generateReceipt() {
  const items = state.roomData?.items || [];
  const total = items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  const now = new Date().toLocaleString();

  // Group by participant
  const byUser = {};
  items.forEach(item => {
    if (!byUser[item.addedBy]) byUser[item.addedBy] = [];
    byUser[item.addedBy].push(item);
  });

  let rows = items.map(i => `
    <div class="receipt-row">
      <div class="r-item">${escapeHtml(i.name)}</div>
      <div class="r-qty">${i.qty}</div>
      <div class="r-price">${i.price ? '$' + (i.price * i.qty).toFixed(2) : '—'}</div>
    </div>`).join('');

  let splitRows = Object.entries(byUser).map(([user, items]) => {
    const sub = items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
    return `<div class="receipt-row"><div class="r-item">${escapeHtml(user)}</div><div class="r-price">${sub > 0 ? '$' + sub.toFixed(2) : '—'}</div></div>`;
  }).join('');

  document.getElementById('receipt-body').innerHTML = `
    <div class="receipt">
      <div class="receipt-header">
        <div class="receipt-title">🛒 CartShare</div>
        <div>Room: ${state.currentRoom}</div>
        <div>${now}</div>
      </div>
      <hr class="receipt-divider">
      <div class="receipt-row" style="font-weight:600">
        <div class="r-item">ITEM</div><div class="r-qty">QTY</div><div class="r-price">TOTAL</div>
      </div>
      <hr class="receipt-divider">
      ${rows || '<div style="color:var(--ink-muted)">No items in cart</div>'}
      <hr class="receipt-divider">
      <div class="receipt-row receipt-total">
        <div class="r-item">GRAND TOTAL</div>
        <div class="r-price">$${total.toFixed(2)}</div>
      </div>
      <hr class="receipt-divider">
      <div style="font-weight:600;margin-bottom:4px">SPLIT BY MEMBER</div>
      ${splitRows || '<div style="color:var(--ink-muted)">N/A</div>'}
      <hr class="receipt-divider">
      <div class="receipt-footer">
        ${items.length} item(s) · ${Object.keys(byUser).length} participant(s)<br>
        Generated by CartShare
      </div>
    </div>`;
  document.getElementById('modal-receipt').classList.add('open');
}

function printReceipt() {
  window.print();
}

// ===== Login / Join =====
function setTab(tab) {
  state.tab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('create-fields').style.display = tab === 'create' ? 'block' : 'none';
  document.getElementById('join-code-field').style.display = tab === 'join' ? 'block' : 'none';
  document.getElementById('login-btn').textContent = tab === 'create' ? 'Create Room' : 'Join Room';
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function handleLogin() {
  const name = document.getElementById('login-name').value.trim();
  if (!name) { toast('Enter your name', 'error'); document.getElementById('login-name').focus(); return; }

  if (state.tab === 'create') {
    const roomName = document.getElementById('room-name').value.trim() || 'Our Cart';
    const code = generateCode();
    const rooms = loadRooms();
    rooms[code] = {
      name: roomName,
      code,
      createdAt: Date.now(),
      createdBy: name,
      participants: { [name]: { joinedAt: Date.now() } },
      items: [],
      log: [{ text: `<strong>${escapeHtml(name)}</strong> created the room`, icon: '🎉', color: '#2D6A4F', time: timeNow(), id: Date.now() }]
    };
    saveRooms(rooms);
    enterRoom(name, code, rooms[code]);
    toast(`Room ${code} created!`, 'success');
  } else {
    const code = document.getElementById('room-code').value.trim().toUpperCase();
    if (code.length < 4) { toast('Enter a valid room code', 'error'); return; }
    const rooms = loadRooms();
    if (!rooms[code]) { toast('Room not found. Check the code and try again.', 'error'); return; }
    rooms[code].participants[name] = { joinedAt: Date.now() };
    rooms[code].log = rooms[code].log || [];
    rooms[code].log.unshift({ text: `<strong>${escapeHtml(name)}</strong> joined the room`, icon: '👋', color: '#52B788', time: timeNow(), id: Date.now() });
    saveRooms(rooms);
    enterRoom(name, code, rooms[code]);
    toast(`Joined room ${code}!`, 'success');
  }
}

function enterRoom(name, code, roomData) {
  state.currentUser = name;
  state.currentRoom = code;
  state.roomData = roomData;

  initChannel(code);
  if (channel) channel.postMessage({ type: 'join', user: name });

  // Update header
  document.getElementById('header-user').innerHTML = '';
  document.getElementById('header-user').appendChild(avatarEl(name, 28));
  const nameSpan = document.createElement('span');
  nameSpan.textContent = name;
  document.getElementById('header-user').appendChild(nameSpan);
  document.getElementById('room-badge').textContent = code;
  document.getElementById('room-display-name').textContent = roomData.name;

  showScreen('app');
  renderCart();
  renderSummary();
  renderParticipants();
  renderActivity();
  document.getElementById('item-name').focus();
}

function leaveRoom() {
  if (channel) { channel.close(); channel = null; }
  state.currentUser = null;
  state.currentRoom = null;
  state.roomData = null;
  showScreen('login');
  document.getElementById('login-name').value = '';
  document.getElementById('room-code').value = '';
}

// ===== Screens =====
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${name}`).classList.add('active');
}

// ===== Utility =====
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  // Tab toggle
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });
  setTab('join');

  // Login
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('login-name').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
  document.getElementById('room-code').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });

  // Add item
  document.getElementById('add-item-btn').addEventListener('click', addItem);
  document.getElementById('item-name').addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });
  document.getElementById('item-price').addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });

  // Qty control
  document.getElementById('qty-minus').addEventListener('click', () => {
    if (state.qty > 1) { state.qty--; document.getElementById('qty-display').textContent = state.qty; }
  });
  document.getElementById('qty-plus').addEventListener('click', () => {
    state.qty++;
    document.getElementById('qty-display').textContent = state.qty;
  });

  // Receipt
  document.getElementById('receipt-btn').addEventListener('click', generateReceipt);
  document.getElementById('print-btn').addEventListener('click', printReceipt);
  document.getElementById('close-receipt').addEventListener('click', () => {
    document.getElementById('modal-receipt').classList.remove('open');
  });
  document.getElementById('modal-receipt').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-receipt'))
      document.getElementById('modal-receipt').classList.remove('open');
  });

  // Leave room
  document.getElementById('leave-btn').addEventListener('click', leaveRoom);

  // Storage events (cross-tab sync fallback)
  window.addEventListener('storage', e => {
    if (e.key === STORAGE_KEY && state.currentRoom) {
      const rooms = loadRooms();
      if (rooms[state.currentRoom]) {
        state.roomData = rooms[state.currentRoom];
        renderCart();
        renderSummary();
        renderParticipants();
        renderActivity();
      }
    }
  });
});
