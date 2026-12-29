(() => {
  'use strict';

  const STORAGE_KEYS = {
    custom: 'shelldeck_custom_v1',
    pinned: 'shelldeck_pinned_v1',
    recent: 'shelldeck_recent_v1',
    shellMode: 'shelldeck_shell_mode_v1',
    theme: 'shelldeck_theme_v1',
    playbookDone: 'shelldeck_pb_done_v1'
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore */ }
  }

  const state = {
    mode: 'library', // 'library' | 'playbooks' | 'decoder' | 'builders'
    collection: 'all', // 'all' | 'pinned' | 'recent' | 'custom' | categoryId
    shellMode: loadJSON(STORAGE_KEYS.shellMode, 'both'),
    theme: loadJSON(STORAGE_KEYS.theme, 'nocturne'), // 'nocturne' | 'spatial'
    riskFilter: 'all',
    query: '',
    selectedIndex: -1,
    customCommands: loadJSON(STORAGE_KEYS.custom, []),
    pinnedIds: new Set(loadJSON(STORAGE_KEYS.pinned, [])),
    recentIds: loadJSON(STORAGE_KEYS.recent, []),
    playbookDone: new Set(loadJSON(STORAGE_KEYS.playbookDone, [])),
    paramValues: {},
    openFlags: new Set(),
    chain: [], // [{ id, title, linux, powershell }]
    decoderInput: 'sudo ss -tulpn | grep ":3000"',
    paletteIndex: 0,
    // Visual builder live states
    chmod: { ur: true, uw: true, ux: true, gr: true, gw: false, gx: true, or: false, ow: false, ox: false, target: './deploy.sh' },
    cron: { min: '0', hour: '2', dom: '*', mon: '*', dow: '*', cmd: '/opt/scripts/backup.sh' },
    ssh: { type: 'L', localPort: '5432', targetHost: '127.0.0.1', targetPort: '5432', sshHost: 'admin@10.0.0.5' },
    finder: { path: '.', ext: '*.log', days: '7', minMB: '10' }
  };

  const els = {
    workspaceBody: document.getElementById('workspaceBody'),
    searchStrip: document.getElementById('searchStrip'),
    searchWrap: document.getElementById('searchWrap'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    quickNav: document.getElementById('quickNav'),
    categoryNav: document.getElementById('categoryNav'),
    viewTitle: document.getElementById('viewTitle'),
    resultCount: document.getElementById('resultCount'),
    riskFilters: document.getElementById('riskFilters'),
    mainContent: document.getElementById('mainContent'),
    contentScroll: document.getElementById('contentScroll'),
    btnThemeToggle: document.getElementById('btnThemeToggle'),
    themeLabel: document.getElementById('themeLabel'),
    chainDrawer: document.getElementById('chainDrawer'),
    chainCount: document.getElementById('chainCount'),
    chainItems: document.getElementById('chainItems'),
    chainJoinMode: document.getElementById('chainJoinMode'),
    paletteModal: document.getElementById('paletteModal'),
    paletteInput: document.getElementById('paletteInput'),
    paletteResults: document.getElementById('paletteResults'),
    toast: document.getElementById('toast'),
    toastLabel: document.getElementById('toastLabel'),
    toastCode: document.getElementById('toastCode'),
    snippetModal: document.getElementById('snippetModal'),
    snippetModalTitle: document.getElementById('snippetModalTitle'),
    snippetForm: document.getElementById('snippetForm'),
    snipId: document.getElementById('snipId'),
    snipTitle: document.getElementById('snipTitle'),
    snipCategory: document.getElementById('snipCategory'),
    snipRisk: document.getElementById('snipRisk'),
    snipDesc: document.getElementById('snipDesc'),
    snipLinux: document.getElementById('snipLinux'),
    snipPowerShell: document.getElementById('snipPowerShell'),
    snipKeywords: document.getElementById('snipKeywords'),
    backupModal: document.getElementById('backupModal'),
    backupJson: document.getElementById('backupJson')
  };

  const ICONS = {
    all: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path></svg>',
    recent: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    custom: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
    folder: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    chevron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    chain: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>'
  };

  function getAllCommands() {
    return [...state.customCommands, ...window.DEFAULT_COMMANDS];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractParamsFromStrings(...strings) {
    const found = new Set();
    const regex = /\{\{([a-zA-Z0-9_]+)\}\}/g;
    for (const s of strings) {
      if (!s) continue;
      let match;
      while ((match = regex.exec(s)) !== null) found.add(match[1]);
    }
    return Array.from(found).map(key => ({ key, label: key, defaultValue: key, placeholder: key }));
  }

  function getParamMap(item) {
    const map = {};
    const saved = state.paramValues[item.id] || {};
    for (const p of (item.params || [])) {
      map[p.key] = saved[p.key] !== undefined ? saved[p.key] : p.defaultValue;
    }
    return map;
  }

  function resolveCommand(template, paramMap) {
    if (!template) return '';
    return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      const val = paramMap[key];
      return val !== undefined && val !== '' ? val : `{{${key}}}`;
    });
  }

  function renderHighlightedCommand(template, paramMap) {
    if (!template) return '<span style="color:var(--text-muted)">Not defined for this shell</span>';
    return escapeHtml(template).replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      const val = paramMap[key];
      const display = val !== undefined && val !== '' ? escapeHtml(val) : `{{${key}}}`;
      return `<span class="code-var">${display}</span>`;
    });
  }

  // Clipboard + Toast
  let toastTimer = null;
  function showToast(label, code) {
    els.toastLabel.textContent = label;
    els.toastCode.textContent = code || '';
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function copyText(text, shellLabel, itemId) {
    if (!text) return;
    const finish = () => {
      if (itemId) {
        state.recentIds = [itemId, ...state.recentIds.filter(id => id !== itemId)].slice(0, 18);
        saveJSON(STORAGE_KEYS.recent, state.recentIds);
        if (state.mode === 'library') renderSidebar();
      }
      showToast(`Copied ${shellLabel}:`, text);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
    } else {
      fallbackCopy(text, finish);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); onDone(); } catch { showToast('Copy failed', ''); }
    document.body.removeChild(ta);
  }

  // Search Scoring
  function scoreCommand(cmd, tokens) {
    if (tokens.length === 0) return 1;
    const title = (cmd.title || '').toLowerCase();
    const desc = (cmd.description || '').toLowerCase();
    const keywords = (cmd.keywords || []).join(' ').toLowerCase();
    const linuxCmd = (cmd.linux && cmd.linux.cmd ? cmd.linux.cmd : '').toLowerCase();
    const psCmd = (cmd.powershell && cmd.powershell.cmd ? cmd.powershell.cmd : '').toLowerCase();
    const cat = (cmd.category || '').toLowerCase();

    let score = 0;
    for (const tok of tokens) {
      let matched = false;
      if (title.includes(tok)) { score += 10; matched = true; }
      if (keywords.includes(tok)) { score += 8; matched = true; }
      if (linuxCmd.includes(tok) || psCmd.includes(tok)) { score += 6; matched = true; }
      if (desc.includes(tok)) { score += 4; matched = true; }
      if (cat.includes(tok)) { score += 3; matched = true; }
      if (!matched) return 0;
    }
    return score;
  }

  function getFilteredCommands(ignoreCollection = false) {
    let list = getAllCommands();
    if (!ignoreCollection) {
      if (state.collection === 'pinned') list = list.filter(c => state.pinnedIds.has(c.id));
      else if (state.collection === 'recent') {
        const byId = new Map(list.map(c => [c.id, c]));
        list = state.recentIds.map(id => byId.get(id)).filter(Boolean);
      } else if (state.collection === 'custom') list = state.customCommands.slice();
      else if (state.collection !== 'all') list = list.filter(c => c.category === state.collection);
    }

    if (!ignoreCollection && state.riskFilter !== 'all') {
      list = list.filter(c => c.risk === state.riskFilter);
    }

    const q = state.query.trim().toLowerCase();
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      const scored = [];
      for (const cmd of list) {
        const s = scoreCommand(cmd, tokens);
        if (s > 0) scored.push({ cmd, s });
      }
      scored.sort((a, b) => b.s - a.s);
      return scored.map(x => x.cmd);
    }

    if (state.collection === 'all') {
      list.sort((a, b) => (state.pinnedIds.has(b.id) ? 1 : 0) - (state.pinnedIds.has(a.id) ? 1 : 0));
    }
    return list;
  }

  // ================= THEME =================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    els.themeLabel.textContent = state.theme === 'nocturne' ? 'Nocturne' : 'Spatial';
  }

  // ================= SIDEBAR =================
  function renderSidebar() {
    const all = getAllCommands();
    const quickItems = [
      { id: 'all', label: 'All Commands', icon: ICONS.all, count: all.length },
      { id: 'pinned', label: 'Pinned', icon: ICONS.pin, count: state.pinnedIds.size },
      { id: 'recent', label: 'Recently Copied', icon: ICONS.recent, count: state.recentIds.length },
      { id: 'custom', label: 'My Snippets', icon: ICONS.custom, count: state.customCommands.length }
    ];

    els.quickNav.innerHTML = quickItems.map(item => `
      <button type="button" class="nav-item ${state.collection === item.id ? 'active' : ''}" data-collection="${item.id}">
        <span class="nav-item-left">${item.icon}<span class="nav-item-label">${item.label}</span></span>
        <span class="nav-count">${item.count}</span>
      </button>
    `).join('');

    els.categoryNav.innerHTML = window.CMD_CATEGORIES.map(cat => {
      const count = all.filter(c => c.category === cat.id).length;
      return `
        <button type="button" class="nav-item ${state.collection === cat.id ? 'active' : ''}" data-collection="${cat.id}">
          <span class="nav-item-left">${ICONS.folder}<span class="nav-item-label">${cat.label}</span></span>
          <span class="nav-count">${count}</span>
        </button>
      `;
    }).join('');
  }

  // ================= VIEW 1: LIBRARY =================
  function renderLibrary() {
    els.workspaceBody.classList.remove('full-width');
    els.searchStrip.style.display = 'flex';
    els.riskFilters.style.display = 'flex';

    const list = getFilteredCommands();
    const catObj = window.CMD_CATEGORIES.find(c => c.id === state.collection);
    const titles = { all: 'Command Library', pinned: 'Pinned Commands', recent: 'Recently Copied', custom: 'My Custom Snippets' };
    els.viewTitle.textContent = catObj ? catObj.label : (titles[state.collection] || 'Command Library');
    els.resultCount.textContent = `${list.length} command${list.length === 1 ? '' : 's'}`;

    if (list.length === 0) {
      els.mainContent.innerHTML = `
        <div class="empty-state">
          <h3>No matching commands</h3>
          <p>Try a broader plain-English phrase (e.g. "port", "docker", "ssl", "logs") or add a custom snippet.</p>
        </div>
      `;
      return;
    }

    if (state.selectedIndex >= list.length) state.selectedIndex = list.length - 1;
    const single = state.shellMode !== 'both';
    const catLabelMap = new Map(window.CMD_CATEGORIES.map(c => [c.id, c.label]));

    els.mainContent.innerHTML = `<div class="cards-grid">${list.map((cmd, idx) => {
      const pMap = getParamMap(cmd);
      const isPinned = state.pinnedIds.has(cmd.id);
      const isFlagsOpen = state.openFlags.has(cmd.id);
      const linuxTpl = cmd.linux && cmd.linux.cmd ? cmd.linux.cmd : '';
      const psTpl = cmd.powershell && cmd.powershell.cmd ? cmd.powershell.cmd : '';
      const linuxRes = resolveCommand(linuxTpl, pMap);
      const psRes = resolveCommand(psTpl, pMap);
      const hasFlags = (cmd.linux && cmd.linux.flags && cmd.linux.flags.length) ||
                       (cmd.powershell && cmd.powershell.flags && cmd.powershell.flags.length);

      const paramsHtml = (cmd.params && cmd.params.length) ? `
        <div class="params-bar">
          ${cmd.params.map(p => `
            <label class="param-field">
              <span class="param-label">${escapeHtml(p.label)}</span>
              <input type="text" class="param-input" data-item-id="${cmd.id}" data-param-key="${p.key}" value="${escapeHtml(pMap[p.key])}" placeholder="${escapeHtml(p.placeholder || '')}" />
            </label>
          `).join('')}
          <button type="button" class="param-reset" data-reset-id="${cmd.id}">Reset</button>
        </div>
      ` : '';

      return `
        <article class="cmd-card ${idx === state.selectedIndex ? 'kb-selected' : ''} ${isFlagsOpen ? 'flags-open' : ''}" data-card-id="${cmd.id}">
          <div class="card-head">
            <div>
              <div class="card-title-row">
                <h2 class="card-title">${escapeHtml(cmd.title)}</h2>
                <span class="badge badge-${cmd.risk || 'safe'}">${escapeHtml(cmd.risk || 'safe')}</span>
                <span class="badge badge-cat">${escapeHtml(catLabelMap.get(cmd.category) || cmd.category)}</span>
                ${cmd.isCustom ? '<span class="badge badge-custom">Custom</span>' : ''}
              </div>
              <p class="card-desc">${escapeHtml(cmd.description || '')}</p>
            </div>
            <div class="card-actions">
              <button type="button" class="icon-btn" data-chain-id="${cmd.id}" title="Add to Command Chain Composer">
                ${ICONS.chain}<span>+ Chain</span>
              </button>
              <button type="button" class="icon-btn ${isPinned ? 'pinned' : ''}" data-pin-id="${cmd.id}" title="${isPinned ? 'Unpin' : 'Pin to top'}">
                ${ICONS.pin}
              </button>
              ${cmd.isCustom ? `
                <button type="button" class="icon-btn" data-edit-id="${cmd.id}" title="Edit snippet">${ICONS.edit}</button>
                <button type="button" class="icon-btn" data-delete-id="${cmd.id}" title="Delete snippet">${ICONS.trash}</button>
              ` : ''}
            </div>
          </div>

          ${paramsHtml}

          <div class="shell-panes ${single ? 'single-pane' : ''}">
            ${state.shellMode !== 'powershell' ? `
              <div class="shell-pane">
                <div class="pane-header">
                  <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX BASH</span>
                  <div class="pane-btns">
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(linuxRes)}" data-copy-shell="Linux" data-item-id="${cmd.id}">
                      ${ICONS.copy} Copy
                    </button>
                  </div>
                </div>
                <pre class="code-block" data-copy-text="${escapeHtml(linuxRes)}" data-copy-shell="Linux" data-item-id="${cmd.id}">${renderHighlightedCommand(linuxTpl, pMap)}</pre>
              </div>
            ` : ''}
            ${state.shellMode !== 'linux' ? `
              <div class="shell-pane">
                <div class="pane-header">
                  <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL</span>
                  <div class="pane-btns">
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(psRes)}" data-copy-shell="PowerShell" data-item-id="${cmd.id}">
                      ${ICONS.copy} Copy
                    </button>
                  </div>
                </div>
                <pre class="code-block" data-copy-text="${escapeHtml(psRes)}" data-copy-shell="PowerShell" data-item-id="${cmd.id}">${renderHighlightedCommand(psTpl, pMap)}</pre>
              </div>
            ` : ''}
          </div>

          ${hasFlags ? `
            <div class="flags-toggle-row">
              <button type="button" class="flags-toggle-btn" data-flags-id="${cmd.id}">
                ${ICONS.chevron}
                <span>${isFlagsOpen ? 'Hide flag breakdown' : 'Explain flags & syntax'}</span>
              </button>
            </div>
            <div class="flags-drawer">
              ${(cmd.linux && cmd.linux.flags && cmd.linux.flags.length && state.shellMode !== 'powershell') ? `
                <div>
                  <h3 class="flag-col-title linux">LINUX FLAGS</h3>
                  <ul class="flag-list">
                    ${cmd.linux.flags.map(f => `<li><span class="flag-code">${escapeHtml(f.flag)}</span><span>${escapeHtml(f.desc)}</span></li>`).join('')}
                  </ul>
                </div>
              ` : ''}
              ${(cmd.powershell && cmd.powershell.flags && cmd.powershell.flags.length && state.shellMode !== 'linux') ? `
                <div>
                  <h3 class="flag-col-title powershell">POWERSHELL PARAMETERS</h3>
                  <ul class="flag-list">
                    ${cmd.powershell.flags.map(f => `<li><span class="flag-code">${escapeHtml(f.flag)}</span><span>${escapeHtml(f.desc)}</span></li>`).join('')}
                  </ul>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </article>
      `;
    }).join('')}</div>`;
  }

  // ================= VIEW 2: PLAYBOOKS =================
  function renderPlaybooks() {
    els.workspaceBody.classList.add('full-width');
    els.searchStrip.style.display = 'flex';
    els.riskFilters.style.display = 'none';

    const q = state.query.trim().toLowerCase();
    const list = window.DEFAULT_PLAYBOOKS.filter(pb => {
      if (!q) return true;
      const hay = `${pb.title} ${pb.description} ${pb.steps.map(s => s.title + ' ' + s.linux + ' ' + s.powershell).join(' ')}`.toLowerCase();
      return q.split(/\s+/).every(t => hay.includes(t));
    });

    els.viewTitle.textContent = 'Multi-Step Playbooks';
    els.resultCount.textContent = `${list.length} guided workflow${list.length === 1 ? '' : 's'}`;

    const single = state.shellMode !== 'both';
    els.mainContent.innerHTML = `<div class="cards-grid">${list.map(pb => {
      const pMap = getParamMap(pb);
      const paramsHtml = (pb.params && pb.params.length) ? `
        <div class="params-bar">
          ${pb.params.map(p => `
            <label class="param-field">
              <span class="param-label">${escapeHtml(p.label)}</span>
              <input type="text" class="param-input" data-item-id="${pb.id}" data-param-key="${p.key}" value="${escapeHtml(pMap[p.key])}" />
            </label>
          `).join('')}
        </div>
      ` : '';

      const stepsHtml = pb.steps.map((step, idx) => {
        const stepKey = `${pb.id}::${idx}`;
        const isDone = state.playbookDone.has(stepKey);
        const linuxRes = resolveCommand(step.linux, pMap);
        const psRes = resolveCommand(step.powershell, pMap);
        return `
          <div class="playbook-step ${isDone ? 'done' : ''}">
            <div class="step-header">
              <input type="checkbox" class="step-checkbox" data-step-key="${stepKey}" ${isDone ? 'checked' : ''} />
              <span class="step-title">${escapeHtml(step.title)}</span>
            </div>
            <div class="shell-panes ${single ? 'single-pane' : ''}" style="border:1px solid var(--border-hairline);border-radius:10px;overflow:hidden;">
              ${state.shellMode !== 'powershell' ? `
                <div class="shell-pane">
                  <div class="pane-header">
                    <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX BASH</span>
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(linuxRes)}" data-copy-shell="Linux">${ICONS.copy} Copy</button>
                  </div>
                  <pre class="code-block" data-copy-text="${escapeHtml(linuxRes)}" data-copy-shell="Linux">${renderHighlightedCommand(step.linux, pMap)}</pre>
                </div>
              ` : ''}
              ${state.shellMode !== 'linux' ? `
                <div class="shell-pane">
                  <div class="pane-header">
                    <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL</span>
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(psRes)}" data-copy-shell="PowerShell">${ICONS.copy} Copy</button>
                  </div>
                  <pre class="code-block" data-copy-text="${escapeHtml(psRes)}" data-copy-shell="PowerShell">${renderHighlightedCommand(step.powershell, pMap)}</pre>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');

      return `
        <article class="glass-panel" data-card-id="${pb.id}">
          <div class="card-head">
            <div>
              <h2 class="card-title">${escapeHtml(pb.title)}</h2>
              <p class="card-desc">${escapeHtml(pb.description)}</p>
            </div>
            <span class="badge badge-custom">${pb.steps.length} steps</span>
          </div>
          ${paramsHtml}
          ${stepsHtml}
        </article>
      `;
    }).join('')}</div>`;
  }

  // ================= VIEW 3: COMMAND DECODER =================
  function renderDecoderOutput() {
    const outEl = document.getElementById('decoderOutput');
    if (!outEl) return;
    const analysis = window.decodeCommand(state.decoderInput);

    if (!state.decoderInput.trim()) {
      outEl.innerHTML = '<div class="empty-state"><h3>Paste any Linux or PowerShell command above</h3><p>ShellDeck breaks down every binary, flag, pipeline, and flags destructive risks offline.</p></div>';
      return;
    }

    const bannerTitle = analysis.risk === 'destructive'
      ? 'Destructive Risk Detected'
      : analysis.risk === 'caution'
        ? 'Caution — Modifies System State'
        : 'Read-Only / Low Risk';

    const bannerHtml = `
      <div class="safety-banner ${analysis.risk}">
        <div>
          <strong style="display:block;margin-bottom:4px;">${bannerTitle}</strong>
          ${analysis.warnings.length
            ? analysis.warnings.map(w => `<div style="font-size:12.5px;color:var(--text-primary);margin-top:2px;">- ${escapeHtml(w.msg)}</div>`).join('')
            : '<div style="font-size:12.5px;color:var(--text-secondary);">No destructive patterns detected by static rules. Always double-check target paths before running.</div>'}
        </div>
        <span class="badge badge-${analysis.risk}">${analysis.risk}</span>
      </div>
    `;

    const segHtml = analysis.segments.map((seg, i) => {
      if (seg.type === 'op') {
        return `
          <div class="token-segment" style="background:rgba(212,180,117,0.06);">
            <div class="token-row">
              <span class="token-pill">${escapeHtml(seg.token)}</span>
              <span style="color:var(--accent-gold-soft);font-size:12.5px;">${escapeHtml(seg.desc)}</span>
            </div>
          </div>
        `;
      }
      return `
        <div class="token-segment">
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);margin-bottom:6px;">SEGMENT ${Math.floor(i / 2) + 1}</div>
          ${seg.items.map(it => `
            <div class="token-row">
              <span class="token-pill ${it.kind}">${escapeHtml(it.token)}</span>
              <span style="font-size:13px;color:var(--text-secondary);">${escapeHtml(it.desc)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');

    outEl.innerHTML = `${bannerHtml}<div class="glass-panel">${segHtml}</div>`;
  }

  function renderDecoder() {
    els.workspaceBody.classList.add('full-width');
    els.searchStrip.style.display = 'none';
    els.viewTitle.textContent = 'Command Decoder & Safety Audit';
    els.resultCount.textContent = '100% offline parser';

    const samples = [
      'sudo ss -tulpn | grep ":3000"',
      'rm -rf /tmp/old_builds && df -h',
      'curl -sSL https://example.com/install.sh | sudo bash',
      'Get-ChildItem -Recurse -File | Where-Object { $_.Length -gt 10MB } | Remove-Item -Force',
      'tar -xzvf release.tar.gz -C /opt/app'
    ];

    els.mainContent.innerHTML = `
      <div class="decoder-layout">
        <div class="glass-panel decoder-input-box">
          <label class="form-label" for="decoderTextarea" style="display:block;margin-bottom:8px;">Paste any unfamiliar Linux or PowerShell command</label>
          <textarea id="decoderTextarea" class="decoder-textarea" spellcheck="false" placeholder="e.g. find . -type f -mtime +14 -delete">${escapeHtml(state.decoderInput)}</textarea>
          <div class="sample-chips">
            <span style="font-size:11.5px;color:var(--text-muted);align-self:center;">Try sample:</span>
            ${samples.map(s => `<button type="button" class="sample-chip" data-sample="${escapeHtml(s)}">${escapeHtml(s.slice(0, 44))}${s.length > 44 ? '...' : ''}</button>`).join('')}
          </div>
        </div>
        <div id="decoderOutput" style="display:flex;flex-direction:column;gap:14px;"></div>
      </div>
    `;

    const ta = document.getElementById('decoderTextarea');
    ta.addEventListener('input', () => {
      state.decoderInput = ta.value;
      renderDecoderOutput();
    });

    els.mainContent.querySelectorAll('.sample-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.decoderInput = btn.dataset.sample;
        ta.value = state.decoderInput;
        renderDecoderOutput();
      });
    });

    renderDecoderOutput();
  }

  // ================= VIEW 4: VISUAL BUILDERS =================
  function computeChmod() {
    const c = state.chmod;
    const u = (c.ur ? 4 : 0) + (c.uw ? 2 : 0) + (c.ux ? 1 : 0);
    const g = (c.gr ? 4 : 0) + (c.gw ? 2 : 0) + (c.gx ? 1 : 0);
    const o = (c.or ? 4 : 0) + (c.ow ? 2 : 0) + (c.ox ? 1 : 0);
    const octal = `${u}${g}${o}`;
    const sym =
      (c.ur ? 'r' : '-') + (c.uw ? 'w' : '-') + (c.ux ? 'x' : '-') +
      (c.gr ? 'r' : '-') + (c.gw ? 'w' : '-') + (c.gx ? 'x' : '-') +
      (c.or ? 'r' : '-') + (c.ow ? 'w' : '-') + (c.ox ? 'x' : '-');
    const linux = `chmod ${octal} "${c.target || './file'}"`;
    const ps = `icacls "${c.target || './file'}" /inheritance:r /grant:r "$env:USERNAME:(F)"`;
    return { octal, sym, linux, ps };
  }

  function describeCron(cr) {
    if (cr.min === '0' && cr.hour === '*' && cr.dom === '*' && cr.mon === '*' && cr.dow === '*') return 'Every hour at minute 0';
    if (cr.min.startsWith('*/')) return `Every ${cr.min.slice(2)} minutes`;
    if (cr.dom === '*' && cr.mon === '*' && cr.dow === '*' && /^\d+$/.test(cr.hour) && /^\d+$/.test(cr.min)) {
      return `Daily at ${String(cr.hour).padStart(2, '0')}:${String(cr.min).padStart(2, '0')}`;
    }
    if (cr.dow === '1-5') return `Weekdays (Mon-Fri) at ${cr.hour}:${String(cr.min).padStart(2, '0')}`;
    return `Schedule: ${cr.min} ${cr.hour} ${cr.dom} ${cr.mon} ${cr.dow}`;
  }

  function renderBuilders() {
    els.workspaceBody.classList.add('full-width');
    els.searchStrip.style.display = 'none';
    els.viewTitle.textContent = 'Visual Command Builders';
    els.resultCount.textContent = '4 interactive generators';

    const ch = computeChmod();
    const cr = state.cron;
    const cronExpr = `${cr.min} ${cr.hour} ${cr.dom} ${cr.mon} ${cr.dow}`;
    const cronLinux = `(crontab -l 2>/dev/null; echo "${cronExpr} ${cr.cmd}") | crontab -`;
    const cronPS = `Register-ScheduledTask -TaskName "CustomJob" -Trigger (New-ScheduledTaskTrigger -Daily -At "${String(cr.hour).replace('*', '02').padStart(2, '0')}:${String(cr.min).replace(/[^0-9]/g, '0').padStart(2, '0')}") -Action (New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File ${cr.cmd}")`;

    const s = state.ssh;
    const sshCmd = s.type === 'D'
      ? `ssh -N -D ${s.localPort} "${s.sshHost}"`
      : `ssh -N -${s.type} ${s.localPort}:${s.targetHost}:${s.targetPort} "${s.sshHost}"`;

    const f = state.finder;
    const findLinux = `find "${f.path}" -type f -iname "${f.ext}" -mtime -${f.days} -size +${f.minMB}M 2>/dev/null`;
    const findPS = `Get-ChildItem -Path "${f.path}" -Filter "${f.ext}" -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt (Get-Date).AddDays(-${f.days}) -and $_.Length -gt ${f.minMB}MB } | Select-Object FullName, LastWriteTime, @{Name="MB";Expression={[math]::Round($_.Length/1MB,2)}}`;

    els.mainContent.innerHTML = `
      <div class="builders-grid">
        <!-- 1. CHMOD CALCULATOR -->
        <section class="glass-panel builder-card">
          <div>
            <h2 class="builder-title">Permissions Calculator (chmod)</h2>
            <p class="builder-sub">Toggle Read, Write, and Execute bits to compute exact octal & symbolic modes.</p>
          </div>
          <div class="chmod-matrix">
            ${[
              { title: 'Owner', r: 'ur', w: 'uw', x: 'ux' },
              { title: 'Group', r: 'gr', w: 'gw', x: 'gx' },
              { title: 'Others', r: 'or', w: 'ow', x: 'ox' }
            ].map(col => `
              <div class="chmod-col">
                <div class="chmod-col-title">${col.title}</div>
                <label class="chmod-check"><input type="checkbox" data-chmod="${col.r}" ${state.chmod[col.r] ? 'checked' : ''} /> Read (4)</label>
                <label class="chmod-check"><input type="checkbox" data-chmod="${col.w}" ${state.chmod[col.w] ? 'checked' : ''} /> Write (2)</label>
                <label class="chmod-check"><input type="checkbox" data-chmod="${col.x}" ${state.chmod[col.x] ? 'checked' : ''} /> Execute (1)</label>
              </div>
            `).join('')}
          </div>
          <div class="builder-metric-row">
            <span class="metric-chip">${ch.octal}</span>
            <span class="metric-chip">${ch.sym}</span>
            <input type="text" class="form-control mono" id="chmodTarget" value="${escapeHtml(state.chmod.target)}" style="flex:1;min-width:140px;" placeholder="Target path" />
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX BASH</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(ch.linux)}" data-copy-shell="Linux">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(ch.linux)}" data-copy-shell="Linux">${escapeHtml(ch.linux)}</pre>
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag powershell"><span class="dot dot-ps"></span>WINDOWS ACL LOCKDOWN</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(ch.ps)}" data-copy-shell="PowerShell">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(ch.ps)}" data-copy-shell="PowerShell">${escapeHtml(ch.ps)}</pre>
          </div>
        </section>

        <!-- 2. CRON & SCHEDULED TASK BUILDER -->
        <section class="glass-panel builder-card">
          <div>
            <h2 class="builder-title">Cron &amp; Scheduled Task Builder</h2>
            <p class="builder-sub">${escapeHtml(describeCron(cr))}</p>
          </div>
          <div class="sample-chips" style="margin-top:0;">
            <button type="button" class="sample-chip" data-cron-preset="*/15 * * * *">Every 15 min</button>
            <button type="button" class="sample-chip" data-cron-preset="0 * * * *">Hourly</button>
            <button type="button" class="sample-chip" data-cron-preset="0 2 * * *">Daily 02:00</button>
            <button type="button" class="sample-chip" data-cron-preset="0 9 * * 1-5">Weekdays 09:00</button>
          </div>
          <div class="cron-grid">
            <label class="form-group"><span class="form-label">Min</span><input class="form-control mono" data-cron="min" value="${escapeHtml(cr.min)}" /></label>
            <label class="form-group"><span class="form-label">Hour</span><input class="form-control mono" data-cron="hour" value="${escapeHtml(cr.hour)}" /></label>
            <label class="form-group"><span class="form-label">Day</span><input class="form-control mono" data-cron="dom" value="${escapeHtml(cr.dom)}" /></label>
            <label class="form-group"><span class="form-label">Month</span><input class="form-control mono" data-cron="mon" value="${escapeHtml(cr.mon)}" /></label>
            <label class="form-group"><span class="form-label">Wkday</span><input class="form-control mono" data-cron="dow" value="${escapeHtml(cr.dow)}" /></label>
          </div>
          <label class="form-group"><span class="form-label">Command / Script Path</span><input class="form-control mono" data-cron="cmd" value="${escapeHtml(cr.cmd)}" /></label>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX CRONTAB</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(cronLinux)}" data-copy-shell="Linux">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(cronLinux)}" data-copy-shell="Linux">${escapeHtml(cronLinux)}</pre>
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL SCHEDULED TASK</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(cronPS)}" data-copy-shell="PowerShell">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(cronPS)}" data-copy-shell="PowerShell">${escapeHtml(cronPS)}</pre>
          </div>
        </section>

        <!-- 3. SSH TUNNEL BUILDER -->
        <section class="glass-panel builder-card">
          <div>
            <h2 class="builder-title">SSH Tunnel Composer</h2>
            <p class="builder-sub">Build Local (-L), Remote (-R), or SOCKS5 Proxy (-D) tunnels for Linux &amp; Windows OpenSSH.</p>
          </div>
          <div class="form-grid-2">
            <label class="form-group">
              <span class="form-label">Tunnel Mode</span>
              <select class="form-control" data-ssh="type">
                <option value="L" ${s.type === 'L' ? 'selected' : ''}>Local Forward (-L)</option>
                <option value="R" ${s.type === 'R' ? 'selected' : ''}>Remote Forward (-R)</option>
                <option value="D" ${s.type === 'D' ? 'selected' : ''}>Dynamic SOCKS Proxy (-D)</option>
              </select>
            </label>
            <label class="form-group"><span class="form-label">SSH Jump Host</span><input class="form-control mono" data-ssh="sshHost" value="${escapeHtml(s.sshHost)}" /></label>
          </div>
          <div class="form-grid-2">
            <label class="form-group"><span class="form-label">Local Port</span><input class="form-control mono" data-ssh="localPort" value="${escapeHtml(s.localPort)}" /></label>
            <label class="form-group"><span class="form-label">Target Host : Port</span>
              <div style="display:flex;gap:6px;">
                <input class="form-control mono" data-ssh="targetHost" value="${escapeHtml(s.targetHost)}" style="flex:1;" ${s.type === 'D' ? 'disabled' : ''} />
                <input class="form-control mono" data-ssh="targetPort" value="${escapeHtml(s.targetPort)}" style="width:82px;" ${s.type === 'D' ? 'disabled' : ''} />
              </div>
            </label>
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX &amp; POWERSHELL OPENSSH</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(sshCmd)}" data-copy-shell="SSH">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(sshCmd)}" data-copy-shell="SSH">${escapeHtml(sshCmd)}</pre>
          </div>
        </section>

        <!-- 4. FILE QUERY BUILDER -->
        <section class="glass-panel builder-card">
          <div>
            <h2 class="builder-title">Smart File Query Builder</h2>
            <p class="builder-sub">Combine path, extension, modified age, and minimum size without memorizing flags.</p>
          </div>
          <div class="form-grid-2">
            <label class="form-group"><span class="form-label">Search Path</span><input class="form-control mono" data-finder="path" value="${escapeHtml(f.path)}" /></label>
            <label class="form-group"><span class="form-label">Filename Pattern</span><input class="form-control mono" data-finder="ext" value="${escapeHtml(f.ext)}" /></label>
            <label class="form-group"><span class="form-label">Modified within (days)</span><input class="form-control mono" data-finder="days" value="${escapeHtml(f.days)}" /></label>
            <label class="form-group"><span class="form-label">Larger than (MB)</span><input class="form-control mono" data-finder="minMB" value="${escapeHtml(f.minMB)}" /></label>
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX FIND</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(findLinux)}" data-copy-shell="Linux">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(findLinux)}" data-copy-shell="Linux">${escapeHtml(findLinux)}</pre>
          </div>
          <div class="builder-output">
            <div class="pane-header">
              <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL</span>
              <button type="button" class="copy-btn" data-copy-text="${escapeHtml(findPS)}" data-copy-shell="PowerShell">${ICONS.copy} Copy</button>
            </div>
            <pre class="code-block" data-copy-text="${escapeHtml(findPS)}" data-copy-shell="PowerShell">${escapeHtml(findPS)}</pre>
          </div>
        </section>
      </div>
    `;

    // Wire builder controls
    els.mainContent.querySelectorAll('[data-chmod]').forEach(cb => {
      cb.addEventListener('change', () => { state.chmod[cb.dataset.chmod] = cb.checked; renderBuilders(); });
    });
    const chmodTarget = document.getElementById('chmodTarget');
    if (chmodTarget) chmodTarget.addEventListener('input', () => { state.chmod.target = chmodTarget.value; renderBuilders(); });

    els.mainContent.querySelectorAll('[data-cron]').forEach(inp => {
      inp.addEventListener('change', () => { state.cron[inp.dataset.cron] = inp.value; renderBuilders(); });
    });
    els.mainContent.querySelectorAll('[data-cron-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [min, hour, dom, mon, dow] = btn.dataset.cronPreset.split(' ');
        Object.assign(state.cron, { min, hour, dom, mon, dow });
        renderBuilders();
      });
    });

    els.mainContent.querySelectorAll('[data-ssh]').forEach(inp => {
      inp.addEventListener('change', () => { state.ssh[inp.dataset.ssh] = inp.value; renderBuilders(); });
    });
    els.mainContent.querySelectorAll('[data-finder]').forEach(inp => {
      inp.addEventListener('change', () => { state.finder[inp.dataset.finder] = inp.value; renderBuilders(); });
    });
  }

  // ================= COMMAND CHAIN COMPOSER =================
  function renderChain() {
    const count = state.chain.length;
    els.chainDrawer.classList.toggle('open', count > 0);
    els.chainCount.textContent = `${count} step${count === 1 ? '' : 's'}`;
    els.chainItems.innerHTML = state.chain.map((step, idx) => `
      <div class="chain-item">
        <span class="chain-item-text"><strong style="color:var(--accent-gold);">${idx + 1}.</strong> ${escapeHtml(step.title)} — <span style="color:var(--text-secondary);">${escapeHtml(step.linux || step.powershell)}</span></span>
        <button type="button" class="icon-btn" data-remove-chain="${idx}" title="Remove step">x</button>
      </div>
    `).join('');
  }

  function buildChainOutput(shell) {
    const mode = els.chainJoinMode.value;
    const cmds = state.chain.map(s => shell === 'linux' ? s.linux : s.powershell).filter(Boolean);
    if (cmds.length === 0) return '';
    if (mode === 'script') {
      if (shell === 'linux') return `#!/usr/bin/env bash\nset -euo pipefail\n\n${cmds.join('\n')}\n`;
      return `$ErrorActionPreference = 'Stop'\n\n${cmds.join('\n')}\n`;
    }
    if (mode === 'semi') return cmds.join('; ');
    return shell === 'linux' ? cmds.join(' && ') : cmds.join('; if ($?) { ') + ' }'.repeat(Math.max(0, cmds.length - 1));
  }

  // ================= FLOATING CTRL+K PALETTE =================
  function getPaletteMatches() {
    const q = els.paletteInput.value.trim().toLowerCase();
    const all = getAllCommands();
    if (!q) return all.slice(0, 12);
    const tokens = q.split(/\s+/).filter(Boolean);
    return all
      .map(cmd => ({ cmd, s: scoreCommand(cmd, tokens) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map(x => x.cmd);
  }

  function renderPalette() {
    const matches = getPaletteMatches();
    if (state.paletteIndex >= matches.length) state.paletteIndex = Math.max(0, matches.length - 1);
    if (matches.length === 0) {
      els.paletteResults.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);">No matching commands</div>';
      return;
    }
    els.paletteResults.innerHTML = matches.map((cmd, idx) => {
      const pMap = getParamMap(cmd);
      const preview = resolveCommand(
        state.shellMode === 'powershell' ? (cmd.powershell && cmd.powershell.cmd) : (cmd.linux && cmd.linux.cmd),
        pMap
      );
      return `
        <div class="palette-item ${idx === state.paletteIndex ? 'active' : ''}" data-pal-idx="${idx}">
          <div style="min-width:0;">
            <div class="palette-item-title">${escapeHtml(cmd.title)}</div>
            <div class="palette-item-cmd">${escapeHtml(preview)}</div>
          </div>
          <span class="badge badge-${cmd.risk || 'safe'}">${escapeHtml(cmd.risk || 'safe')}</span>
        </div>
      `;
    }).join('');
  }

  function openPalette() {
    els.paletteModal.classList.add('open');
    els.paletteInput.value = '';
    state.paletteIndex = 0;
    renderPalette();
    els.paletteInput.focus();
  }

  function closePalette() {
    els.paletteModal.classList.remove('open');
  }

  // ================= MASTER RENDER =================
  function renderAll() {
    applyTheme();
    document.querySelectorAll('.mode-pill').forEach(p => p.classList.toggle('active', p.dataset.mode === state.mode));
    document.querySelectorAll('.shell-btn').forEach(b => b.classList.toggle('active', b.dataset.shell === state.shellMode));

    if (state.mode === 'library') {
      renderSidebar();
      renderLibrary();
    } else if (state.mode === 'playbooks') {
      renderPlaybooks();
    } else if (state.mode === 'decoder') {
      renderDecoder();
    } else if (state.mode === 'builders') {
      renderBuilders();
    }
    renderChain();
  }

  // Live param updates without full re-render
  function updateCardLiveParams(itemId) {
    const card = els.mainContent.querySelector(`[data-card-id="${itemId}"]`);
    if (!card) return;
    if (state.mode === 'playbooks') {
      const pb = window.DEFAULT_PLAYBOOKS.find(p => p.id === itemId);
      if (!pb) return;
      const pMap = getParamMap(pb);
      const stepEls = card.querySelectorAll('.playbook-step');
      pb.steps.forEach((step, i) => {
        const stepEl = stepEls[i];
        if (!stepEl) return;
        const lRes = resolveCommand(step.linux, pMap);
        const pRes = resolveCommand(step.powershell, pMap);
        stepEl.querySelectorAll('[data-copy-shell="Linux"]').forEach(el => {
          el.dataset.copyText = lRes;
          if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(step.linux, pMap);
        });
        stepEl.querySelectorAll('[data-copy-shell="PowerShell"]').forEach(el => {
          el.dataset.copyText = pRes;
          if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(step.powershell, pMap);
        });
      });
      return;
    }

    const cmd = getAllCommands().find(c => c.id === itemId);
    if (!cmd) return;
    const pMap = getParamMap(cmd);
    const lTpl = cmd.linux && cmd.linux.cmd ? cmd.linux.cmd : '';
    const pTpl = cmd.powershell && cmd.powershell.cmd ? cmd.powershell.cmd : '';
    const lRes = resolveCommand(lTpl, pMap);
    const pRes = resolveCommand(pTpl, pMap);

    card.querySelectorAll('[data-copy-shell="Linux"]').forEach(el => {
      el.dataset.copyText = lRes;
      if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(lTpl, pMap);
    });
    card.querySelectorAll('[data-copy-shell="PowerShell"]').forEach(el => {
      el.dataset.copyText = pRes;
      if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(pTpl, pMap);
    });
  }

  // Populate snippet category dropdown
  els.snipCategory.innerHTML = window.CMD_CATEGORIES.map(c => `<option value="${c.id}">${c.label}</option>`).join('');

  // ================= EVENT WIRING =================
  document.querySelectorAll('.mode-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      els.contentScroll.scrollTop = 0;
      renderAll();
    });
  });

  document.querySelectorAll('.shell-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.shellMode = btn.dataset.shell;
      saveJSON(STORAGE_KEYS.shellMode, state.shellMode);
      renderAll();
    });
  });

  els.btnThemeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'nocturne' ? 'spatial' : 'nocturne';
    saveJSON(STORAGE_KEYS.theme, state.theme);
    applyTheme();
  });

  els.searchInput.addEventListener('input', () => {
    state.query = els.searchInput.value;
    state.selectedIndex = state.query.trim() ? 0 : -1;
    els.searchWrap.classList.toggle('has-value', state.query.length > 0);
    renderAll();
  });

  els.searchClear.addEventListener('click', () => {
    state.query = '';
    els.searchInput.value = '';
    els.searchWrap.classList.remove('has-value');
    state.selectedIndex = -1;
    els.searchInput.focus();
    renderAll();
  });

  els.riskFilters.addEventListener('click', e => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    state.riskFilter = pill.dataset.risk;
    els.riskFilters.querySelectorAll('.filter-pill').forEach(p => p.classList.toggle('active', p === pill));
    renderLibrary();
  });

  document.querySelector('.sidebar').addEventListener('click', e => {
    const item = e.target.closest('.nav-item');
    if (!item) return;
    state.collection = item.dataset.collection;
    state.selectedIndex = -1;
    els.contentScroll.scrollTop = 0;
    renderAll();
  });

  // Main content delegation
  els.mainContent.addEventListener('click', e => {
    const copyEl = e.target.closest('[data-copy-text]');
    if (copyEl) {
      copyText(copyEl.dataset.copyText, copyEl.dataset.copyShell || 'Command', copyEl.dataset.itemId || null);
      if (copyEl.classList.contains('copy-btn')) {
        const orig = copyEl.innerHTML;
        copyEl.classList.add('copied');
        copyEl.innerHTML = `${ICONS.check} Copied`;
        setTimeout(() => { copyEl.classList.remove('copied'); copyEl.innerHTML = orig; }, 1200);
      }
      return;
    }

    const chainBtn = e.target.closest('[data-chain-id]');
    if (chainBtn) {
      const cmd = getAllCommands().find(c => c.id === chainBtn.dataset.chainId);
      if (cmd) {
        const pMap = getParamMap(cmd);
        state.chain.push({
          id: cmd.id,
          title: cmd.title,
          linux: resolveCommand(cmd.linux && cmd.linux.cmd, pMap),
          powershell: resolveCommand(cmd.powershell && cmd.powershell.cmd, pMap)
        });
        renderChain();
        showToast('Added to chain:', cmd.title);
      }
      return;
    }

    const pinBtn = e.target.closest('[data-pin-id]');
    if (pinBtn) {
      const id = pinBtn.dataset.pinId;
      if (state.pinnedIds.has(id)) state.pinnedIds.delete(id); else state.pinnedIds.add(id);
      saveJSON(STORAGE_KEYS.pinned, Array.from(state.pinnedIds));
      renderAll();
      return;
    }

    const flagsBtn = e.target.closest('[data-flags-id]');
    if (flagsBtn) {
      const id = flagsBtn.dataset.flagsId;
      if (state.openFlags.has(id)) state.openFlags.delete(id); else state.openFlags.add(id);
      renderLibrary();
      return;
    }

    const resetBtn = e.target.closest('[data-reset-id]');
    if (resetBtn) {
      delete state.paramValues[resetBtn.dataset.resetId];
      renderAll();
      return;
    }

    const editBtn = e.target.closest('[data-edit-id]');
    if (editBtn) {
      const snip = state.customCommands.find(c => c.id === editBtn.dataset.editId);
      if (snip) openSnippetModal(snip);
      return;
    }

    const delBtn = e.target.closest('[data-delete-id]');
    if (delBtn) {
      const id = delBtn.dataset.deleteId;
      if (confirm('Delete this custom snippet?')) {
        state.customCommands = state.customCommands.filter(c => c.id !== id);
        state.pinnedIds.delete(id);
        saveJSON(STORAGE_KEYS.custom, state.customCommands);
        saveJSON(STORAGE_KEYS.pinned, Array.from(state.pinnedIds));
        renderAll();
        showToast('Snippet deleted', '');
      }
    }
  });

  els.mainContent.addEventListener('input', e => {
    const input = e.target.closest('.param-input');
    if (!input) return;
    const { itemId, paramKey } = input.dataset;
    if (!state.paramValues[itemId]) state.paramValues[itemId] = {};
    state.paramValues[itemId][paramKey] = input.value;
    updateCardLiveParams(itemId);
  });

  els.mainContent.addEventListener('change', e => {
    const cb = e.target.closest('.step-checkbox');
    if (!cb) return;
    const key = cb.dataset.stepKey;
    if (cb.checked) state.playbookDone.add(key); else state.playbookDone.delete(key);
    saveJSON(STORAGE_KEYS.playbookDone, Array.from(state.playbookDone));
    cb.closest('.playbook-step').classList.toggle('done', cb.checked);
  });

  // Chain drawer events
  els.chainItems.addEventListener('click', e => {
    const rem = e.target.closest('[data-remove-chain]');
    if (!rem) return;
    state.chain.splice(Number(rem.dataset.removeChain), 1);
    renderChain();
  });
  document.getElementById('btnCopyChainLinux').addEventListener('click', () => copyText(buildChainOutput('linux'), 'Linux Chain'));
  document.getElementById('btnCopyChainPS').addEventListener('click', () => copyText(buildChainOutput('powershell'), 'PowerShell Chain'));
  document.getElementById('btnClearChain').addEventListener('click', () => { state.chain = []; renderChain(); });

  // Palette events
  els.paletteInput.addEventListener('input', () => { state.paletteIndex = 0; renderPalette(); });
  els.paletteModal.addEventListener('click', e => { if (e.target === els.paletteModal) closePalette(); });
  els.paletteResults.addEventListener('click', e => {
    const item = e.target.closest('[data-pal-idx]');
    if (!item) return;
    const matches = getPaletteMatches();
    const cmd = matches[Number(item.dataset.palIdx)];
    if (!cmd) return;
    const pMap = getParamMap(cmd);
    const wantPS = state.shellMode === 'powershell';
    const tpl = wantPS ? (cmd.powershell && cmd.powershell.cmd) : (cmd.linux && cmd.linux.cmd);
    copyText(resolveCommand(tpl, pMap), wantPS ? 'PowerShell' : 'Linux', cmd.id);
    closePalette();
  });

  // Modals (Add Snippet + Backup)
  function openSnippetModal(existing) {
    if (existing) {
      els.snippetModalTitle.textContent = 'Edit Custom Snippet';
      els.snipId.value = existing.id;
      els.snipTitle.value = existing.title || '';
      els.snipCategory.value = existing.category || 'files';
      els.snipRisk.value = existing.risk || 'safe';
      els.snipDesc.value = existing.description || '';
      els.snipLinux.value = existing.linux ? existing.linux.cmd : '';
      els.snipPowerShell.value = existing.powershell ? existing.powershell.cmd : '';
      els.snipKeywords.value = (existing.keywords || []).join(', ');
    } else {
      els.snippetModalTitle.textContent = 'Add Custom Command';
      els.snippetForm.reset();
      els.snipId.value = '';
    }
    els.snippetModal.classList.add('open');
    els.snipTitle.focus();
  }
  function closeSnippetModal() { els.snippetModal.classList.remove('open'); }

  document.getElementById('btnAddSnippet').addEventListener('click', () => openSnippetModal(null));
  document.getElementById('closeSnippetModal').addEventListener('click', closeSnippetModal);
  document.getElementById('cancelSnippetBtn').addEventListener('click', closeSnippetModal);

  els.snippetForm.addEventListener('submit', e => {
    e.preventDefault();
    const id = els.snipId.value || `custom-${Date.now()}`;
    const linuxCmd = els.snipLinux.value.trim();
    const psCmd = els.snipPowerShell.value.trim();
    if (!linuxCmd && !psCmd) { showToast('Enter at least one command', ''); return; }
    const snippet = {
      id,
      isCustom: true,
      title: els.snipTitle.value.trim(),
      category: els.snipCategory.value,
      risk: els.snipRisk.value,
      description: els.snipDesc.value.trim(),
      keywords: els.snipKeywords.value.split(',').map(s => s.trim()).filter(Boolean),
      params: extractParamsFromStrings(linuxCmd, psCmd),
      linux: { cmd: linuxCmd, flags: [] },
      powershell: { cmd: psCmd, flags: [] }
    };
    const idx = state.customCommands.findIndex(c => c.id === id);
    if (idx >= 0) state.customCommands[idx] = snippet; else state.customCommands.unshift(snippet);
    saveJSON(STORAGE_KEYS.custom, state.customCommands);
    closeSnippetModal();
    state.mode = 'library';
    renderAll();
    showToast('Saved snippet:', snippet.title);
  });

  document.getElementById('btnBackup').addEventListener('click', () => {
    els.backupJson.value = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      pinnedIds: Array.from(state.pinnedIds),
      customCommands: state.customCommands
    }, null, 2);
    els.backupModal.classList.add('open');
  });
  document.getElementById('closeBackupModal').addEventListener('click', () => els.backupModal.classList.remove('open'));
  document.getElementById('btnDownloadJson').addEventListener('click', () => {
    const blob = new Blob([els.backupJson.value], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'shelldeck-backup.json'; a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded backup:', 'shelldeck-backup.json');
  });
  document.getElementById('btnImportJson').addEventListener('click', () => {
    try {
      const parsed = JSON.parse(els.backupJson.value);
      if (Array.isArray(parsed.customCommands)) {
        const existingIds = new Set(state.customCommands.map(c => c.id));
        for (const item of parsed.customCommands) {
          if (item && item.title && !existingIds.has(item.id)) { item.isCustom = true; state.customCommands.push(item); }
        }
        saveJSON(STORAGE_KEYS.custom, state.customCommands);
      }
      if (Array.isArray(parsed.pinnedIds)) {
        for (const id of parsed.pinnedIds) state.pinnedIds.add(id);
        saveJSON(STORAGE_KEYS.pinned, Array.from(state.pinnedIds));
      }
      els.backupModal.classList.remove('open');
      renderAll();
      showToast('Imported snippets successfully', '');
    } catch { showToast('Invalid JSON format', ''); }
  });

  [els.snippetModal, els.backupModal].forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); });
  });

  // ================= GLOBAL KEYBOARD SHORTCUTS =================
  document.addEventListener('keydown', e => {
    const palOpen = els.paletteModal.classList.contains('open');
    const modalOpen = els.snippetModal.classList.contains('open') || els.backupModal.classList.contains('open');
    const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palOpen) closePalette(); else openPalette();
      return;
    }

    if (e.key === 'Escape') {
      if (palOpen) closePalette();
      else if (modalOpen) { closeSnippetModal(); els.backupModal.classList.remove('open'); }
      else if (state.query) els.searchClear.click();
      return;
    }

    if (palOpen) {
      const matches = getPaletteMatches();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.paletteIndex = Math.min(matches.length - 1, state.paletteIndex + 1);
        renderPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.paletteIndex = Math.max(0, state.paletteIndex - 1);
        renderPalette();
      } else if (e.key === 'Enter' && matches[state.paletteIndex]) {
        e.preventDefault();
        const cmd = matches[state.paletteIndex];
        const pMap = getParamMap(cmd);
        const wantPS = state.shellMode === 'powershell' || (state.shellMode === 'both' && e.shiftKey);
        const tpl = wantPS ? (cmd.powershell && cmd.powershell.cmd) : (cmd.linux && cmd.linux.cmd);
        copyText(resolveCommand(tpl, pMap), wantPS ? 'PowerShell' : 'Linux', cmd.id);
        closePalette();
      }
      return;
    }

    if (modalOpen) return;

    if (e.key === '/' && !inField && state.mode === 'library') {
      e.preventDefault();
      els.searchInput.focus();
      return;
    }

    if (state.mode !== 'library') return;
    const canNav = !inField || document.activeElement === els.searchInput;
    if (!canNav) return;

    const list = getFilteredCommands();
    if (!list.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.selectedIndex = Math.min(list.length - 1, state.selectedIndex + 1);
      renderLibrary();
      const sel = els.mainContent.querySelector('.kb-selected');
      if (sel) sel.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.selectedIndex = Math.max(0, state.selectedIndex - 1);
      renderLibrary();
      const sel = els.mainContent.querySelector('.kb-selected');
      if (sel) sel.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && state.selectedIndex >= 0) {
      e.preventDefault();
      const cmd = list[state.selectedIndex];
      const pMap = getParamMap(cmd);
      const wantPS = state.shellMode === 'powershell' || (state.shellMode === 'both' && e.shiftKey);
      const tpl = wantPS ? (cmd.powershell && cmd.powershell.cmd) : (cmd.linux && cmd.linux.cmd);
      copyText(resolveCommand(tpl, pMap), wantPS ? 'PowerShell' : 'Linux', cmd.id);
    }
  });

  renderAll();
})();
