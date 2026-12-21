(() => {
  const DATA = window.PAPER_GRAPH_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif">未加载到 graph_data.js，请先运行 scripts/build_site.ps1 构建数据。</div>';
    return;
  }

  // Card dimensions (center-anchored at node position x, y)
  const CARD_W = 244;
  const CARD_H = 122; // includes 24px top headroom for floating badges

  // Badge visual effect colors (composable for 1, 2, or 3+ badge combos!)
  const BADGE_FX = {
    thoughts:  { color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.30)' },
    undergrad: { color: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.28)' },
    wechat:    { color: '#10b981', glow: 'rgba(16, 185, 129, 0.28)' },
    cited:     { color: '#e11d48', glow: 'rgba(225, 29, 72, 0.30)'  },
    cross:     { color: '#0d9488', glow: 'rgba(13, 148, 136, 0.26)' }
  };

  const state = {
    view: 'themes',
    filter: 'all',
    search: '',
    selectedPaperId: null,
    selectedHubId: null,
    expandedMajors: {
      materials: new Set(),
      methods: new Set()
    },
    transform: { x: 0, y: 0, k: 1 },
    isPanning: false,
    panStart: { x: 0, y: 0 }
  };

  // Color palette for the 5 Major Categories in Materials & Methods views
  const MAJOR_PALETTE = [
    { color: '#0d9488', dark: '#0f766e', bg: '#f0fdfa', glow: 'rgba(13, 148, 136, 0.28)' },
    { color: '#2563eb', dark: '#1d4ed8', bg: '#eff6ff', glow: 'rgba(37, 99, 235, 0.28)' },
    { color: '#16a34a', dark: '#15803d', bg: '#f0fdf4', glow: 'rgba(22, 163, 74, 0.28)' },
    { color: '#d97706', dark: '#b45309', bg: '#fffbeb', glow: 'rgba(217, 119, 6, 0.28)' },
    { color: '#7c3aed', dark: '#6d28d9', bg: '#f5f3ff', glow: 'rgba(124, 58, 237, 0.28)' },
    { color: '#e11d48', dark: '#be123c', bg: '#fff1f2', glow: 'rgba(225, 29, 72, 0.28)' }
  ];

  const btnToggleExpandAll = document.getElementById('btnToggleExpandAll');

  const papersById = new Map(DATA.papers.map(p => [p.id, p]));
  const themesById = new Map(DATA.themes.map(t => [t.id, t]));

  const svg = document.getElementById('graphSvg');
  const viewport = document.getElementById('viewport');
  const layerBackdrop = document.getElementById('layerBackdrop');
  const layerEdges = document.getElementById('layerEdges');
  const layerNodes = document.getElementById('layerNodes');
  const graphContainer = document.getElementById('graphContainer');
  const tooltip = document.getElementById('tooltip');
  const detailDrawer = document.getElementById('detailDrawer');
  const drawerMetaTop = document.getElementById('drawerMetaTop');
  const drawerBody = document.getElementById('drawerBody');
  const listSidebar = document.getElementById('listSidebar');
  const paperListBody = document.getElementById('paperListBody');
  const searchInput = document.getElementById('searchInput');

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInlineMarkdown(text) {
    let s = escapeHtml(text || '');
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    return s;
  }

  function formatAuthorsHighlight(authors) {
    let s = escapeHtml(authors || '');
    s = s.replace(/(X\.\s*Ge\*?|Ge,\s*X\.\*?)/g, '<strong><span style="text-decoration:underline;color:#0f172a">$1</span></strong>');
    return s;
  }

  function renderRichBody(md) {
    const lines = String(md || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const bullets = lines.filter(l => /^[-*•]\s+|^\d+\.\s+/.test(l));
    if (bullets.length > 0 && bullets.length >= lines.length * 0.5) {
      const items = lines.map(l => `<li>${formatInlineMarkdown(l.replace(/^[-*•]\s+|^\d+\.\s+/, ''))}</li>`).join('');
      return `<ul class="bullet-list">${items}</ul>`;
    }
    return lines.map(l => `<p class="section-text">${formatInlineMarkdown(l)}</p>`).join('');
  }

  function matchesFilter(paper) {
    if (state.filter === 'thoughts' && !paper.has_author_thoughts) return false;
    if (state.filter === 'undergrad' && !paper.undergrad_first) return false;
    if (state.filter === 'wechat' && !paper.has_wechat) return false;
    if (state.filter === 'cited50' && !paper.cited_50_plus) return false;
    if (state.filter === 'cross' && paper.themes.length < 2) return false;

    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      paper.title,
      paper.title_zh,
      paper.authors,
      paper.first_author_zh,
      paper.journal,
      paper.journal_abbr,
      String(paper.year),
      (paper.themes || []).join(' '),
      (paper.materials || []).join(' '),
      (paper.methods || []).join(' '),
      paper.one_liner,
      paper.abstract_zh,
      (paper.author_thoughts || []).map(t => `${t.author} ${t.text}`).join(' ')
    ].join(' ').toLowerCase();
    return hay.includes(q);
  }

  function getThemeColor(themeId) {
    return themesById.get(themeId)?.color || '#2563eb';
  }

  // Compute rectangular card edge-intersection point so arrows touch the border cleanly
  function rectAnchor(from, to, halfW, halfH) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: from.x, y: from.y };
    const tx = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: from.x + dx * t, y: from.y + dy * t };
  }

  // Compute layout for all 4 views (sized generously for rectangular paper cards!)
  function computeLayout() {
    const papers = DATA.papers;
    const positions = new Map();
    const hubs = [];
    const hubEdges = [];
    const backdrops = [];

    if (state.view === 'themes') {
      // 4 large overlapping domain circles with BIG clear titles INSIDE each circle
      const centers = {
        '共轭构型与超级电容器自放电调控': { x: 420, y: 345, r: 365, labelX: 330, labelY: 75, anchorX: 300, anchorY: 355 },
        '柔性储能器件与凝胶电解质': { x: 1090, y: 345, r: 365, labelX: 1180, labelY: 75, anchorX: 1210, anchorY: 355 },
        '离子热与DES纳米材料合成': { x: 420, y: 875, r: 345, labelX: 330, labelY: 1155, anchorX: 300, anchorY: 880 },
        '废旧锂电池绿色回收与浸出液循环': { x: 1090, y: 875, r: 365, labelX: 1180, labelY: 1165, anchorX: 1210, anchorY: 880 }
      };

      for (const th of DATA.themes) {
        const c = centers[th.id];
        if (c) backdrops.push({ kind: 'circle', theme: th, ...c });
      }

      const buckets = new Map();
      for (const p of papers) {
        const validThemes = (p.themes || []).filter(t => centers[t]);
        const key = validThemes.length ? [...validThemes].sort().join('||') : '共轭构型与超级电容器自放电调控';
        if (!buckets.has(key)) buckets.set(key, { themes: validThemes, list: [] });
        buckets.get(key).list.push(p);
      }

      for (const [, bucket] of buckets.entries()) {
        const tList = bucket.themes;
        const list = bucket.list.sort((a, b) => b.year - a.year);
        if (tList.length >= 2) {
          const cx = tList.reduce((acc, tid) => acc + centers[tid].x, 0) / tList.length;
          const cy = tList.reduce((acc, tid) => acc + centers[tid].y, 0) / tList.length;
          const horizontal = Math.abs(centers[tList[0]].x - centers[tList[1]].x) > Math.abs(centers[tList[0]].y - centers[tList[1]].y);
          const spacingY = 148;
          const spacingX = 270;
          backdrops.push({
            kind: 'intersection-badge',
            x: cx,
            y: cy - ((list.length - 1) * (horizontal ? spacingY : 0)) / 2 - 84,
            text: '🔀 跨领域交界区'
          });
          list.forEach((p, idx) => {
            const offset = (idx - (list.length - 1) / 2);
            positions.set(p.id, {
              x: cx + (horizontal ? 0 : offset * spacingX),
              y: cy + (horizontal ? offset * spacingY : 0)
            });
          });
        } else {
          const tid = tList[0] || DATA.themes[0].id;
          const c = centers[tid];
          const n = list.length;
          if (n === 1) {
            positions.set(list[0].id, { x: c.anchorX, y: c.anchorY });
          } else if (n === 2) {
            positions.set(list[0].id, { x: c.anchorX, y: c.anchorY - 96 });
            positions.set(list[1].id, { x: c.anchorX, y: c.anchorY + 96 });
          } else if (n === 3) {
            const isLeft = c.x < 775;
            positions.set(list[0].id, { x: c.anchorX + (isLeft ? 38 : -38), y: c.anchorY - 148 });
            positions.set(list[1].id, { x: c.anchorX + (isLeft ? -72 : 72), y: c.anchorY + 6 });
            positions.set(list[2].id, { x: c.anchorX + (isLeft ? 48 : -48), y: c.anchorY + 158 });
          } else {
            const cols = 2;
            const rows = Math.ceil(n / cols);
            const cellX = 272;
            const cellY = 148;
            list.forEach((p, idx) => {
              const rIdx = Math.floor(idx / cols);
              const cIdx = idx % cols;
              const itemsInRow = Math.min(cols, n - rIdx * cols);
              positions.set(p.id, {
                x: c.anchorX + (cIdx - (itemsInRow - 1) / 2) * cellX,
                y: c.anchorY + (rIdx - (rows - 1) / 2) * cellY
              });
            });
          }
        }
      }
      return { positions, hubs, hubEdges, backdrops, bounds: { x: 35, y: -30, w: 1440, h: 1285 } };
    }

    if (state.view === 'timeline') {
      const years = [...new Set(papers.map(p => p.year))].sort((a, b) => a - b);
      const colGap = 305;
      const startX = 180;
      const topY = 135;
      const rowGap = 156;

      years.forEach((yr, ci) => {
        const x = startX + ci * colGap;
        const yrPapers = papers.filter(p => p.year === yr);
        backdrops.push({ kind: 'year-col', year: yr, x, y1: 60, y2: Math.max(760, topY + yrPapers.length * rowGap + 20) });
        yrPapers.forEach((p, ri) => {
          positions.set(p.id, { x, y: topY + 68 + ri * rowGap });
        });
      });
      const totalW = startX * 2 + Math.max(0, years.length - 1) * colGap;
      const maxPerYr = Math.max(...years.map(y => papers.filter(p => p.year === y).length), 3);
      return { positions, hubs, hubEdges, backdrops, bounds: { x: 20, y: 10, w: Math.max(1180, totalW), h: Math.max(820, topY + maxPerYr * rowGap + 90) } };
    }

    // 2-Level Expandable Hierarchy Views: materials | methods
    // Default collapsed: 5 Major Categories -> Papers
    // Clicking any Major Category expands its Sub-Categories in a clean middle tier: Major -> Sub -> Papers!
    const kind = state.view === 'materials' ? 'materials' : 'methods';
    const treeField = kind === 'materials' ? 'materials_tree' : 'methods_tree';
    const expandedSet = state.expandedMajors[kind];

    const majorMap = new Map(); // major -> { papers: Set, subs: Map<sub, Set<pid>> }
    for (const p of papers) {
      const items = (p[treeField] && p[treeField].length)
        ? p[treeField]
        : (p[kind] || []).map(s => {
            const parts = String(s).split('>').map(x => x.trim());
            return { major: parts[0], sub: parts[1] || parts[0] };
          });
      for (const it of items) {
        if (!majorMap.has(it.major)) {
          majorMap.set(it.major, { papers: new Set(), subs: new Map() });
        }
        const entry = majorMap.get(it.major);
        entry.papers.add(p.id);
        if (!entry.subs.has(it.sub)) entry.subs.set(it.sub, new Set());
        entry.subs.get(it.sub).add(p.id);
      }
    }

    const majorEntries = [...majorMap.entries()].sort((a, b) => b[1].papers.size - a[1].papers.size);
    const anyExpanded = majorEntries.some(([m]) => expandedSet.has(m));

    const MAJOR_W = 264;
    const MAJOR_H = 74;
    const SUB_W = 248;
    const SUB_H = 42;

    const majorX = 210;
    const subX = 595;
    const paperX = anyExpanded ? 1020 : 780;

    const subNodes = [];
    majorEntries.forEach(([majorName, info], mi) => {
      const pal = MAJOR_PALETTE[mi % MAJOR_PALETTE.length];
      const isExp = expandedSet.has(majorName);
      if (isExp) {
        const subEntries = [...info.subs.entries()].sort((a, b) => b[1].size - a[1].size);
        for (const [subName, pids] of subEntries) {
          subNodes.push({
            id: `sub:${kind}:${majorName}>${subName}`,
            majorName,
            label: subName,
            papers: [...pids],
            count: pids.size,
            palette: pal,
            level: 'sub'
          });
        }
      }
    });

    const majorGap = 112;
    const subGap = 62;
    const paperGap = 144;

    const totalMajorH = Math.max(0, majorEntries.length - 1) * majorGap;
    const totalSubH = Math.max(0, subNodes.length - 1) * subGap;
    const totalPaperH = Math.max(0, papers.length - 1) * paperGap;
    const maxH = Math.max(totalMajorH, totalSubH, totalPaperH, 680);

    const majorStartY = 120 + (maxH - totalMajorH) / 2;
    const subStartY = 120 + (maxH - totalSubH) / 2;
    const paperStartY = 120 + (maxH - totalPaperH) / 2;

    backdrops.push({
      kind: 'hierarchy-headers',
      majorX,
      subX: anyExpanded ? subX : null,
      paperX,
      majorLabel: kind === 'materials'
        ? `🧪 材料体系大类（${majorEntries.length} 类 · 点击展开细分小类）`
        : `⚙️ 核心方法 / 构型大类（${majorEntries.length} 类 · 点击展开细分小类）`,
      subLabel: kind === 'materials' ? '🔬 已展开细分材料小类（点击聚焦）' : '🔧 已展开细分方法小类（点击聚焦）',
      paperLabel: '📄 课题组论文卡片（点击查看渐进式笔记）'
    });

    const majorPosMap = new Map();
    majorEntries.forEach(([majorName, info], mi) => {
      const pal = MAJOR_PALETTE[mi % MAJOR_PALETTE.length];
      const hid = `major:${kind}:${majorName}`;
      const y = majorStartY + mi * majorGap;
      const isExp = expandedSet.has(majorName);
      const hubObj = {
        id: hid,
        majorName,
        label: majorName,
        count: info.papers.size,
        subCount: info.subs.size,
        expanded: isExp,
        x: majorX,
        y,
        w: MAJOR_W,
        h: MAJOR_H,
        papers: [...info.papers],
        kind,
        palette: pal,
        level: 'major'
      };
      hubs.push(hubObj);
      majorPosMap.set(majorName, hubObj);

      // If NOT expanded, link Major directly to its papers!
      if (!isExp) {
        for (const pid of info.papers) {
          hubEdges.push({ source: hid, target: pid, edgeKind: 'major-paper', color: pal.color });
        }
      }
    });

    // Place expanded Sub-Categories in middle tier and wire Major -> Sub -> Papers!
    subNodes.forEach((sn, si) => {
      sn.x = subX;
      sn.y = subStartY + si * subGap;
      sn.w = SUB_W;
      sn.h = SUB_H;
      sn.kind = kind;
      hubs.push(sn);
      const parentMajor = majorPosMap.get(sn.majorName);
      if (parentMajor) {
        hubEdges.push({ source: parentMajor.id, target: sn.id, edgeKind: 'major-sub', color: sn.palette.color });
      }
      for (const pid of sn.papers) {
        hubEdges.push({ source: sn.id, target: pid, edgeKind: 'sub-paper', color: sn.palette.color });
      }
    });

    const sortedPapers = [...papers].sort((a, b) => b.year - a.year);
    sortedPapers.forEach((p, idx) => {
      positions.set(p.id, { x: paperX, y: paperStartY + idx * paperGap });
    });

    const totalW = anyExpanded ? 1160 : 920;
    return { positions, hubs, hubEdges, backdrops, bounds: { x: 45, y: 15, w: totalW, h: maxH + 220 } };
  }

  function applyTransform() {
    const { x, y, k } = state.transform;
    viewport.setAttribute('transform', `translate(${x}, ${y}) scale(${k})`);
  }

  function fitToBounds(bounds) {
    const rect = graphContainer.getBoundingClientRect();
    const cw = Math.max(360, rect.width);
    const ch = Math.max(320, rect.height);
    const pad = 28;
    const scaleX = (cw - pad * 2) / bounds.w;
    const scaleY = (ch - pad * 2) / bounds.h;
    const k = Math.max(0.32, Math.min(1.05, Math.min(scaleX, scaleY)));
    const x = (cw - bounds.w * k) / 2 - bounds.x * k;
    const y = (ch - bounds.h * k) / 2 - bounds.y * k;
    state.transform = { x, y, k };
    applyTransform();
  }

  function getConnectedPaperIds(paperId) {
    const set = new Set([paperId]);
    for (const e of DATA.edges) {
      if (e.source === paperId) set.add(e.target);
      if (e.target === paperId) set.add(e.source);
    }
    return set;
  }

  // Compute badge list & composable visual FX classes + CSS vars for each paper card
  function computeCardBadgesAndFx(p) {
    const activeKeys = [];
    const chips = [];

    if (p.has_author_thoughts) {
      activeKeys.push('thoughts');
      chips.push({ cls: 'cb-thoughts', html: '✍️ 点评' });
    }
    if (p.undergrad_first) {
      activeKeys.push('undergrad');
      chips.push({ cls: 'cb-undergrad', html: '🎓 本科生一作' });
    }
    if (p.has_wechat) {
      activeKeys.push('wechat');
      chips.push({ cls: 'cb-wechat', html: `📰 报道${p.wechat_links.length > 1 ? '×' + p.wechat_links.length : ''}` });
    }
    if (p.cited_50_plus) {
      activeKeys.push('cited');
      chips.push({ cls: 'cb-cited', html: `🔥 ${p.citations}` });
    }
    if ((p.themes || []).length >= 2) {
      activeKeys.push('cross');
      chips.push({ cls: 'cb-cross', html: '🔀 跨领域' });
    }

    let fxClass = '';
    let styleExtra = '';

    if (activeKeys.length === 1) {
      fxClass = `fx-${activeKeys[0]}`;
    } else if (activeKeys.length === 2) {
      const f1 = BADGE_FX[activeKeys[0]];
      const f2 = BADGE_FX[activeKeys[1]];
      fxClass = 'fx-combo-2';
      styleExtra = `--fx-c1:${f1.color};--fx-c2:${f2.color};--fx-g1:${f1.glow};--fx-g2:${f2.glow};`;
    } else if (activeKeys.length >= 3) {
      fxClass = 'fx-combo-3';
    }

    return { chips, fxClass, styleExtra };
  }

  function renderGraph(autoFit = false) {
    const layout = computeLayout();
    layerBackdrop.innerHTML = '';
    layerEdges.innerHTML = '';
    layerNodes.innerHTML = '';

    const visibleIds = new Set(DATA.papers.filter(matchesFilter).map(p => p.id));
    const activeSet = state.selectedPaperId
      ? getConnectedPaperIds(state.selectedPaperId)
      : state.selectedHubId
        ? new Set((layout.hubs.find(h => h.id === state.selectedHubId)?.papers) || [])
        : null;

    // 1. Backdrop (Large domain labels directly INSIDE each domain circle!)
    for (const b of layout.backdrops) {
      if (b.kind === 'circle') {
        el('circle', {
          cx: b.x, cy: b.y, r: b.r,
          fill: b.theme.fill,
          stroke: b.theme.stroke,
          'stroke-width': 2.5,
          'stroke-dasharray': '9 6',
          class: 'domain-circle'
        }, layerBackdrop);
        const lbl = el('text', {
          x: b.labelX, y: b.labelY,
          'text-anchor': 'middle',
          fill: b.theme.color,
          class: 'domain-label-big'
        }, layerBackdrop);
        lbl.textContent = b.theme.id;
      } else if (b.kind === 'intersection-badge') {
        el('rect', {
          x: b.x - 68, y: b.y - 14, width: 136, height: 26, rx: 13,
          fill: 'rgba(255,255,255,0.95)', stroke: '#5eead4', 'stroke-width': 1.5
        }, layerBackdrop);
        const txt = el('text', { x: b.x, y: b.y + 4, 'text-anchor': 'middle', class: 'intersection-hint' }, layerBackdrop);
        txt.textContent = b.text;
      } else if (b.kind === 'year-col') {
        el('line', {
          x1: b.x, y1: b.y1 + 26, x2: b.x, y2: b.y2,
          stroke: '#cbd5e1', 'stroke-width': 2.2, 'stroke-dasharray': '6 6'
        }, layerBackdrop);
        el('rect', {
          x: b.x - 44, y: b.y1 - 15, width: 88, height: 34, rx: 17,
          fill: '#0f172a'
        }, layerBackdrop);
        const yt = el('text', {
          x: b.x, y: b.y1 + 7, 'text-anchor': 'middle',
          fill: '#ffffff', 'font-size': 16, 'font-weight': 800
        }, layerBackdrop);
        yt.textContent = String(b.year);
      } else if (b.kind === 'hierarchy-headers') {
        const l1 = el('text', { x: b.majorX, y: 52, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16.5, 'font-weight': 800 }, layerBackdrop);
        l1.textContent = b.majorLabel;
        if (b.subX) {
          const l2 = el('text', { x: b.subX, y: 52, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16.5, 'font-weight': 800 }, layerBackdrop);
          l2.textContent = b.subLabel;
        }
        const l3 = el('text', { x: b.paperX, y: 52, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16.5, 'font-weight': 800 }, layerBackdrop);
        l3.textContent = b.paperLabel;
      }
    }

    // 2. Edges (connecting rectangular borders cleanly!)
    if (state.view === 'themes' || state.view === 'timeline') {
      const halfW = CARD_W / 2 + 4;
      const halfH = (CARD_H - 24) / 2 + 4;
      for (const e of DATA.edges) {
        const s0 = layout.positions.get(e.source);
        const t0 = layout.positions.get(e.target);
        if (!s0 || !t0) continue;
        // Card visual center is shifted +12px down due to top badge headroom
        const sCenter = { x: s0.x, y: s0.y + 12 };
        const tCenter = { x: t0.x, y: t0.y + 12 };
        const s = rectAnchor(sCenter, tCenter, halfW, halfH);
        const t = rectAnchor(tCenter, sCenter, halfW, halfH);

        const bothVisible = visibleIds.has(e.source) && visibleIds.has(e.target);
        const isHi = state.selectedPaperId && (e.source === state.selectedPaperId || e.target === state.selectedPaperId);
        const isDim = !bothVisible || (activeSet && !isHi);

        const mx = (s.x + t.x) / 2;
        const my = (s.y + t.y) / 2;
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const norm = Math.hypot(dx, dy) || 1;
        const bend = state.view === 'timeline' ? -24 : 22;
        const cx = mx - (dy / norm) * bend;
        const cy = my + (dx / norm) * bend;

        el('path', {
          d: `M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`,
          class: `edge-path ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''}`,
          'marker-end': isHi ? 'url(#arrowActive)' : 'url(#arrowDefault)'
        }, layerEdges);

        if (e.type && !isDim) {
          const lx = 0.25 * s.x + 0.5 * cx + 0.25 * t.x;
          const ly = 0.25 * s.y + 0.5 * cy + 0.25 * t.y;
          const w = e.type.length * 12 + 14;
          el('rect', { x: lx - w / 2, y: ly - 10, width: w, height: 19, rx: 9, class: 'edge-label-bg' }, layerEdges);
          const lt = el('text', { x: lx, y: ly + 3.5, 'text-anchor': 'middle', class: 'edge-label-text' }, layerEdges);
          lt.textContent = e.type;
        }
      }
    } else {
      const hubById = new Map(layout.hubs.map(h => [h.id, h]));
      for (const he of layout.hubEdges) {
        if (he.edgeKind === 'major-sub') {
          const m = hubById.get(he.source);
          const s = hubById.get(he.target);
          if (!m || !s) continue;
          const sx = m.x + m.w / 2;
          const sy = m.y;
          const tx = s.x - s.w / 2;
          const ty = s.y;
          const midX = (sx + tx) / 2;
          const isHi = (state.selectedHubId === s.id) || (state.selectedPaperId && s.papers.includes(state.selectedPaperId));
          const isDim = activeSet && !isHi;
          const pathEl = el('path', {
            d: `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`,
            class: `edge-path branch-edge ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''}`
          }, layerEdges);
          if (!isDim) pathEl.style.stroke = he.color;
        } else {
          const h = hubById.get(he.source);
          const p = layout.positions.get(he.target);
          if (!h || !p) continue;
          const vis = visibleIds.has(he.target);
          const isHi = (state.selectedHubId === he.source) || (state.selectedPaperId === he.target);
          const isDim = !vis || (activeSet && !isHi);
          const sx = h.x + h.w / 2;
          const sy = h.y;
          const tx = p.x - CARD_W / 2 - 4;
          const ty = p.y + 12;
          const midX = (sx + tx) / 2;
          const pathEl = el('path', {
            d: `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`,
            class: `edge-path ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''}`
          }, layerEdges);
          if (isHi || (he.edgeKind === 'sub-paper' && !isDim)) pathEl.style.stroke = he.color;
        }
      }
    }

    // 3. Hub Nodes (Major Category Cards + Expanded Sub-Category Pills)
    for (const hub of layout.hubs) {
      const hasVisiblePaper = hub.papers.some(pid => visibleIds.has(pid));
      const isSelected = state.selectedHubId === hub.id;
      const isRelatedToPaper = state.selectedPaperId && hub.papers.includes(state.selectedPaperId);
      const isParentOfSelectedSub = state.selectedHubId && hub.level === 'major' && state.selectedHubId.startsWith(`sub:${hub.kind}:${hub.majorName}>`);
      const isDim = !hasVisiblePaper || (activeSet && !isSelected && !isRelatedToPaper && !isParentOfSelectedSub);

      const fo = el('foreignObject', {
        x: hub.x - hub.w / 2,
        y: hub.y - hub.h / 2,
        width: hub.w,
        height: hub.h,
        class: `hub-fo ${isDim ? 'dimmed' : ''}`
      }, layerNodes);

      const div = document.createElement('div');
      div.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      div.style.cssText = `width:100%;height:100%;--hub-color:${hub.palette.color};--hub-dark:${hub.palette.dark};--hub-bg:${hub.palette.bg};--hub-glow:${hub.palette.glow};`;

      if (hub.level === 'major') {
        div.innerHTML = `
          <div class="major-hub-card ${hub.expanded ? 'expanded' : ''}">
            <div class="mh-top">
              <span class="mh-title">${escapeHtml(hub.label)}</span>
              <span class="mh-count">${hub.count} 篇</span>
            </div>
            <div class="mh-bottom">
              <span>含 ${hub.subCount} 个细分小类</span>
              <span>${hub.expanded ? '▼ 收起小类' : '▶ 点开看小类'}</span>
            </div>
          </div>
        `;
        div.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const prevY = hub.y;
          const prevX = hub.x;
          const clickedId = hub.id;
          const set = state.expandedMajors[hub.kind];
          if (set.has(hub.majorName)) {
            set.delete(hub.majorName);
            if (state.selectedHubId && state.selectedHubId.startsWith(`sub:${hub.kind}:${hub.majorName}>`)) {
              state.selectedHubId = null;
            }
          } else {
            set.add(hub.majorName);
          }
          state.selectedPaperId = null;
          closeDrawer();
          updateExpandAllButton();
          // Keep current zoom & anchor the clicked Major Category right under the user's cursor!
          const nextLayout = computeLayout();
          const nextHub = nextLayout.hubs.find(h => h.id === clickedId);
          if (nextHub) {
            state.transform.x -= (nextHub.x - prevX) * state.transform.k;
            state.transform.y -= (nextHub.y - prevY) * state.transform.k;
            applyTransform();
          }
          renderGraph(false);
        });
      } else {
        div.innerHTML = `
          <div class="sub-hub-card ${isSelected ? 'selected' : ''}" title="${escapeHtml(hub.label)}">
            <span class="sh-title">${escapeHtml(hub.label)}</span>
            <span class="sh-count">${hub.count}</span>
          </div>
        `;
        div.addEventListener('click', (ev) => {
          ev.stopPropagation();
          state.selectedPaperId = null;
          state.selectedHubId = state.selectedHubId === hub.id ? null : hub.id;
          closeDrawer();
          renderGraph(false);
        });
      }

      fo.appendChild(div);
    }

    // 4. Rectangular Paper Cards (<foreignObject>) with Top Badges & Composable FX
    for (const p of DATA.papers) {
      const pos = layout.positions.get(p.id);
      if (!pos) continue;
      const isVisible = visibleIds.has(p.id);
      const isSelected = state.selectedPaperId === p.id;
      const isDim = !isVisible || (activeSet && !activeSet.has(p.id));

      const primaryColor = getThemeColor(p.themes[0]);
      const secondaryColor = p.themes.length >= 2 ? getThemeColor(p.themes[1]) : null;
      const themeBar = secondaryColor
        ? `linear-gradient(180deg, ${primaryColor} 0%, ${secondaryColor} 100%)`
        : primaryColor;

      const { chips, fxClass, styleExtra } = computeCardBadgesAndFx(p);
      const badgesHtml = chips.map(c => `<span class="card-badge-chip ${c.cls}">${c.html}</span>`).join('');

      const fo = el('foreignObject', {
        x: pos.x - CARD_W / 2,
        y: pos.y - CARD_H / 2,
        width: CARD_W,
        height: CARD_H,
        class: `paper-fo ${isDim ? 'dimmed' : ''}`,
        'data-paper-id': p.id
      }, layerNodes);

      const wrap = document.createElement('div');
      wrap.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      wrap.className = 'paper-card-wrap';
      wrap.innerHTML = `
        ${badgesHtml ? `<div class="card-badges-top">${badgesHtml}</div>` : ''}
        <div class="paper-card ${fxClass} ${isSelected ? 'selected' : ''}" style="--theme-primary:${primaryColor};--theme-bar:${themeBar};--card-border:${primaryColor}55;${styleExtra}">
          <div class="pc-header">
            <div class="pc-author-journal">
              <span class="pc-author">${escapeHtml(p.first_author_zh)}</span>
              <span class="pc-journal" title="${escapeHtml(p.journal)}">${escapeHtml(p.journal_abbr)}</span>
            </div>
            <span class="pc-year">${p.year}</span>
          </div>
          <div class="pc-title-en">${escapeHtml(p.title)}</div>
        </div>
      `;

      wrap.addEventListener('mouseenter', (ev) => showTooltip(p, ev));
      wrap.addEventListener('mousemove', (ev) => moveTooltip(ev));
      wrap.addEventListener('mouseleave', hideTooltip);
      wrap.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectPaper(p.id);
      });

      fo.appendChild(wrap);
    }

    renderPaperList();
    if (autoFit) fitToBounds(layout.bounds);
  }

  function showTooltip(p, ev) {
    const badgesHtml = [];
    if (p.has_author_thoughts) {
      const who = [...new Set(p.author_thoughts.map(t => t.author))].join(' · ');
      badgesHtml.push(`<span class="tt-badge">✍️ 点评: ${escapeHtml(who)}</span>`);
    }
    if (p.undergrad_first) badgesHtml.push('<span class="tt-badge">🎓 本科生一作</span>');
    if (p.has_wechat) badgesHtml.push(`<span class="tt-badge">📰 公众号/媒体报道 (${p.wechat_links.length})</span>`);
    if (p.cited_50_plus) badgesHtml.push(`<span class="tt-badge">🔥 被引 ${p.citations}</span>`);
    else if (p.citations > 0) badgesHtml.push(`<span class="tt-badge">📈 引用 ${p.citations}</span>`);
    if (p.themes.length >= 2) badgesHtml.push('<span class="tt-badge">🔀 跨领域桥梁</span>');

    const thoughtPreview = p.has_author_thoughts
      ? `<div class="tt-thoughts"><strong>${escapeHtml(p.author_thoughts[0].role)} · ${escapeHtml(p.author_thoughts[0].author)}：</strong>${escapeHtml(p.author_thoughts[0].text.slice(0, 72))}${p.author_thoughts[0].text.length > 72 ? '…' : ''}</div>`
      : '';

    tooltip.innerHTML = `
      <div class="tt-head"><span>${p.year} · ${escapeHtml(p.journal_abbr)}</span><span>${escapeHtml(p.first_author_zh)} (${escapeHtml(p.category)})</span></div>
      <div class="tt-title">${escapeHtml(p.title_zh || p.title)}</div>
      ${badgesHtml.length ? `<div class="tt-badges">${badgesHtml.join('')}</div>` : ''}
      <div class="tt-one">${escapeHtml((p.one_liner || '').slice(0, 100))}${(p.one_liner || '').length > 100 ? '…' : ''}</div>
      ${thoughtPreview}
    `;
    tooltip.classList.remove('hidden');
    moveTooltip(ev);
  }

  function moveTooltip(ev) {
    const rect = graphContainer.getBoundingClientRect();
    let left = ev.clientX - rect.left + 16;
    let top = ev.clientY - rect.top + 16;
    if (left + 350 > rect.width) left = Math.max(12, ev.clientX - rect.left - 356);
    if (top + 220 > rect.height) top = Math.max(12, ev.clientY - rect.top - 180);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    tooltip.classList.add('hidden');
  }

  function syncUrl() {
    try {
      const params = new URLSearchParams();
      if (state.view && state.view !== 'themes') params.set('view', state.view);
      if (state.selectedPaperId) params.set('paper', state.selectedPaperId);
      const qs = params.toString();
      const target = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, '', target);
    } catch {}
  }

  function selectPaper(paperId) {
    const p = papersById.get(paperId);
    if (!p) return;
    state.selectedPaperId = paperId;
    state.selectedHubId = null;
    hideTooltip();
    syncUrl();
    renderGraph(false);
    openDrawer(p);
  }

  function closeDrawer() {
    detailDrawer.classList.add('hidden');
    state.selectedPaperId = null;
    syncUrl();
  }

  function openDrawer(p) {
    detailDrawer.classList.remove('hidden');

    drawerMetaTop.innerHTML = `
      <span class="badge-chip badge-theme">${escapeHtml(p.category)}</span>
      <span class="badge-chip badge-theme">${p.year} · ${escapeHtml(p.journal_abbr)}</span>
      <span class="badge-chip badge-theme">一作：${escapeHtml(p.first_author_zh)}</span>
    `;

    const badges = [];
    if (p.has_author_thoughts) badges.push('<span class="badge-chip badge-thoughts">✍️ 课题组亲笔点评</span>');
    if (p.undergrad_first) badges.push('<span class="badge-chip badge-undergrad">🎓 本科生一作</span>');
    if (p.cited_50_plus) {
      badges.push(`<span class="badge-chip badge-cited" title="更新于 ${escapeHtml(p.citations_updated)}">🔥 学术被引 ${p.citations}+</span>`);
    } else if (p.citations > 0) {
      badges.push(`<span class="badge-chip badge-theme" title="更新于 ${escapeHtml(p.citations_updated)}">📈 引用 ${p.citations}</span>`);
    }
    for (const wl of (p.wechat_links || [])) {
      badges.push(`<a class="badge-chip badge-wechat" href="${escapeHtml(wl.url)}" target="_blank" rel="noopener">📰 ${escapeHtml(wl.title || '公众号报道')} ↗</a>`);
    }
    for (const th of (p.themes || [])) {
      const col = getThemeColor(th);
      badges.push(`<span class="badge-chip" style="background:${col}14;color:${col};border-color:${col}44">${escapeHtml(th)}</span>`);
    }

    let thoughtsHtml = '';
    if (p.has_author_thoughts) {
      const entries = p.author_thoughts.map(t => `
        <div class="thought-entry role-${escapeHtml(t.role_type)}">
          <div class="thought-who">
            <span class="thought-role-tag">${t.role_type === 'advisor' ? '✍️' : '💬'} ${escapeHtml(t.role)} · ${escapeHtml(t.author)}</span>
            ${t.date ? `<span class="thought-date">${escapeHtml(t.date)}</span>` : ''}
          </div>
          <div class="thought-text">${formatInlineMarkdown(t.text)}</div>
        </div>
      `).join('');
      thoughtsHtml = `
        <section class="thoughts-spotlight">
          <div class="thoughts-spotlight-head">
            <div class="thoughts-spotlight-title">✍️ 课题组亲笔思考与批注</div>
            <a class="action-btn collab" style="padding:3px 9px;font-size:11.5px" href="${escapeHtml(p.github_edit_url)}" target="_blank" rel="noopener">＋ 补充点评</a>
          </div>
          ${entries}
        </section>
      `;
    }

    const citationText = `${p.authors}, ${p.title}. ${p.journal_abbr}, ${p.year}, ${p.volume_pages}. DOI: ${p.doi}`;

    const relCards = (p.relations || []).map(rel => {
      const targetPaper = papersById.get(rel.target);
      if (!targetPaper) return '';
      return `
        <div class="rel-card" data-jump-id="${escapeHtml(targetPaper.id)}">
          <div class="rel-card-top">
            <span class="rel-type-pill">${escapeHtml(rel.type || '关联')}</span>
            <span class="rel-target-title">${targetPaper.year} · ${escapeHtml(targetPaper.first_author_zh)} · ${escapeHtml(targetPaper.journal_abbr)}</span>
          </div>
          <div class="rel-note">${escapeHtml(targetPaper.title_zh)} — ${escapeHtml(rel.note || '')}</div>
        </div>
      `;
    }).filter(Boolean).join('');

    const detailsHtml = (p.details || []).map(d => `
      <details class="disclosure-card">
        <summary>${escapeHtml(d.title)}</summary>
        <div class="disclosure-body">${renderRichBody(d.body)}</div>
      </details>
    `).join('');

    const matTags = (p.materials_tree || []).map(m =>
      `<button class="tag-btn" data-jump-view="materials" data-major="${escapeHtml(m.major)}" data-sub="${escapeHtml(m.sub)}">🧪 ${escapeHtml(m.major)} › ${escapeHtml(m.sub)}</button>`
    ).join('');
    const methodTags = (p.methods_tree || []).map(m =>
      `<button class="tag-btn" data-jump-view="methods" data-major="${escapeHtml(m.major)}" data-sub="${escapeHtml(m.sub)}">⚙️ ${escapeHtml(m.major)} › ${escapeHtml(m.sub)}</button>`
    ).join('');

    drawerBody.innerHTML = `
      ${thoughtsHtml}

      <div>
        <div class="badge-row" style="margin-bottom:10px">${badges.join('')}</div>
        <h2 class="paper-title-zh">${escapeHtml(p.title_zh || p.title)}</h2>
        <p class="paper-title-en">${escapeHtml(p.title)}</p>
      </div>

      <div class="paper-citation-box">
        ${formatAuthorsHighlight(p.authors)}, <strong><em>${escapeHtml(p.journal_abbr)}</em></strong>, ${p.year}, ${escapeHtml(p.volume_pages)}.
      </div>

      <div class="action-bar">
        ${p.url ? `<a class="action-btn primary" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">🔗 原文链接 (DOI) ↗</a>` : ''}
        <button class="action-btn" id="btnCopyCite">📋 复制引用</button>
        <a class="action-btn collab" href="${escapeHtml(p.github_edit_url)}" target="_blank" rel="noopener">✍️ 在 GitHub 写点评</a>
        <a class="action-btn" href="${escapeHtml(p.github_issue_url)}" target="_blank" rel="noopener">💬 表单提批注</a>
      </div>

      <section class="section-card">
        <h3 class="section-label">📌 一句话核心贡献</h3>
        <div class="section-text">${formatInlineMarkdown(p.one_liner)}</div>
      </section>

      <section class="section-card">
        <h3 class="section-label">
          <span>📝 论文摘要</span>
          <span class="tab-mini">
            <button class="tab-mini-btn active" data-abs="zh">中文摘要</button>
            <button class="tab-mini-btn" data-abs="en">English Abstract</button>
            <button class="tab-mini-btn" data-abs="both">中英对照</button>
          </span>
        </h3>
        <div id="absZhBlock" class="section-text">${formatInlineMarkdown(p.abstract_zh)}</div>
        <div id="absEnBlock" class="section-text en-text" style="display:none;margin-top:8px">${escapeHtml(p.abstract_en)}</div>
      </section>

      <section class="section-card">
        <h3 class="section-label">🧪 核心实验方法与主要结论</h3>
        ${renderRichBody(p.methods_conclusions)}
      </section>

      ${relCards ? `
        <section class="section-card">
          <h3 class="section-label">🔗 与课题组其他论文的关系（点击跳转）</h3>
          <div class="rel-list">${relCards}</div>
        </section>
      ` : ''}

      <section class="section-card">
        <h3 class="section-label">🏷️ 关联材料体系与方法学（点击切入对应图谱）</h3>
        <div class="tag-cloud">${matTags}${methodTags}</div>
      </section>

      ${detailsHtml ? `
        <section>
          <div style="font-size:12px;font-weight:700;color:#64748b;margin-bottom:8px;letter-spacing:0.3px">📂 渐进式深入细节（默认折叠，按需展开）</div>
          <div class="disclosure-group">${detailsHtml}</div>
        </section>
      ` : ''}
    `;

    const copyBtn = document.getElementById('btnCopyCite');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText(citationText).then(() => {
          copyBtn.textContent = '✅ 已复制引用';
          setTimeout(() => { copyBtn.textContent = '📋 复制引用'; }, 1800);
        });
      });
    }

    drawerBody.querySelectorAll('.tab-mini-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        drawerBody.querySelectorAll('.tab-mini-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.abs;
        document.getElementById('absZhBlock').style.display = (mode === 'zh' || mode === 'both') ? 'block' : 'none';
        document.getElementById('absEnBlock').style.display = (mode === 'en' || mode === 'both') ? 'block' : 'none';
      });
    });

    drawerBody.querySelectorAll('.rel-card').forEach(card => {
      card.addEventListener('click', () => selectPaper(card.dataset.jumpId));
    });

    drawerBody.querySelectorAll('.tag-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetView = btn.dataset.jumpView;
        const major = btn.dataset.major;
        const sub = btn.dataset.sub;
        state.expandedMajors[targetView].add(major);
        switchView(targetView);
        state.selectedPaperId = null;
        state.selectedHubId = `sub:${targetView}:${major}>${sub}`;
        closeDrawer();
        renderGraph(true);
      });
    });
  }

  function renderPaperList() {
    const list = DATA.papers.filter(matchesFilter).sort((a, b) => b.year - a.year);
    paperListBody.innerHTML = list.map(p => {
      const icons = [
        p.has_author_thoughts ? '✍️' : '',
        p.undergrad_first ? '🎓' : '',
        p.has_wechat ? '📰' : '',
        p.cited_50_plus ? '🔥' : '',
        p.themes.length >= 2 ? '🔀' : ''
      ].filter(Boolean).join(' ');
      return `
        <div class="list-item ${state.selectedPaperId === p.id ? 'selected' : ''}" data-list-id="${escapeHtml(p.id)}">
          <div class="list-item-top">
            <span>${p.year} · ${escapeHtml(p.first_author_zh)} · ${escapeHtml(p.journal_abbr)}</span>
            <span>${icons}</span>
          </div>
          <div class="list-item-title">${escapeHtml(p.title)}</div>
        </div>
      `;
    }).join('') || '<div style="padding:20px;color:#64748b;font-size:13px;text-align:center">暂无匹配论文</div>';

    paperListBody.querySelectorAll('.list-item').forEach(item => {
      item.addEventListener('click', () => selectPaper(item.dataset.listId));
    });
  }

  function getAllMajorsForView(kind) {
    const field = kind === 'materials' ? 'materials_tree' : 'methods_tree';
    const set = new Set();
    for (const p of DATA.papers) {
      for (const it of (p[field] || [])) set.add(it.major);
    }
    return [...set];
  }

  function updateExpandAllButton() {
    if (!btnToggleExpandAll) return;
    if (state.view === 'materials' || state.view === 'methods') {
      btnToggleExpandAll.classList.remove('hidden');
      const all = getAllMajorsForView(state.view);
      const exp = state.expandedMajors[state.view];
      const isAllExp = all.length > 0 && all.every(m => exp.has(m));
      btnToggleExpandAll.textContent = isAllExp ? '⊟ 收起全部小类' : '⊞ 展开全部小类';
    } else {
      btnToggleExpandAll.classList.add('hidden');
    }
  }

  function switchView(newView) {
    state.view = newView;
    state.selectedHubId = null;
    document.querySelectorAll('.view-btn').forEach(b => {
      const active = b.dataset.view === newView;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    updateExpandAllButton();
    syncUrl();
    renderGraph(true);
  }

  // Initialize counts & links
  document.getElementById('paperCountBadge').textContent = `已收录 ${DATA.stats.total} 篇`;
  document.getElementById('cntAll').textContent = DATA.stats.total;
  document.getElementById('cntThoughts').textContent = DATA.stats.thoughts_count;
  document.getElementById('cntUndergrad').textContent = DATA.stats.undergrad_count;
  document.getElementById('cntWechat').textContent = DATA.stats.wechat_count;
  document.getElementById('cntCited').textContent = DATA.stats.cited_50_count;
  document.getElementById('cntCross').textContent = DATA.stats.cross_domain_count;
  if (DATA.repo_url) document.getElementById('linkGitHub').href = DATA.repo_url;

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
      renderGraph(false);
    });
  });

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    renderGraph(false);
  });

  document.getElementById('btnCloseDrawer').addEventListener('click', () => {
    closeDrawer();
    renderGraph(false);
  });

  document.getElementById('btnListToggle').addEventListener('click', () => {
    listSidebar.classList.toggle('hidden');
  });
  document.getElementById('btnCloseList').addEventListener('click', () => {
    listSidebar.classList.add('hidden');
  });

  document.getElementById('btnZoomIn').addEventListener('click', () => {
    state.transform.k = Math.min(2.2, state.transform.k * 1.18);
    applyTransform();
  });
  document.getElementById('btnZoomOut').addEventListener('click', () => {
    state.transform.k = Math.max(0.28, state.transform.k / 1.18);
    applyTransform();
  });
  document.getElementById('btnResetView').addEventListener('click', () => {
    state.selectedHubId = null;
    renderGraph(true);
  });

  if (btnToggleExpandAll) {
    btnToggleExpandAll.addEventListener('click', () => {
      if (state.view !== 'materials' && state.view !== 'methods') return;
      const all = getAllMajorsForView(state.view);
      const exp = state.expandedMajors[state.view];
      const isAllExp = all.length > 0 && all.every(m => exp.has(m));
      if (isAllExp) {
        exp.clear();
        state.selectedHubId = null;
      } else {
        all.forEach(m => exp.add(m));
      }
      updateExpandAllButton();
      // Preserve user's current zoom & pan (no zoom-out reset!)
      renderGraph(false);
    });
  }

  graphContainer.addEventListener('mousedown', (ev) => {
    if (ev.target.closest('.paper-card-wrap') || ev.target.closest('.major-hub-card') || ev.target.closest('.sub-hub-card')) return;
    state.isPanning = true;
    state.panStart = { x: ev.clientX - state.transform.x, y: ev.clientY - state.transform.y };
    graphContainer.classList.add('panning');
  });

  window.addEventListener('mousemove', (ev) => {
    if (!state.isPanning) return;
    state.transform.x = ev.clientX - state.panStart.x;
    state.transform.y = ev.clientY - state.panStart.y;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    state.isPanning = false;
    graphContainer.classList.remove('panning');
  });

  graphContainer.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const rect = graphContainer.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const factor = ev.deltaY < 0 ? 1.1 : 0.91;
    const nextK = Math.max(0.28, Math.min(2.4, state.transform.k * factor));
    const ratio = nextK / state.transform.k;
    state.transform.x = mx - (mx - state.transform.x) * ratio;
    state.transform.y = my - (my - state.transform.y) * ratio;
    state.transform.k = nextK;
    applyTransform();
  }, { passive: false });

  svg.addEventListener('click', () => {
    if (state.selectedPaperId || state.selectedHubId) {
      state.selectedHubId = null;
      closeDrawer();
      renderGraph(false);
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      state.selectedHubId = null;
      closeDrawer();
      renderGraph(false);
    }
  });

  window.addEventListener('resize', () => renderGraph(true));

  const initParams = new URLSearchParams(window.location.search);
  const initView = initParams.get('view');
  if (initView && ['themes', 'timeline', 'materials', 'methods'].includes(initView)) {
    state.view = initView;
    document.querySelectorAll('.view-btn').forEach(b => {
      const active = b.dataset.view === initView;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
  }
  const initExpand = initParams.get('expand');
  if (initExpand && (state.view === 'materials' || state.view === 'methods')) {
    initExpand.split(',').map(x => x.trim()).filter(Boolean).forEach(m => state.expandedMajors[state.view].add(m));
  }
  updateExpandAllButton();
  const initPaper = initParams.get('paper');
  renderGraph(true);
  if (initPaper && papersById.has(initPaper)) {
    selectPaper(initPaper);
  }
})();
