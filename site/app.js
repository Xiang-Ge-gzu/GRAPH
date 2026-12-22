(() => {
  const DATA = window.PAPER_GRAPH_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div style="padding:40px;font-family:sans-serif">未加载到 graph_data.js，请先运行 scripts/build_site.ps1 构建数据。</div>';
    return;
  }

  // Optional zero-login external Chinese form URL (e.g. 腾讯问卷 / 金山表单 / 飞书问卷)
  // Leave empty to use built-in Copy-for-WeChat + Email + GitHub Issue modal directly.
  const STUDENT_FORM_URL = '';
  const ADVISOR_EMAIL = 'xge@gzu.edu.cn';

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
    edgeMode: 'smart', // 'smart' = quiet background edges + crisp hover/click highlight; 'all' = always show all
    selectedPaperId: null,
    selectedHubId: null,
    expandedMajors: {
      materials: new Set(),
      methods: new Set()
    },
    transform: { x: 0, y: 0, k: 1 },
    isPanning: false,
    panDragged: false,
    panDownPos: { x: 0, y: 0 },
    panStart: { x: 0, y: 0 },
    suppressSvgClickUntil: 0,
    isTouchDevice: false,
    zoomViewMode: 'comfort' // 'comfort' | 'overview' | 'custom'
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

  const appShell = document.getElementById('app');
  const stageEl = document.querySelector('.stage');
  const topbarEl = document.getElementById('topbar');
  const floatingFilterDock = document.getElementById('floatingFilterDock');
  const floatingZoomDock = document.getElementById('floatingZoomDock');
  const btnMoreMenu = document.getElementById('btnMoreMenu');
  const moreMenuPopover = document.getElementById('moreMenuPopover');
  const btnMenuExpandAll = document.getElementById('btnMenuExpandAll');
  const menuExpandLabel = document.getElementById('menuExpandLabel');
  const edgeModeSub = document.getElementById('edgeModeSub');
  const edgeSwitchTrack = document.getElementById('edgeSwitchTrack');
  const btnResetView = document.getElementById('btnResetView');
  const menuPaperCount = document.getElementById('menuPaperCount');
  const searchBoxEl = document.querySelector('.search-box');
  const btnToggleExpandAll = document.getElementById('btnToggleExpandAll');
  const btnToggleEdges = document.getElementById('btnToggleEdges');
  const btnOnboardingTour = document.getElementById('btnOnboardingTour');
  const tourOverlay = document.getElementById('tourOverlay');
  const tourMaskSvg = document.getElementById('tourMaskSvg');
  const tourCardsLayer = document.getElementById('tourCardsLayer');
  const tourControls = document.getElementById('tourControls');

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
  const sheetHandleBar = document.getElementById('sheetHandleBar');
  const drawerHeaderBar = document.getElementById('drawerHeaderBar');
  const btnToggleSheetSize = document.getElementById('btnToggleSheetSize');
  let lastRenderedLayout = null;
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

  function renderInlineLatexFallback(expr) {
    let f = String(expr || '');
    f = f.replace(/\\text\{([^}]+)\}/g, '$1').replace(/\\mathrm\{([^}]+)\}/g, '$1');
    f = f.replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\pm/g, '±');
    f = f.replace(/\\ge/g, '≥').replace(/\\le/g, '≤').replace(/\\approx/g, '≈').replace(/\\sim/g, '~');
    f = f.replace(/\\rightarrow/g, '→').replace(/\\leftarrow/g, '←').replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β');
    f = f.replace(/\\gamma/g, 'γ').replace(/\\delta/g, 'δ').replace(/\\mu/g, 'μ').replace(/\\lambda/g, 'λ');
    f = f.replace(/\\eta/g, 'η').replace(/\\pi/g, 'π').replace(/\\Delta/g, 'Δ').replace(/\\partial/g, '∂');
    f = f.replace(/\\ln\b/g, 'ln').replace(/\\,/g, ' ').replace(/\\%/g, '%').replace(/\\&amp;/g, '&amp;');
    f = f.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>').replace(/\^([0-9+\-a-zA-Z])/g, '<sup>$1</sup>');
    f = f.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>').replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>');
    return f;
  }

  function formatInlineMarkdown(text) {
    let s = escapeHtml(text || '');
    // Defensive zero-CDN LaTeX fallback in case any future note or comment uses $...$
    s = s.replace(/\$([^$\n]+?)\$/g, (_, expr) => renderInlineLatexFallback(expr));
    s = s.replace(/\\\$/g, '$');
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s（(])\*([^*\s][^*]*?)\*(?=[\s）),.;，。；：]|$)/g, '$1<em>$2</em>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    return s;
  }

  function stripMarkdown(text) {
    return String(text || '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\\\$/g, '$');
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
      // Dynamic auto-sizing 4 overlapping domain circles (scales cleanly from 9 -> 40 -> 80+ papers!)
      const TL = '共轭构型与超级电容器自放电调控';
      const TR = '柔性储能器件与凝胶电解质';
      const BL = '离子热与DES纳米材料合成';
      const BR = '废旧锂电池绿色回收与浸出液循环';
      const slotOrder = [TL, TR, BL, BR];

      const buckets = new Map();
      for (const p of papers) {
        const validThemes = (p.themes || []).filter(t => slotOrder.includes(t));
        const key = validThemes.length ? [...validThemes].sort().join('||') : TL;
        if (!buckets.has(key)) buckets.set(key, { themes: validThemes.length ? validThemes : [TL], list: [] });
        buckets.get(key).list.push(p);
      }

      const cellX = 262;
      const cellY = 140;

      // Measure required radius for each circle based on its pure-domain paper count
      const pureCounts = new Map(slotOrder.map(id => [id, 0]));
      for (const b of buckets.values()) {
        if (b.themes.length === 1) pureCounts.set(b.themes[0], b.list.length);
      }

      const gridSpec = (n) => {
        const cols = n <= 2 ? 1 : (n <= 6 ? 2 : (n <= 15 ? 3 : 4));
        const rows = Math.max(1, Math.ceil(n / cols));
        return { cols, rows, w: cols * cellX, h: rows * cellY };
      };

      const radii = {};
      const specs = {};
      for (const tid of slotOrder) {
        const sp = gridSpec(pureCounts.get(tid) || 1);
        specs[tid] = sp;
        const halfDiag = Math.hypot(sp.w / 2 + 75, sp.h / 2 + 95);
        radii[tid] = Math.max(380, Math.ceil(halfDiag + 58));
      }

      // Check how tall/wide any adjacent intersection buckets are so overlap lenses stay spacious
      const pairCount = (a, b) => {
        const k = [a, b].sort().join('||');
        return buckets.get(k)?.list.length || 0;
      };
      const overlapX = 275;
      const overlapY = 235 + Math.max(0, Math.max(pairCount(TL, BL), pairCount(TR, BR)) - 2) * 30;

      const colGapX = Math.max(radii[TL] + radii[TR], radii[BL] + radii[BR]) - overlapX;
      const rowGapY = Math.max(radii[TL] + radii[BL], radii[TR] + radii[BR]) - overlapY;

      // Position centers with generous margin
      const baseLeftX = Math.max(radii[TL], radii[BL]) + 60;
      const baseTopY = Math.max(radii[TL], radii[TR]) + 60;

      const centers = {
        [TL]: { x: baseLeftX,           y: baseTopY,           r: radii[TL], sideX: -1, sideY: -1 },
        [TR]: { x: baseLeftX + colGapX, y: baseTopY,           r: radii[TR], sideX:  1, sideY: -1 },
        [BL]: { x: baseLeftX,           y: baseTopY + rowGapY, r: radii[BL], sideX: -1, sideY:  1 },
        [BR]: { x: baseLeftX + colGapX, y: baseTopY + rowGapY, r: radii[BR], sideX:  1, sideY:  1 }
      };

      // Place cross-domain intersection buckets in the exact geometric overlap lens
      const placedCross = [];
      for (const [, bucket] of buckets.entries()) {
        const tList = bucket.themes;
        if (tList.length < 2) continue;
        const list = bucket.list.sort((a, b) => b.year - a.year);
        let cx, cy, horizontal;

        if (tList.length === 2) {
          const c1 = centers[tList[0]];
          const c2 = centers[tList[1]];
          const sameRow = Math.abs(c1.y - c2.y) < 10;
          const sameCol = Math.abs(c1.x - c2.x) < 10;
          if (sameRow) {
            const left = c1.x < c2.x ? c1 : c2;
            const right = c1.x < c2.x ? c2 : c1;
            cx = ((left.x + left.r) + (right.x - right.r)) / 2;
            cy = left.y + (left.sideY < 0 ? -25 : 25);
            horizontal = true; // stack vertically inside the vertical lens
          } else if (sameCol) {
            const top = c1.y < c2.y ? c1 : c2;
            const bot = c1.y < c2.y ? c2 : c1;
            cx = top.x + (top.sideX < 0 ? -20 : 20);
            cy = ((top.y + top.r) + (bot.y - bot.r)) / 2;
            horizontal = false; // lay side-by-side in the horizontal lens
          } else {
            // Diagonal pair: place near overall central nexus
            cx = (c1.x + c2.x) / 2;
            cy = (c1.y + c2.y) / 2;
            horizontal = true;
          }
        } else {
          cx = tList.reduce((acc, tid) => acc + centers[tid].x, 0) / tList.length;
          cy = tList.reduce((acc, tid) => acc + centers[tid].y, 0) / tList.length;
          horizontal = true;
        }

        const spacingY = 142;
        const spacingX = 266;
        backdrops.push({
          kind: 'intersection-badge',
          x: cx,
          y: cy - ((list.length - 1) * (horizontal ? spacingY : 0)) / 2 - 78,
          text: '🔀 跨领域交界区'
        });

        list.forEach((p, idx) => {
          const offset = idx - (list.length - 1) / 2;
          const px = cx + (horizontal ? 0 : offset * spacingX);
          const py = cy + (horizontal ? offset * spacingY : 0);
          positions.set(p.id, { x: px, y: py });
          placedCross.push({ x: px, y: py, themes: tList });
        });
      }

      // Place pure-domain cards inside the non-overlapping safe region of each circle
      for (const [, bucket] of buckets.entries()) {
        if (bucket.themes.length !== 1) continue;
        const tid = bucket.themes[0];
        const c = centers[tid];
        const list = bucket.list.sort((a, b) => b.year - a.year);
        const n = list.length;
        const sp = specs[tid];

        // Shift grid gently outward from central intersection corridors
        const shiftX = c.sideX * Math.min(135, Math.max(70, (c.r - sp.w / 2) * 0.42));
        const shiftY = c.sideY * Math.min(72, Math.max(24, (c.r - sp.h / 2) * 0.18));
        const anchorX = c.x + shiftX;
        const anchorY = c.y + shiftY;

        if (n === 1) {
          positions.set(list[0].id, { x: anchorX, y: anchorY });
        } else if (n === 2) {
          positions.set(list[0].id, { x: anchorX, y: anchorY - 82 });
          positions.set(list[1].id, { x: anchorX, y: anchorY + 82 });
        } else {
          const cols = sp.cols;
          const rows = sp.rows;
          list.forEach((p, idx) => {
            const rIdx = Math.floor(idx / cols);
            const cIdx = idx % cols;
            const itemsInRow = Math.min(cols, n - rIdx * cols);
            positions.set(p.id, {
              x: anchorX + (cIdx - (itemsInRow - 1) / 2) * cellX,
              y: anchorY + (rIdx - (rows - 1) / 2) * cellY
            });
          });
        }

        // Guarantee every pure card corner sits comfortably inside its circle (auto-expand radius if needed)
        let maxDist = c.r - 45;
        for (const p of list) {
          const pos = positions.get(p.id);
          const dx = Math.abs(pos.x - c.x) + CARD_W / 2 + 22;
          const dy = Math.abs(pos.y - c.y) + CARD_H / 2 + 34;
          maxDist = Math.max(maxDist, Math.hypot(dx, dy));
        }
        c.r = Math.max(c.r, Math.ceil(maxDist + 36));
      }

      // Create circle backdrops with big readable titles inside top/bottom rim
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const th of DATA.themes) {
        const c = centers[th.id];
        if (!c) continue;
        const labelX = c.x + c.sideX * Math.min(95, c.r * 0.16);
        const labelY = c.sideY < 0 ? (c.y - c.r + 74) : (c.y + c.r - 36);
        backdrops.push({ kind: 'circle', theme: th, x: c.x, y: c.y, r: c.r, labelX, labelY });
        minX = Math.min(minX, c.x - c.r);
        minY = Math.min(minY, c.y - c.r);
        maxX = Math.max(maxX, c.x + c.r);
        maxY = Math.max(maxY, c.y + c.r);
      }

      for (const pos of positions.values()) {
        minX = Math.min(minX, pos.x - CARD_W / 2 - 20);
        maxX = Math.max(maxX, pos.x + CARD_W / 2 + 20);
        minY = Math.min(minY, pos.y - CARD_H / 2 - 20);
        maxY = Math.max(maxY, pos.y + CARD_H / 2 + 20);
      }

      return {
        positions, hubs, hubEdges, backdrops,
        bounds: { x: minX - 30, y: minY - 30, w: (maxX - minX) + 60, h: (maxY - minY) + 60 }
      };
    }

    if (state.view === 'timeline') {
      const years = [...new Set(papers.map(p => p.year))].sort((a, b) => a - b);
      const colGap = 292;
      const startX = 175;
      const topY = 125;
      const rowGap = 148;

      years.forEach((yr, ci) => {
        const x = startX + ci * colGap;
        const yrPapers = papers.filter(p => p.year === yr);
        backdrops.push({ kind: 'year-col', year: yr, x, y1: 58, y2: Math.max(720, topY + yrPapers.length * rowGap + 24) });
        yrPapers.forEach((p, ri) => {
          positions.set(p.id, { x, y: topY + 64 + ri * rowGap });
        });
      });
      const totalW = startX * 2 + Math.max(0, years.length - 1) * colGap;
      const maxPerYr = Math.max(...years.map(y => papers.filter(p => p.year === y).length), 3);
      return { positions, hubs, hubEdges, backdrops, bounds: { x: 20, y: 10, w: Math.max(1180, totalW), h: Math.max(780, topY + maxPerYr * rowGap + 85) } };
    }

    // 2-Level Expandable Hierarchy Views: materials | methods
    // Compact 2-3 column right matrix for 40 papers + cluster-sorted to slash line crossings!
    const kind = state.view === 'materials' ? 'materials' : 'methods';
    const treeField = kind === 'materials' ? 'materials_tree' : 'methods_tree';
    const expandedSet = state.expandedMajors[kind];

    const majorMap = new Map();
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
    const majorIndexMap = new Map(majorEntries.map(([name], idx) => [name, idx]));
    const anyExpanded = majorEntries.some(([m]) => expandedSet.has(m));

    const MAJOR_W = 278;
    const MAJOR_H = 88;
    const SUB_W = 248;
    const SUB_H = 42;

    const majorX = 205;
    const subX = 582;
    // 4-column landscape matrix for 40 papers -> fits wide laptop screens ~1.35x larger!
    const paperCols = papers.length > 24 ? 4 : (papers.length > 16 ? 3 : (papers.length > 8 ? 2 : 1));
    const paperColGap = 262;
    const paperRowGap = 136;
    const paperStartX = anyExpanded ? 956 : 695;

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

    // Cluster papers vertically by primary Major Category index, then year descending!
    const primaryMajorRank = (p) => {
      const items = p[treeField] || [];
      if (!items.length) return 999;
      let best = 999;
      for (const it of items) {
        const idx = majorIndexMap.get(it.major);
        if (idx !== undefined && idx < best) best = idx;
      }
      return best;
    };
    const sortedPapers = [...papers].sort((a, b) => {
      const ra = primaryMajorRank(a);
      const rb = primaryMajorRank(b);
      if (ra !== rb) return ra - rb;
      return b.year - a.year;
    });

    const paperRows = Math.max(1, Math.ceil(sortedPapers.length / paperCols));
    const majorGap = Math.max(115, Math.min(220, Math.floor(((paperRows - 1) * paperRowGap) / Math.max(1, majorEntries.length - 1))));
    const subGap = 58;

    const totalMajorH = Math.max(0, majorEntries.length - 1) * majorGap;
    const totalSubH = Math.max(0, subNodes.length - 1) * subGap;
    const totalPaperH = Math.max(0, paperRows - 1) * paperRowGap;
    const maxH = Math.max(totalMajorH, totalSubH, totalPaperH, 680);

    const majorStartY = 128 + (maxH - totalMajorH) / 2;
    const subStartY = 128 + (maxH - totalSubH) / 2;
    const paperStartY = 128 + (maxH - totalPaperH) / 2;
    const paperCenterX = paperStartX + ((paperCols - 1) * paperColGap) / 2;

    backdrops.push({
      kind: 'hierarchy-headers',
      majorX,
      subX: anyExpanded ? subX : null,
      paperX: paperCenterX,
      majorLabel: kind === 'materials'
        ? `🧪 材料体系大类（${majorEntries.length} 类 · 点击聚焦）`
        : `⚙️ 核心方法大类（${majorEntries.length} 类 · 点击聚焦）`,
      subLabel: kind === 'materials' ? '🔬 细分材料小类（点击聚焦）' : '🔧 细分方法小类（点击聚焦）',
      paperLabel: `📄 课题组论文矩阵（${sortedPapers.length} 篇）`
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

      if (!isExp) {
        for (const pid of info.papers) {
          hubEdges.push({ source: hid, target: pid, edgeKind: 'major-paper', color: pal.color });
        }
      }
    });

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

    sortedPapers.forEach((p, idx) => {
      const rIdx = Math.floor(idx / paperCols);
      const cIdx = idx % paperCols;
      positions.set(p.id, {
        x: paperStartX + cIdx * paperColGap,
        y: paperStartY + rIdx * paperRowGap
      });
    });

    const rightEdgeX = paperStartX + (paperCols - 1) * paperColGap + CARD_W / 2 + 50;
    return { positions, hubs, hubEdges, backdrops, bounds: { x: 45, y: 15, w: rightEdgeX - 45, h: maxH + 230 } };
  }

  function syncChromeInsets() {
    if (!topbarEl || !appShell) return;
    const h = Math.ceil(topbarEl.getBoundingClientRect().height || 56);
    appShell.style.setProperty('--topbar-h', `${h}px`);
  }

  function getCanvasInsets() {
    const topH = topbarEl ? topbarEl.getBoundingClientRect().height : 56;
    const dockH = floatingFilterDock ? floatingFilterDock.getBoundingClientRect().height : 48;
    const isMob = window.innerWidth <= 900;
    return {
      top: Math.round(topH + (isMob ? 8 : 12)),
      bottom: Math.round(dockH + (isMob ? 24 : 26))
    };
  }

  function updateZoomResetLabel() {
    if (!btnResetView) return;
    if (state.zoomViewMode === 'overview') {
      btnResetView.textContent = '阅读';
      btnResetView.title = '切换回舒适阅读放大视图';
    } else {
      btnResetView.textContent = '全览';
      btnResetView.title = '一键缩小为 100% 全览居中视图';
    }
  }

  function applyTransform() {
    const { x, y, k } = state.transform;
    viewport.setAttribute('transform', `translate(${x}, ${y}) scale(${k})`);
  }

  function fitToBounds(bounds, mode = 'comfort') {
    syncChromeInsets();
    const rect = graphContainer.getBoundingClientRect();
    const cw = Math.max(300, rect.width);
    const ch = Math.max(260, rect.height);
    const insets = getCanvasInsets();
    const usableH = Math.max(200, ch - insets.top - insets.bottom);
    const padX = cw < 640 ? 12 : 28;
    const padY = cw < 640 ? 10 : 14;
    const scaleX = (cw - padX * 2) / bounds.w;
    const scaleY = (usableH - padY * 2) / bounds.h;
    const overviewK = Math.max(0.10, Math.min(1.10, Math.min(scaleX, scaleY)));

    if (mode === 'overview') {
      state.zoomViewMode = 'overview';
      const focusWorldX = bounds.x + bounds.w * 0.5;
      const focusWorldY = bounds.y + bounds.h * 0.5;
      const x = cw / 2 - focusWorldX * overviewK;
      const y = insets.top + usableH / 2 - focusWorldY * overviewK;
      state.transform = { x, y, k: overviewK };
      applyTransform();
      updateZoomResetLabel();
      return;
    }

    // Readable-first initial zoom: crisp, effortless reading on large desktops & laptops!
    state.zoomViewMode = 'comfort';
    let k = overviewK;
    let fx = 0.50;
    let anchorTop = true;

    if (cw >= 1600) {
      // Large desktop (1920x1080, 2K, 4K): fill wide canvas cleanly so card titles read effortlessly
      if (state.view === 'themes') {
        k = Math.min(1.08, Math.max(0.90, scaleX * 1.03));
        fx = 0.50;
      } else if (state.view === 'timeline') {
        k = Math.min(1.08, Math.max(0.92, overviewK * 1.72));
        fx = 0.80; // Spotlight recent high-output 2021-2026 years
      } else {
        k = Math.min(1.05, Math.max(0.90, scaleX * 0.96));
        fx = 0.48;
      }
    } else if (cw >= 1200) {
      // Mainstream laptop (1280x720, 1440x900, 1536x864 @125% DPI)
      if (state.view === 'themes') {
        k = Math.min(0.94, Math.max(0.68, scaleX * 1.02));
        fx = 0.50;
      } else if (state.view === 'timeline') {
        k = Math.min(0.96, Math.max(0.74, overviewK * 1.65));
        fx = 0.82;
      } else {
        k = Math.min(0.92, Math.max(0.68, scaleX * 0.96));
        fx = 0.45;
      }
    } else if (cw >= 700) {
      // Tablet / compact desktop
      k = Math.min(0.84, Math.max(0.56, overviewK * 1.55));
      fx = state.view === 'timeline' ? 0.82 : 0.50;
    } else {
      // Mobile (<700px): gentle readable boost while keeping clear domain geography
      k = Math.min(0.58, overviewK * 1.24);
      fx = state.view === 'timeline' ? 0.84 : 0.50;
      anchorTop = true;
    }

    const focusWorldX = bounds.x + bounds.w * fx;
    const x = cw / 2 - focusWorldX * k;
    let y;
    if (anchorTop) {
      const topOffset = state.view === 'themes' ? 14 : 6;
      y = insets.top + 4 - (bounds.y + topOffset) * k;
    } else {
      const focusWorldY = bounds.y + bounds.h * 0.5;
      y = insets.top + usableH / 2 - focusWorldY * k;
    }

    state.transform = { x, y, k };
    applyTransform();
    updateZoomResetLabel();
  }

  // Zero-lag SVG hover edge highlighter (keeps 40-paper canvas clean & responsive!)
  function setHoverHighlightForPaper(paperId) {
    layerEdges.querySelectorAll('.hover-hi').forEach(n => n.classList.remove('hover-hi'));
    if (!paperId) return;
    for (const node of layerEdges.children) {
      if (node.getAttribute('data-source') === paperId ||
          node.getAttribute('data-target') === paperId ||
          node.getAttribute('data-paper') === paperId) {
        node.classList.add('hover-hi');
      }
    }
  }

  function setHoverHighlightForHub(hubId) {
    layerEdges.querySelectorAll('.hover-hi').forEach(n => n.classList.remove('hover-hi'));
    if (!hubId) return;
    for (const node of layerEdges.children) {
      if (node.getAttribute('data-hub') === hubId || node.getAttribute('data-major-hub') === hubId) {
        node.classList.add('hover-hi');
      }
    }
  }

  function clearHoverHighlight() {
    layerEdges.querySelectorAll('.hover-hi').forEach(n => n.classList.remove('hover-hi'));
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
      chips.push({ cls: 'cb-undergrad', html: '🎓 本科一作' });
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
    lastRenderedLayout = layout;
    layerBackdrop.innerHTML = '';
    layerEdges.innerHTML = '';
    layerNodes.innerHTML = '';

    const visibleIds = new Set(DATA.papers.filter(matchesFilter).map(p => p.id));
    const hasActiveFilter = state.filter !== 'all' || state.search.trim().length > 0;
    const isLineageView = state.view === 'themes' || state.view === 'timeline';
    const activeSet = state.selectedPaperId
      ? (isLineageView ? getConnectedPaperIds(state.selectedPaperId) : new Set([state.selectedPaperId]))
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
        const l1 = el('text', { x: b.majorX, y: 56, 'text-anchor': 'middle', fill: '#1d1d1f', 'font-size': 19, 'font-weight': 800 }, layerBackdrop);
        l1.textContent = b.majorLabel;
        if (b.subX) {
          const l2 = el('text', { x: b.subX, y: 56, 'text-anchor': 'middle', fill: '#1d1d1f', 'font-size': 19, 'font-weight': 800 }, layerBackdrop);
          l2.textContent = b.subLabel;
        }
        const l3 = el('text', { x: b.paperX, y: 56, 'text-anchor': 'middle', fill: '#1d1d1f', 'font-size': 19, 'font-weight': 800 }, layerBackdrop);
        l3.textContent = b.paperLabel;
      }
    }

    // 2. Edges (connecting rectangular borders cleanly, with smart noise-reduction!)
    const useQuiet = state.edgeMode === 'smart' && (!activeSet || hasActiveFilter);
    if (state.view === 'themes' || state.view === 'timeline') {
      const halfW = CARD_W / 2 + 4;
      const halfH = (CARD_H - 24) / 2 + 4;
      for (const e of DATA.edges) {
        const s0 = layout.positions.get(e.source);
        const t0 = layout.positions.get(e.target);
        if (!s0 || !t0) continue;
        const sCenter = { x: s0.x, y: s0.y + 12 };
        const tCenter = { x: t0.x, y: t0.y + 12 };
        const s = rectAnchor(sCenter, tCenter, halfW, halfH);
        const t = rectAnchor(tCenter, sCenter, halfW, halfH);

        const bothVisible = visibleIds.has(e.source) && visibleIds.has(e.target);
        const isHi = Boolean(state.selectedPaperId && (e.source === state.selectedPaperId || e.target === state.selectedPaperId));
        const isDim = hasActiveFilter
          ? (!isHi && !bothVisible)
          : (!bothVisible || (activeSet && !isHi));
        const isQuiet = useQuiet && !isDim && !isHi;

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
          'data-source': e.source,
          'data-target': e.target,
          class: `edge-path ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''} ${isQuiet ? 'quiet' : ''}`,
          'marker-end': isHi ? 'url(#arrowActive)' : 'url(#arrowDefault)'
        }, layerEdges);

        if (e.type && !isDim) {
          const lx = 0.25 * s.x + 0.5 * cx + 0.25 * t.x;
          const ly = 0.25 * s.y + 0.5 * cy + 0.25 * t.y;
          const w = e.type.length * 12 + 14;
          const lg = el('g', {
            'data-source': e.source,
            'data-target': e.target,
            class: `edge-label-g ${isQuiet ? 'quiet-hidden' : ''}`
          }, layerEdges);
          el('rect', { x: lx - w / 2, y: ly - 10, width: w, height: 19, rx: 9, class: 'edge-label-bg' }, lg);
          const lt = el('text', { x: lx, y: ly + 3.5, 'text-anchor': 'middle', class: 'edge-label-text' }, lg);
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
          const subHasVisible = s.papers.some(pid => visibleIds.has(pid));
          const isHi = Boolean((state.selectedHubId === m.id) || (state.selectedHubId === s.id) || (state.selectedPaperId && s.papers.includes(state.selectedPaperId)));
          const isDim = hasActiveFilter
            ? (!isHi && !subHasVisible)
            : Boolean(activeSet && !isHi);
          const pathEl = el('path', {
            d: `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`,
            'data-hub': s.id,
            'data-major-hub': m.id,
            class: `edge-path branch-edge ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''}`
          }, layerEdges);
          if (!isDim) pathEl.style.stroke = he.color;
        } else {
          const h = hubById.get(he.source);
          const p = layout.positions.get(he.target);
          if (!h || !p) continue;
          const vis = visibleIds.has(he.target);
          const parentMajorId = h.level === 'sub' ? `major:${h.kind}:${h.majorName}` : h.id;
          const isHi = (state.selectedHubId === he.source) || (state.selectedHubId === parentMajorId) || (state.selectedPaperId === he.target);
          const isDim = hasActiveFilter
            ? (!isHi && !vis)
            : (!vis || (activeSet && !isHi));
          const isQuiet = useQuiet && !isDim && !isHi;
          const sx = h.x + h.w / 2;
          const sy = h.y;
          const tx = p.x - CARD_W / 2 - 4;
          const ty = p.y + 12;
          const midX = sx + (tx - sx) * 0.45;
          const pathEl = el('path', {
            d: `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`,
            'data-hub': he.source,
            'data-major-hub': parentMajorId,
            'data-paper': he.target,
            class: `edge-path ${isHi ? 'highlighted' : ''} ${isDim ? 'dimmed' : ''} ${isQuiet ? 'quiet' : ''}`
          }, layerEdges);
          if (isHi || (he.edgeKind === 'sub-paper' && !isDim && !isQuiet)) pathEl.style.stroke = he.color;
        }
      }
    }

    // 3. Hub Nodes (Major Category Cards + Expanded Sub-Category Pills)
    for (const hub of layout.hubs) {
      const hasVisiblePaper = hub.papers.some(pid => visibleIds.has(pid));
      const isSelected = state.selectedHubId === hub.id;
      const isRelatedToPaper = Boolean(state.selectedPaperId && hub.papers.includes(state.selectedPaperId));
      const isParentOfSelectedSub = Boolean(state.selectedHubId && hub.level === 'major' && state.selectedHubId.startsWith(`sub:${hub.kind}:${hub.majorName}>`));
      const isChildOfSelectedMajor = Boolean(state.selectedHubId && hub.level === 'sub' && state.selectedHubId === `major:${hub.kind}:${hub.majorName}`);
      const isDim = hasActiveFilter
        ? (!hasVisiblePaper && !isSelected && !isRelatedToPaper && !isParentOfSelectedSub && !isChildOfSelectedMajor)
        : (!hasVisiblePaper || (activeSet && !isSelected && !isRelatedToPaper && !isParentOfSelectedSub && !isChildOfSelectedMajor));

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
          <div class="major-hub-card ${hub.expanded ? 'expanded' : 'collapsed-stack'} ${isSelected ? 'selected' : ''}" title="点击卡片高亮全部大类论文；点击「展开小类」按钮可按需查看细分小类">
            <div class="mh-top">
              <span class="mh-title">${escapeHtml(hub.label)}</span>
              <span class="mh-count">${hub.count} 篇</span>
            </div>
            <div class="mh-bottom">
              <span class="mh-hint">${isSelected ? '✓ 已聚焦（再点取消）' : '点卡片聚焦大类论文'}</span>
              <button type="button" class="mh-expand-btn" title="${hub.expanded ? '收起细分小类' : `展开查看全部 ${hub.subCount} 个细分小类`}">
                <span class="mh-exp-ico">${hub.expanded ? '⊟' : '⊞'}</span>
                <span>${hub.expanded ? '收起小类' : `展开 ${hub.subCount} 个小类`}</span>
                <span class="mh-exp-chev">${hub.expanded ? '▴' : '▸'}</span>
              </button>
            </div>
          </div>
        `;
        // Clicking the Major Category card directly highlights all papers in this Major Category (click again to deselect!)
        div.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeMoreMenu();
          state.selectedPaperId = null;
          closeDrawer();
          state.selectedHubId = state.selectedHubId === hub.id ? null : hub.id;
          renderGraph(false);
        });
        // Dedicated explicit button to expand/collapse Sub-Categories ONLY when needed!
        const expBtn = div.querySelector('.mh-expand-btn');
        expBtn?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeMoreMenu();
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

      div.addEventListener('mouseenter', () => {
        if (!state.isTouchDevice) setHoverHighlightForHub(hub.id);
      });
      div.addEventListener('mouseleave', clearHoverHighlight);

      fo.appendChild(div);
    }

    // 4. Rectangular Paper Cards (<foreignObject>) with Top Badges & Composable FX
    for (const p of DATA.papers) {
      const pos = layout.positions.get(p.id);
      if (!pos) continue;
      const isVisible = visibleIds.has(p.id);
      const isSelected = state.selectedPaperId === p.id;
      // When a badge filter or search is active, BOTH matching papers AND the selected paper stay brightly visible!
      const isDim = hasActiveFilter
        ? (!isVisible && !isSelected)
        : (!isVisible || (activeSet && !activeSet.has(p.id)));

      const primaryColor = getThemeColor(p.themes[0]);
      const secondaryColor = p.themes.length >= 2 ? getThemeColor(p.themes[1]) : null;
      const themeBar = secondaryColor
        ? `linear-gradient(180deg, ${primaryColor} 0%, ${secondaryColor} 100%)`
        : primaryColor;

      const { chips, fxClass, styleExtra } = computeCardBadgesAndFx(p);
      const badgesHtml = chips.map(c => `<span class="card-badge-chip ${c.cls}">${c.html}</span>`).join('');
      const denseCls = chips.length >= 3 ? 'dense' : '';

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
        ${badgesHtml ? `<div class="card-badges-top ${denseCls}">${badgesHtml}</div>` : ''}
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

      wrap.addEventListener('mouseenter', (ev) => {
        if (state.isTouchDevice) return;
        setHoverHighlightForPaper(p.id);
        showTooltip(p, ev);
      });
      wrap.addEventListener('mousemove', (ev) => {
        if (!state.isTouchDevice) moveTooltip(ev);
      });
      wrap.addEventListener('mouseleave', () => {
        clearHoverHighlight();
        hideTooltip();
      });
      wrap.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectPaper(p.id);
      });

      fo.appendChild(wrap);
    }

    renderPaperList();
    if (autoFit) fitToBounds(layout.bounds, autoFit === 'overview' ? 'overview' : 'comfort');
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

    const plainThought = p.has_author_thoughts ? stripMarkdown(p.author_thoughts[0].text) : '';
    const thoughtPreview = p.has_author_thoughts
      ? `<div class="tt-thoughts"><strong>${escapeHtml(p.author_thoughts[0].role)} · ${escapeHtml(p.author_thoughts[0].author)}：</strong>${escapeHtml(plainThought.slice(0, 72))}${plainThought.length > 72 ? '…' : ''}</div>`
      : '';
    const plainOneLiner = stripMarkdown(p.one_liner || '');

    tooltip.innerHTML = `
      <div class="tt-head"><span>${p.year} · ${escapeHtml(p.journal_abbr)}</span><span>${escapeHtml(p.first_author_zh)} (${escapeHtml(p.category)})</span></div>
      <div class="tt-title">${escapeHtml(p.title_zh || p.title)}</div>
      ${p.title ? `<div class="tt-title-en">${escapeHtml(p.title)}</div>` : ''}
      ${badgesHtml.length ? `<div class="tt-badges">${badgesHtml.join('')}</div>` : ''}
      <div class="tt-one">${escapeHtml(plainOneLiner.slice(0, 100))}${plainOneLiner.length > 100 ? '…' : ''}</div>
      ${thoughtPreview}
    `;
    tooltip.classList.remove('hidden');
    moveTooltip(ev);
  }

  function moveTooltip(ev) {
    const rect = graphContainer.getBoundingClientRect();
    const tw = tooltip.offsetWidth || 390;
    const th = tooltip.offsetHeight || 240;
    let left = ev.clientX - rect.left + 16;
    let top = ev.clientY - rect.top + 16;
    if (left + tw + 12 > rect.width) left = Math.max(12, ev.clientX - rect.left - tw - 16);
    if (top + th + 12 > rect.height) top = Math.max(12, rect.height - th - 12);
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

  function setMobileSheetFull(isFull) {
    if (!detailDrawer) return;
    detailDrawer.classList.toggle('sheet-full', Boolean(isFull));
    if (btnToggleSheetSize) {
      btnToggleSheetSize.textContent = isFull ? '⤡ 看连线' : '⤢ 全屏';
    }
  }

  // On mobile (<=900px), auto-frame the selected paper + its connected lineage arrows right inside the visible TOP strip above the 52% bottom sheet!
  function focusSelectedNeighborhoodOnMobile(paperId) {
    if (window.innerWidth > 900 || !lastRenderedLayout) return;
    const pos = lastRenderedLayout.positions.get(paperId);
    if (!pos) return;

    const rect = graphContainer.getBoundingClientRect();
    const cw = Math.max(280, rect.width);
    const ch = Math.max(260, rect.height);
    const insets = getCanvasInsets();
    const stripTop = insets.top;
    const stripBottom = ch * 0.48;
    const stripH = Math.max(110, stripBottom - stripTop);
    const stripMidY = stripTop + stripH / 2;
    const pad = 14;

    const pts = [{ x: pos.x, y: pos.y, hw: CARD_W / 2 + 12, hh: CARD_H / 2 + 12 }];
    if (state.view === 'themes' || state.view === 'timeline') {
      const conn = getConnectedPaperIds(paperId);
      for (const id of conn) {
        if (id === paperId) continue;
        const np = lastRenderedLayout.positions.get(id);
        if (np) pts.push({ x: np.x, y: np.y, hw: CARD_W / 2 + 8, hh: CARD_H / 2 + 8 });
      }
    } else {
      for (const h of lastRenderedLayout.hubs) {
        if (h.papers && h.papers.includes(paperId)) {
          pts.push({ x: h.x, y: h.y, hw: h.w / 2 + 8, hh: h.h / 2 + 8 });
        }
      }
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pt of pts) {
      minX = Math.min(minX, pt.x - pt.hw);
      maxX = Math.max(maxX, pt.x + pt.hw);
      minY = Math.min(minY, pt.y - pt.hh);
      maxY = Math.max(maxY, pt.y + pt.hh);
    }

    const bw = Math.max(CARD_W + 40, maxX - minX);
    const bh = Math.max(CARD_H + 40, maxY - minY);
    const fitK = Math.min((cw - pad * 2) / bw, (stripH - pad * 2) / bh);
    // Keep zoom readable even when connected papers span across distant domains
    const k = Math.max(0.20, Math.min(0.62, fitK));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    let tx = cw / 2 - cx * k;
    let ty = stripMidY - cy * k;

    // Guarantee the clicked paper itself always stays comfortably inside the visible top strip!
    const selScreenX = pos.x * k + tx;
    const selScreenY = pos.y * k + ty;
    if (selScreenX < 50 || selScreenX > cw - 50) tx = cw / 2 - pos.x * k;
    if (selScreenY < stripTop + 26 || selScreenY > stripBottom - 26) ty = stripMidY - pos.y * k;

    state.transform = { x: tx, y: ty, k };
    state.zoomViewMode = 'custom';
    applyTransform();
    updateZoomResetLabel();
  }

  // On desktop/laptop (>900px), if opening the right drawer covered the clicked card, pan it gently back into view!
  function ensureSelectedVisibleOnDesktop(paperId) {
    if (window.innerWidth <= 900 || !lastRenderedLayout) return;
    const pos = lastRenderedLayout.positions.get(paperId);
    if (!pos) return;
    const rect = graphContainer.getBoundingClientRect();
    const cw = rect.width;
    const ch = rect.height;
    if (cw < 160 || ch < 120) return;

    const insets = getCanvasInsets();
    const { x, y, k } = state.transform;
    const sx = pos.x * k + x;
    const sy = pos.y * k + y;
    const marginX = Math.min(130, cw * 0.22);
    const minScreenY = insets.top + 56;
    const maxScreenY = ch - insets.bottom - 56;
    let nx = x;
    let ny = y;
    if (sx < marginX) nx += (marginX - sx);
    else if (sx > cw - marginX) nx -= (sx - (cw - marginX));
    if (sy < minScreenY) ny += (minScreenY - sy);
    else if (sy > maxScreenY) ny -= (sy - maxScreenY);

    if (nx !== x || ny !== y) {
      state.transform.x = nx;
      state.transform.y = ny;
      applyTransform();
    }
  }

  function selectPaper(paperId, opts = {}) {
    const p = papersById.get(paperId);
    if (!p) return;
    closeMoreMenu();
    // Clicking the already-selected paper again cleanly deselects it and closes the drawer!
    if (!opts.forceOpen && state.selectedPaperId === paperId) {
      closeDrawer();
      renderGraph(false);
      return;
    }
    state.selectedPaperId = paperId;
    state.selectedHubId = null;
    hideTooltip();
    syncUrl();
    renderGraph(false);
    setMobileSheetFull(false);
    openDrawer(p);
    if (window.innerWidth <= 900) {
      focusSelectedNeighborhoodOnMobile(paperId);
    } else {
      ensureSelectedVisibleOnDesktop(paperId);
    }
  }

  function closeDrawer() {
    detailDrawer.classList.add('hidden');
    stageEl?.classList.remove('drawer-open');
    setMobileSheetFull(false);
    state.selectedPaperId = null;
    syncUrl();
  }

  // Collect ALL bidirectional relations matching graph arrows (own frontmatter first, then reverse graph edges!)
  function getAllRelationsForPaper(p) {
    const list = [];
    const seen = new Set();

    const makeDirInfo = (otherPaper) => {
      if (otherPaper.year < p.year) return { dirCls: 'dir-up', dirText: '← 前序' };
      if (otherPaper.year > p.year) return { dirCls: 'dir-down', dirText: '→ 后续' };
      return { dirCls: 'dir-peer', dirText: '↔ 同期' };
    };

    // 1. Primary curated relations written directly in this paper's frontmatter
    for (const rel of (p.relations || [])) {
      const targetPaper = papersById.get(rel.target);
      if (!targetPaper || targetPaper.id === p.id || seen.has(targetPaper.id)) continue;
      seen.add(targetPaper.id);
      list.push({
        paper: targetPaper,
        type: rel.type || '关联',
        note: rel.note || '',
        primary: true,
        ...makeDirInfo(targetPaper)
      });
    }

    // 2. Additional reverse/bidirectional relations drawn on the graph canvas (DATA.edges)
    const extra = [];
    for (const e of DATA.edges) {
      if (e.source !== p.id && e.target !== p.id) continue;
      const otherId = e.source === p.id ? e.target : e.source;
      if (otherId === p.id || seen.has(otherId)) continue;
      const otherPaper = papersById.get(otherId);
      if (!otherPaper) continue;
      seen.add(otherId);
      // Prefer the detailed note written in otherPaper.relations referencing p.id
      const revRel = (otherPaper.relations || []).find(r => r.target === p.id);
      extra.push({
        paper: otherPaper,
        type: revRel?.type || e.type || '脉络关联',
        note: revRel?.note || e.note || '',
        primary: false,
        ...makeDirInfo(otherPaper)
      });
    }
    extra.sort((a, b) => b.paper.year - a.paper.year);
    return [...list, ...extra];
  }

  function renderRelCardHtml(item, extraCls = '') {
    const tp = item.paper;
    return `
      <div class="rel-card ${extraCls}" data-jump-id="${escapeHtml(tp.id)}">
        <div class="rel-card-top">
          <span class="rel-dir-pill ${item.dirCls}">${item.dirText}</span>
          <span class="rel-type-pill">${escapeHtml(item.type)}</span>
          <span class="rel-target-title">${tp.year} · ${escapeHtml(tp.first_author_zh)} · ${escapeHtml(tp.journal_abbr)}</span>
        </div>
        <div class="rel-note">${escapeHtml(tp.title_zh)}${item.note ? ` — ${escapeHtml(item.note)}` : ''}</div>
      </div>
    `;
  }

  function openDrawer(p) {
    detailDrawer.classList.remove('hidden');
    stageEl?.classList.add('drawer-open');
    drawerBody.scrollTop = 0;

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
            <a class="action-btn collab" style="padding:3px 9px;font-size:11.5px" href="${escapeHtml(p.github_edit_url)}" target="_blank" rel="noopener">✍️ 导师补充点评</a>
          </div>
          ${entries}
        </section>
      `;
    }

    const citationText = `${p.authors}, ${p.title}. ${p.journal_abbr}, ${p.year}, ${p.volume_pages}. DOI: ${p.doi}`;

    const allRels = getAllRelationsForPaper(p);
    const REL_INITIAL_LIMIT = 2;
    const hasMoreRels = allRels.length > REL_INITIAL_LIMIT + 1; // Collapse cleanly when 4+ total relations
    const visibleRels = hasMoreRels ? allRels.slice(0, REL_INITIAL_LIMIT) : allRels;
    const hiddenRels = hasMoreRels ? allRels.slice(REL_INITIAL_LIMIT) : [];
    const relCards = [
      ...visibleRels.map(item => renderRelCardHtml(item)),
      ...hiddenRels.map(item => renderRelCardHtml(item, 'rel-card-extra hidden'))
    ].join('');
    const relExpandBtnHtml = hasMoreRels
      ? `<button type="button" id="btnToggleMoreRels" class="rel-expand-btn" data-expanded="false" data-extra-count="${hiddenRels.length}" data-total-count="${allRels.length}">展开查看其余 ${hiddenRels.length} 篇关联论文（共 ${allRels.length} 篇）▾</button>`
      : '';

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
        <a class="action-btn collab" href="${escapeHtml(p.github_edit_url)}" target="_blank" rel="noopener">✍️ 导师在 GitHub 提交点评</a>
        <button type="button" class="action-btn" id="btnStudentContribute">🎓 学生写点评 / 改内容</button>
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
        <div id="absEnBlock" class="section-text en-text" style="display:none;margin-top:8px">${formatInlineMarkdown(p.abstract_en)}</div>
      </section>

      <section class="section-card">
        <h3 class="section-label">🧪 核心实验方法与主要结论</h3>
        ${renderRichBody(p.methods_conclusions)}
      </section>

      ${relCards ? `
        <section class="section-card">
          <h3 class="section-label">
            <span>🔗 与课题组其他论文的关系（共 ${allRels.length} 篇 · 点击跳转）</span>
          </h3>
          <div class="rel-list" id="drawerRelList">${relCards}</div>
          ${relExpandBtnHtml}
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
        copyTextSafe(citationText, () => {
          copyBtn.textContent = '✅ 已复制引用';
          setTimeout(() => { copyBtn.textContent = '📋 复制引用'; }, 1800);
        });
      });
    }

    const stuBtn = document.getElementById('btnStudentContribute');
    if (stuBtn) {
      stuBtn.addEventListener('click', () => openStudentModal(p));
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

    const btnMoreRels = document.getElementById('btnToggleMoreRels');
    if (btnMoreRels) {
      btnMoreRels.addEventListener('click', () => {
        const isExp = btnMoreRels.dataset.expanded === 'true';
        const nextExp = !isExp;
        btnMoreRels.dataset.expanded = String(nextExp);
        drawerBody.querySelectorAll('.rel-card-extra').forEach(elCard => {
          elCard.classList.toggle('hidden', !nextExp);
        });
        const extraN = btnMoreRels.dataset.extraCount;
        const totalN = btnMoreRels.dataset.totalCount;
        btnMoreRels.textContent = nextExp
          ? `收起部分关联论文（保留前 2 篇）▴`
          : `展开查看其余 ${extraN} 篇关联论文（共 ${totalN} 篇）▾`;
      });
    }

    drawerBody.querySelectorAll('.tag-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetView = btn.dataset.jumpView;
        const major = btn.dataset.major;
        const sub = btn.dataset.sub;
        state.expandedMajors[targetView].add(major);
        closeDrawer();
        state.view = targetView;
        document.querySelectorAll('.view-btn').forEach(b => {
          const active = b.dataset.view === targetView;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        state.selectedHubId = `sub:${targetView}:${major}>${sub}`;
        updateExpandAllButton();
        syncUrl();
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
      item.addEventListener('click', () => {
        if (window.innerWidth <= 900) {
          listSidebar.classList.add('hidden');
        }
        selectPaper(item.dataset.listId);
      });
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
    const isHier = state.view === 'materials' || state.view === 'methods';
    const all = isHier ? getAllMajorsForView(state.view) : [];
    const exp = isHier ? state.expandedMajors[state.view] : null;
    const isAllExp = isHier && all.length > 0 && all.every(m => exp.has(m));
    const narrow = window.innerWidth <= 600;

    if (btnToggleExpandAll) {
      btnToggleExpandAll.classList.toggle('hidden', !isHier);
      if (isHier) {
        btnToggleExpandAll.textContent = narrow
          ? (isAllExp ? '全收起' : '全展开')
          : (isAllExp ? '收起全部小类' : '展开全部小类');
      }
    }
    if (btnMenuExpandAll) {
      btnMenuExpandAll.classList.toggle('hidden', !isHier);
      if (menuExpandLabel && isHier) {
        menuExpandLabel.textContent = isAllExp ? '收起全部细分小类' : '展开全部细分小类';
      }
    }
  }

  function toggleExpandAllCurrentView() {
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
    if (state.selectedPaperId) {
      if (window.innerWidth <= 900 && !detailDrawer.classList.contains('sheet-full')) {
        focusSelectedNeighborhoodOnMobile(state.selectedPaperId);
      } else if (window.innerWidth > 900) {
        ensureSelectedVisibleOnDesktop(state.selectedPaperId);
      }
    }
  }

  // Initialize counts & links
  document.getElementById('paperCountBadge').textContent = `已收录 ${DATA.stats.total} 篇`;
  if (menuPaperCount) menuPaperCount.textContent = `${DATA.stats.total} 篇`;
  document.getElementById('cntAll').textContent = DATA.stats.total;
  document.getElementById('cntThoughts').textContent = DATA.stats.thoughts_count;
  document.getElementById('cntUndergrad').textContent = DATA.stats.undergrad_count;
  document.getElementById('cntWechat').textContent = DATA.stats.wechat_count;
  document.getElementById('cntCited').textContent = DATA.stats.cited_50_count;
  document.getElementById('cntCross').textContent = DATA.stats.cross_domain_count;
  if (DATA.repo_url) document.getElementById('linkGitHub').href = DATA.repo_url;

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      closeMoreMenu();
      switchView(btn.dataset.view);
    });
  });

  // macOS Popover More Menu Controls
  function openMoreMenu() {
    if (!moreMenuPopover || !btnMoreMenu) return;
    moreMenuPopover.classList.remove('hidden');
    btnMoreMenu.classList.add('open');
    btnMoreMenu.setAttribute('aria-expanded', 'true');
  }

  function closeMoreMenu() {
    if (!moreMenuPopover || !btnMoreMenu) return;
    moreMenuPopover.classList.add('hidden');
    btnMoreMenu.classList.remove('open');
    btnMoreMenu.setAttribute('aria-expanded', 'false');
  }

  btnMoreMenu?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (moreMenuPopover?.classList.contains('hidden')) openMoreMenu();
    else closeMoreMenu();
  });

  document.addEventListener('click', (ev) => {
    if (!moreMenuPopover || moreMenuPopover.classList.contains('hidden')) return;
    if (!ev.target.closest('.more-menu-wrap')) closeMoreMenu();
  });

  function updateEdgeToggleButton() {
    if (!btnToggleEdges) return;
    const isAll = state.edgeMode === 'all';
    btnToggleEdges.setAttribute('aria-checked', String(isAll));
    if (edgeSwitchTrack) edgeSwitchTrack.classList.toggle('on', isAll);
    if (edgeModeSub) edgeModeSub.textContent = isAll ? '当前：全部显示' : '当前：智能降噪';
  }

  if (btnToggleEdges) {
    btnToggleEdges.addEventListener('click', (ev) => {
      ev.stopPropagation();
      state.edgeMode = state.edgeMode === 'smart' ? 'all' : 'smart';
      updateEdgeToggleButton();
      renderGraph(false);
    });
    updateEdgeToggleButton();
  }

  function applyFilterSelection(targetFilter) {
    if (!state.selectedPaperId && targetFilter !== 'all') {
      state.selectedHubId = null;
    }
    state.filter = targetFilter;
    document.querySelectorAll('.filter-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === targetFilter);
    });
    renderGraph(false);
  }

  document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const targetFilter = btn.dataset.filter;
      // Clicking an active badge again conveniently toggles back to 'all'!
      const nextFilter = (targetFilter !== 'all' && state.filter === targetFilter) ? 'all' : targetFilter;
      applyFilterSelection(nextFilter);
    });
  });

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    searchBoxEl?.classList.toggle('has-value', state.search.trim().length > 0);
    renderGraph(false);
  });

  document.getElementById('btnCloseDrawer').addEventListener('click', () => {
    closeDrawer();
    renderGraph(false);
  });

  if (btnToggleSheetSize) {
    btnToggleSheetSize.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willBeFull = !detailDrawer.classList.contains('sheet-full');
      setMobileSheetFull(willBeFull);
      if (!willBeFull && state.selectedPaperId) {
        setTimeout(() => focusSelectedNeighborhoodOnMobile(state.selectedPaperId), 60);
      }
    });
  }

  // Mobile Bottom Sheet vertical drag gesture on handle/header (swipe up -> full, swipe down -> half / close)
  [sheetHandleBar, drawerHeaderBar].forEach(elBar => {
    if (!elBar) return;
    let dragStartY = null;
    elBar.addEventListener('touchstart', (ev) => {
      if (window.innerWidth > 900 || ev.touches.length !== 1) return;
      dragStartY = ev.touches[0].clientY;
    }, { passive: true });
    elBar.addEventListener('touchend', (ev) => {
      if (dragStartY === null || window.innerWidth > 900) return;
      const endY = ev.changedTouches[0]?.clientY ?? dragStartY;
      const dy = endY - dragStartY;
      dragStartY = null;
      const isFull = detailDrawer.classList.contains('sheet-full');
      if (dy < -32) {
        setMobileSheetFull(true);
      } else if (dy > 36) {
        if (isFull) {
          setMobileSheetFull(false);
          if (state.selectedPaperId) {
            setTimeout(() => focusSelectedNeighborhoodOnMobile(state.selectedPaperId), 60);
          }
        } else {
          closeDrawer();
          renderGraph(false);
        }
      }
    }, { passive: true });
  });

  if (sheetHandleBar) {
    sheetHandleBar.addEventListener('click', () => {
      if (window.innerWidth > 900) return;
      const willBeFull = !detailDrawer.classList.contains('sheet-full');
      setMobileSheetFull(willBeFull);
      if (!willBeFull && state.selectedPaperId) {
        setTimeout(() => focusSelectedNeighborhoodOnMobile(state.selectedPaperId), 60);
      }
    });
  }

  document.getElementById('btnListToggle')?.addEventListener('click', () => {
    closeMoreMenu();
    listSidebar.classList.toggle('hidden');
  });
  document.getElementById('btnCloseList').addEventListener('click', () => {
    listSidebar.classList.add('hidden');
  });

  function zoomAroundPoint(factor, anchorX, anchorY) {
    const nextK = Math.max(0.10, Math.min(2.4, state.transform.k * factor));
    const ratio = nextK / state.transform.k;
    state.transform.x = anchorX - (anchorX - state.transform.x) * ratio;
    state.transform.y = anchorY - (anchorY - state.transform.y) * ratio;
    state.transform.k = nextK;
    state.zoomViewMode = 'custom';
    applyTransform();
    updateZoomResetLabel();
  }

  function zoomAroundVisibleCenter(factor) {
    const rect = graphContainer.getBoundingClientRect();
    const insets = getCanvasInsets();
    const isMobileSplit = window.innerWidth <= 900 && !detailDrawer.classList.contains('hidden') && !detailDrawer.classList.contains('sheet-full');
    const cx = rect.width / 2;
    const cy = isMobileSplit
      ? (insets.top + rect.height * 0.48) / 2
      : insets.top + (rect.height - insets.top - insets.bottom) / 2;
    zoomAroundPoint(factor, cx, cy);
  }

  document.getElementById('btnZoomIn')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    zoomAroundVisibleCenter(1.18);
  });
  document.getElementById('btnZoomOut')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    zoomAroundVisibleCenter(1 / 1.18);
  });
  btnResetView?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    state.selectedHubId = null;
    const targetMode = state.zoomViewMode === 'overview' ? 'comfort' : 'overview';
    renderGraph(targetMode);
  });

  btnToggleExpandAll?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    toggleExpandAllCurrentView();
  });
  btnMenuExpandAll?.addEventListener('click', () => {
    closeMoreMenu();
    toggleExpandAllCurrentView();
  });

  graphContainer.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    if (ev.target.closest('.paper-card-wrap') || ev.target.closest('.major-hub-card') || ev.target.closest('.sub-hub-card') || ev.target.closest('.floating-filter-dock') || ev.target.closest('.floating-zoom-dock')) return;
    closeMoreMenu();
    state.isPanning = true;
    state.panDragged = false;
    state.panDownPos = { x: ev.clientX, y: ev.clientY };
    state.panStart = { x: ev.clientX - state.transform.x, y: ev.clientY - state.transform.y };
    graphContainer.classList.add('panning');
  });

  window.addEventListener('mousemove', (ev) => {
    if (!state.isPanning) return;
    if (!state.panDragged && Math.hypot(ev.clientX - state.panDownPos.x, ev.clientY - state.panDownPos.y) > 4) {
      state.panDragged = true;
    }
    state.transform.x = ev.clientX - state.panStart.x;
    state.transform.y = ev.clientY - state.panStart.y;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (state.isPanning && state.panDragged) {
      // Prevent the synthetic post-drag click from closing the open paper drawer!
      state.suppressSvgClickUntil = Date.now() + 260;
    }
    state.isPanning = false;
    state.panDragged = false;
    graphContainer.classList.remove('panning');
  });

  graphContainer.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const rect = graphContainer.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const factor = ev.deltaY < 0 ? 1.1 : 0.91;
    zoomAroundPoint(factor, mx, my);
  }, { passive: false });

  // Mobile / WeChat Single-Finger Pan & Two-Finger Pinch-Zoom
  let touchMode = null;
  let touchStartPos = { x: 0, y: 0 };
  let touchPanOrigin = { x: 0, y: 0 };
  let touchMoved = false;
  let pinchStartDist = 0;
  let pinchStartK = 1;
  let pinchMidCanvas = { x: 0, y: 0 };

  graphContainer.addEventListener('touchstart', (ev) => {
    if (ev.target.closest('.floating-filter-dock') || ev.target.closest('.floating-zoom-dock')) return;
    state.isTouchDevice = true;
    hideTooltip();
    if (ev.touches.length === 1) {
      touchMode = 'pan';
      touchMoved = false;
      touchStartPos = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
      touchPanOrigin = { x: state.transform.x, y: state.transform.y };
    } else if (ev.touches.length === 2) {
      ev.preventDefault();
      touchMode = 'pinch';
      touchMoved = true;
      const t1 = ev.touches[0];
      const t2 = ev.touches[1];
      pinchStartDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      pinchStartK = state.transform.k;
      const rect = graphContainer.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
      pinchMidCanvas = {
        x: (midX - state.transform.x) / state.transform.k,
        y: (midY - state.transform.y) / state.transform.k
      };
    }
  }, { passive: false });

  graphContainer.addEventListener('touchmove', (ev) => {
    if (touchMode === 'pan' && ev.touches.length === 1) {
      const dx = ev.touches[0].clientX - touchStartPos.x;
      const dy = ev.touches[0].clientY - touchStartPos.y;
      if (!touchMoved && Math.hypot(dx, dy) > 6) touchMoved = true;
      if (touchMoved) {
        ev.preventDefault();
        state.transform.x = touchPanOrigin.x + dx;
        state.transform.y = touchPanOrigin.y + dy;
        applyTransform();
      }
    } else if (touchMode === 'pinch' && ev.touches.length === 2) {
      ev.preventDefault();
      const t1 = ev.touches[0];
      const t2 = ev.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
      const nextK = Math.max(0.10, Math.min(2.4, pinchStartK * (dist / pinchStartDist)));
      const rect = graphContainer.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
      state.transform.k = nextK;
      state.transform.x = midX - pinchMidCanvas.x * nextK;
      state.transform.y = midY - pinchMidCanvas.y * nextK;
      applyTransform();
    }
  }, { passive: false });

  graphContainer.addEventListener('touchend', (ev) => {
    if (touchMoved) {
      state.suppressSvgClickUntil = Date.now() + 320;
    }
    if (ev.touches.length === 0) {
      touchMode = null;
    } else if (ev.touches.length === 1) {
      touchMode = 'pan';
      touchStartPos = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
      touchPanOrigin = { x: state.transform.x, y: state.transform.y };
    }
  });

  graphContainer.addEventListener('touchcancel', () => {
    touchMode = null;
  });

  svg.addEventListener('click', () => {
    if (Date.now() < state.suppressSvgClickUntil) return;
    if (state.selectedPaperId || state.selectedHubId) {
      state.selectedHubId = null;
      closeDrawer();
      renderGraph(false);
    }
  });

  // ==================== Zero-GitHub-Account Student Submission Modal ====================
  const studentModal = document.getElementById('studentModal');
  const smPaperRef = document.getElementById('smPaperRef');
  const smName = document.getElementById('smName');
  const smRole = document.getElementById('smRole');
  const smContent = document.getElementById('smContent');
  const smPreview = document.getElementById('smPreview');
  const btnSmCopy = document.getElementById('btnSmCopy');
  const btnSmMail = document.getElementById('btnSmMail');
  const smMailPanel = document.getElementById('smMailPanel');
  const btnSmCopyEmail = document.getElementById('btnSmCopyEmail');
  const btnSmCopySubj = document.getElementById('btnSmCopySubj');
  const btnSmCopyBody = document.getElementById('btnSmCopyBody');
  const btnSmMailtoNative = document.getElementById('btnSmMailtoNative');
  const btnSmExtForm = document.getElementById('btnSmExtForm');
  const btnSmGithubIssue = document.getElementById('btnSmGithubIssue');
  let activeStudentPaper = null;
  let activeStudentType = '✍️ 补充亲笔批注 / 实验心得';

  function copyTextSafe(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => fallbackCopyText(text, onDone));
    } else {
      fallbackCopyText(text, onDone);
    }
  }

  function fallbackCopyText(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  function buildStudentPayload() {
    const p = activeStudentPaper;
    if (!p) return { line: '', full: '', subject: '' };
    const name = (smName?.value || '').trim() || '姓名';
    const role = (smRole?.value || '成员').trim();
    const content = (smContent?.value || '').trim() || '（请在此填写您的实验心得、点评或修改建议）';
    const today = new Date().toISOString().slice(0, 10);
    const isComment = activeStudentType.includes('批注');
    const line = isComment
      ? `${name}（${today}）：${content}`
      : `[${activeStudentType}] ${role} · ${name}（${today}）：${content}`;
    const full = [
      `【GRAPH 论文投稿 / 反馈】${activeStudentType}`,
      `目标论文：[${p.year}] ${p.first_author_zh} · ${p.journal_abbr} — ${p.title_zh || p.title}`,
      `笔记文件：${p.file_name || p.id}`,
      `提交人：${role} · ${name}（${today}）`,
      `---`,
      isComment ? `可直接粘贴到批注区的一行：` : `具体修改 / 补充说明：`,
      line
    ].join('\n');
    const subject = `[GRAPH 学生批注/纠错] ${p.year} ${p.first_author_zh} - ${p.journal_abbr} (${name})`;
    return { line, full, subject };
  }

  function refreshStudentPreview() {
    if (!smPreview || !activeStudentPaper) return;
    const p = activeStudentPaper;
    const { line, full, subject } = buildStudentPayload();
    smPreview.textContent = line;
    if (btnSmMailtoNative) {
      btnSmMailtoNative.href = `mailto:${ADVISOR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(full)}`;
    }
    if (btnSmGithubIssue) {
      const rawName = (smName?.value || '').trim();
      const rawRole = (smRole?.value || '课题组成员').trim();
      const rawContent = (smContent?.value || '').trim();
      const repoBase = (DATA.repo_url || 'https://github.com/Xiang-Ge-gzu/GRAPH').replace(/\/$/, '');
      const issueTitle = `[${activeStudentType.includes('修正') ? '内容纠错' : activeStudentType.includes('公众号') ? '补充报道' : '论文批注'}] ${p.year} ${p.first_author_zh} - ${p.journal_abbr}${rawName ? ` (${rawName})` : ''}`;
      const paperNameVal = `[${p.year}] ${p.first_author_zh} · ${p.journal_abbr} — ${p.title_zh || p.title}`;
      const bodyVal = rawContent
        ? (activeStudentType.includes('批注') ? rawContent : `[${activeStudentType}]\n${rawContent}`)
        : '';
      const q = new URLSearchParams({
        template: 'paper_annotation.yml',
        title: issueTitle,
        paper_name: paperNameVal,
        role: rawRole
      });
      if (rawName) q.set('author_name', rawName);
      if (bodyVal) q.set('comment_body', bodyVal);
      btnSmGithubIssue.href = `${repoBase}/issues/new?${q.toString()}`;
    }
  }

  function openStudentModal(p) {
    if (!studentModal) return;
    const isDifferentPaper = !activeStudentPaper || activeStudentPaper.id !== p.id;
    activeStudentPaper = p;
    if (isDifferentPaper && smContent) {
      smContent.value = '';
    }
    if (smMailPanel) smMailPanel.classList.add('hidden');
    smPaperRef.innerHTML = `<strong>目标论文：</strong>[${p.year}] ${escapeHtml(p.first_author_zh)} · ${escapeHtml(p.journal_abbr)}<br/>${escapeHtml(p.title_zh || p.title)}`;
    if (btnSmGithubIssue) btnSmGithubIssue.href = p.github_issue_url || '#';
    if (btnSmExtForm) {
      if (STUDENT_FORM_URL) {
        btnSmExtForm.href = STUDENT_FORM_URL;
        btnSmExtForm.classList.remove('hidden');
      } else {
        btnSmExtForm.classList.add('hidden');
      }
    }
    studentModal.classList.remove('hidden');
    refreshStudentPreview();
    if (window.innerWidth > 900 && smName && !smName.value) smName.focus();
  }

  function closeStudentModal() {
    if (studentModal) studentModal.classList.add('hidden');
  }

  if (studentModal) {
    document.getElementById('btnCloseStudentModal')?.addEventListener('click', closeStudentModal);
    studentModal.addEventListener('click', (ev) => {
      if (ev.target === studentModal) closeStudentModal();
    });
    document.querySelectorAll('.sm-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sm-type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeStudentType = btn.dataset.type;
        refreshStudentPreview();
      });
    });
    [smName, smRole, smContent].forEach(inp => {
      if (inp) inp.addEventListener('input', refreshStudentPreview);
    });
    btnSmCopy?.addEventListener('click', () => {
      const name = (smName?.value || '').trim();
      const content = (smContent?.value || '').trim();
      if (!name || !content) {
        btnSmCopy.textContent = '⚠️ 请先填写您的姓名和内容';
        setTimeout(() => { btnSmCopy.textContent = '📋 一键复制（发微信 / QQ 给葛老师或杨老师）'; }, 1800);
        return;
      }
      const { full } = buildStudentPayload();
      copyTextSafe(full, () => {
        btnSmCopy.textContent = '✅ 已复制！直接粘贴发微信给葛老师/杨老师即可';
        setTimeout(() => { btnSmCopy.textContent = '📋 一键复制（发微信 / QQ 给葛老师或杨老师）'; }, 2600);
      });
    });
    btnSmMail?.addEventListener('click', () => {
      const name = (smName?.value || '').trim();
      const content = (smContent?.value || '').trim();
      if (!name || !content) {
        btnSmMail.textContent = '⚠️ 请先填写您的姓名和内容';
        setTimeout(() => { btnSmMail.textContent = '📧 邮件发给葛老师 (网页邮箱 / 客户端)'; }, 1800);
        return;
      }
      refreshStudentPreview();
      const { full } = buildStudentPayload();
      copyTextSafe(full, () => {
        if (smMailPanel) smMailPanel.classList.remove('hidden');
        btnSmMail.textContent = '✅ 已复制正文，请选择下方网页邮箱';
        setTimeout(() => { btnSmMail.textContent = '📧 邮件发给葛老师 (网页邮箱 / 客户端)'; }, 2600);
      });
    });
    btnSmCopyEmail?.addEventListener('click', () => {
      copyTextSafe(ADVISOR_EMAIL, () => {
        btnSmCopyEmail.textContent = '✅ 已复制';
        setTimeout(() => { btnSmCopyEmail.textContent = '📋 复制邮箱'; }, 1600);
      });
    });
    btnSmCopySubj?.addEventListener('click', () => {
      const { subject } = buildStudentPayload();
      copyTextSafe(subject, () => {
        btnSmCopySubj.textContent = '✅ 已复制';
        setTimeout(() => { btnSmCopySubj.textContent = '📋 复制主题'; }, 1600);
      });
    });
    btnSmCopyBody?.addEventListener('click', () => {
      const { full } = buildStudentPayload();
      copyTextSafe(full, () => {
        btnSmCopyBody.textContent = '✅ 已复制';
        setTimeout(() => { btnSmCopyBody.textContent = '📋 复制正文'; }, 1600);
      });
    });
  }

  // ==================== Game-Style Spotlight Onboarding Guide ====================
  const TOUR_SEEN_KEY = 'graph_onboarding_tour_seen_v1';
  const tourState = {
    open: false,
    mode: 'overview', // 'overview' (4 zones at once on desktop >= 1100px) | 'step' (1/4 -> 4/4)
    stepIdx: 0
  };

  function updateTourButtonLabel() {
    if (!btnOnboardingTour) return;
    const lbl = btnOnboardingTour.querySelector('.tour-btn-txt');
    if (lbl) lbl.textContent = window.innerWidth <= 1440 ? '引导' : '新手引导';
  }

  try {
    if (btnOnboardingTour && !localStorage.getItem(TOUR_SEEN_KEY)) {
      btnOnboardingTour.classList.add('tour-pulse');
    }
  } catch {}
  updateTourButtonLabel();

  const TOUR_ZONES = [
    {
      key: 'views',
      num: '1',
      color: '#38bdf8',
      title: '四大知识图谱视图',
      bodyHtml: '点击上方按钮一键切换视角：<strong>研究主题</strong>、<strong>时间轴</strong>、<strong>材料体系</strong>与<strong>方法构型</strong>（材料与方法视图点击大类直接高亮全部关联论文，点卡片右下按钮可按需展开细分小类）。'
    },
    {
      key: 'tools',
      num: '2',
      color: '#34d399',
      title: '搜索、目录与学术主页',
      bodyHtml: '支持关键词即时检索（<code>⌘K</code>）；点击右上角 <strong>···</strong> 可打开<strong>论文索引目录</strong>、切换<strong>连线降噪开关</strong>、访问纯文本全览及直达 <strong>X-MOL / Scholar / RG / ORCID / GitHub</strong>。'
    },
    {
      key: 'canvas',
      num: '3',
      color: '#fbbf24',
      title: '交互式论文知识画布（核心玩法）',
      bodyHtml: `
        <ul class="tour-card-list">
          <li><strong>缩放与漫游</strong>：滚轮/双指缩放、拖拽平移，右下角可一键切换<strong>全览 / 阅读</strong>；悬停卡片看完整英文标题并点亮关联连线。</li>
          <li><strong>点击论文卡片</strong>展开渐进式详情（<strong>再次点击已选论文即可反选关闭</strong>），置顶查看<strong>导师亲笔点评</strong>、中英摘要与折叠细节。</li>
          <li>直达 <strong>DOI 原文</strong>、一键复制引用，点击关联卡片顺脉络跳转上下游论文。</li>
          <li>导师可在 GitHub 补充点评，学生可<strong>免账号一键提交批注 / 纠错</strong>。</li>
        </ul>
      `
    },
    {
      key: 'badges',
      num: '4',
      color: '#c084fc',
      title: '悬浮徽章图例与筛选',
      bodyHtml: '卡片顶部徽章与复合流光特效对应学术亮点；点击底部任意徽章一键筛选（选中论文时仍可自由切换徽章筛选），再次点击还原全部。'
    }
  ];

  function clampBox(x, y, w, h, vw, vh) {
    const nx = Math.max(4, Math.min(vw - 24, x));
    const ny = Math.max(4, Math.min(vh - 24, y));
    const nw = Math.max(20, Math.min(vw - nx - 4, w));
    const nh = Math.max(20, Math.min(vh - ny - 4, h));
    return { x: nx, y: ny, w: nw, h: nh };
  }

  function rectFromEl(sel, padX = 6, padY = 4) {
    const node = document.querySelector(sel);
    if (!node) return null;
    const r = node.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    return clampBox(r.left - padX, r.top - padY, r.width + padX * 2, r.height + padY * 2, window.innerWidth, window.innerHeight);
  }

  function getTourZoneRects(mode) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const insets = getCanvasInsets();
    const stageTop = insets.top;
    const stageH = Math.max(200, vh - insets.top - insets.bottom);

    const viewsR = rectFromEl('.view-switcher', 6, 4);
    const utilsR = rectFromEl('.topbar-utils', 6, 4);
    const badgesR = rectFromEl('.floating-filter-dock', 6, 4);

    let canvasR;
    if (mode === 'overview') {
      const cx = Math.round(vw * 0.19);
      const cw = Math.round(vw * 0.29);
      const cy = Math.round(stageTop + Math.max(128, stageH * 0.25));
      const ch = Math.round(Math.min(285, Math.max(175, stageH * 0.44)));
      canvasR = clampBox(cx, cy, cw, ch, vw, vh);
    } else {
      const mx = vw <= 600 ? 12 : Math.round(vw * 0.14);
      const cy = Math.round(stageTop + 12);
      const ch = Math.round(Math.min(270, Math.max(135, stageH * (vw <= 600 ? 0.36 : 0.42))));
      canvasR = clampBox(mx, cy, vw - mx * 2, ch, vw, vh);
    }

    return {
      views: viewsR ? [viewsR] : [],
      tools: utilsR ? [utilsR] : [],
      canvas: [canvasR],
      badges: badgesR ? [badgesR] : []
    };
  }

  function drawTourMaskAndFrames(activeZones, zoneRects, connectors = []) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    tourMaskSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    tourMaskSvg.innerHTML = '';

    const defs = el('defs', {}, tourMaskSvg);
    const mask = el('mask', { id: 'tourCutoutMask' }, defs);
    el('rect', { x: 0, y: 0, width: vw, height: vh, fill: '#ffffff' }, mask);

    const frameG = el('g', { 'pointer-events': 'none' }, tourMaskSvg);

    for (const z of activeZones) {
      const boxes = zoneRects[z.key] || [];
      boxes.forEach((b, bi) => {
        el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 12, ry: 12, fill: '#000000' }, mask);
        el('rect', {
          x: b.x, y: b.y, width: b.w, height: b.h, rx: 12, ry: 12,
          stroke: z.color,
          class: 'tour-cutout-frame'
        }, frameG);

        if (bi === 0) {
          let bx = b.x + 12;
          let by = b.y + 12;
          if ((z.key === 'views' || z.key === 'tools') && b.x > 22) {
            bx = b.x - 11;
            by = b.y + b.h / 2;
          } else if (z.key === 'badges') {
            bx = b.x + 18;
            by = Math.max(12, b.y - 2);
          }
          el('circle', { cx: bx, cy: by, r: 11, fill: z.color, stroke: '#0f172a', 'stroke-width': 2 }, frameG);
          const nt = el('text', {
            x: bx, y: by + 4, 'text-anchor': 'middle',
            fill: '#0f172a', 'font-size': 12, 'font-weight': 900
          }, frameG);
          nt.textContent = z.num;
        }
      });
    }

    // Dimmed backdrop clickable to dismiss
    el('rect', {
      x: 0, y: 0, width: vw, height: vh,
      fill: 'rgba(15, 23, 42, 0.74)',
      mask: 'url(#tourCutoutMask)',
      'data-tour-backdrop': '1'
    }, tourMaskSvg);

    // Put frame layer ABOVE dimmed backdrop so glowing borders stay crisp
    tourMaskSvg.appendChild(frameG);

    // Curved pointer connectors from cards to target frames
    const connG = el('g', { 'pointer-events': 'none' }, tourMaskSvg);
    for (const c of connectors) {
      const mx = (c.x1 + c.x2) / 2;
      const my = (c.y1 + c.y2) / 2;
      const qx = c.curve === 'h' ? mx : c.x1;
      const qy = c.curve === 'h' ? c.y1 : my;
      el('path', {
        d: `M ${c.x1} ${c.y1} Q ${qx} ${qy} ${c.x2} ${c.y2}`,
        stroke: c.color,
        class: 'tour-connector'
      }, connG);
      el('circle', { cx: c.x2, cy: c.y2, r: 4.5, fill: c.color, stroke: '#0f172a', 'stroke-width': 1.5 }, connG);
    }
  }

  function renderTour() {
    if (!tourState.open || !tourOverlay) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const canOverview = vw >= 1100 && vh >= 640;
    const effectiveMode = (tourState.mode === 'overview' && canOverview) ? 'overview' : 'step';

    const zoneRects = getTourZoneRects(effectiveMode);
    tourCardsLayer.innerHTML = '';

    if (effectiveMode === 'overview') {
      const insets = getCanvasInsets();
      const stageTop = insets.top;
      const stageBottom = vh - insets.bottom;
      const padEdge = 18;

      const cardEls = {};
      for (const z of TOUR_ZONES) {
        const card = document.createElement('div');
        card.className = 'tour-card';
        card.style.setProperty('--tc-color', z.color);
        card.innerHTML = `
          <div class="tour-card-head">
            <span class="tour-num-badge">${z.num}</span>
            <span class="tour-card-title">${z.title}</span>
          </div>
          <div class="tour-card-body">${z.bodyHtml}</div>
        `;
        tourCardsLayer.appendChild(card);
        cardEls[z.key] = card;
      }

      // Position Card 1 (top-left of canvas, pointing up-right to .view-switcher)
      const w1 = Math.min(305, Math.round(vw * 0.24));
      cardEls.views.style.width = `${w1}px`;
      cardEls.views.style.left = `${padEdge}px`;
      cardEls.views.style.top = `${Math.round(stageTop + 14)}px`;

      // Position Card 2 (top-right of canvas, pointing up to .header-links + .canvas-actions)
      const w2 = Math.min(335, Math.round(vw * 0.26));
      cardEls.tools.style.width = `${w2}px`;
      cardEls.tools.style.left = `${vw - w2 - padEdge}px`;
      cardEls.tools.style.top = `${Math.round(stageTop + 14)}px`;

      // Measure Card 2 bottom dynamically so Card 3 NEVER overlaps Card 2 at any DPI!
      const c2Rect = cardEls.tools.getBoundingClientRect();
      const z3 = zoneRects.canvas[0];
      const w3 = Math.min(410, Math.max(300, vw - (z3.x + z3.w) - padEdge - 26));
      const c3Left = Math.min(vw - w3 - padEdge, z3.x + z3.w + 26);
      cardEls.canvas.style.width = `${w3}px`;
      cardEls.canvas.style.left = `${c3Left}px`;
      const desiredC3Top = Math.max(Math.round(c2Rect.bottom + 14), Math.round(z3.y + 6));
      cardEls.canvas.style.top = `${desiredC3Top}px`;
      const c3RectCheck = cardEls.canvas.getBoundingClientRect();
      if (c3RectCheck.bottom > stageBottom - 62) {
        cardEls.canvas.style.top = `${Math.max(Math.round(c2Rect.bottom + 10), Math.round(stageBottom - 62 - c3RectCheck.height))}px`;
      }

      // Position Card 4 (bottom-left of canvas, pointing down-right to .floating-filter-dock)
      const w4 = Math.min(315, Math.max(250, z3.x - padEdge - 14));
      cardEls.badges.style.width = `${w4}px`;
      cardEls.badges.style.left = `${padEdge}px`;
      cardEls.badges.style.bottom = `${Math.round(vh - stageBottom + 18)}px`;

      // Build crisp connectors from actual measured card boxes to target frames
      const connectors = [];
      const r1 = cardEls.views.getBoundingClientRect();
      const t1 = zoneRects.views[0];
      if (t1) {
        connectors.push({ x1: r1.right - 26, y1: r1.top, x2: Math.max(t1.x + 24, Math.min(t1.x + t1.w - 24, r1.right + 40)), y2: t1.y + t1.h, color: '#38bdf8', curve: 'v' });
      }
      const r2 = cardEls.tools.getBoundingClientRect();
      const t2 = zoneRects.tools[zoneRects.tools.length - 1];
      if (t2) {
        connectors.push({ x1: r2.left + r2.width * 0.55, y1: r2.top, x2: Math.max(t2.x + 24, Math.min(t2.x + t2.w - 24, r2.left + r2.width * 0.55)), y2: t2.y + t2.h, color: '#34d399', curve: 'v' });
      }
      const r3 = cardEls.canvas.getBoundingClientRect();
      connectors.push({ x1: r3.left, y1: Math.min(z3.y + z3.h - 24, Math.max(z3.y + 24, r3.top + r3.height * 0.36)), x2: z3.x + z3.w, y2: Math.min(z3.y + z3.h - 24, Math.max(z3.y + 24, r3.top + r3.height * 0.36)), color: '#fbbf24', curve: 'h' });
      const r4 = cardEls.badges.getBoundingClientRect();
      const t4 = zoneRects.badges[0];
      if (t4) {
        const tx4 = Math.max(t4.x + 24, Math.min(t4.x + t4.w - 24, r4.right - 24));
        connectors.push({ x1: r4.right - 24, y1: r4.bottom, x2: tx4, y2: t4.y, color: '#c084fc', curve: 'v' });
      }

      drawTourMaskAndFrames(TOUR_ZONES, zoneRects, connectors);

      tourControls.classList.remove('hidden');
      tourControls.innerHTML = `
        <button type="button" class="tour-ctrl-btn" id="btnTourSwitchStep">🎯 切为分步聚光灯 (1/4)</button>
        <button type="button" class="tour-ctrl-btn primary" id="btnTourDone">✓ 我知道了，开始探索</button>
      `;
      document.getElementById('btnTourSwitchStep')?.addEventListener('click', () => {
        tourState.mode = 'step';
        tourState.stepIdx = 0;
        renderTour();
      });
      document.getElementById('btnTourDone')?.addEventListener('click', closeOnboardingTour);
    } else {
      // Step-by-Step Spotlight Tour (Mobile default + Desktop optional)
      tourControls.classList.add('hidden');
      const idx = Math.max(0, Math.min(TOUR_ZONES.length - 1, tourState.stepIdx));
      const z = TOUR_ZONES[idx];
      const boxes = zoneRects[z.key] || [];
      const primaryBox = boxes[boxes.length - 1] || { x: vw * 0.1, y: vh * 0.2, w: vw * 0.8, h: 60 };

      const card = document.createElement('div');
      card.className = 'tour-card';
      card.style.setProperty('--tc-color', z.color);
      const cardW = Math.min(420, vw - 24);
      card.style.width = `${cardW}px`;

      const dotsHtml = TOUR_ZONES.map((_, di) => `<span class="tour-dot ${di === idx ? 'active' : ''}"></span>`).join('');
      const isLast = idx === TOUR_ZONES.length - 1;
      card.innerHTML = `
        <div class="tour-card-head">
          <span class="tour-num-badge">${z.num}</span>
          <span class="tour-card-title">${z.title}</span>
          <span class="tour-step-tag">${idx + 1} / ${TOUR_ZONES.length}</span>
        </div>
        <div class="tour-card-body">${z.bodyHtml}</div>
        <div class="tour-step-actions">
          <div class="tour-step-dots">${dotsHtml}</div>
          <div class="tour-step-btns">
            ${canOverview ? '<button type="button" class="tour-ctrl-btn sm" id="btnStepToOverview">🗺️ 全景</button>' : ''}
            ${idx > 0 ? '<button type="button" class="tour-ctrl-btn sm" id="btnStepPrev">上一步</button>' : '<button type="button" class="tour-ctrl-btn sm" id="btnStepSkip">跳过</button>'}
            <button type="button" class="tour-ctrl-btn sm primary" id="btnStepNext">${isLast ? '✓ 开始探索' : '下一步 →'}</button>
          </div>
        </div>
      `;
      tourCardsLayer.appendChild(card);

      // Smartly place card above or below the highlighted box without clipping
      const cRect = card.getBoundingClientRect();
      const targetMidX = primaryBox.x + primaryBox.w / 2;
      const left = Math.max(12, Math.min(vw - cardW - 12, Math.round(targetMidX - cardW / 2)));
      let top;
      const spaceBelow = vh - (primaryBox.y + primaryBox.h);
      if (z.key === 'badges' || spaceBelow < cRect.height + 24) {
        top = Math.max(12, Math.round(primaryBox.y - cRect.height - 16));
      } else {
        top = Math.min(vh - cRect.height - 12, Math.round(primaryBox.y + primaryBox.h + 16));
      }
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;

      const connectors = [];
      const placed = card.getBoundingClientRect();
      const aboveTarget = placed.bottom <= primaryBox.y;
      const anchorX = Math.max(primaryBox.x + 20, Math.min(primaryBox.x + primaryBox.w - 20, placed.left + placed.width / 2));
      connectors.push({
        x1: anchorX,
        y1: aboveTarget ? placed.bottom : placed.top,
        x2: anchorX,
        y2: aboveTarget ? primaryBox.y : primaryBox.y + primaryBox.h,
        color: z.color,
        curve: 'v'
      });

      drawTourMaskAndFrames([z], zoneRects, connectors);

      document.getElementById('btnStepToOverview')?.addEventListener('click', () => {
        tourState.mode = 'overview';
        renderTour();
      });
      document.getElementById('btnStepSkip')?.addEventListener('click', closeOnboardingTour);
      document.getElementById('btnStepPrev')?.addEventListener('click', () => {
        tourState.stepIdx = Math.max(0, tourState.stepIdx - 1);
        renderTour();
      });
      document.getElementById('btnStepNext')?.addEventListener('click', () => {
        if (isLast) closeOnboardingTour();
        else {
          tourState.stepIdx = Math.min(TOUR_ZONES.length - 1, tourState.stepIdx + 1);
          renderTour();
        }
      });
    }
  }

  function openOnboardingTour(forceMode = null, forceStep = 0) {
    if (!tourOverlay) return;
    // Close obstructing drawers/modals/popovers so all 4 UI zones stay unobstructed
    closeMoreMenu();
    closeStudentModal();
    listSidebar.classList.add('hidden');
    if (state.selectedPaperId) {
      closeDrawer();
      renderGraph(false);
    }
    hideTooltip();

    try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch {}
    btnOnboardingTour?.classList.remove('tour-pulse');

    tourState.open = true;
    tourState.mode = forceMode || (window.innerWidth >= 1100 ? 'overview' : 'step');
    tourState.stepIdx = Math.max(0, Math.min(TOUR_ZONES.length - 1, forceStep));
    tourOverlay.classList.remove('hidden');
    renderTour();
  }

  function closeOnboardingTour() {
    if (!tourOverlay) return;
    tourState.open = false;
    tourOverlay.classList.add('hidden');
  }

  btnOnboardingTour?.addEventListener('click', () => openOnboardingTour());

  tourOverlay?.addEventListener('click', (ev) => {
    if (ev.target === tourOverlay || ev.target === tourMaskSvg || ev.target?.dataset?.tourBackdrop === '1') {
      closeOnboardingTour();
    }
  });

  window.addEventListener('keydown', (ev) => {
    // Spotlight shortcut: Cmd+K / Ctrl+K focuses search pill
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      closeMoreMenu();
      searchInput?.focus();
      searchInput?.select();
      return;
    }
    if (tourState.open) {
      if (ev.key === 'Escape') {
        closeOnboardingTour();
        return;
      }
      if (tourState.mode === 'step' || window.innerWidth < 1100) {
        if (ev.key === 'ArrowRight') {
          if (tourState.stepIdx >= TOUR_ZONES.length - 1) closeOnboardingTour();
          else { tourState.stepIdx++; renderTour(); }
          return;
        }
        if (ev.key === 'ArrowLeft') {
          tourState.stepIdx = Math.max(0, tourState.stepIdx - 1);
          renderTour();
          return;
        }
      }
      return;
    }
    if (ev.key === 'Escape') {
      if (moreMenuPopover && !moreMenuPopover.classList.contains('hidden')) {
        closeMoreMenu();
        return;
      }
      if (studentModal && !studentModal.classList.contains('hidden')) {
        closeStudentModal();
        return;
      }
      if (!listSidebar.classList.contains('hidden') && detailDrawer.classList.contains('hidden')) {
        listSidebar.classList.add('hidden');
        return;
      }
      state.selectedHubId = null;
      closeDrawer();
      renderGraph(false);
    }
  });

  let lastViewportW = window.innerWidth;
  let lastViewportH = window.innerHeight;
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    syncChromeInsets();
    updateEdgeToggleButton();
    updateExpandAllButton();
    updateTourButtonLabel();
    if (tourState.open) {
      renderTour();
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const widthChanged = Math.abs(w - lastViewportW) >= 24;
    const activeTag = document.activeElement?.tagName || '';
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
    // Ignore mobile soft-keyboard height-only resizes so search/modal typing never resets graph framing!
    if (!widthChanged && (w <= 900 || isTyping)) {
      return;
    }
    if (!widthChanged && Math.abs(h - lastViewportH) < 40) {
      return;
    }
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncChromeInsets();
      lastViewportW = window.innerWidth;
      lastViewportH = window.innerHeight;
      renderGraph(true);
      if (tourState.open) renderTour();
      if (state.selectedPaperId) {
        if (window.innerWidth <= 900 && !detailDrawer.classList.contains('sheet-full')) {
          focusSelectedNeighborhoodOnMobile(state.selectedPaperId);
        } else if (window.innerWidth > 900) {
          ensureSelectedVisibleOnDesktop(state.selectedPaperId);
        }
      }
    }, 120);
  });

  syncChromeInsets();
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
  const initFilter = initParams.get('filter');
  if (initFilter && ['all', 'thoughts', 'undergrad', 'wechat', 'cited50', 'cross'].includes(initFilter)) {
    state.filter = initFilter;
    document.querySelectorAll('.filter-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === initFilter);
    });
  }
  updateExpandAllButton();
  const initHub = initParams.get('hub');
  if (initHub) {
    state.selectedHubId = initHub;
  }
  const initPaper = initParams.get('paper');
  renderGraph(true);
  if (initPaper && papersById.has(initPaper)) {
    selectPaper(initPaper, { forceOpen: true });
  }
  if (initParams.get('menu') === '1') {
    openMoreMenu();
  }
  const initTour = initParams.get('tour');
  if (initTour) {
    const stepParam = Math.max(0, (parseInt(initParams.get('tour_step') || '1', 10) || 1) - 1);
    openOnboardingTour(initTour === 'step' ? 'step' : null, stepParam);
  }

  // Non-blocking resilient visit counter (Vercount primary + Busuanzi fallback; runs only on live http/https!)
  (function initVisitCounter() {
    const isLiveWeb = (window.location.protocol === 'https:' || window.location.protocol === 'http:') &&
      window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
    if (!isLiveWeb) return;

    const pill = document.getElementById('visitStatsPill');
    const pvEl = document.getElementById('busuanzi_value_site_pv');
    if (!pill || !pvEl) return;

    let revealed = false;
    const sources = [
      'https://cn.vercount.one/js',
      'https://events.vercount.one/js',
      'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js'
    ];
    let srcIdx = 0;

    const revealIfReady = () => {
      const txt = (pvEl.textContent || '').trim();
      if (/^\d+$/.test(txt) && Number(txt) > 0) {
        revealed = true;
        pill.classList.remove('hidden');
        return true;
      }
      return false;
    };

    const observer = new MutationObserver(() => {
      if (revealIfReady()) observer.disconnect();
    });
    observer.observe(pvEl, { childList: true, characterData: true, subtree: true });

    const tryNextSource = () => {
      if (revealed || srcIdx >= sources.length) return;
      const curIdx = srcIdx++;
      const s = document.createElement('script');
      s.src = sources[curIdx];
      s.async = true;
      s.onerror = () => tryNextSource();
      document.body.appendChild(s);
      setTimeout(() => {
        if (!revealIfReady() && srcIdx === curIdx + 1) tryNextSource();
      }, 3200);
    };

    if (document.readyState === 'complete') tryNextSource();
    else window.addEventListener('load', tryNextSource, { once: true });
  })();
})();
