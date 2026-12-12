/* Clipboard Online — 后台管理（用户与数据） */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  const P = (d) => `<path d="${d}"/>`;
  const ICONS = {
    clip: P('M8 7v9a4 4 0 0 0 8 0V6a2.5 2.5 0 0 0-5 0v9.5a1 1 0 0 0 2 0V8'),
    plus: P('M12 5v14M5 12h14'),
    search: '<circle cx="11" cy="11" r="6.5"/>' + P('m20 20-4.2-4.2'),
    text: P('M5 6h14M5 11h14M5 16h9'),
    file: P('M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5'),
    trash: P('M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3'),
    check: P('m5 12.5 4.5 4.5L19 7.5'),
    sun: '<circle cx="12" cy="12" r="4"/>' + P('M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
    moon: P('M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'),
    auto: '<circle cx="12" cy="12" r="8"/>' + '<path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    alert: P('M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.4v.1'),
    x: P('M6 6l12 12M18 6 6 18'),
    logout: P('M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9'),
    lock: P('M8 11V8a4 4 0 0 1 8 0v3M7 11h10v10H7z'),
    globe: '<circle cx="12" cy="12" r="9"/>' + P('M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18'),
    user: '<circle cx="12" cy="9" r="3.5"/>' + P('M5 20a7 7 0 0 1 14 0'),
    users: '<circle cx="9" cy="9" r="3.2"/>' + P('M3 20a6 6 0 0 1 12 0M16 6.2a3 3 0 0 1 0 5.6M17.5 14.2A6 6 0 0 1 21 20'),
    share: P('M16 6a3 3 0 1 0-2.8-4M16 6l-8 5M8 11a3 3 0 1 0 0 2M8 13l8 5M16 18a3 3 0 1 0 0 0.01'),
    key: '<circle cx="8" cy="15" r="4"/>' + P('M11 12l9-9M16 7l2 2M19 4l2 2'),
    db: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/>' + P('M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8'),
    gear: '<circle cx="12" cy="12" r="3"/>' + P('M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1'),
    chart: P('M4 20V10M10 20V4M16 20v-7M22 20H2'),
    shield: P('M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z'),
    ban: '<circle cx="12" cy="12" r="9"/>' + P('M5.6 5.6l12.8 12.8'),
    edit: P('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'),
    eye: P('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z') + '<circle cx="12" cy="12" r="3"/>',
    download: P('M12 4v12M7 11l5 5 5-5M4 20h16'),
    broom: P('M14 4l6 6M9.5 8.5l6 6M3 21l6.5-12.5 6 6z'),
    back: P('M10 6l-6 6 6 6M4 12h16'),
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  };
  const iconSVG = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  function icon(n) { const s = h('span', { class: 'ico' }); s.innerHTML = iconSVG(n); return s; }
  function hydrateIcons(root = document) { $$('.ico[data-i]', root).forEach((e) => { e.innerHTML = iconSVG(e.dataset.i); }); }

  function fmtSize(n) {
    if (!n) return '0 B';
    const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; let v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)) + ' ' + u[i];
  }
  const pad = (n) => String(n).padStart(2, '0');
  function fmtDate(ts) { if (!ts) return '—'; const d = new Date(ts * 1000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  function fmtAgo(ts) {
    if (!ts) return '从未';
    const s = Date.now() / 1000 - ts;
    if (s < 60) return '刚刚';
    if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
    if (s < 86400) return Math.floor(s / 3600) + ' 小时前';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' 天前';
    return fmtDate(ts).slice(0, 10);
  }

  async function api(path, opt = {}) {
    const init = { method: opt.method || 'GET', credentials: 'same-origin', headers: {} };
    if (opt.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opt.body); }
    const r = await fetch(path, init);
    let data = null; try { data = await r.json(); } catch (_) {}
    if (!r.ok) {
      const msg = data && (data.error || data.detail);
      const e = new Error(msg || `请求失败 (${r.status})`); e.status = r.status; throw e;
    }
    return data;
  }

  function toast(msg, kind = 'ok') {
    const box = $('#toasts');
    while (box.children.length >= 3) box.firstChild.remove();
    const t = h('div', { class: 'toast' + (kind === 'err' ? ' err' : '') }, h('span', { class: 't-ico' }, icon(kind === 'err' ? 'x' : 'check')), h('span', { text: msg }));
    box.append(t);
    setTimeout(() => { if (!t.isConnected) return; t.classList.add('out'); setTimeout(() => t.remove(), 320); }, kind === 'err' ? 3800 : 2400);
  }

  /* ---------- sheet ---------- */
  const sheetRoot = $('#sheet'), sheetBody = $('#sheetBody');
  function showSheet(node) {
    const first = sheetRoot.hidden;
    node.classList.add('swap');
    sheetBody.replaceChildren(node);
    if (first) {
      sheetRoot.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => requestAnimationFrame(() => sheetRoot.classList.add('open')));
    }
    sheetBody.scrollTop = 0;
    const f = $('input', node); if (f) setTimeout(() => f.focus(), 60);
  }
  function closeSheet() {
    if (sheetRoot.hidden) return;
    sheetRoot.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => { if (!sheetRoot.classList.contains('open')) { sheetRoot.hidden = true; sheetBody.replaceChildren(); } }, 380);
  }
  $('.scrim', sheetRoot).addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  function btnBusy(b, on) { b.disabled = on; if (on) { b.dataset.t = b.textContent; b.replaceChildren(h('span', { class: 'spin' })); } else if (b.dataset.t != null) b.textContent = b.dataset.t; }

  // 二次确认（危险操作）：可选要求输入用户名
  function confirmBox({ title, desc, okText = '确定', danger = true, typeToConfirm, onOk }) {
    const err = h('p', { class: 'err', hidden: true });
    const inp = typeToConfirm ? h('input', { type: 'text', autocomplete: 'off', placeholder: typeToConfirm, 'aria-label': '输入确认' }) : null;
    const ok = h('button', { type: 'button', class: 'btn ' + (danger ? 'btn--danger' : 'btn--accent'), text: okText });
    ok.addEventListener('click', async () => {
      if (inp && inp.value.trim() !== typeToConfirm) { err.textContent = `请输入「${typeToConfirm}」以确认`; err.hidden = false; return; }
      btnBusy(ok, true);
      try { await onOk(); closeSheet(); } catch (e) { err.textContent = e.message; err.hidden = false; btnBusy(ok, false); }
    });
    showSheet(h('div', {},
      danger ? h('div', { class: 'confirm-ico' }, icon('alert')) : null,
      h('h2', { id: 'sheetTitle', text: title }),
      h('p', { class: 'lead', text: desc }),
      inp ? h('div', { class: 'auth-form' }, h('label', { class: 'field' }, h('span', { text: `输入「${typeToConfirm}」确认` }), inp)) : null,
      err,
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', text: '取消', onclick: closeSheet }), ok)));
  }

  // 表单弹窗
  function formBox({ title, lead, fields, okText = '保存', onOk }) {
    const err = h('p', { class: 'err', hidden: true });
    const inputs = {};
    const rows = fields.map((f) => {
      if (f.type === 'checkbox') {
        const c = h('input', { type: 'checkbox', class: 'batch-ck', checked: !!f.value });
        inputs[f.name] = c;
        return h('label', { class: 'adm-check' }, c, h('span', { text: f.label }));
      }
      const i = h('input', { type: f.type || 'text', value: f.value || '', autocomplete: f.autocomplete || 'off', placeholder: f.placeholder || '', minlength: f.min, maxlength: f.max });
      inputs[f.name] = i;
      return h('label', { class: 'field' }, h('span', { text: f.label }), i);
    });
    const ok = h('button', { type: 'submit', class: 'btn btn--accent', text: okText });
    const form = h('form', { class: 'auth-form' }, ...rows, err, h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', text: '取消', onclick: closeSheet }), ok));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); err.hidden = true;
      const vals = {}; for (const [k, i] of Object.entries(inputs)) vals[k] = i.type === 'checkbox' ? i.checked : i.value;
      btnBusy(ok, true);
      try { await onOk(vals); closeSheet(); } catch (ex) { err.textContent = ex.message; err.hidden = false; btnBusy(ok, false); }
    });
    showSheet(h('div', {}, h('h2', { id: 'sheetTitle', text: title }), lead ? h('p', { class: 'lead', text: lead }) : null, form));
  }

  function genPassword() {
    const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const a = new Uint32Array(12); crypto.getRandomValues(a);
    return Array.from(a, (x) => cs[x % cs.length]).join('');
  }

  /* ---------- state ---------- */
  const S = {
    me: null, ov: null, users: [], tab: 'overview',
    uq: '', ufilter: 'all',
    d: { q: '', owner: '', type: '', status: 'active', vis: '', sort: 'new', items: [], total: 0, bytes: 0, sel: new Set(), loading: false },
  };

  /* ---------- tabs ---------- */
  function setTab(tab, push = true) {
    S.tab = tab;
    $$('[data-tab]').forEach((b) => { if (b.tagName === 'BUTTON') b.classList.toggle('on', b.dataset.tab === tab); });
    $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    if (push) history.replaceState(null, '', '#' + tab);
    if (tab === 'overview') renderOverview();
    if (tab === 'users') { renderUsers(); loadUsers(); }
    if (tab === 'data') { renderData(); loadItems(); }
    if (tab === 'settings') renderSettings();
    window.scrollTo({ top: 0 });
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t && t.tagName === 'BUTTON') { e.preventDefault(); setTab(t.dataset.tab); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'new-user') openNewUser();
    if (a.dataset.act === 'close-sheet') closeSheet();
  });

  /* ---------- overview ---------- */
  async function loadOverview() {
    S.ov = await api('/api/admin/overview');
    const o = S.ov;
    const side = $('#statsSide');
    side.querySelector('[data-s="users"]').textContent = o.users;
    side.querySelector('[data-s="items"]').textContent = o.items;
    side.querySelector('[data-s="bytes"]').textContent = fmtSize(o.bytes);
    side.querySelector('[data-s="online"]').textContent = o.online;
    if (S.tab === 'overview') renderOverview();
    if (S.tab === 'settings') renderSettings();
  }

  function statBox(label, value, sub, cls) {
    return h('div', { class: 'adm-stat' + (cls ? ' ' + cls : '') }, h('dt', { text: label }), h('dd', { text: value }), sub ? h('small', { text: sub }) : null);
  }

  function renderOverview() {
    const p = $('[data-panel="overview"]');
    const o = S.ov;
    if (!o) { p.replaceChildren(h('div', { class: 'skel' }, h('div', { class: 'sk sk-a' }), h('div', { class: 'sk sk-b' }))); return; }
    const kids = [
      h('h2', { class: 'adm-h', text: '概览' }),
      h('dl', { class: 'adm-stats' },
        statBox('用户', String(o.users), `${o.admins} 位管理员${o.disabled ? ` · ${o.disabled} 停用` : ''}`, 'is-sun'),
        statBox('有效条目', String(o.items), `文本 ${o.text_items} · 文件 ${o.file_items}`),
        statBox('占用空间', fmtSize(o.bytes), `公共 ${o.public_items} · 私有 ${o.private_items}`),
        statBox('回收站', String(o.trash_items), fmtSize(o.trash_bytes)),
        statBox('分享链接', String(o.shares), '当前有效'),
        statBox('密码库', String(o.vaults), '已创建（端到端加密）'),
        statBox('在线连接', String(o.online), '实时 WebSocket'),
        statBox('注册', o.register ? '开放' : '关闭', o.register === o.register_env ? '跟随环境变量' : '后台已修改', o.register ? 'is-lime' : 'is-pink')),
    ];
    if (o.disk) {
      const pct = Math.min(100, Math.round((o.disk.used / o.disk.total) * 100));
      kids.push(h('div', { class: 'card adm-disk' },
        h('div', { class: 'card-head' }, h('span', { class: 'chip chip--file' }, icon('db'), '磁盘'), h('span', { class: 'meta', text: `${fmtSize(o.disk.used)} / ${fmtSize(o.disk.total)} · 剩余 ${fmtSize(o.disk.free)}` })),
        h('div', { class: 'adm-bar' + (pct > 90 ? ' hot' : '') }, h('i', { style: `width:${pct}%` })),
        h('p', { class: 'hint', text: `上传文件 ${fmtSize(o.uploads_bytes)} · 缩略图 ${fmtSize(o.thumbs_bytes)} · 单文件上限 ${fmtSize(o.max_upload)}` })));
    }
    const top = [...S.users].sort((a, b) => (b.bytes + b.trash_bytes) - (a.bytes + a.trash_bytes)).slice(0, 5);
    kids.push(h('h2', { class: 'adm-h', text: '占用最多的用户' }));
    if (!S.users.length) kids.push(h('p', { class: 'hint', text: '加载中…' }));
    else {
      const max = Math.max(1, ...top.map((u) => u.bytes + u.trash_bytes));
      kids.push(h('ol', { class: 'adm-rank' }, top.map((u) => h('li', {},
        h('button', { type: 'button', onclick: () => { S.d.owner = u.id; S.d.status = 'active'; setTab('data'); } },
          h('span', { class: 'avatar', text: u.username.slice(0, 1).toUpperCase() }),
          h('span', { class: 'adm-rank-main' }, h('b', { text: u.username }), h('span', { class: 'adm-bar sm' }, h('i', { style: `width:${Math.round(((u.bytes + u.trash_bytes) / max) * 100)}%` }))),
          h('span', { class: 'meta', text: `${u.items} 条 · ${fmtSize(u.bytes + u.trash_bytes)}` }))))));
    }
    kids.push(h('p', { class: 'hint adm-foot', text: `服务器版本 ${o.version} · 实例 ${o.instance}` }));
    p.replaceChildren(...kids);
  }

  /* ---------- users ---------- */
  async function loadUsers() {
    try {
      const r = await api('/api/admin/users');
      S.users = r.users;
      if (S.tab === 'users') renderUserList();
      if (S.tab === 'overview') renderOverview();
      if (S.tab === 'data') renderOwnerSelect();
    } catch (e) { toast(e.message, 'err'); }
  }

  function renderUsers() {
    const p = $('[data-panel="users"]');
    const q = h('input', { type: 'search', placeholder: '搜索用户名', autocomplete: 'off', value: S.uq, 'aria-label': '搜索用户' });
    q.addEventListener('input', () => { S.uq = q.value.trim().toLowerCase(); renderUserList(); });
    const fl = [['all', '全部'], ['admin', '管理员'], ['disabled', '已停用'], ['online', '在线']];
    const scope = h('div', { class: 'scope', role: 'tablist', 'aria-label': '筛选' }, fl.map(([k, t]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.ufilter === k), 'data-uf': k, onclick: () => { S.ufilter = k; $$('[data-uf]', p).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.uf === k))); renderUserList(); } }, t, h('em', { 'data-uc': k }))));
    p.replaceChildren(
      h('div', { class: 'toolbar' },
        h('label', { class: 'search' }, icon('search'), q),
        scope,
        h('button', { type: 'button', class: 'btn btn--accent adm-new', onclick: openNewUser }, icon('plus'), h('span', { text: '新建用户' }))),
      h('ol', { class: 'list', id: 'userList' }));
    renderUserList();
  }

  function userMatches(u) {
    if (S.uq && !u.username.toLowerCase().includes(S.uq)) return false;
    if (S.ufilter === 'admin') return u.is_admin;
    if (S.ufilter === 'disabled') return u.disabled;
    if (S.ufilter === 'online') return u.online > 0;
    return true;
  }

  function renderUserList() {
    const list = $('#userList'); if (!list) return;
    const counts = { all: S.users.length, admin: S.users.filter((u) => u.is_admin).length, disabled: S.users.filter((u) => u.disabled).length, online: S.users.filter((u) => u.online > 0).length };
    $$('[data-uc]').forEach((e) => { e.textContent = counts[e.dataset.uc] || ''; });
    const rows = S.users.filter(userMatches);
    if (!rows.length) { list.replaceChildren(h('li', { class: 'empty' }, h('p', { text: S.users.length ? '没有符合条件的用户' : '加载中…' }))); return; }
    list.replaceChildren(...rows.map(userCard));
  }

  function userCard(u) {
    const me = S.me && u.id === S.me.id;
    const chips = [];
    if (u.is_admin) chips.push(h('span', { class: 'chip adm-chip-admin' }, icon('shield'), '管理员'));
    if (u.disabled) chips.push(h('span', { class: 'chip adm-chip-off' }, icon('ban'), '已停用'));
    if (u.online) chips.push(h('span', { class: 'chip chip--text' }, h('i', { class: 'adm-dot' }), `在线 ${u.online}`));
    if (me) chips.push(h('span', { class: 'chip chip--pub', text: '我' }));
    const facts = [
      `${u.items} 条`, fmtSize(u.bytes),
      u.trash_items ? `回收站 ${u.trash_items}` : null,
      u.shares ? `分享 ${u.shares}` : null,
      u.vault ? `密码库 ${u.vault_items}` : null,
      u.devices ? `设备 ${u.devices}` : null,
    ].filter(Boolean);
    const art = h('article', { class: 'card adm-user' + (u.disabled ? ' is-off' : '') },
      h('div', { class: 'card-head' },
        h('span', { class: 'avatar', text: u.username.slice(0, 1).toUpperCase() }),
        h('b', { class: 'adm-name', text: u.username }),
        ...chips),
      h('p', { class: 'adm-facts', text: facts.join(' · ') }),
      h('p', { class: 'meta adm-sub', text: `注册 ${fmtDate(u.created_at).slice(0, 10)} · 最近登录 ${fmtAgo(u.last_login_at)}${u.last_login_ip ? ' · ' + u.last_login_ip : ''}` }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => { S.d.owner = u.id; S.d.status = 'active'; S.d.q = ''; setTab('data'); } }, icon('db'), h('span', { text: '数据' })),
        h('button', { type: 'button', class: 'btn', onclick: () => openResetPw(u) }, icon('key'), h('span', { text: '重置密码' })),
        h('button', { type: 'button', class: 'btn', onclick: () => openUserMenu(u) }, icon('more'), h('span', { text: '更多' }))));
    return h('li', { class: 'slot' }, h('div', { class: 'slot-in' }, art));
  }

  async function patchUser(u, body, msg) {
    await api('/api/admin/users/' + encodeURIComponent(u.id), { method: 'PATCH', body });
    toast(msg);
    await Promise.all([loadUsers(), loadOverview()]);
  }

  function openNewUser() {
    formBox({
      title: '新建用户', lead: '建好后把用户名和密码发给对方，对方登录后可以自己改密码。', okText: '创建',
      fields: [
        { name: 'username', label: '用户名', placeholder: '2–32 位', max: 32 },
        { name: 'password', label: '初始密码', value: genPassword(), min: 6, max: 128 },
        { name: 'is_admin', label: '设为管理员', type: 'checkbox' },
      ],
      onOk: async (v) => {
        await api('/api/admin/users', { method: 'POST', body: { username: v.username.trim(), password: v.password, is_admin: v.is_admin } });
        toast(`已创建 ${v.username.trim()}`);
        await Promise.all([loadUsers(), loadOverview()]);
      },
    });
  }

  function openResetPw(u) {
    const me = S.me && u.id === S.me.id;
    formBox({
      title: `重置 ${u.username} 的密码`,
      lead: me ? '改完后你其他设备上的登录会失效，当前页面保持登录。' : '改完后该用户所有设备会立即退出登录，需要用新密码重新登录。',
      okText: '重置密码',
      fields: [{ name: 'password', label: '新密码', value: genPassword(), min: 6, max: 128 }],
      onOk: (v) => patchUser(u, { password: v.password }, '密码已重置'),
    });
  }

  function openUserMenu(u) {
    const me = S.me && u.id === S.me.id;
    const row = (ico, cls, title, sub, fn, disabled) => h('button', { type: 'button', class: cls === 'pk-all' ? 'danger-row' : null, disabled: disabled || null, onclick: fn },
      h('span', { class: 'pk-ico ' + cls }, icon(ico)), h('span', {}, h('b', { text: title }), h('small', { text: sub })));
    showSheet(h('div', {},
      h('h2', { id: 'sheetTitle', text: '@' + u.username }),
      h('p', { class: 'lead', text: `注册于 ${fmtDate(u.created_at)} · ${u.items} 条 · ${fmtSize(u.bytes)}` }),
      h('div', { class: 'pick' },
        row('edit', 'pk-text', '修改用户名', '他的条目上显示的名字会一起改', () => formBox({
          title: '修改用户名', fields: [{ name: 'username', label: '新用户名', value: u.username, max: 32 }],
          onOk: (v) => patchUser(u, { username: v.username.trim() }, '用户名已修改'),
        })),
        row('shield', 'pk-file', u.is_admin ? '取消管理员' : '设为管理员', u.admin_by_env ? '由环境变量 CLIP_ADMIN 指定，不能在这里取消' : (u.is_admin ? '收回后台权限' : '可以进入后台管理用户和数据'),
          () => patchUser(u, { is_admin: !u.is_admin }, u.is_admin ? '已取消管理员' : '已设为管理员').then(closeSheet).catch((e) => toast(e.message, 'err')),
          me || (u.is_admin && u.admin_by_env)),
        row('logout', 'pk-file', '强制下线', '让他所有设备立即退出登录', () => confirmBox({
          title: `让 ${u.username} 下线？`, desc: '他的所有设备会立即退出登录，账号和数据不受影响，可以重新登录。', okText: '强制下线', danger: false,
          onOk: () => patchUser(u, { logout: true }, '已强制下线'),
        }), me),
        u.disabled
          ? row('check', 'pk-text', '启用账号', '恢复登录和使用', () => patchUser(u, { disabled: false }, '账号已启用').then(closeSheet).catch((e) => toast(e.message, 'err')))
          : row('ban', 'pk-file', '停用账号', '立即下线且不能再登录，数据保留', () => confirmBox({
            title: `停用 ${u.username}？`, desc: '他会立即退出登录，之后也无法登录。数据全部保留，随时可以重新启用。', okText: '停用',
            onOk: () => patchUser(u, { disabled: true }, '账号已停用'),
          }), me),
        row('trash', 'pk-all', '删除账号', '连同全部条目、文件和密码库一起删除', () => confirmBox({
          title: `删除 ${u.username}？`,
          desc: `会永久删除该账号以及他的 ${u.items + u.trash_items} 条内容（${fmtSize(u.bytes + u.trash_bytes)}）、密码库、设备和推送设置，无法恢复。`,
          okText: '永久删除', typeToConfirm: u.username,
          onOk: async () => {
            const r = await api('/api/admin/users/' + encodeURIComponent(u.id), { method: 'DELETE' });
            toast(`已删除 ${u.username}（${r.removed_items} 条内容）`);
            await Promise.all([loadUsers(), loadOverview()]);
          },
        }), me)),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', text: '关闭', onclick: closeSheet }))));
  }

  /* ---------- data ---------- */
  function renderOwnerSelect() {
    const sel = $('#ownerSel'); if (!sel) return;
    sel.replaceChildren(h('option', { value: '' }, '全部用户'), ...S.users.map((u) => h('option', { value: u.id, selected: u.id === S.d.owner || null }, u.username)));
    if (S.d.owner && !S.users.some((u) => u.id === S.d.owner)) S.d.owner = '';
    sel.value = S.d.owner;
  }

  function renderData() {
    const p = $('[data-panel="data"]');
    const D = S.d;
    let timer;
    const q = h('input', { type: 'search', placeholder: '搜索内容、文件名或用户名', autocomplete: 'off', value: D.q, 'aria-label': '搜索数据' });
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { D.q = q.value.trim(); loadItems(); }, 250); });
    const st = [['active', '有效'], ['shared', '已分享'], ['trash', '回收站'], ['all', '全部']];
    const scope = h('div', { class: 'scope', role: 'tablist', 'aria-label': '状态' }, st.map(([k, t]) =>
      h('button', { type: 'button', role: 'tab', 'aria-selected': String(D.status === k), 'data-ds': k, onclick: () => { D.status = k; $$('[data-ds]', p).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.ds === k))); loadItems(); } }, t)));
    const mkSel = (id, opts, val, on, label) => {
      const s = h('select', { class: 'adm-sel', id, 'aria-label': label }, opts.map(([v, t]) => h('option', { value: v, selected: v === val || null }, t)));
      s.addEventListener('change', () => on(s.value)); return s;
    };
    const owner = h('select', { class: 'adm-sel', id: 'ownerSel', 'aria-label': '用户' });
    owner.addEventListener('change', () => { D.owner = owner.value; loadItems(); });
    p.replaceChildren(
      h('div', { class: 'toolbar' },
        h('label', { class: 'search' }, icon('search'), q),
        scope,
        h('div', { class: 'adm-filters' },
          owner,
          mkSel('typeSel', [['', '全部类型'], ['text', '文本'], ['file', '文件']], D.type, (v) => { D.type = v; loadItems(); }, '类型'),
          mkSel('visSel', [['', '公共 + 私有'], ['public', '公共'], ['private', '私有']], D.vis, (v) => { D.vis = v; loadItems(); }, '可见性'),
          mkSel('sortSel', [['new', '最新'], ['old', '最早'], ['size', '最大']], D.sort, (v) => { D.sort = v; loadItems(); }, '排序'))),
      h('p', { class: 'statline adm-statline', id: 'dataStat' }),
      h('ol', { class: 'list', id: 'dataList' }),
      h('div', { class: 'adm-more', id: 'dataMore' }),
      h('div', { class: 'batch-bar', id: 'dataBatch', hidden: true }));
    renderOwnerSelect();
    renderItems();
  }

  async function loadItems(more = false) {
    const D = S.d;
    if (!more) { D.sel.clear(); D.items = []; }
    D.loading = true; renderItems();
    const qs = new URLSearchParams({ q: D.q, owner: D.owner, type: D.type, vis: D.vis, status: D.status, sort: D.sort, offset: String(more ? D.items.length : 0), limit: '50' });
    try {
      const r = await api('/api/admin/items?' + qs);
      D.items = more ? D.items.concat(r.items) : r.items; D.total = r.total; D.bytes = r.total_bytes;
    } catch (e) { toast(e.message, 'err'); }
    D.loading = false; renderItems();
  }

  function itemCard(it) {
    const D = S.d;
    const ck = h('input', { type: 'checkbox', class: 'batch-ck', checked: D.sel.has(it.uuid) || null, 'aria-label': '选择此条目' });
    const art = h('article', { class: 'card ' + (it.type === 'text' ? 'card--text' : 'card--file') + (D.sel.has(it.uuid) ? ' is-sel' : '') });
    ck.addEventListener('change', () => { if (ck.checked) D.sel.add(it.uuid); else D.sel.delete(it.uuid); art.classList.toggle('is-sel', ck.checked); renderBatch(); });
    const chips = [
      h('span', { class: 'chip ' + (it.type === 'text' ? 'chip--text' : 'chip--file') }, icon(it.type === 'text' ? 'text' : 'file'), it.type === 'text' ? (it.encrypted ? '加密文本' : '文本') : '文件'),
      h('span', { class: 'chip ' + (it.visibility === 'public' ? 'chip--pub' : 'chip--priv') }, icon(it.visibility === 'public' ? 'globe' : 'lock'), it.visibility === 'public' ? '公共' : '私有'),
    ];
    if (it.has_share) chips.push(h('span', { class: 'chip adm-chip-admin' }, icon('share'), `分享 ${it.share_views}${it.share_max_views ? '/' + it.share_max_views : ''}`));
    if (it.deleted_at) chips.push(h('span', { class: 'chip adm-chip-off' }, icon('trash'), '回收站'));
    if (it.expires_at) chips.push(h('span', { class: 'exp-pill' }, `到期 ${fmtDate(it.expires_at).slice(5)}`));
    const body = it.type === 'text'
      ? h('p', { class: 'text-body adm-preview' + (it.encrypted ? ' muted' : ''), text: it.preview + (it.length > 300 ? '…' : '') })
      : h('div', { class: 'adm-file' }, icon('file'), h('div', { class: 'fmeta' }, h('div', { class: 'fname', text: it.filename }), h('div', { class: 'fsub', text: `${fmtSize(it.size)} · ${it.mime || ''}` })));
    const actions = [h('button', { type: 'button', class: 'btn', onclick: () => openItem(it) }, icon('eye'), h('span', { text: '查看' }))];
    if (it.has_share) actions.push(h('button', { type: 'button', class: 'btn', onclick: () => confirmBox({
      title: '撤销分享链接？', desc: '这条内容的分享链接会立即失效，内容本身保留。', okText: '撤销', danger: false,
      onOk: async () => { await api(`/api/admin/items/${encodeURIComponent(it.uuid)}/unshare`, { method: 'POST' }); toast('分享已撤销'); loadItems(); loadOverview(); },
    }) }, icon('x'), h('span', { text: '撤销分享' })));
    actions.push(h('button', { type: 'button', class: 'btn btn--del', onclick: () => delItems([it.uuid]) }, icon('trash'), h('span', { text: '删除' })));
    art.append(
      h('div', { class: 'card-head' }, ck, ...chips, h('span', { class: 'owner', text: '@' + (it.owner_username || '?') })),
      body,
      h('p', { class: 'meta adm-sub', text: `${fmtDate(it.created)}${it.type === 'text' ? ' · ' + fmtSize(it.size) : ''}${it.source ? ' · 来自 ' + it.source : ''}` }),
      h('div', { class: 'actions' }, actions));
    return h('li', { class: 'slot' }, h('div', { class: 'slot-in' }, art));
  }

  function renderItems() {
    const D = S.d, list = $('#dataList'); if (!list) return;
    const owner = S.users.find((u) => u.id === D.owner);
    $('#dataStat').textContent = D.loading && !D.items.length ? '加载中…' : `${owner ? '@' + owner.username + ' · ' : ''}共 ${D.total} 条 · ${fmtSize(D.bytes)}`;
    if (!D.items.length) {
      list.replaceChildren(D.loading ? h('li', { class: 'skel' }, h('div', { class: 'sk sk-a' }), h('div', { class: 'sk sk-b' })) : h('li', { class: 'empty' }, h('h2', { text: '没有数据' }), h('p', { text: '换个筛选条件试试。' })));
    } else list.replaceChildren(...D.items.map(itemCard));
    const more = $('#dataMore');
    more.replaceChildren(D.items.length < D.total ? h('button', { type: 'button', class: 'btn btn--block', disabled: D.loading || null, onclick: () => loadItems(true) }, D.loading ? '加载中…' : `加载更多（还有 ${D.total - D.items.length} 条）`) : '');
    renderBatch();
  }

  function renderBatch() {
    const D = S.d, bar = $('#dataBatch'); if (!bar) return;
    const n = D.sel.size;
    bar.hidden = !n;
    const allSel = D.items.length && D.items.every((i) => D.sel.has(i.uuid));
    bar.replaceChildren(
      h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { if (allSel) D.sel.clear(); else D.items.forEach((i) => D.sel.add(i.uuid)); renderItems(); } }, allSel ? '取消全选' : '全选本页'),
      h('span', { class: 'adm-batch-n', text: n ? `已选 ${n} 条` : '' }),
      h('button', { type: 'button', class: 'btn btn--danger', disabled: !n || null, onclick: () => delItems([...D.sel]) }, icon('trash'), h('span', { text: '彻底删除' })));
  }

  function delItems(ids) {
    const items = S.d.items.filter((i) => ids.includes(i.uuid));
    const bytes = items.reduce((s, i) => s + (i.size || 0), 0);
    confirmBox({
      title: ids.length > 1 ? `彻底删除 ${ids.length} 条？` : '彻底删除这条内容？',
      desc: `会直接删除（不进回收站）${bytes ? '，释放 ' + fmtSize(bytes) : ''}，用户那边也会同步消失，无法恢复。`,
      okText: '彻底删除',
      onOk: async () => {
        const r = await api('/api/admin/items/delete', { method: 'POST', body: { uuids: ids } });
        toast(`已删除 ${r.removed} 条`);
        S.d.sel.clear(); loadItems(); loadOverview(); loadUsers();
      },
    });
  }

  async function openItem(it) {
    const kids = [h('h2', { id: 'sheetTitle', text: it.type === 'text' ? '文本内容' : it.filename }),
      h('p', { class: 'lead', text: `@${it.owner_username} · ${it.visibility === 'public' ? '公共' : '私有'} · ${fmtDate(it.created)} · ${fmtSize(it.size)}` })];
    const box = h('div', {}, h('p', { class: 'hint', text: '加载中…' }));
    kids.push(box);
    const dl = it.type === 'file' ? h('a', { class: 'btn btn--accent', href: `/api/admin/items/${encodeURIComponent(it.uuid)}/file`, download: '' }, icon('download'), h('span', { text: '下载' })) : null;
    kids.push(h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', text: '关闭', onclick: closeSheet }), dl));
    showSheet(h('div', {}, ...kids));
    try {
      if (it.type === 'text') {
        const r = await api('/api/admin/items/' + encodeURIComponent(it.uuid));
        box.replaceChildren(h('pre', { class: 'preview mono adm-full', text: it.encrypted ? '这条内容在客户端端到端加密，服务器上只有密文，无法查看。' : (r.item.content || '') }));
      } else {
        const src = `/api/admin/items/${encodeURIComponent(it.uuid)}/file?inline=1`;
        if (it.previewable === 'image') box.replaceChildren(h('img', { class: 'adm-img', src, alt: it.filename }));
        else if (it.previewable === 'video') box.replaceChildren(h('video', { class: 'adm-img', src, controls: true, playsinline: true }));
        else if (it.previewable === 'audio') box.replaceChildren(h('audio', { src, controls: true, style: 'width:100%' }));
        else box.replaceChildren(h('p', { class: 'hint', text: '这个格式不能在线预览，可以下载查看。' }));
      }
    } catch (e) { box.replaceChildren(h('p', { class: 'err', text: e.message })); }
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    const p = $('[data-panel="settings"]');
    const o = S.ov;
    if (!o) { p.replaceChildren(h('p', { class: 'hint', text: '加载中…' })); return; }
    const regBtn = (on, label) => h('button', { type: 'button', class: 'vistog-btn', role: 'radio', 'aria-checked': String(o.register === on), onclick: async () => {
      try { await api('/api/admin/settings', { method: 'PUT', body: { register: on } }); toast(on ? '已开放注册' : '已关闭注册'); loadOverview(); } catch (e) { toast(e.message, 'err'); }
    } }, icon(on ? 'users' : 'ban'), label);
    const maint = (action, ico, cls, title, sub, desc) => h('button', { type: 'button', class: cls === 'pk-all' ? 'danger-row' : null, onclick: () => confirmBox({
      title, desc, okText: '执行',
      onOk: async () => {
        const r = await api('/api/admin/maintenance', { method: 'POST', body: { action } });
        toast(`${title.replace(/？$/, '')}：${r.removed} 项${r.bytes ? '，释放 ' + fmtSize(r.bytes) : ''}`);
        loadOverview(); loadUsers();
      },
    }) }, h('span', { class: 'pk-ico ' + cls }, icon(ico)), h('span', {}, h('b', { text: title.replace(/？$/, '') }), h('small', { text: sub })));
    p.replaceChildren(
      h('h2', { class: 'adm-h', text: '注册' }),
      h('div', { class: 'card' },
        h('p', { class: 'adm-p', text: '关闭后访客不能再自己注册账号，你仍然可以在「用户」里手动新建。' }),
        h('div', { class: 'vistog', role: 'radiogroup', 'aria-label': '注册开关' }, regBtn(true, '开放注册'), regBtn(false, '关闭注册')),
        h('p', { class: 'hint', text: `环境变量 CLIP_REGISTER 默认：${o.register_env ? '开放' : '关闭'}。后台的设置优先。` })),
      h('h2', { class: 'adm-h', text: '数据清理' }),
      h('div', { class: 'pick' },
        maint('purge_trash', 'trash', 'pk-all', '清空所有回收站？', `${o.trash_items} 条 · ${fmtSize(o.trash_bytes)}`, '所有用户回收站里的内容会被永久删除，无法恢复。'),
        maint('purge_expired', 'broom', 'pk-file', '清理过期内容？', '立即删除已过期的条目，收回过期的分享链接', '已经到期的内容会被删除，平时这一步也会自动进行。'),
        maint('orphans', 'db', 'pk-text', '清理孤儿文件？', '删除磁盘上没有任何条目引用的文件和缩略图', '只删除没有被任何条目引用的文件，不影响现有内容。'),
        maint('revoke_shares', 'share', 'pk-file', '撤销全部分享链接？', `当前 ${o.shares} 个有效链接`, '所有人发出去的分享链接都会立即失效，内容本身保留。')),
      h('h2', { class: 'adm-h', text: '管理员' }),
      h('div', { class: 'card' },
        h('p', { class: 'adm-p', text: '第一个注册的账号自动成为管理员。在「用户」里可以把其他人设为管理员；也可以用环境变量 CLIP_ADMIN=用户名1,用户名2 固定指定。系统始终至少保留一位可用的管理员。' })),
      h('p', { class: 'hint adm-foot', text: `服务器版本 ${o.version} · 实例 ${o.instance} · 单条文本上限 ${fmtSize(o.max_text)} · 单文件上限 ${fmtSize(o.max_upload)}` }));
  }

  /* ---------- theme ---------- */
  const THEMES = ['auto', 'light', 'dark']; const TLABEL = { auto: '跟随系统', light: '浅色', dark: '深色' };
  let theme = 'auto'; try { theme = localStorage.getItem('clip-theme') || 'auto'; } catch (_) {}
  if (!THEMES.includes(theme)) theme = 'auto';
  function applyTheme(t) {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('clip-theme', theme); } catch (_) {}
    $('#themeBtn').replaceChildren(icon(theme === 'auto' ? 'auto' : theme === 'light' ? 'sun' : 'moon'));
    if (t) toast('主题：' + TLABEL[theme]);
  }
  $('#themeBtn').addEventListener('click', () => { theme = THEMES[(THEMES.indexOf(theme) + 1) % 3]; applyTheme(true); });

  /* ---------- boot ---------- */
  function denied(title, text, btn) {
    $('.layout').replaceChildren(h('div', { class: 'empty adm-denied' },
      h('div', { class: 'confirm-ico' }, icon('lock')),
      h('h2', { text: title }), h('p', { text }),
      h('div', { class: 'row' }, h('a', { class: 'btn btn--accent', href: '/' }, btn))));
    $('.tabbar').hidden = true; $('.topnav').hidden = true;
  }

  async function boot() {
    $('#brandMark').innerHTML = iconSVG('clip');
    hydrateIcons();
    applyTheme(false);
    let cfg;
    try { cfg = await fetch('/api/config', { credentials: 'same-origin' }).then((r) => r.json()); } catch (_) { denied('连不上服务器', '请检查网络后刷新页面。', '返回主页'); return; }
    if (!cfg.user) { denied('请先登录', '用管理员账号登录剪贴板后再打开后台。', '去登录'); return; }
    if (!cfg.user.is_admin) { denied('没有权限', '只有管理员可以进入后台。', '返回剪贴板'); return; }
    S.me = cfg.user;
    $('#whoName').textContent = cfg.user.username;
    $('#avatar').textContent = cfg.user.username.slice(0, 1).toUpperCase();
    const want = (location.hash || '').slice(1);
    setTab(['overview', 'users', 'data', 'settings'].includes(want) ? want : 'overview', false);
    try { await Promise.all([loadOverview(), loadUsers()]); } catch (e) { toast(e.message, 'err'); }
    setInterval(() => { if (!document.hidden) loadOverview().catch(() => {}); }, 30000);
  }
  window.addEventListener('hashchange', () => {
    const t = (location.hash || '').slice(1);
    if (S.me && t !== S.tab && ['overview', 'users', 'data', 'settings'].includes(t)) setTab(t, false);
  });
  boot();
})();
