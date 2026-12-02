(() => {
  'use strict';

  const STORAGE_KEYS = {
    custom: 'shelldeck_custom_v1',
    pinned: 'shelldeck_pinned_v1',
    recent: 'shelldeck_recent_v1',
    shellMode: 'shelldeck_shell_mode_v1',
    playbookDone: 'shelldeck_pb_done_v1'
  };

  // Safe localStorage helpers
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
    } catch {
      // Ignore storage quota errors
    }
  }

  // Application state
  const state = {
    view: 'all', // 'all' | 'pinned' | 'recent' | 'custom' | 'playbooks' | category id
    shellMode: loadJSON(STORAGE_KEYS.shellMode, 'both'), // 'both' | 'linux' | 'powershell'
    riskFilter: 'all',
    query: '',
    selectedIndex: -1,
    customCommands: loadJSON(STORAGE_KEYS.custom, []),
    pinnedIds: new Set(loadJSON(STORAGE_KEYS.pinned, [])),
    recentIds: loadJSON(STORAGE_KEYS.recent, []),
    playbookDone: new Set(loadJSON(STORAGE_KEYS.playbookDone, [])),
    paramValues: {}, // { [itemId]: { [paramKey]: value } }
    openFlags: new Set()
  };

  // DOM refs
  const els = {
    searchWrap: document.getElementById('searchWrap'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    quickNav: document.getElementById('quickNav'),
    categoryNav: document.getElementById('categoryNav'),
    viewTitle: document.getElementById('viewTitle'),
    resultCount: document.getElementById('resultCount'),
    riskFilters: document.getElementById('riskFilters'),
    cardsGrid: document.getElementById('cardsGrid'),
    contentScroll: document.getElementById('contentScroll'),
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

  // Inline SVG Icons (Zero OS Emojis)
  const ICONS = {
    all: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>',
    pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path></svg>',
    recent: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
    playbooks: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>',
    custom: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
    folder: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    chevron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>',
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

  // Extract {{param}} placeholders from custom command strings
  function extractParamsFromStrings(...strings) {
    const found = new Set();
    const regex = /\{\{([a-zA-Z0-9_]+)\}\}/g;
    for (const s of strings) {
      if (!s) continue;
      let match;
      while ((match = regex.exec(s)) !== null) {
        found.add(match[1]);
      }
    }
    return Array.from(found).map(key => ({
      key,
      label: key,
      defaultValue: key,
      placeholder: key
    }));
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
    if (!template) return '<span style="color:var(--gh-text-muted)">Not defined for this shell</span>';
    const escaped = escapeHtml(template);
    return escaped.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
      const val = paramMap[key];
      const display = val !== undefined && val !== '' ? escapeHtml(val) : `{{${key}}}`;
      return `<span class="code-var">${display}</span>`;
    });
  }

  // Clipboard copy with file:// fallback
  let toastTimer = null;
  function copyText(text, shellLabel, itemId) {
    if (!text) return;

    const finish = () => {
      if (itemId) {
        state.recentIds = [itemId, ...state.recentIds.filter(id => id !== itemId)].slice(0, 15);
        saveJSON(STORAGE_KEYS.recent, state.recentIds);
        renderSidebar();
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
    try {
      document.execCommand('copy');
      onDone();
    } catch {
      showToast('Copy failed — select manually', '');
    }
    document.body.removeChild(ta);
  }

  function showToast(label, code) {
    els.toastLabel.textContent = label;
    els.toastCode.textContent = code || '';
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  // Weighted plain-English search scoring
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
      if (desc.includes(tok)) { score += 4; matched = true; }
      if (linuxCmd.includes(tok) || psCmd.includes(tok)) { score += 6; matched = true; }
      if (cat.includes(tok)) { score += 3; matched = true; }
      if (!matched) return 0; // Require all search words to match somewhere
    }
    return score;
  }

  function getFilteredCommands() {
    let list = getAllCommands();

    // View filter (when query is empty, respect view; when searching across all, search everything unless in playbooks)
    if (state.view === 'pinned') {
      list = list.filter(c => state.pinnedIds.has(c.id));
    } else if (state.view === 'recent') {
      const byId = new Map(list.map(c => [c.id, c]));
      list = state.recentIds.map(id => byId.get(id)).filter(Boolean);
    } else if (state.view === 'custom') {
      list = state.customCommands.slice();
    } else if (state.view !== 'all' && state.view !== 'playbooks') {
      list = list.filter(c => c.category === state.view);
    }

    // Risk filter
    if (state.riskFilter !== 'all') {
      list = list.filter(c => c.risk === state.riskFilter);
    }

    // Search filter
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

    // Sort pinned to top in "all" view
    if (state.view === 'all') {
      list.sort((a, b) => (state.pinnedIds.has(b.id) ? 1 : 0) - (state.pinnedIds.has(a.id) ? 1 : 0));
    }

    return list;
  }

  function renderSidebar() {
    const all = getAllCommands();
    const quickItems = [
      { id: 'all', label: 'All Commands', icon: ICONS.all, count: all.length },
      { id: 'pinned', label: 'Pinned', icon: ICONS.pin, count: state.pinnedIds.size },
      { id: 'recent', label: 'Recently Copied', icon: ICONS.recent, count: state.recentIds.length },
      { id: 'playbooks', label: 'Playbooks', icon: ICONS.playbooks, count: window.DEFAULT_PLAYBOOKS.length },
      { id: 'custom', label: 'My Snippets', icon: ICONS.custom, count: state.customCommands.length }
    ];

    els.quickNav.innerHTML = quickItems.map(item => `
      <button type="button" class="nav-item ${state.view === item.id ? 'active' : ''}" data-view="${item.id}">
        <span class="nav-item-left">${item.icon}<span class="nav-item-label">${item.label}</span></span>
        <span class="nav-count">${item.count}</span>
      </button>
    `).join('');

    els.categoryNav.innerHTML = window.CMD_CATEGORIES.map(cat => {
      const count = all.filter(c => c.category === cat.id).length;
      return `
        <button type="button" class="nav-item ${state.view === cat.id ? 'active' : ''}" data-view="${cat.id}">
          <span class="nav-item-left">${ICONS.folder}<span class="nav-item-label">${cat.label}</span></span>
          <span class="nav-count">${count}</span>
        </button>
      `;
    }).join('');
  }

  function renderPlaybooks() {
    els.riskFilters.style.display = 'none';
    const q = state.query.trim().toLowerCase();
    const list = window.DEFAULT_PLAYBOOKS.filter(pb => {
      if (!q) return true;
      const hay = `${pb.title} ${pb.description} ${pb.steps.map(s => s.title + ' ' + s.linux + ' ' + s.powershell).join(' ')}`.toLowerCase();
      return q.split(/\s+/).every(t => hay.includes(t));
    });

    els.viewTitle.textContent = 'Multi-Step Playbooks';
    els.resultCount.textContent = `${list.length} playbook${list.length === 1 ? '' : 's'}`;

    if (list.length === 0) {
      els.cardsGrid.innerHTML = `<div class="empty-state"><h3>No playbooks match "${escapeHtml(state.query)}"</h3><p>Clear your search to see all guided workflows.</p></div>`;
      return;
    }

    const single = state.shellMode !== 'both';
    els.cardsGrid.innerHTML = list.map(pb => {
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
        const linuxResolved = resolveCommand(step.linux, pMap);
        const psResolved = resolveCommand(step.powershell, pMap);

        return `
          <div class="playbook-step ${isDone ? 'done' : ''}">
            <div class="step-header">
              <input type="checkbox" class="step-checkbox" data-step-key="${stepKey}" ${isDone ? 'checked' : ''} />
              <span class="step-title">${escapeHtml(step.title)}</span>
            </div>
            <div class="shell-panes ${single ? 'single-pane' : ''}" style="border:1px solid var(--gh-border-muted); border-radius:6px; overflow:hidden;">
              ${state.shellMode !== 'powershell' ? `
                <div class="shell-pane">
                  <div class="pane-header">
                    <span class="pane-tag linux"><span class="dot dot-linux"></span>LINUX BASH</span>
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(linuxResolved)}" data-copy-shell="Linux">
                      ${ICONS.copy} Copy
                    </button>
                  </div>
                  <pre class="code-block" data-copy-text="${escapeHtml(linuxResolved)}" data-copy-shell="Linux">${renderHighlightedCommand(step.linux, pMap)}</pre>
                </div>
              ` : ''}
              ${state.shellMode !== 'linux' ? `
                <div class="shell-pane">
                  <div class="pane-header">
                    <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL</span>
                    <button type="button" class="copy-btn" data-copy-text="${escapeHtml(psResolved)}" data-copy-shell="PowerShell">
                      ${ICONS.copy} Copy
                    </button>
                  </div>
                  <pre class="code-block" data-copy-text="${escapeHtml(psResolved)}" data-copy-shell="PowerShell">${renderHighlightedCommand(step.powershell, pMap)}</pre>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');

      return `
        <article class="playbook-card" data-card-id="${pb.id}">
          <div class="card-head">
            <div>
              <h2 class="card-title">${escapeHtml(pb.title)}</h2>
              <p class="card-desc">${escapeHtml(pb.description)}</p>
            </div>
            <span class="badge badge-cat">${pb.steps.length} steps</span>
          </div>
          ${paramsHtml}
          ${stepsHtml}
        </article>
      `;
    }).join('');
  }

  function renderCommands() {
    els.riskFilters.style.display = 'flex';
    const list = getFilteredCommands();

    // Update header title
    const catObj = window.CMD_CATEGORIES.find(c => c.id === state.view);
    const titleMap = {
      all: 'All Commands',
      pinned: 'Pinned Commands',
      recent: 'Recently Copied',
      custom: 'My Custom Snippets'
    };
    els.viewTitle.textContent = catObj ? catObj.label : (titleMap[state.view] || 'Commands');
    els.resultCount.textContent = `${list.length} command${list.length === 1 ? '' : 's'}`;

    if (list.length === 0) {
      els.cardsGrid.innerHTML = `
        <div class="empty-state">
          <h3>No matching commands</h3>
          <p>Try a broader keyword (e.g. "port", "disk", "logs", "ssh") or add your own custom snippet.</p>
        </div>
      `;
      return;
    }

    if (state.selectedIndex >= list.length) state.selectedIndex = list.length - 1;
    const single = state.shellMode !== 'both';
    const catLabelMap = new Map(window.CMD_CATEGORIES.map(c => [c.id, c.label]));

    els.cardsGrid.innerHTML = list.map((cmd, idx) => {
      const pMap = getParamMap(cmd);
      const isPinned = state.pinnedIds.has(cmd.id);
      const isFlagsOpen = state.openFlags.has(cmd.id);
      const linuxTpl = cmd.linux && cmd.linux.cmd ? cmd.linux.cmd : '';
      const psTpl = cmd.powershell && cmd.powershell.cmd ? cmd.powershell.cmd : '';
      const linuxResolved = resolveCommand(linuxTpl, pMap);
      const psResolved = resolveCommand(psTpl, pMap);
      const hasFlags = (cmd.linux && cmd.linux.flags && cmd.linux.flags.length) ||
                       (cmd.powershell && cmd.powershell.flags && cmd.powershell.flags.length);

      const paramsHtml = (cmd.params && cmd.params.length) ? `
        <div class="params-bar">
          ${cmd.params.map(p => `
            <label class="param-field">
              <span class="param-label">${escapeHtml(p.label)}</span>
              <input
                type="text"
                class="param-input"
                data-item-id="${cmd.id}"
                data-param-key="${p.key}"
                value="${escapeHtml(pMap[p.key])}"
                placeholder="${escapeHtml(p.placeholder || '')}"
              />
            </label>
          `).join('')}
          <button type="button" class="param-reset" data-reset-id="${cmd.id}">Reset</button>
        </div>
      ` : '';

      return `
        <article class="cmd-card ${idx === state.selectedIndex ? 'kb-selected' : ''} ${isFlagsOpen ? 'flags-open' : ''}" data-card-id="${cmd.id}" data-index="${idx}">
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
                  <button type="button" class="copy-btn" data-copy-text="${escapeHtml(linuxResolved)}" data-copy-shell="Linux" data-item-id="${cmd.id}">
                    ${ICONS.copy} Copy
                  </button>
                </div>
                <pre class="code-block" data-copy-text="${escapeHtml(linuxResolved)}" data-copy-shell="Linux" data-item-id="${cmd.id}">${renderHighlightedCommand(linuxTpl, pMap)}</pre>
              </div>
            ` : ''}
            ${state.shellMode !== 'linux' ? `
              <div class="shell-pane">
                <div class="pane-header">
                  <span class="pane-tag powershell"><span class="dot dot-ps"></span>POWERSHELL</span>
                  <button type="button" class="copy-btn" data-copy-text="${escapeHtml(psResolved)}" data-copy-shell="PowerShell" data-item-id="${cmd.id}">
                    ${ICONS.copy} Copy
                  </button>
                </div>
                <pre class="code-block" data-copy-text="${escapeHtml(psResolved)}" data-copy-shell="PowerShell" data-item-id="${cmd.id}">${renderHighlightedCommand(psTpl, pMap)}</pre>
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
    }).join('');
  }

  function renderAll() {
    renderSidebar();
    if (state.view === 'playbooks') {
      renderPlaybooks();
    } else {
      renderCommands();
    }
  }

  // Update only a single card's code blocks & copy payloads when typing a placeholder
  function updateCardLiveParams(itemId) {
    const card = els.cardsGrid.querySelector(`[data-card-id="${itemId}"]`);
    if (!card) return;

    if (state.view === 'playbooks') {
      const pb = window.DEFAULT_PLAYBOOKS.find(p => p.id === itemId);
      if (!pb) return;
      const pMap = getParamMap(pb);
      const stepEls = card.querySelectorAll('.playbook-step');
      pb.steps.forEach((step, i) => {
        const stepEl = stepEls[i];
        if (!stepEl) return;
        const linuxRes = resolveCommand(step.linux, pMap);
        const psRes = resolveCommand(step.powershell, pMap);
        stepEl.querySelectorAll('[data-copy-shell="Linux"]').forEach(el => {
          el.dataset.copyText = linuxRes;
          if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(step.linux, pMap);
        });
        stepEl.querySelectorAll('[data-copy-shell="PowerShell"]').forEach(el => {
          el.dataset.copyText = psRes;
          if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(step.powershell, pMap);
        });
      });
      return;
    }

    const cmd = getAllCommands().find(c => c.id === itemId);
    if (!cmd) return;
    const pMap = getParamMap(cmd);
    const linuxTpl = cmd.linux && cmd.linux.cmd ? cmd.linux.cmd : '';
    const psTpl = cmd.powershell && cmd.powershell.cmd ? cmd.powershell.cmd : '';
    const linuxRes = resolveCommand(linuxTpl, pMap);
    const psRes = resolveCommand(psTpl, pMap);

    card.querySelectorAll('[data-copy-shell="Linux"]').forEach(el => {
      el.dataset.copyText = linuxRes;
      if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(linuxTpl, pMap);
    });
    card.querySelectorAll('[data-copy-shell="PowerShell"]').forEach(el => {
      el.dataset.copyText = psRes;
      if (el.tagName === 'PRE') el.innerHTML = renderHighlightedCommand(psTpl, pMap);
    });
  }

  // Populate snippet category dropdown
  els.snipCategory.innerHTML = window.CMD_CATEGORIES.map(
    c => `<option value="${c.id}">${c.label}</option>`
  ).join('');

  // ================= EVENT LISTENERS =================

  // Search input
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

  // Shell toggle
  document.querySelectorAll('.shell-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.shell === state.shellMode);
    btn.addEventListener('click', () => {
      state.shellMode = btn.dataset.shell;
      saveJSON(STORAGE_KEYS.shellMode, state.shellMode);
      document.querySelectorAll('.shell-btn').forEach(b => b.classList.toggle('active', b.dataset.shell === state.shellMode));
      renderAll();
    });
  });

  // Risk filter pills
  els.riskFilters.addEventListener('click', e => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    state.riskFilter = pill.dataset.risk;
    els.riskFilters.querySelectorAll('.filter-pill').forEach(p => p.classList.toggle('active', p === pill));
    renderCommands();
  });

  // Sidebar navigation
  document.querySelector('.sidebar').addEventListener('click', e => {
    const item = e.target.closest('.nav-item');
    if (!item) return;
    state.view = item.dataset.view;
    state.selectedIndex = -1;
    els.contentScroll.scrollTop = 0;
    renderAll();
  });

  // Cards delegation (Copy, Pin, Flags, Reset, Edit, Delete, Playbook checkbox)
  els.cardsGrid.addEventListener('click', e => {
    const copyEl = e.target.closest('[data-copy-text]');
    if (copyEl) {
      const text = copyEl.dataset.copyText;
      const shell = copyEl.dataset.copyShell || 'Command';
      const itemId = copyEl.dataset.itemId || null;
      copyText(text, shell, itemId);
      if (copyEl.classList.contains('copy-btn')) {
        const orig = copyEl.innerHTML;
        copyEl.classList.add('copied');
        copyEl.innerHTML = `${ICONS.check} Copied`;
        setTimeout(() => {
          copyEl.classList.remove('copied');
          copyEl.innerHTML = orig;
        }, 1200);
      }
      return;
    }

    const pinBtn = e.target.closest('[data-pin-id]');
    if (pinBtn) {
      const id = pinBtn.dataset.pinId;
      if (state.pinnedIds.has(id)) state.pinnedIds.delete(id);
      else state.pinnedIds.add(id);
      saveJSON(STORAGE_KEYS.pinned, Array.from(state.pinnedIds));
      renderAll();
      return;
    }

    const flagsBtn = e.target.closest('[data-flags-id]');
    if (flagsBtn) {
      const id = flagsBtn.dataset.flagsId;
      if (state.openFlags.has(id)) state.openFlags.delete(id);
      else state.openFlags.add(id);
      renderCommands();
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

  // Live parameter editing + playbook checkboxes
  els.cardsGrid.addEventListener('input', e => {
    const input = e.target.closest('.param-input');
    if (!input) return;
    const { itemId, paramKey } = input.dataset;
    if (!state.paramValues[itemId]) state.paramValues[itemId] = {};
    state.paramValues[itemId][paramKey] = input.value;
    updateCardLiveParams(itemId);
  });

  els.cardsGrid.addEventListener('change', e => {
    const cb = e.target.closest('.step-checkbox');
    if (!cb) return;
    const key = cb.dataset.stepKey;
    if (cb.checked) state.playbookDone.add(key);
    else state.playbookDone.delete(key);
    saveJSON(STORAGE_KEYS.playbookDone, Array.from(state.playbookDone));
    cb.closest('.playbook-step').classList.toggle('done', cb.checked);
  });

  // ================= MODALS =================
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

  function closeSnippetModal() {
    els.snippetModal.classList.remove('open');
  }

  document.getElementById('btnAddSnippet').addEventListener('click', () => openSnippetModal(null));
  document.getElementById('closeSnippetModal').addEventListener('click', closeSnippetModal);
  document.getElementById('cancelSnippetBtn').addEventListener('click', closeSnippetModal);

  els.snippetForm.addEventListener('submit', e => {
    e.preventDefault();
    const id = els.snipId.value || `custom-${Date.now()}`;
    const linuxCmd = els.snipLinux.value.trim();
    const psCmd = els.snipPowerShell.value.trim();
    if (!linuxCmd && !psCmd) {
      showToast('Enter at least one Linux or PowerShell command', '');
      return;
    }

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
    if (idx >= 0) state.customCommands[idx] = snippet;
    else state.customCommands.unshift(snippet);

    saveJSON(STORAGE_KEYS.custom, state.customCommands);
    closeSnippetModal();
    renderAll();
    showToast('Saved snippet:', snippet.title);
  });

  // Backup modal
  document.getElementById('btnBackup').addEventListener('click', () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      pinnedIds: Array.from(state.pinnedIds),
      customCommands: state.customCommands
    };
    els.backupJson.value = JSON.stringify(payload, null, 2);
    els.backupModal.classList.add('open');
  });

  document.getElementById('closeBackupModal').addEventListener('click', () => {
    els.backupModal.classList.remove('open');
  });

  document.getElementById('btnDownloadJson').addEventListener('click', () => {
    const blob = new Blob([els.backupJson.value], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shelldeck-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded backup:', 'shelldeck-backup.json');
  });

  document.getElementById('btnImportJson').addEventListener('click', () => {
    try {
      const parsed = JSON.parse(els.backupJson.value);
      if (Array.isArray(parsed.customCommands)) {
        const existingIds = new Set(state.customCommands.map(c => c.id));
        for (const item of parsed.customCommands) {
          if (item && item.title && !existingIds.has(item.id)) {
            item.isCustom = true;
            state.customCommands.push(item);
          }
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
    } catch {
      showToast('Invalid JSON format', '');
    }
  });

  // Close modals on backdrop click
  [els.snippetModal, els.backupModal].forEach(modal => {
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });
  });

  // ================= KEYBOARD SHORTCUTS =================
  document.addEventListener('keydown', e => {
    const isModalOpen = els.snippetModal.classList.contains('open') || els.backupModal.classList.contains('open');
    const inField = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
      return;
    }

    if (e.key === 'Escape') {
      if (isModalOpen) {
        closeSnippetModal();
        els.backupModal.classList.remove('open');
      } else if (state.query) {
        els.searchClear.click();
      } else {
        document.activeElement.blur();
      }
      return;
    }

    if (isModalOpen) return;

    if (e.key === '/' && !inField) {
      e.preventDefault();
      els.searchInput.focus();
      return;
    }

    if (state.view === 'playbooks') return;

    // Arrow navigation & Enter copy (works even while focused in search box)
    const canNavigate = !inField || document.activeElement === els.searchInput;
    if (!canNavigate) return;

    const list = getFilteredCommands();
    if (list.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.selectedIndex = Math.min(list.length - 1, state.selectedIndex + 1);
      renderCommands();
      const sel = els.cardsGrid.querySelector('.kb-selected');
      if (sel) sel.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.selectedIndex = Math.max(0, state.selectedIndex - 1);
      renderCommands();
      const sel = els.cardsGrid.querySelector('.kb-selected');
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

  // Initial render
  renderAll();
})();
