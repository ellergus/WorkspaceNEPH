// WorkspaceNEPH — Aplicação Principal (NEPH · Educação Permanente e Humanização · Santa Casa)

window.App = (function () {
  const STORAGE_KEY = 'workspace_neph_v1';
  const LEGACY_STORAGE_KEY = 'workspace_amanda_neph_v1';
  const Ind = window.NEPHIndicators;
  const Rep = window.NEPHReports;
  const AI = window.NEPHAttendanceAI;

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const currentMonthKey = todayIso.slice(0, 7);

  let state = null;
  state = loadState();

  // UI Ephemeral State
  const ui = {
    view: 'painel',
    heroIdx: 0,
    chartMode: 'M', // 'S' (Semana) or 'M' (Mês)
    chartSelectedIdx: 5, // last bar by default
    chartWeekOffset: 0,
    progressFilter: 'Geral',
    scheduleWeekOffset: 0,
    scheduleSelectedIso: todayIso,
    // Trainings filters
    trSearch: '',
    trMonth: 'all',
    trStatus: 'all',
    trCategory: 'all',
    // Calendar state
    calYear: now.getFullYear(),
    calMonth: now.getMonth() + 1,
    calSelectedDay: now.getDate(),
    // Humanization subtab
    humTab: 'pih',
    // Indicators month
    indMonth: currentMonthKey,
    // Employees filter
    empSearch: '',
    empSector: 'all',
    empOnlyPendingInt: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.settings && Array.isArray(parsed.trainings)) {
          const validFreeModels = (AI?.FREE_GEMINI_MODELS || []).map(m => m.id);
          const defaultModel = AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite';
          if (parsed.settings.logoDataUrl === undefined) parsed.settings.logoDataUrl = '';
          if (parsed.settings.letterheadDataUrl === undefined) parsed.settings.letterheadDataUrl = '';
          if (!parsed.settings.letterheadLayout) parsed.settings.letterheadLayout = 'auto';
          if (parsed.settings.geminiApiKey === undefined) parsed.settings.geminiApiKey = '';
          if (!parsed.settings.geminiMode || !['api-free', 'web-free'].includes(parsed.settings.geminiMode)) {
            parsed.settings.geminiMode = 'api-free';
          }
          if (!parsed.settings.geminiModel || (validFreeModels.length && !validFreeModels.includes(parsed.settings.geminiModel))) {
            parsed.settings.geminiModel = defaultModel;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Falha ao ler estado salvo, recriando seed:', e);
    }
    const seed = window.createSeedState();
    saveState(seed);
    return seed;
  }

  function saveState(nextState) {
    if (nextState) state = nextState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      toast('Atenção: limite de armazenamento local atingido. Tente uma imagem menor ou exporte um backup JSON.');
      return false;
    }
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function toast(msg) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function toggleSidebar(open) {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('sidebarOverlay');
    if (!sb || !ov) return;
    sb.classList.toggle('open', open);
    ov.classList.toggle('open', open);
  }

  function navigate(view) {
    ui.view = view;
    toggleSidebar(false);
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    const titles = {
      painel: 'Painel NEPH',
      treinamentos: 'Educação Permanente · Treinamentos',
      calendario: 'Calendário da Saúde & Ações',
      humanizacao: 'Humanização · PIH, CIH, GTH & Alta Responsável',
      indicadores: 'Indicadores Automáticos',
      colaboradores: 'Colaboradores · Rastreio Individual',
      documentos: 'Documentos, Modelos & Plano de Ação',
      configuracoes: 'Configurações & Backup (LGPD)'
    };
    const titleEl = document.getElementById('topbarTitle');
    if (titleEl) titleEl.textContent = titles[view] || 'Painel';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function syncHeaderProfile() {
    const nameEl = document.getElementById('headerName');
    const avEl = document.getElementById('headerAvatar');
    const shortName = state.settings.coordinatorShort || state.settings.coordinatorName || 'Amanda Silva';
    if (nameEl) nameEl.textContent = shortName;
    if (avEl) {
      const parts = shortName.trim().split(/\s+/);
      avEl.textContent = ((parts[0]?.[0] || 'A') + (parts[parts.length - 1]?.[0] || 'S')).toUpperCase();
    }
    const alerts = Ind.getAlerts(state);
    const dot = document.getElementById('notifDot');
    if (dot) dot.classList.toggle('hidden', alerts.length === 0);
    const brandLogoEl = document.getElementById('sidebarBrandLogo');
    if (brandLogoEl) {
      brandLogoEl.src = state.settings.logoDataUrl || 'assets/logo-santa-casa.png';
      brandLogoEl.alt = state.settings.institutionShort || 'Santa Casa Fernandópolis';
    }
  }

  /* =========================================================================
     GLOBAL SEARCH & NOTIFICATIONS
     ========================================================================= */

  function handleGlobalSearch(query) {
    const box = document.getElementById('globalSearchResults');
    if (!box) return;
    const q = (query || '').trim().toLowerCase();
    if (q.length < 2) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }

    const matches = [];
    (state.trainings || []).forEach(t => {
      if ((t.title + ' ' + t.facilitator + ' ' + t.sector).toLowerCase().includes(q)) {
        matches.push({
          type: 'Treinamento',
          title: t.title,
          sub: `${Ind.formatDateBR(t.date)} · ${t.sector}`,
          action: () => { ui.trSearch = t.title; navigate('treinamentos'); }
        });
      }
    });
    (state.employees || []).forEach(e => {
      if ((e.name + ' ' + e.sector + ' ' + e.role).toLowerCase().includes(q)) {
        matches.push({
          type: 'Colaborador',
          title: e.name,
          sub: `${e.role} · ${e.sector}`,
          action: () => { navigate('colaboradores'); openEmployeeDossierModal(e.id); }
        });
      }
    });
    (window.HEALTH_CALENDAR_DATES || []).forEach(hc => {
      if ((hc.title + ' ' + hc.desc).toLowerCase().includes(q)) {
        matches.push({
          type: 'Calendário Saúde',
          title: hc.title,
          sub: `${pad(hc.day)}/${pad(hc.month)} · ${hc.pillar}`,
          action: () => { ui.calMonth = hc.month; ui.calSelectedDay = hc.day; navigate('calendario'); }
        });
      }
    });
    (state.pihActions || []).forEach(p => {
      if ((p.action + ' ' + p.projectGroup).toLowerCase().includes(q)) {
        matches.push({
          type: 'Humanização',
          title: p.action,
          sub: `${p.projectGroup} · ${p.status}`,
          action: () => { ui.humTab = 'pih'; navigate('humanizacao'); }
        });
      }
    });

    window.__searchMatches = matches.slice(0, 8);
    if (!window.__searchMatches.length) {
      box.innerHTML = '<div style="padding:12px;font-size:12.5px;color:var(--text-muted);text-align:center;">Nenhum resultado encontrado.</div>';
    } else {
      box.innerHTML = window.__searchMatches.map((m, i) => `
        <button class="search-result-item" onclick="App.selectSearchResult(${i})">
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--text-primary);">${esc(m.title)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${esc(m.sub)}</div>
          </div>
          <span class="badge badge-blue">${esc(m.type)}</span>
        </button>`).join('');
    }
    box.classList.remove('hidden');
  }

  function selectSearchResult(idx) {
    const item = window.__searchMatches?.[idx];
    const box = document.getElementById('globalSearchResults');
    const inp = document.getElementById('globalSearchInput');
    if (box) box.classList.add('hidden');
    if (inp) inp.value = '';
    if (item && item.action) item.action();
  }

  function toggleNotifications() {
    const pop = document.getElementById('notifPopover');
    if (!pop) return;
    const isHidden = pop.classList.contains('hidden');
    if (!isHidden) {
      pop.classList.add('hidden');
      return;
    }
    const alerts = Ind.getAlerts(state);
    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:14px;">Lembretes &amp; Alertas (${alerts.length})</strong>
        <button class="btn btn-sm btn-outline" onclick="App.toggleNotifications()">Fechar</button>
      </div>
      ${alerts.length ? alerts.map(a => `
        <div class="notif-item" onclick="App.toggleNotifications(); App.navigate('${a.targetTab}')">
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;">
            <span class="badge ${a.type === 'danger' ? 'badge-rose' : a.type === 'warning' ? 'badge-amber' : a.type === 'campaign' ? 'badge-purple' : 'badge-blue'}">${esc(a.category)}</span>
          </div>
          <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);">${esc(a.title)}</div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${esc(a.detail)}</div>
        </div>
      `).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:12.5px;">Tudo em dia! Nenhuma pendência no momento.</div>'}`;
    pop.classList.remove('hidden');
  }

  /* =========================================================================
     SVG SEGMENTED TICK-RING GAUGE (EXACT DRIBBBLE VISUAL SIGNATURE)
     ========================================================================= */

  function renderSegmentedGaugeSVG(percent, colorHex) {
    const totalTicks = 34;
    const pct = Math.max(0, Math.min(100, Math.round(percent)));
    const activeTicks = Math.round((pct / 100) * totalTicks);
    const cx = 48, cy = 48, r1 = 33, r2 = 43;
    let lines = '';
    for (let i = 0; i < totalTicks; i++) {
      const angle = ((i / totalTicks) * 360 - 90) * (Math.PI / 180);
      const x1 = (cx + r1 * Math.cos(angle)).toFixed(2);
      const y1 = (cy + r1 * Math.sin(angle)).toFixed(2);
      const x2 = (cx + r2 * Math.cos(angle)).toFixed(2);
      const y2 = (cy + r2 * Math.sin(angle)).toFixed(2);
      const isFilled = i < activeTicks;
      const stroke = isFilled ? colorHex : '#E3EAF4';
      const opacity = isFilled ? (0.45 + 0.55 * (i / Math.max(1, activeTicks))).toFixed(2) : '1';
      lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    return `
      <div class="gauge-svg-wrap">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-label="${pct}%">${lines}</svg>
        <span class="gauge-pct">${pct}%</span>
      </div>`;
  }

  /* =========================================================================
     VIEW 1: PAINEL (FAITHFUL DRIBBBLE "SMART" BENTO DASHBOARD)
     ========================================================================= */

  function getHeroSlides() {
    const curMonth = now.getMonth() + 1;
    const theme = window.HEALTH_MONTH_THEMES.find(m => m.month === curMonth) || window.HEALTH_MONTH_THEMES[0];
    const upcomingDates = window.HEALTH_CALENDAR_DATES.filter(d => d.month === curMonth || d.month === ((curMonth % 12) + 1)).slice(0, 3);
    const slides = [];

    upcomingDates.forEach(hc => {
      slides.push({
        pill: `Calendário da Saúde · ${hc.pillar}`,
        html: `Olá, Amanda! <strong>${esc(hc.title)}</strong> (${pad(hc.day)}/${pad(hc.month)}) está chegando — que tal programar uma ação no NEPH?`,
        ctaLabel: 'Planejar esta ação →',
        dayNum: pad(hc.day),
        monShort: window.HEALTH_MONTH_THEMES[hc.month - 1].short,
        dotColor: hc.color,
        onClick: `App.openTrainingFromCampaign('${hc.id}')`
      });
    });

    const alerts = Ind.getAlerts(state);
    if (alerts.length) {
      slides.push({
        pill: `Rotina NEPH · ${alerts[0].category}`,
        html: `Olá, Amanda! Você tem <strong>${alerts.length} lembrete(s) ativo(s)</strong>, incluindo <strong>${esc(alerts[0].title)}</strong>.`,
        ctaLabel: 'Ver pendências →',
        dayNum: String(alerts.length).padStart(2, '0'),
        monShort: 'ALERTAS',
        dotColor: '#F59E0B',
        onClick: `App.navigate('${alerts[0].targetTab}')`
      });
    }

    if (!slides.length) {
      slides.push({
        pill: theme.campaign,
        html: `Olá, Amanda! Neste mês de <strong>${esc(theme.campaign)}</strong>, organize ações voltadas a ${esc(theme.focus)}.`,
        ctaLabel: 'Abrir Calendário da Saúde →',
        dayNum: pad(now.getDate()),
        monShort: theme.short,
        dotColor: theme.color,
        onClick: `App.navigate('calendario')`
      });
    }
    return slides;
  }

  function renderPainelView() {
    const summary = Ind.computeMonthSummary(state, currentMonthKey);
    const slides = getHeroSlides();
    const slideIdx = ((ui.heroIdx % slides.length) + slides.length) % slides.length;
    const slide = slides[slideIdx];

    // KPI values
    const hoursGoal = summary.params.targetHours || state.settings.monthlyHoursGoal || 550;
    const actionsGoal = summary.params.targetActions || 12;

    // Gauge 1 (Purple): Satisfação / Reação ou Adesão
    const satisfactionPct = summary.avgReaction > 0 ? Math.round((summary.avgReaction / 5) * 100) : 94;
    // Gauge 2 (Blue): Metas concluídas no mês
    const completionPct = summary.totalPlannedCount > 0 ? summary.completionRate : 100;

    // Bar Chart Data (M = últimos 6 meses + 1 futuro hachurado | S = semana Seg..Dom)
    let chartBars = [];
    let chartPeriodText = '';
    if (ui.chartMode === 'M') {
      const series = Ind.getLastNMonthsSeries(state, 6);
      const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const nextShort = window.HEALTH_MONTH_THEMES[nextMonthDate.getMonth()].short;
      chartBars = [
        ...series.map(s => ({
          label: s.label.split('/')[0],
          value: s.manHours,
          tooltip: `${Ind.formatNumberBR(s.manHours, 1)} h`,
          sub: `Taxa ${Ind.formatNumberBR(s.taxa, 2)}`,
          isEmpty: s.isEmpty
        })),
        { label: nextShort, value: 0, tooltip: 'Próximo mês', sub: 'Planejar', isEmpty: true }
      ];
      chartPeriodText = `${series[0].label} — ${series[series.length - 1].label}`;
      if (ui.chartSelectedIdx >= chartBars.length || chartBars[ui.chartSelectedIdx]?.isEmpty) {
        ui.chartSelectedIdx = 5;
      }
    } else {
      const ref = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ui.chartWeekOffset * 7);
      const week = Ind.getWeekSeries(state, ref);
      chartBars = week.days.map(d => ({
        label: d.label,
        value: d.manHours,
        tooltip: `${Ind.formatNumberBR(d.manHours, 1)} h`,
        sub: `${d.trainings.length} ação(ões)`,
        isEmpty: d.isEmpty
      }));
      const firstD = week.days[0];
      const lastD = week.days[6];
      chartPeriodText = `${pad(firstD.dayNum)} ${window.HEALTH_MONTH_THEMES[firstD.dateObj.getMonth()].short} – ${pad(lastD.dayNum)} ${window.HEALTH_MONTH_THEMES[lastD.dateObj.getMonth()].short} ${lastD.dateObj.getFullYear()}`;
      if (ui.chartSelectedIdx >= chartBars.length) ui.chartSelectedIdx = 0;
    }

    const maxBarVal = Math.max(10, ...chartBars.map(b => b.value));

    // Bottom Milestone Progress
    let progressPct = 0;
    let progressNote = '';
    if (ui.progressFilter === 'Geral') {
      const avgPlan = (state.actionPlan || []).length
        ? Math.round(state.actionPlan.reduce((a, p) => a + (Number(p.progress) || 0), 0) / state.actionPlan.length)
        : 0;
      progressPct = avgPlan;
      progressNote = 'Plano Anual NEPH';
    } else if (ui.progressFilter === 'Educação Permanente') {
      const allRealizedHours = (state.trainings || []).filter(t => t.status === 'Realizado').reduce((a, t) => a + Ind.getTrainingManHours(t), 0);
      progressPct = Math.min(100, Math.round((allRealizedHours / Math.max(1, state.settings.annualHoursGoal || 6000)) * 100));
      progressNote = `${Math.round(allRealizedHours)}h / ${state.settings.annualHoursGoal}h`;
    } else if (ui.progressFilter === 'Humanização') {
      const totalPih = (state.pihActions || []).length;
      const doneOrPerm = (state.pihActions || []).filter(p => p.status === 'Concluída' || p.status === 'Permanente').length;
      progressPct = totalPih ? Math.round((doneOrPerm / totalPih) * 100) : 0;
      progressNote = `${doneOrPerm}/${totalPih} ações PIH`;
    } else {
      const doneTopics = new Set((state.trainings || []).filter(t => t.status === 'Realizado' && t.mandatoryId).map(t => t.mandatoryId));
      progressPct = Math.round((doneTopics.size / window.MANDATORY_TOPICS.length) * 100);
      progressNote = `${doneTopics.size}/${window.MANDATORY_TOPICS.length} temas obrigatórios`;
    }

    // Right Schedule Week Strip
    const schedRef = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ui.scheduleWeekOffset * 7);
    const schedWeek = Ind.getWeekSeries(state, schedRef);
    const schedPeriodLabel = `${pad(schedWeek.days[0].dayNum)} ${window.HEALTH_MONTH_THEMES[schedWeek.days[0].dateObj.getMonth()].short} – ${pad(schedWeek.days[6].dayNum)} ${window.HEALTH_MONTH_THEMES[schedWeek.days[6].dateObj.getMonth()].short} ${schedWeek.days[6].dateObj.getFullYear()}`;

    // Events for selected day in Schedule
    const selIso = ui.scheduleSelectedIso;
    const [sy, sm, sd] = selIso.split('-').map(Number);
    const selMonthName = window.HEALTH_MONTH_THEMES[(sm || 1) - 1].name;
    const dayTrainings = (state.trainings || []).filter(t => t.date === selIso);
    const dayMeetings = (state.meetings || []).filter(m => m.date === selIso);
    const dayCampaigns = (window.HEALTH_CALENDAR_DATES || []).filter(hc => hc.month === sm && hc.day === sd);

    const agendaItems = [
      ...dayTrainings.map(t => ({
        time: t.time || '09:00',
        tag: t.category === 'Bebê a Bordo' ? 'Bebê a Bordo' : t.category === 'Orientação Acompanhantes' ? 'Acompanhantes' : 'Treinamento',
        tagClass: t.category === 'Bebê a Bordo' ? 'rose' : t.category === 'Orientação Acompanhantes' ? 'green' : 'blue',
        title: t.title,
        meta: `${t.location} · ${Ind.getParticipantsCount(t)} part. · ${t.status}`,
        onClick: `App.openTrainingModal('${t.id}')`
      })),
      ...dayMeetings.map(m => ({
        time: m.time || '14:00',
        tag: m.group,
        tagClass: 'purple',
        title: m.topic,
        meta: `${m.participantsCount || 0} integrantes · ${m.status}`,
        onClick: `App.openMeetingModal('${m.id}')`
      })),
      ...dayCampaigns.map(hc => ({
        time: 'Dia todo',
        tag: 'Calendário Saúde',
        tagClass: 'amber',
        title: hc.title,
        meta: `${hc.pillar} · Clique para criar ação`,
        onClick: `App.openTrainingFromCampaign('${hc.id}')`
      }))
    ].sort((a, b) => a.time.localeCompare(b.time));

    return `
      <div class="bento-dashboard">
        <!-- Left & Center Bento Main -->
        <div class="bento-main">
          <!-- Top Row: Dark Hero Spotlight + 2 KPI Cards -->
          <div class="bento-top-row">
            <section class="hero-banner">
              <span class="hero-pill">${esc(slide.pill)}</span>
              <div class="hero-visual-badge" aria-hidden="true">
                <span class="hv-dot" style="background:${slide.dotColor};"></span>
                <span class="hv-day">${esc(slide.dayNum)}</span>
                <span class="hv-mon">${esc(slide.monShort)}</span>
              </div>
              <div class="hero-body">
                <div>
                  <div class="hero-text">${slide.html}</div>
                  <button class="hero-cta" onclick="${slide.onClick}">${esc(slide.ctaLabel)}</button>
                </div>
              </div>
              <div class="hero-nav-notch">
                <button class="notch-circle-btn" onclick="App.shiftHero(-1)" aria-label="Anterior">‹</button>
                <button class="notch-circle-btn" onclick="App.shiftHero(1)" aria-label="Próximo">›</button>
              </div>
            </section>

            <section class="card kpi-card" onclick="App.navigate('indicadores')" style="cursor:pointer;" title="Abrir Indicadores Automáticos">
              <div class="kpi-label">Horas de treino, h</div>
              <div class="kpi-value-row">
                <span class="kpi-big">${Math.round(summary.totalManHours)}</span>
                <span class="kpi-denom">/ ${hoursGoal}</span>
              </div>
              <div class="kpi-sub">Taxa: ${Ind.formatNumberBR(summary.taxaHoraTreinamento, 2)} · Índice: ${Ind.formatNumberBR(summary.indiceHoraTreinamento, 2)}</div>
            </section>

            <section class="card kpi-card" onclick="App.navigate('treinamentos')" style="cursor:pointer;" title="Abrir Treinamentos">
              <div class="kpi-label">Ações do mês</div>
              <div class="kpi-value-row">
                <span class="kpi-big">${summary.totalCapacitations}</span>
                <span class="kpi-denom">/ ${Math.max(actionsGoal, summary.totalPlannedCount)}</span>
              </div>
              <div class="kpi-sub">${summary.totalParticipants} participações no mês</div>
            </section>
          </div>

          <!-- Middle Row: 2 Segmented Gauges + Interactive Rounded Bar Chart -->
          <div class="bento-mid-row">
            <div class="gauges-stack">
              <div class="card gauge-card">
                ${renderSegmentedGaugeSVG(satisfactionPct, '#9333EA')}
                <div class="gauge-label">Satisfação / Reação</div>
              </div>
              <div class="card gauge-card">
                ${renderSegmentedGaugeSVG(completionPct, '#1F87FF')}
                <div class="gauge-label">Ações concluídas</div>
              </div>
            </div>

            <section class="card chart-card">
              <div class="card-header-row">
                <h2 class="card-title">Horas de treinamento</h2>
                <button class="btn btn-sm btn-outline" onclick="App.navigate('indicadores')">Ver indicadores ↗</button>
              </div>
              <div class="chart-controls-row">
                <div class="period-nav">
                  ${ui.chartMode === 'S' ? `<button class="period-arrow" onclick="App.shiftChartWeek(-1)" aria-label="Semana anterior">‹</button>` : ''}
                  <span>${esc(chartPeriodText)}</span>
                  ${ui.chartMode === 'S' ? `<button class="period-arrow" onclick="App.shiftChartWeek(1)" aria-label="Próxima semana">›</button>` : ''}
                </div>
                <div class="wm-toggle" role="group" aria-label="Alternar Semana ou Mês">
                  <button class="wm-btn ${ui.chartMode === 'S' ? 'active' : ''}" onclick="App.setChartMode('S')">S</button>
                  <button class="wm-btn ${ui.chartMode === 'M' ? 'active' : ''}" onclick="App.setChartMode('M')">M</button>
                </div>
              </div>

              <div class="bar-chart-area">
                ${chartBars.map((b, i) => {
                  const isActive = i === ui.chartSelectedIdx && !b.isEmpty;
                  const hPct = b.isEmpty ? 0 : Math.max(16, Math.round((b.value / maxBarVal) * 124));
                  return `
                    <div class="bar-col ${isActive ? 'active' : ''}" onclick="App.selectChartBar(${i})" title="${esc(b.tooltip)} · ${esc(b.sub)}">
                      ${isActive ? `<span class="bar-pill-tooltip">${esc(b.tooltip)}</span>` : ''}
                      <div class="bar-rect ${b.isEmpty ? 'empty' : ''} ${isActive ? 'active' : ''}" style="${b.isEmpty ? '' : `height:${hPct}px;`}"></div>
                      <span class="bar-label">${esc(b.label)}</span>
                    </div>`;
                }).join('')}
              </div>
            </section>
          </div>

          <!-- Bottom Row: Milestone Progress Bar ("Study progress" equivalent) -->
          <section class="card progress-card">
            <div class="card-header-row">
              <h2 class="card-title">Progresso do Plano NEPH</h2>
              <select class="progress-select" onchange="App.setProgressFilter(this.value)" aria-label="Filtrar progresso">
                ${['Geral', 'Educação Permanente', 'Humanização', 'Obrigatórios'].map(opt =>
                  `<option value="${opt}" ${ui.progressFilter === opt ? 'selected' : ''}>${opt}</option>`
                ).join('')}
              </select>
            </div>
            <div class="milestone-track">
              <div class="milestone-fill" style="width:${Math.max(18, progressPct)}%;">
                <span class="milestone-fill-note">${esc(progressNote)}</span>
                <span>${progressPct}%</span>
              </div>
              <div class="milestone-markers">
                <span class="milestone-tick">Meta Anual</span>
              </div>
            </div>
          </section>
        </div>

        <!-- Right Column: Schedule Stack (Exact Dribbble Schedule Widget) -->
        <aside class="schedule-column">
          <div class="card schedule-top-card">
            <div class="card-header-row">
              <h2 class="card-title">Agenda</h2>
              <div class="wm-toggle">
                <button class="wm-btn active" onclick="App.navigate('painel')">S</button>
                <button class="wm-btn" onclick="App.navigate('calendario')" title="Ver Calendário Mensal da Saúde">M</button>
              </div>
            </div>
            <div class="chart-controls-row" style="margin-top:8px;">
              <div class="period-nav" style="font-size:12px;">
                <button class="period-arrow" onclick="App.shiftScheduleWeek(-1)" aria-label="Semana anterior">‹</button>
                <span>${esc(schedPeriodLabel)}</span>
                <button class="period-arrow" onclick="App.shiftScheduleWeek(1)" aria-label="Próxima semana">›</button>
              </div>
            </div>

            <div class="week-strip">
              ${schedWeek.days.map(d => {
                const isSel = d.iso === selIso;
                const dMon = d.dateObj.getMonth() + 1;
                const hasHealth = window.HEALTH_CALENDAR_DATES.some(hc => hc.month === dMon && hc.day === d.dayNum);
                const dots = [];
                if (d.trainings.length) dots.push('#1F87FF');
                if (d.meetings.length) dots.push('#9333EA');
                if (hasHealth) dots.push('#F59E0B');
                return `
                  <button class="day-pill ${isSel ? 'active' : ''}" onclick="App.selectScheduleDay('${d.iso}')">
                    <span class="dp-dow">${d.label[0]}</span>
                    <span class="dp-num">${d.dayNum}</span>
                    <span class="dp-dots">
                      ${dots.map(c => `<span class="dp-dot" style="background:${c};"></span>`).join('')}
                    </span>
                  </button>`;
              }).join('')}
            </div>
          </div>

          <div class="schedule-connector" aria-hidden="true">⌄</div>

          <div class="card schedule-bottom-card">
            <div class="schedule-date-header">
              <div class="schedule-date-title">${sd} ${selMonthName}, ${sy}</div>
              <button class="plus-circle-btn" onclick="App.openTrainingModal(null, '${selIso}')" title="Agendar nova ação neste dia">+</button>
            </div>

            <div class="agenda-list">
              ${agendaItems.length ? agendaItems.map(item => `
                <div class="agenda-item" onclick="${item.onClick}">
                  <span class="agenda-time">${esc(item.time)}</span>
                  <div class="agenda-info">
                    <span class="agenda-tag ${item.tagClass}">${esc(item.tag)}</span>
                    <div class="agenda-title">${esc(item.title)}</div>
                    <div class="agenda-meta">${esc(item.meta)}</div>
                  </div>
                </div>
              `).join('') : `
                <div class="empty-state" style="padding:26px 10px;">
                  <strong>Sem ações neste dia</strong>
                  <span style="font-size:12px;">Clique no botão <b>+</b> acima para agendar um treinamento, reunião ou campanha.</span>
                </div>`}
            </div>
          </div>
        </aside>
      </div>`;
  }

  /* =========================================================================
     VIEW 2: TREINAMENTOS (EDUCAÇÃO PERMANENTE)
     ========================================================================= */

  function renderTreinamentosView() {
    const monthsSet = new Set((state.trainings || []).map(t => Ind.getMonthKey(t.date)).filter(Boolean));
    monthsSet.add(currentMonthKey);
    const months = Array.from(monthsSet).sort().reverse();

    const filtered = (state.trainings || [])
      .filter(t => {
        if (ui.trMonth !== 'all' && Ind.getMonthKey(t.date) !== ui.trMonth) return false;
        if (ui.trStatus !== 'all' && t.status !== ui.trStatus) return false;
        if (ui.trCategory !== 'all' && t.category !== ui.trCategory) return false;
        if (ui.trSearch) {
          const hay = `${t.title} ${t.facilitator} ${t.sector} ${t.targetAudience} ${t.location}`.toLowerCase();
          if (!hay.includes(ui.trSearch.toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const totalRealized = filtered.filter(t => t.status === 'Realizado').length;
    const totalPlanned = filtered.filter(t => t.status !== 'Realizado').length;
    const totalHours = filtered.reduce((acc, t) => acc + Ind.getTrainingManHours(t), 0);
    const pendingEfficacy = (state.trainings || []).filter(t => t.status === 'Realizado' && t.efficacyDueDate && !t.efficacyDone).length;

    // Mandatory compliance cards (responsive layout — zero button overflow)
    const mandatoryHTML = window.MANDATORY_TOPICS.map(mt => {
      const latest = (state.trainings || [])
        .filter(t => t.mandatoryId === mt.id && t.status === 'Realizado')
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      const badge = latest
        ? `<span class="badge badge-green">✓ ${Ind.formatDateBR(latest.date)}</span>`
        : `<span class="badge badge-amber">Agendar renovação</span>`;
      return `
        <div class="mandatory-card">
          <div>
            <div class="mandatory-card-title">${esc(mt.name)}</div>
            <div class="mandatory-card-meta">${esc(mt.responsible)} · ${esc(mt.norm)}</div>
          </div>
          <div class="mandatory-card-footer">
            ${badge}
            <button class="btn btn-sm btn-outline" onclick="App.openTrainingModal(null, '${todayIso}', '${mt.id}')">+ Agendar</button>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Treinamentos &amp; Educação Permanente</h1>
          <p>Gerencie capacitações, importe listas de presença em PDF com IA (Gemini), acompanhe renovações obrigatórias, eficácia (30 dias) e certificados.</p>
        </div>
        <div class="btn-row">
          <button class="btn btn-dark" onclick="App.openPdfImportModal(null)">✨ Ler Lista PDF (IA)</button>
          <button class="btn btn-outline" onclick="App.printBlankAttendance()">Lista em Branco (PDF)</button>
          <button class="btn btn-primary" onclick="App.openTrainingModal()">+ Novo Treinamento</button>
        </div>
      </div>

      <div class="stat-grid-4">
        <div class="mini-stat-card">
          <div class="mini-stat-label">Capacitações Realizadas</div>
          <div class="mini-stat-value">${totalRealized}</div>
          <div class="mini-stat-hint">No filtro atual</div>
        </div>
        <div class="mini-stat-card">
          <div class="mini-stat-label">Planejadas / Pendentes</div>
          <div class="mini-stat-value">${totalPlanned}</div>
          <div class="mini-stat-hint">Aguardando execução</div>
        </div>
        <div class="mini-stat-card">
          <div class="mini-stat-label">Total Horas-Homem</div>
          <div class="mini-stat-value">${Ind.formatNumberBR(totalHours, 1)} h</div>
          <div class="mini-stat-hint">∑ ouvintes × carga horária</div>
        </div>
        <div class="mini-stat-card">
          <div class="mini-stat-label">Eficácia Pendente (30d)</div>
          <div class="mini-stat-value" style="color:${pendingEfficacy ? 'var(--brand-amber)' : 'var(--brand-green)'};">${pendingEfficacy}</div>
          <div class="mini-stat-hint">Avaliações pós-treinamento</div>
        </div>
      </div>

      <!-- Mandatory Renewals Card -->
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header-row" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Treinamentos Obrigatórios &amp; Renovações Hospitalares</h2>
            <p style="font-size:12px;color:var(--text-secondary);">Higienização das Mãos, 6 Metas de Segurança, IRAS, NR-32, PGRSS, NR-1 e Integração.</p>
          </div>
        </div>
        <div class="mandatory-grid">
          ${mandatoryHTML}
        </div>
      </section>

      <!-- Main Trainings Table -->
      <section class="card">
        <div class="filter-bar">
          <input type="search" class="input-control" style="flex:1;min-width:210px;" placeholder="Filtrar por tema, facilitador ou setor..." value="${esc(ui.trSearch)}" oninput="App.setTrFilter('trSearch', this.value)" />
          <select class="select-control" onchange="App.setTrFilter('trMonth', this.value)">
            <option value="all" ${ui.trMonth === 'all' ? 'selected' : ''}>Todos os meses</option>
            ${months.map(mk => `<option value="${mk}" ${ui.trMonth === mk ? 'selected' : ''}>${Ind.getMonthLabel(mk)}</option>`).join('')}
          </select>
          <select class="select-control" onchange="App.setTrFilter('trCategory', this.value)">
            <option value="all" ${ui.trCategory === 'all' ? 'selected' : ''}>Todas as categorias</option>
            ${['Treinamento', 'Orientação Acompanhantes', 'Bebê a Bordo', 'Aniversariantes do Mês'].map(c =>
              `<option value="${c}" ${ui.trCategory === c ? 'selected' : ''}>${c}</option>`
            ).join('')}
          </select>
          <select class="select-control" onchange="App.setTrFilter('trStatus', this.value)">
            <option value="all" ${ui.trStatus === 'all' ? 'selected' : ''}>Todos os status</option>
            <option value="Realizado" ${ui.trStatus === 'Realizado' ? 'selected' : ''}>Realizado</option>
            <option value="Planejado" ${ui.trStatus === 'Planejado' ? 'selected' : ''}>Planejado</option>
            <option value="Pendente" ${ui.trStatus === 'Pendente' ? 'selected' : ''}>Pendente</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tema / Facilitador</th>
                <th>Categoria</th>
                <th>Participantes</th>
                <th>CH / Total h</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(t => {
                const part = Ind.getParticipantsCount(t);
                const manH = Ind.getTrainingManHours(t);
                const stBadge = t.status === 'Realizado' ? 'badge-green' : t.status === 'Pendente' ? 'badge-rose' : 'badge-amber';
                return `
                  <tr>
                    <td style="white-space:nowrap;">
                      <strong>${Ind.formatDateBR(t.date)}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${esc(t.time || '—')}</div>
                    </td>
                    <td>
                      <div style="font-weight:700;color:var(--text-primary);">${esc(t.title)}</div>
                      <div style="font-size:11.5px;color:var(--text-secondary);">${esc(t.facilitator)} · ${esc(t.location)}</div>
                    </td>
                    <td><span class="badge badge-gray">${esc(t.category)}</span></td>
                    <td>
                      <strong>${part}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${(t.attendeeIds || []).length} nominais</div>
                      ${t.pdfSourceFile ? `<div style="font-size:10.5px;color:var(--brand-green);font-weight:600;margin-top:2px;">✓ PDF revisado</div>` : ''}
                    </td>
                    <td style="white-space:nowrap;">
                      ${Ind.formatNumberBR(t.durationHours, 2)} h
                      <div style="font-size:11px;color:var(--brand-blue);font-weight:700;">${Ind.formatNumberBR(manH, 1)} h/h</div>
                    </td>
                    <td>
                      <span class="badge ${stBadge}">${esc(t.status)}</span>
                      ${t.status === 'Realizado' && t.efficacyDueDate ? `
                        <div style="font-size:10.5px;margin-top:3px;color:${t.efficacyDone ? 'var(--brand-green)' : 'var(--brand-amber)'};">
                          ${t.efficacyDone ? '✓ Eficácia avaliada' : '⏱ Eficácia 30d'}
                        </div>` : ''}
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button class="btn btn-sm btn-primary" onclick="App.openPdfImportModal('${t.id}')" title="Ler Lista de Presença em PDF com IA Gemini">✨ PDF IA</button>
                        <button class="btn btn-sm btn-outline" onclick="App.openAttendanceModal('${t.id}')" title="Lista de Presença Digital">Presença</button>
                        <button class="btn btn-sm btn-outline" onclick="App.printTrainingAttendance('${t.id}')" title="Imprimir Lista Oficial CFA 014">Imprimir</button>
                        <button class="btn btn-sm btn-outline" onclick="App.openCertificateModal('${t.id}')" title="Emitir Certificado">Cert.</button>
                        <button class="btn btn-sm btn-outline" onclick="App.openTrainingModal('${t.id}')">Editar</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('') : `<tr><td colspan="7"><div class="empty-state"><strong>Nenhum treinamento encontrado</strong>Ajuste os filtros ou cadastre um novo treinamento.</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  /* =========================================================================
     VIEW 3: CALENDÁRIO DA SAÚDE & AÇÕES
     ========================================================================= */

  function renderCalendarioView() {
    const m = ui.calMonth;
    const y = ui.calYear;
    const theme = window.HEALTH_MONTH_THEMES.find(x => x.month === m) || window.HEALTH_MONTH_THEMES[0];
    const monthDates = window.HEALTH_CALENDAR_DATES.filter(d => d.month === m);
    const monthKey = `${y}-${pad(m)}`;
    const monthTrainings = (state.trainings || []).filter(t => Ind.getMonthKey(t.date) === monthKey);
    const monthMeetings = (state.meetings || []).filter(mt => Ind.getMonthKey(mt.date) === monthKey);

    // Calendar grid math
    const firstDay = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startOffset = firstDay.getDay(); // 0=Dom..6=Sab
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push({ empty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${pad(m)}-${pad(d)}`;
      const hcs = monthDates.filter(x => x.day === d);
      const trs = monthTrainings.filter(x => x.date === iso);
      const mts = monthMeetings.filter(x => x.date === iso);
      cells.push({ day: d, iso, hcs, trs, mts, isToday: iso === todayIso });
    }

    const selIso = `${y}-${pad(m)}-${pad(Math.min(ui.calSelectedDay, daysInMonth))}`;
    const selCell = cells.find(c => !c.empty && c.day === Math.min(ui.calSelectedDay, daysInMonth));

    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Calendário da Saúde &amp; Organização de Ações</h1>
          <p>Baseado no Calendário Oficial do Ministério da Saúde — converta qualquer campanha em ação ou treinamento em 1 clique.</p>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline" onclick="App.shiftCalYear(-1)">‹ ${y - 1}</button>
          <span class="badge badge-blue" style="padding:8px 14px;font-size:13px;">${y}</span>
          <button class="btn btn-outline" onclick="App.shiftCalYear(1)">${y + 1} ›</button>
          <button class="btn btn-primary" onclick="App.openTrainingModal(null, '${selIso}')">+ Nova Ação</button>
        </div>
      </div>

      <!-- 12-Month Color Ribbon -->
      <div class="month-pills-ribbon">
        ${window.HEALTH_MONTH_THEMES.map(mt => `
          <button class="month-ribbon-btn ${mt.month === m ? 'active' : ''}" onclick="App.selectCalMonth(${mt.month})">
            <span class="m-dot" style="background:${mt.color};"></span>
            <span>${mt.name}</span>
          </button>`).join('')}
      </div>

      <!-- Active Month Health Campaign Spotlight -->
      <section class="health-month-banner" style="background:${theme.accentBg};">
        <div style="flex:1;min-width:240px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="width:12px;height:12px;border-radius:50%;background:${theme.color};display:inline-block;"></span>
            <strong style="font-size:16px;color:${theme.badgeText};">${esc(theme.campaign)}</strong>
          </div>
          <p style="font-size:13px;color:var(--text-primary);margin-bottom:8px;">${esc(theme.focus)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${theme.suggestedActions.map((act, idx) => `
              <button class="btn btn-sm btn-outline" style="background:#fff;" onclick="App.openTrainingFromSuggestion(${m}, ${idx})">
                + Planejar: ${esc(act.length > 46 ? act.slice(0, 46) + '…' : act)}
              </button>`).join('')}
          </div>
        </div>
      </section>

      <div class="calendar-grid-wrap">
        <!-- Monthly Calendar Grid -->
        <section class="card">
          <div class="card-header-row" style="margin-bottom:14px;">
            <h2 class="card-title">${theme.name} de ${y}</h2>
            <div style="display:flex;gap:10px;font-size:11.5px;color:var(--text-secondary);">
              <span><b style="color:#F59E0B;">●</b> Saúde</span>
              <span><b style="color:#1F87FF;">●</b> Treinamento</span>
              <span><b style="color:#9333EA;">●</b> CIH/GTH</span>
            </div>
          </div>
          <div class="month-calendar-grid">
            ${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => `<div class="cal-dow-head">${d}</div>`).join('')}
            ${cells.map(c => {
              if (c.empty) return '<div class="cal-cell empty"></div>';
              const isSel = c.day === Math.min(ui.calSelectedDay, daysInMonth);
              return `
                <div class="cal-cell ${c.isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" onclick="App.selectCalDay(${c.day})">
                  <span class="cal-day-num">${c.day}</span>
                  ${c.hcs.slice(0, 1).map(h => `<span class="cal-event-chip" style="background:${theme.accentBg};color:${theme.badgeText};border:1px solid ${h.color}33;">${esc(h.title)}</span>`).join('')}
                  ${c.trs.slice(0, 2).map(t => `<span class="cal-event-chip" style="background:#EFF6FF;color:#1D4ED8;">${esc(t.title)}</span>`).join('')}
                  ${c.mts.slice(0, 1).map(mt => `<span class="cal-event-chip" style="background:#FAF5FF;color:#7E22CE;">${esc(mt.group)}</span>`).join('')}
                </div>`;
            }).join('')}
          </div>
        </section>

        <!-- Right Panel: Selected Day + Health Dates of Month -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <section class="card">
            <div class="card-header-row" style="margin-bottom:12px;">
              <h3 class="card-title" style="font-size:15.5px;">Dia ${pad(Math.min(ui.calSelectedDay, daysInMonth))} de ${theme.name}</h3>
              <button class="btn btn-sm btn-primary" onclick="App.openTrainingModal(null, '${selIso}')">+ Agendar</button>
            </div>
            ${selCell && (selCell.trs.length || selCell.mts.length || selCell.hcs.length) ? `
              <div class="agenda-list">
                ${selCell.hcs.map(h => `
                  <div class="agenda-item" onclick="App.openTrainingFromCampaign('${h.id}')">
                    <div class="agenda-info">
                      <span class="agenda-tag amber">Data da Saúde</span>
                      <div class="agenda-title">${esc(h.title)}</div>
                      <div class="agenda-meta">${esc(h.desc)}</div>
                      <div style="margin-top:6px;"><span class="btn btn-sm btn-outline">Criar ação a partir desta data →</span></div>
                    </div>
                  </div>`).join('')}
                ${selCell.trs.map(t => `
                  <div class="agenda-item" onclick="App.openTrainingModal('${t.id}')">
                    <span class="agenda-time">${esc(t.time || '—')}</span>
                    <div class="agenda-info">
                      <span class="agenda-tag blue">${esc(t.category)}</span>
                      <div class="agenda-title">${esc(t.title)}</div>
                      <div class="agenda-meta">${esc(t.location)} · ${esc(t.status)}</div>
                    </div>
                  </div>`).join('')}
                ${selCell.mts.map(mt => `
                  <div class="agenda-item" onclick="App.openMeetingModal('${mt.id}')">
                    <span class="agenda-time">${esc(mt.time || '—')}</span>
                    <div class="agenda-info">
                      <span class="agenda-tag purple">${esc(mt.group)}</span>
                      <div class="agenda-title">${esc(mt.topic)}</div>
                      <div class="agenda-meta">${esc(mt.status)}</div>
                    </div>
                  </div>`).join('')}
              </div>` : `<p style="font-size:12.5px;color:var(--text-muted);">Nenhuma atividade agendada para este dia. Clique em <b>+ Agendar</b> para adicionar.</p>`}
          </section>

          <section class="card">
            <h3 class="card-title" style="font-size:15.5px;margin-bottom:12px;">Datas da Saúde em ${theme.name}</h3>
            ${monthDates.length ? monthDates.map(hc => `
              <div class="campaign-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span class="badge" style="background:${hc.color}18;color:${hc.color};">${pad(hc.day)}/${pad(hc.month)} · ${esc(hc.type)}</span>
                  <span style="font-size:11px;color:var(--text-muted);">${esc(hc.pillar)}</span>
                </div>
                <div style="font-weight:700;font-size:13.5px;">${esc(hc.title)}</div>
                <p style="font-size:12px;color:var(--text-secondary);">${esc(hc.desc)}</p>
                <div style="display:flex;justify-content:flex-end;">
                  <button class="btn btn-sm btn-primary" onclick="App.openTrainingFromCampaign('${hc.id}')">+ Organizar Ação</button>
                </div>
              </div>`).join('') : '<p style="font-size:12.5px;color:var(--text-muted);">Use as sugestões temáticas acima para planejar campanhas neste mês.</p>'}
          </section>
        </div>
      </div>`;
  }

  /* =========================================================================
     VIEW 4: HUMANIZAÇÃO (PIH · CIH/GTH · BEBÊ A BORDO · ALTA RESPONSÁVEL)
     ========================================================================= */

  function renderHumanizacaoView() {
    let bodyHTML = '';

    if (ui.humTab === 'pih') {
      bodyHTML = `
        <section class="card">
          <div class="card-header-row" style="margin-bottom:14px;">
            <div>
              <h2 class="card-title">Plano Institucional de Humanização (PIH) &amp; Projetos Permanentes</h2>
              <p style="font-size:12px;color:var(--text-secondary);">Acompanhamento estruturado nos exatos campos exigidos pelo Relatório PEH / DRS-XV.</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline" onclick="App.printPehPih()">Gerar Relatório PEH / PIH (PDF)</button>
              <button class="btn btn-primary" onclick="App.openPihModal()">+ Nova Ação PIH</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Referência</th>
                  <th>Ação / Projeto</th>
                  <th>Desenvolvimento &amp; Resultados</th>
                  <th>Desdobramentos</th>
                  <th>Status</th>
                  <th>Editar</th>
                </tr>
              </thead>
              <tbody>
                ${(state.pihActions || []).map(p => {
                  const st = p.status === 'Concluída' ? 'badge-green' : p.status === 'Permanente' ? 'badge-purple' : 'badge-blue';
                  return `
                    <tr>
                      <td style="white-space:nowrap;"><strong>${esc(p.reference)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(p.projectGroup)}</div></td>
                      <td style="min-width:170px;"><strong>${esc(p.action)}</strong></td>
                      <td style="font-size:12px;color:var(--text-secondary);min-width:240px;">
                        <div>${esc(p.development)}</div>
                        ${p.results ? `<div style="margin-top:4px;color:var(--text-primary);"><b>Resultados:</b> ${esc(p.results)}</div>` : ''}
                      </td>
                      <td style="font-size:12px;color:var(--text-secondary);min-width:160px;">${esc(p.nextSteps || '—')}</td>
                      <td><span class="badge ${st}">${esc(p.status)}</span></td>
                      <td><button class="btn btn-sm btn-outline" onclick="App.openPihModal('${p.id}')">Editar</button></td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>`;
    } else if (ui.humTab === 'atas') {
      bodyHTML = `
        <section class="card">
          <div class="card-header-row" style="margin-bottom:14px;">
            <div>
              <h2 class="card-title">Atas e Encontros do CIH / GTH (Elemento Grupalidades)</h2>
              <p style="font-size:12px;color:var(--text-secondary);">Estes registros alimentam automaticamente a tabela de Grupalidades do Indicador Trimestral PEH.</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline" onclick="App.printPehPih()">Gerar Relatório PEH (PDF)</button>
              <button class="btn btn-primary" onclick="App.openMeetingModal()">+ Registrar Reunião / Ata</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Grupo / Tema</th>
                  <th>Pauta / Descrição</th>
                  <th>Desdobramentos / Encaminhamentos</th>
                  <th>Status</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                ${(state.meetings || []).sort((a, b) => b.date.localeCompare(a.date)).map(m => `
                  <tr>
                    <td style="white-space:nowrap;"><strong>${Ind.formatDateBR(m.date)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(m.time || '')}</div></td>
                    <td><span class="badge badge-purple" style="margin-bottom:4px;">${esc(m.group)}</span><div style="font-weight:700;">${esc(m.topic)}</div></td>
                    <td style="font-size:12px;white-space:pre-line;color:var(--text-secondary);min-width:220px;">${esc(m.agenda)}</td>
                    <td style="font-size:12px;color:var(--text-secondary);min-width:180px;">${esc(m.outcomes || '—')}</td>
                    <td><span class="badge ${m.status === 'Realizada' ? 'badge-green' : 'badge-amber'}">${esc(m.status)}</span></td>
                    <td><button class="btn btn-sm btn-outline" onclick="App.openMeetingModal('${m.id}')">Editar</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>`;
    } else if (ui.humTab === 'bebe') {
      const totalGest = (state.bebeSurveys || []).reduce((a, s) => a + (Number(s.gestantes) || 0), 0);
      const totalRecYes = (state.bebeSurveys || []).reduce((a, s) => a + (Number(s.wouldRecommendYes) || 0), 0);
      const totalRecAll = (state.bebeSurveys || []).reduce((a, s) => a + (Number(s.wouldRecommendYes) || 0) + (Number(s.wouldRecommendNo) || 0), 0);
      const recPct = totalRecAll ? Math.round((totalRecYes / totalRecAll) * 100) : 100;

      bodyHTML = `
        <div class="stat-grid-3">
          <div class="mini-stat-card">
            <div class="mini-stat-label">Edições Registradas</div>
            <div class="mini-stat-value">${(state.bebeSurveys || []).length}</div>
            <div class="mini-stat-hint">Visitas das Famílias Grávidas</div>
          </div>
          <div class="mini-stat-card">
            <div class="mini-stat-label">Gestantes Acolhidas</div>
            <div class="mini-stat-value">${totalGest}</div>
            <div class="mini-stat-hint">Somatório das pesquisas</div>
          </div>
          <div class="mini-stat-card">
            <div class="mini-stat-label">Índice de Recomendação</div>
            <div class="mini-stat-value" style="color:var(--brand-green);">${recPct}%</div>
            <div class="mini-stat-hint">Indicariam o curso a outra gestante</div>
          </div>
        </div>

        <section class="card">
          <div class="card-header-row" style="margin-bottom:14px;">
            <div>
              <h2 class="card-title">Pesquisas — Programa Bebê a Bordo (Pré &amp; Pós-Visita)</h2>
              <p style="font-size:12px;color:var(--text-secondary);">Consolidação anônima (LGPD) de preferência de parto, canais de divulgação e satisfação.</p>
            </div>
            <button class="btn btn-primary" onclick="App.openBebeModal()">+ Nova Pesquisa Bebê a Bordo</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Participantes (G / A / P)</th>
                  <th>Pré-Visita (Normal / Cesárea / Dúvida)</th>
                  <th>Satisfação / Recomenda</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${(state.bebeSurveys || []).map(sv => `
                  <tr>
                    <td><strong>${Ind.formatDateBR(sv.date)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(sv.time)}</div></td>
                    <td><strong>${sv.gestantes}</strong> Gest. · ${sv.acompanhantes} Acomp. · ${sv.profissionais} Prof.</td>
                    <td>Normal: <b>${sv.prePreferenceNormal}</b> · Cesárea: <b>${sv.prePreferenceCesarean}</b> · Dúvida: <b>${sv.prePreferenceDoubt}</b></td>
                    <td><span class="badge badge-green">${sv.metExpectationsYes}/${sv.gestantes} Atendeu · ${sv.wouldRecommendYes}/${sv.gestantes} Recomenda</span></td>
                    <td>
                      <div style="display:flex;gap:6px;">
                        <button class="btn btn-sm btn-outline" onclick="App.printBebeReport('${sv.id}')">Imprimir PDF</button>
                        <button class="btn btn-sm btn-outline" onclick="App.openBebeModal('${sv.id}')">Editar</button>
                      </div>
                    </td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>`;
    } else {
      const ar = state.altaResponsavel;
      const mt = ar.metrics || {};
      bodyHTML = `
        <section class="card">
          <div class="card-header-row" style="margin-bottom:14px;">
            <div>
              <h2 class="card-title">ANEXO A — Indicador Trimestral Alta Responsável (SES-SP / DRS-XV)</h2>
              <p style="font-size:12px;color:var(--text-secondary);">Preencha os 5 elementos fundamentais de análise crítica coletiva e gere o Anexo A pronto para assinatura.</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-outline" onclick="App.printPehPih()">Gerar PEH / PIH (PDF)</button>
              <button class="btn btn-primary" onclick="App.printAltaResponsavel()">Gerar ANEXO A (PDF)</button>
            </div>
          </div>

          <form onsubmit="App.saveAltaResponsavel(event)" class="form-grid">
            <div class="form-field">
              <label>Trimestre de Referência</label>
              <input name="quarterLabel" class="input-control" value="${esc(ar.quarterLabel)}" required />
            </div>
            <div class="form-field">
              <label>Data do Relatório</label>
              <input type="date" name="reportDate" class="input-control" value="${esc(ar.reportDate)}" required />
            </div>

            <div class="form-field full" style="background:var(--bg-subtle);padding:14px;border-radius:14px;">
              <label style="margin-bottom:6px;">Dados Quantitativos do Trimestre (Alta Responsável)</label>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;">
                <div><span style="font-size:11px;color:var(--text-secondary);">Reuniões</span><input type="number" name="reunioes" class="input-control" style="width:100%;" value="${mt.reunioes || 0}" /></div>
                <div><span style="font-size:11px;color:var(--text-secondary);">Visitas Alta Resp.</span><input type="number" name="visitasAlta" class="input-control" style="width:100%;" value="${mt.visitasAlta || 0}" /></div>
                <div><span style="font-size:11px;color:var(--text-secondary);">c/ Melhor em Casa</span><input type="number" name="visitasMelhorEmCasa" class="input-control" style="width:100%;" value="${mt.visitasMelhorEmCasa || 0}" /></div>
                <div><span style="font-size:11px;color:var(--text-secondary);">PTS realizados</span><input type="number" name="ptsRealizados" class="input-control" style="width:100%;" value="${mt.ptsRealizados || 0}" /></div>
                <div><span style="font-size:11px;color:var(--text-secondary);">Visitas Técnicas</span><input type="number" name="visitasTecnicas" class="input-control" style="width:100%;" value="${mt.visitasTecnicas || 0}" /></div>
              </div>
            </div>

            <div class="form-field full">
              <label>1. Produção permanente de equipe multiprofissional</label>
              <textarea name="el1" class="textarea-control" rows="4">${esc(ar.el1)}</textarea>
            </div>
            <div class="form-field full">
              <label>2. Produção de encontros para construção de Plano de Transição do Cuidado</label>
              <textarea name="el2" class="textarea-control" rows="3">${esc(ar.el2)}</textarea>
            </div>
            <div class="form-field full">
              <label>3. Produção de encontros e conexões com outros serviços de saúde do território (produção de redes)</label>
              <textarea name="el3" class="textarea-control" rows="3">${esc(ar.el3)}</textarea>
            </div>
            <div class="form-field full">
              <label>4. Estratégias de inclusão da rede afetiva e familiar dos usuários</label>
              <textarea name="el4" class="textarea-control" rows="3">${esc(ar.el4)}</textarea>
            </div>
            <div class="form-field full">
              <label>5. Gestão participativa e Equipe permanente de trabalho de transição do cuidado</label>
              <textarea name="el5" class="textarea-control" rows="3">${esc(ar.el5)}</textarea>
            </div>
            <div class="form-field full">
              <label>Análise Crítica da Grupalidade (CIH / GTH — usada no Relatório PEH)</label>
              <textarea name="groupCriticalAnalysis" class="textarea-control" rows="3">${esc(ar.groupCriticalAnalysis)}</textarea>
            </div>
            <div class="form-field full">
              <label>Considerações Gerais</label>
              <input name="generalNotes" class="input-control" value="${esc(ar.generalNotes || '')}" />
            </div>
            <div class="form-field full" style="display:flex;justify-content:flex-end;gap:10px;flex-direction:row;">
              <button type="submit" class="btn btn-primary">Salvar Análise Trimestral</button>
            </div>
          </form>
        </section>`;
    }

    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Humanização · PIH, CIH, GTH &amp; Alta Responsável</h1>
          <p>Centralize projetos permanentes, atas, Programa Bebê a Bordo e relatórios trimestrais para a Articuladora de Humanização do DRS-XV.</p>
        </div>
      </div>

      <div class="pill-tabs">
        <button class="pill-tab ${ui.humTab === 'pih' ? 'active' : ''}" onclick="App.setHumTab('pih')">Projetos &amp; PIH (${(state.pihActions || []).length})</button>
        <button class="pill-tab ${ui.humTab === 'atas' ? 'active' : ''}" onclick="App.setHumTab('atas')">Atas CIH / GTH (${(state.meetings || []).length})</button>
        <button class="pill-tab ${ui.humTab === 'bebe' ? 'active' : ''}" onclick="App.setHumTab('bebe')">Programa Bebê a Bordo</button>
        <button class="pill-tab ${ui.humTab === 'alta' ? 'active' : ''}" onclick="App.setHumTab('alta')">Alta Responsável (Anexo A)</button>
      </div>

      ${bodyHTML}`;
  }

  /* =========================================================================
     VIEW 5: INDICADORES AUTOMÁTICOS (ZERO CONTA MANUAL!)
     ========================================================================= */

  function renderIndicadoresView() {
    const monthsSet = new Set((state.trainings || []).map(t => Ind.getMonthKey(t.date)).filter(Boolean));
    monthsSet.add(currentMonthKey);
    const months = Array.from(monthsSet).sort().reverse();
    if (!months.includes(ui.indMonth)) ui.indMonth = months[0] || currentMonthKey;

    const s = Ind.computeMonthSummary(state, ui.indMonth);
    const series = Ind.getLastNMonthsSeries(state, 6);
    const maxTaxa = Math.max(1, ...series.map(x => x.taxa));

    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Indicadores Automáticos de Educação Permanente</h1>
          <p>Cálculo instantâneo da Taxa e do Índice de Hora de Treinamento a partir das ações registradas — zero cálculo manual!</p>
        </div>
        <div class="btn-row">
          <select class="select-control" onchange="App.setIndMonth(this.value)">
            ${months.map(mk => `<option value="${mk}" ${mk === ui.indMonth ? 'selected' : ''}>${Ind.getMonthLabel(mk)}</option>`).join('')}
          </select>
          <button class="btn btn-outline" onclick="App.exportIndicatorsCSV('${ui.indMonth}')">Exportar Excel (.CSV)</button>
          <button class="btn btn-primary" onclick="App.printMonthlyReport('${ui.indMonth}')">Gerar PDF Oficial (Papel Timbrado)</button>
        </div>
      </div>

      <!-- Editable Base Parameters from RH -->
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header-row" style="margin-bottom:12px;">
          <div>
            <h2 class="card-title">Parâmetros Mensais do RH — ${esc(s.monthLabel)}</h2>
            <p style="font-size:12px;color:var(--text-secondary);">Informe o quadro ativo e horas-homem trabalhadas recebidos do RH para atualizar automaticamente os indicadores abaixo.</p>
          </div>
        </div>
        <form onsubmit="App.saveMonthlyParams(event, '${ui.indMonth}')" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;align-items:end;">
          <div class="form-field">
            <label>Total de Funcionários Ativos</label>
            <input type="number" min="1" name="activeEmployees" class="input-control" value="${s.params.activeEmployees}" required />
          </div>
          <div class="form-field">
            <label>Horas-Homem Trabalhadas (mês)</label>
            <input type="number" min="1" name="workedHours" class="input-control" value="${s.params.workedHours}" required />
          </div>
          <div class="form-field">
            <label>Meta Mensal de Horas de Treino</label>
            <input type="number" min="1" name="targetHours" class="input-control" value="${s.params.targetHours || 550}" required />
          </div>
          <div>
            <button type="submit" class="btn btn-dark" style="width:100%;">Atualizar Cálculo</button>
          </div>
        </form>
      </section>

      <!-- Official Formula Results -->
      <div class="stat-grid-2">
        <section class="card" style="border-left:4px solid var(--brand-blue);">
          <div style="font-size:12px;font-weight:700;color:var(--brand-blue);text-transform:uppercase;letter-spacing:0.04em;">Indicador 1 · Oficial NEPH</div>
          <h3 style="font-size:16px;margin:4px 0 8px;">Taxa de Hora de Treinamento por Funcionário</h3>
          <div style="font-size:38px;font-weight:800;letter-spacing:-0.03em;color:var(--text-primary);">
            ${Ind.formatNumberBR(s.taxaHoraTreinamento, 2)}
            <span style="font-size:13px;font-weight:600;color:var(--text-secondary);">h/h treinadas por 1000 h/h trabalhadas</span>
          </div>
          <div style="margin-top:10px;padding:9px 12px;border-radius:12px;background:var(--bg-subtle);font-size:12px;color:var(--text-secondary);">
            Fórmula aplicada: <strong>(${Ind.formatNumberBR(s.totalManHours, 2)} × 1000) / ${s.params.workedHours}</strong> = <strong>${Ind.formatNumberBR(s.taxaHoraTreinamento, 2)}</strong>
          </div>
        </section>

        <section class="card" style="border-left:4px solid var(--brand-purple);">
          <div style="font-size:12px;font-weight:700;color:var(--brand-purple);text-transform:uppercase;letter-spacing:0.04em;">Indicador 2 · Oficial NEPH</div>
          <h3 style="font-size:16px;margin:4px 0 8px;">Índice de Hora de Treinamento por Funcionário</h3>
          <div style="font-size:38px;font-weight:800;letter-spacing:-0.03em;color:var(--text-primary);">
            ${Ind.formatNumberBR(s.indiceHoraTreinamento, 2)}
            <span style="font-size:13px;font-weight:600;color:var(--text-secondary);">horas / funcionário ativo</span>
          </div>
          <div style="margin-top:10px;padding:9px 12px;border-radius:12px;background:var(--bg-subtle);font-size:12px;color:var(--text-secondary);">
            Fórmula aplicada: <strong>${Ind.formatNumberBR(s.totalManHours, 2)} / ${s.params.activeEmployees}</strong> = <strong>${Ind.formatNumberBR(s.indiceHoraTreinamento, 2)}</strong>
          </div>
        </section>
      </div>

      <!-- 6-Month Comparative Visual Bar Chart -->
      <section class="card" style="margin-bottom:18px;">
        <div class="card-header-row" style="margin-bottom:10px;">
          <div>
            <h2 class="card-title">Evolução Comparativa (Últimos 6 Meses)</h2>
            <p style="font-size:12px;color:var(--text-secondary);">Comparativo mensal da Taxa de Hora de Treinamento e total de horas acumuladas.</p>
          </div>
        </div>
        <div class="bar-chart-area" style="height:175px;">
          ${series.map(item => {
            const isSel = item.key === ui.indMonth;
            const h = item.isEmpty ? 0 : Math.max(18, Math.round((item.taxa / maxTaxa) * 116));
            return `
              <div class="bar-col ${isSel ? 'active' : ''}" onclick="App.setIndMonth('${item.key}')">
                <span class="bar-pill-tooltip" style="${isSel ? '' : 'border-color:var(--border-pill);font-size:10.5px;'}">${Ind.formatNumberBR(item.taxa, 2)}</span>
                <div class="bar-rect ${item.isEmpty ? 'empty' : ''} ${isSel ? 'active' : ''}" style="${item.isEmpty ? '' : `height:${h}px;`}"></div>
                <span class="bar-label">${esc(item.label)}</span>
              </div>`;
          }).join('')}
        </div>
      </section>

      <!-- Detailed Table of Trainings in Indicator -->
      <section class="card">
        <div class="card-header-row" style="margin-bottom:12px;">
          <h2 class="card-title">Dados Utilizados no Indicador — ${esc(s.monthLabel)}</h2>
          <span class="badge badge-blue">${s.totalCapacitations} ações · ${s.totalParticipants} participações · ${Ind.formatNumberBR(s.totalManHours, 2)} h</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Treinamento / Ação Realizada</th>
                <th>Categoria</th>
                <th>Nº Ouvintes</th>
                <th>Carga Horária</th>
                <th>Total Horas (h/h)</th>
              </tr>
            </thead>
            <tbody>
              ${s.realized.length ? s.realized.map(t => {
                const p = Ind.getParticipantsCount(t);
                const mh = Ind.getTrainingManHours(t);
                return `
                  <tr>
                    <td><strong>${esc(t.title)}</strong><div style="font-size:11px;color:var(--text-muted);">${Ind.formatDateBR(t.date)} · ${esc(t.facilitator)}</div></td>
                    <td><span class="badge badge-gray">${esc(t.category)}</span></td>
                    <td><strong>${p}</strong></td>
                    <td>${Ind.formatNumberBR(t.durationHours, 2)} h</td>
                    <td><strong style="color:var(--brand-blue);">${Ind.formatNumberBR(mh, 2)} h</strong></td>
                  </tr>`;
              }).join('') : '<tr><td colspan="5"><div class="empty-state"><strong>Nenhuma capacitação marcada como "Realizado" neste mês</strong>Marque os treinamentos concluídos como Realizado para entrar automaticamente no indicador.</div></td></tr>'}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  /* =========================================================================
     VIEW 6: COLABORADORES (RASTREIO INDIVIDUAL & INTEGRAÇÃO 90 DIAS)
     ========================================================================= */

  function renderColaboradoresView() {
    const filtered = (state.employees || []).filter(e => {
      if (ui.empSector !== 'all' && e.sector !== ui.empSector) return false;
      if (ui.empOnlyPendingInt && e.integrationDone) return false;
      if (ui.empSearch) {
        const hay = `${e.name} ${e.role} ${e.sector}`.toLowerCase();
        if (!hay.includes(ui.empSearch.toLowerCase())) return false;
      }
      return true;
    });

    const pendingIntCount = (state.employees || []).filter(e => !e.integrationDone).length;

    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Colaboradores · Rastreio Individual de Treinamentos</h1>
          <p>Consulte em segundos quem realizou cada capacitação, horas acumuladas e acompanhe a integração (prazo de 90 dias).</p>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline" onclick="App.openImportEmployeesModal()">Importar Lista (CSV)</button>
          <button class="btn btn-primary" onclick="App.openEmployeeModal()">+ Novo Colaborador</button>
        </div>
      </div>

      <div class="stat-grid-3">
        <div class="mini-stat-card">
          <div class="mini-stat-label">Colaboradores Cadastrados</div>
          <div class="mini-stat-value">${(state.employees || []).length}</div>
          <div class="mini-stat-hint">Base local para rastreio individual</div>
        </div>
        <div class="mini-stat-card">
          <div class="mini-stat-label">Integração / 90 Dias Pendente</div>
          <div class="mini-stat-value" style="color:${pendingIntCount ? 'var(--brand-amber)' : 'var(--brand-green)'};">${pendingIntCount}</div>
          <div class="mini-stat-hint">Novos colaboradores a acompanhar</div>
        </div>
        <div class="mini-stat-card">
          <div class="mini-stat-label">Setores Mapeados</div>
          <div class="mini-stat-value">${new Set((state.employees || []).map(e => e.sector)).size}</div>
          <div class="mini-stat-hint">Unidades assistenciais e administrativas</div>
        </div>
      </div>

      <section class="card">
        <div class="filter-bar">
          <input type="search" class="input-control" style="flex:1;min-width:220px;" placeholder="Buscar colaborador por nome, cargo ou setor..." value="${esc(ui.empSearch)}" oninput="App.setEmpFilter('empSearch', this.value)" />
          <select class="select-control" onchange="App.setEmpFilter('empSector', this.value)">
            <option value="all" ${ui.empSector === 'all' ? 'selected' : ''}>Todos os setores</option>
            ${window.NEPH_SECTORS.map(sec => `<option value="${sec}" ${ui.empSector === sec ? 'selected' : ''}>${sec}</option>`).join('')}
          </select>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;cursor:pointer;">
            <input type="checkbox" ${ui.empOnlyPendingInt ? 'checked' : ''} onchange="App.setEmpFilter('empOnlyPendingInt', this.checked)" />
            Apenas integração pendente
          </label>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Colaborador(a)</th>
                <th>Setor</th>
                <th>Admissão / Integração</th>
                <th>Treinamentos</th>
                <th>Horas Acumuladas</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(emp => {
                const trs = (state.trainings || []).filter(t => Array.isArray(t.attendeeIds) && t.attendeeIds.includes(emp.id));
                const hrs = trs.reduce((a, t) => a + (Number(t.durationHours) || 0), 0);
                return `
                  <tr>
                    <td>
                      <strong>${esc(emp.name)}</strong>
                      <div style="font-size:11.5px;color:var(--text-muted);">${esc(emp.role)}</div>
                    </td>
                    <td><span class="badge badge-gray">${esc(emp.sector)}</span></td>
                    <td>
                      <div style="font-size:12px;">${Ind.formatDateBR(emp.admissionDate)}</div>
                      <span class="badge ${emp.integrationDone ? 'badge-green' : 'badge-amber'}" style="margin-top:3px;">
                        ${emp.integrationDone ? '✓ Integrado' : '⏱ Pendente 90d'}
                      </span>
                    </td>
                    <td><strong>${trs.length}</strong> capacitação(ões)</td>
                    <td><strong style="color:var(--brand-blue);">${Ind.formatNumberBR(hrs, 2)} h</strong></td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button class="btn btn-sm btn-primary" onclick="App.openEmployeeDossierModal('${emp.id}')">Ver Histórico</button>
                        <button class="btn btn-sm btn-outline" onclick="App.printEmployeeDossier('${emp.id}')">PDF</button>
                        <button class="btn btn-sm btn-outline" onclick="App.openEmployeeModal('${emp.id}')">Editar</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('') : '<tr><td colspan="6"><div class="empty-state"><strong>Nenhum colaborador encontrado</strong></div></td></tr>'}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  /* =========================================================================
     VIEW 7: DOCUMENTOS, MODELOS OFICIAIS & PLANO DE AÇÃO 5W2H
     ========================================================================= */

  function renderDocumentosView() {
    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Documentos, Modelos Institucionais &amp; Plano de Ação</h1>
          <p>Gere relatórios padronizados no papel timbrado institucional e acompanhe o Plano de Ação Anual (5W2H).</p>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline" onclick="App.navigate('configuracoes')">Configurar Papel Timbrado</button>
          <button class="btn btn-primary" onclick="App.printActionPlan()">Imprimir Plano de Ação (PDF)</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;margin-bottom:20px;">
        ${(state.documents || []).map(doc => `
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="badge badge-blue">${esc(doc.category)}</span>
                <span style="font-size:11px;color:var(--text-muted);font-weight:600;">${esc(doc.code)}</span>
              </div>
              <h3 style="font-size:15px;font-weight:700;margin-bottom:5px;">${esc(doc.title)}</h3>
              <p style="font-size:12.5px;color:var(--text-secondary);">${esc(doc.description)}</p>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button class="btn btn-sm btn-dark" onclick="App.runDocumentTemplate('${doc.reportType}')">Gerar / Visualizar PDF →</button>
            </div>
          </div>`).join('')}
      </div>

      <section class="card">
        <div class="card-header-row" style="margin-bottom:14px;">
          <div>
            <h2 class="card-title">Plano de Ação Anual — Educação Permanente (5W2H)</h2>
            <p style="font-size:12px;color:var(--text-secondary);">Acompanhe o percentual de avanço de cada frente do Plano de Trabalho (PDI, Cronograma, RAS, Certificados, Eficácia e Integração).</p>
          </div>
          <button class="btn btn-sm btn-primary" onclick="App.openActionPlanModal()">+ Nova Frente</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${(state.actionPlan || []).map(ap => `
            <div style="border:1px solid var(--border-soft);border-radius:16px;padding:14px 16px;background:#F9FBFE;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                <div>
                  <strong style="font-size:14px;">${esc(ap.title)}</strong>
                  <div style="font-size:12px;color:var(--text-secondary);">${esc(ap.what)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="badge ${ap.progress >= 100 ? 'badge-green' : 'badge-blue'}">${ap.progress}%</span>
                  <button class="btn btn-sm btn-outline" onclick="App.openActionPlanModal('${ap.id}')">Atualizar</button>
                </div>
              </div>
              <div style="height:8px;background:#E5EDF6;border-radius:999px;overflow:hidden;margin:8px 0;">
                <div style="height:100%;width:${ap.progress}%;background:linear-gradient(90deg,#1F87FF,#6366F1);border-radius:999px;"></div>
              </div>
              <div style="font-size:11.5px;color:var(--text-muted);display:flex;gap:16px;flex-wrap:wrap;">
                <span><b>Quem:</b> ${esc(ap.who)}</span>
                <span><b>Quando:</b> ${esc(ap.when)}</span>
                <span><b>Onde:</b> ${esc(ap.where)}</span>
              </div>
            </div>`).join('')}
        </div>
      </section>`;
  }

  /* =========================================================================
     VIEW 8: CONFIGURAÇÕES, PAPEL TIMBRADO & BACKUP (LGPD)
     ========================================================================= */

  function renderGeminiFreeSettingsCard(set) {
    const mode = set.geminiMode === 'web-free' ? 'web-free' : 'api-free';
    const hasKey = Boolean((set.geminiApiKey || '').trim());
    const freeModels = AI?.FREE_GEMINI_MODELS || [
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Gratuito — Recomendado)' }
    ];
    const currentModel = set.geminiModel || (AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite');
    const statusBadge = mode === 'web-free'
      ? '<span class="badge badge-green">✓ Gemini Web Gratuito ativo</span>'
      : (hasKey
        ? '<span class="badge badge-green">✓ Chave gratuita ativa</span>'
        : '<span class="badge badge-amber">Chave gratuita pendente</span>');

    return `
          <section class="card" style="border:1.5px solid #BFDBFE;background:linear-gradient(180deg,#FFFFFF 0%,#F7FAFF 100%);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <h2 class="card-title">✨ Integração IA — Google Gemini Gratuito (Free)</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span class="badge badge-blue">100% Gratuito</span>
                ${statusBadge}
              </div>
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
              Configurado exclusivamente para o <strong>Google Gemini Gratuito</strong> — <strong>não exige versão paga nem cartão de crédito</strong>. Escolha como prefere ler listas de presença em PDF ou foto (inclusive manuscritas):
            </p>

            <div class="ai-mode-tabs" role="tablist" aria-label="Modo de uso do Gemini Gratuito">
              <button type="button" class="ai-mode-tab ${mode === 'api-free' ? 'active' : ''}" onclick="App.setGeminiSettingsMode('api-free')">
                <strong>⚡ API Gratuita (Google AI Studio)</strong>
                <span>Automático · sem cartão de crédito</span>
              </button>
              <button type="button" class="ai-mode-tab ${mode === 'web-free' ? 'active' : ''}" onclick="App.setGeminiSettingsMode('web-free')">
                <strong>💬 Gemini Web Gratuito</strong>
                <span>Sem chave API · usa gemini.google.com</span>
              </button>
            </div>

            <form onsubmit="App.saveGeminiSettings(event)" class="form-grid" style="margin-top:12px;">
              <input type="hidden" id="geminiModeInput" name="geminiMode" value="${mode}" />

              <div id="geminiApiFreePanel" class="form-field full ${mode === 'api-free' ? '' : 'hidden'}" style="gap:10px;">
                <details class="ai-free-guide">
                  <summary>Como gerar sua chave gratuita do Gemini em 30 segundos (sem cartão)</summary>
                  <ol>
                    <li>Acesse <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:var(--brand-blue);font-weight:700;">Google AI Studio (aistudio.google.com/apikey) ↗</a> com qualquer conta Google/Gmail gratuita.</li>
                    <li>Clique em <strong>"Criar chave de API"</strong> (<em>Create API key</em>) — não precisa ativar cobrança nem cadastrar cartão.</li>
                    <li>Copie a chave que começa com <code>AIzaSy...</code>, cole abaixo e clique em <strong>Salvar</strong>.</li>
                  </ol>
                </details>

                <div class="form-field full">
                  <label>Chave Gratuita do Google AI Studio (API Key Free Tier)</label>
                  <div style="display:flex;gap:6px;">
                    <input id="geminiKeyInput" type="password" name="geminiApiKey" class="input-control" style="flex:1;" placeholder="AIzaSy... (chave gratuita do Google AI Studio)" value="${esc(set.geminiApiKey || '')}" autocomplete="off" />
                    <button type="button" class="btn btn-sm btn-outline" onclick="const el=document.getElementById('geminiKeyInput');el.type=el.type==='password'?'text':'password';">Mostrar</button>
                  </div>
                </div>

                <div class="form-field full">
                  <label>Modelo Gemini Gratuito (Free Tier)</label>
                  <select id="geminiModelSelect" name="geminiModel" class="select-control">
                    ${freeModels.map(m => `<option value="${esc(m.id)}" ${currentModel === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
                  </select>
                  <span style="font-size:11px;color:var(--text-muted);">
                    Somente modelos disponíveis no plano gratuito. Se um modelo atingir o limite temporário gratuito, o sistema tenta automaticamente outro modelo gratuito compatível.
                  </span>
                </div>

                <div class="form-field full" style="display:flex;flex-direction:row;gap:8px;flex-wrap:wrap;">
                  <button type="submit" class="btn btn-primary">Salvar Gemini Gratuito</button>
                  <button type="button" class="btn btn-outline" onclick="App.testGeminiSettings()">Testar Conexão Gratuita</button>
                  <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Gerar Chave Grátis ↗</a>
                </div>
              </div>

              <div id="geminiWebFreePanel" class="form-field full ${mode === 'web-free' ? '' : 'hidden'}" style="gap:10px;">
                <div class="ai-free-info-box">
                  <strong>Como funciona o modo 100% gratuito sem chave API:</strong>
                  <p>Ideal para quem não quer criar chave no Google AI Studio. Ao clicar em <strong>✨ PDF IA</strong> em Treinamentos, o WorkspaceNEPH gera o prompt pronto para você colar no <a href="https://gemini.google.com" target="_blank" rel="noopener noreferrer" style="color:var(--brand-blue);font-weight:700;">Gemini Gratuito (gemini.google.com) ↗</a> junto com a foto ou PDF da lista — depois é só colar a resposta aqui e revisar os participantes normalmente.</p>
                </div>
                <div class="form-field full" style="display:flex;flex-direction:row;gap:8px;flex-wrap:wrap;">
                  <button type="submit" class="btn btn-primary">Usar Gemini Web Gratuito como Padrão</button>
                  <button type="button" class="btn btn-outline" onclick="App.copyGeminiFreePrompt()">Copiar Prompt Pronto</button>
                  <a href="https://gemini.google.com" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Abrir gemini.google.com ↗</a>
                </div>
              </div>
            </form>
            <div id="geminiTestResult" style="margin-top:8px;font-size:12px;"></div>
          </section>`;
  }

  function renderConfiguracoesView() {
    const set = state.settings;
    return `
      <div class="view-header">
        <div class="view-header-text">
          <h1>Configurações, Papel Timbrado &amp; Privacidade (LGPD)</h1>
          <p>Personalize os dados institucionais da Santa Casa, envie a imagem do seu papel timbrado oficial e faça backups seguros.</p>
        </div>
      </div>

      <div class="stat-grid-2">
        <section class="card">
          <h2 class="card-title" style="margin-bottom:14px;">Dados Institucionais &amp; Assinaturas</h2>
          <form onsubmit="App.saveSettings(event)" class="form-grid">
            <div class="form-field full">
              <label>Nome Completo da Instituição</label>
              <input name="institutionName" class="input-control" value="${esc(set.institutionName)}" required />
            </div>
            <div class="form-field">
              <label>Nome Curto (Cabeçalho)</label>
              <input name="institutionShort" class="input-control" value="${esc(set.institutionShort)}" required />
            </div>
            <div class="form-field">
              <label>Meta Anual de Horas de Treino</label>
              <input type="number" name="annualHoursGoal" class="input-control" value="${set.annualHoursGoal || 6000}" />
            </div>
            <div class="form-field full">
              <label>Rodapé Institucional (CNPJ, Endereço, Site)</label>
              <input name="institutionFooter" class="input-control" value="${esc(set.institutionFooter)}" />
            </div>
            <div class="form-field">
              <label>Nome da Coordenadora (Assinatura)</label>
              <input name="coordinatorName" class="input-control" value="${esc(set.coordinatorName)}" required />
            </div>
            <div class="form-field">
              <label>Nome Curto (Topo do site)</label>
              <input name="coordinatorShort" class="input-control" value="${esc(set.coordinatorShort)}" required />
            </div>
            <div class="form-field">
              <label>Registro / Cargo (ex.: COREN)</label>
              <input name="coordinatorRole" class="input-control" value="${esc(set.coordinatorRole)}" />
            </div>
            <div class="form-field">
              <label>Núcleo / Setor</label>
              <input name="department" class="input-control" value="${esc(set.department)}" />
            </div>
            <div class="form-field">
              <label>Gerência de RH (Co-assinatura)</label>
              <input name="hrManagerName" class="input-control" value="${esc(set.hrManagerName)}" />
            </div>
            <div class="form-field">
              <label>Provedoria / Direção (Co-assinatura)</label>
              <input name="providerName" class="input-control" value="${esc(set.providerName)}" />
            </div>
            <div class="form-field full" style="display:flex;justify-content:flex-end;flex-direction:row;">
              <button type="submit" class="btn btn-primary">Salvar Configurações</button>
            </div>
          </form>
        </section>

        <div style="display:flex;flex-direction:column;gap:16px;">
          ${renderGeminiFreeSettingsCard(set)}

          <section class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <h2 class="card-title">Logotipo Institucional (Logo)</h2>
              <span class="badge ${set.logoDataUrl ? 'badge-blue' : 'badge-green'}">${set.logoDataUrl ? 'Logo personalizado' : 'Logo oficial ativo'}</span>
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
              Envie o <strong>logotipo da instituição</strong> (PNG ou JPG). Ele é usado no menu lateral do WorkspaceNEPH e em <strong>Certificados</strong> (não é aplicado sobre o Papel Timbrado, pois o timbrado já possui sua própria identidade).
            </p>
            <div style="border:1px solid var(--border-soft);border-radius:14px;padding:14px;text-align:center;margin-bottom:12px;background:#F8FAFD;">
              <img src="${set.logoDataUrl || 'assets/logo-santa-casa.png'}" alt="Logotipo institucional" style="max-height:58px;max-width:100%;object-fit:contain;" />
              <div style="font-size:11px;color:${set.logoDataUrl ? 'var(--brand-blue)' : '#166534'};font-weight:600;margin-top:6px;">
                ${set.logoDataUrl ? '✓ Logotipo personalizado ativo no menu lateral e nos Certificados' : '✓ Usando logotipo oficial da Santa Casa no menu lateral e nos Certificados'}
              </div>
            </div>
            <div class="btn-row">
              <label class="btn btn-outline" style="cursor:pointer;">
                Enviar Logotipo
                <input type="file" accept="image/*" style="display:none;" onchange="App.handleLogoUpload(event)" />
              </label>
              ${set.logoDataUrl ? `<button class="btn btn-danger-soft" onclick="App.clearLogo()">Restaurar Logo Padrão</button>` : ''}
            </div>
          </section>

          <section class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <h2 class="card-title">Papel Timbrado Oficial (Relatórios e Listas PDF)</h2>
              <span class="badge ${set.letterheadDataUrl ? 'badge-green' : 'badge-gray'}">${set.letterheadDataUrl ? '✓ Timbrado ativo' : 'Timbrado padrão'}</span>
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
              Envie a imagem do seu <strong>papel timbrado oficial</strong> em <strong>PNG ou JPG</strong> (pode ser a <strong>folha inteira A4</strong> ou apenas a <strong>faixa de cabeçalho</strong>). Ele será usado nos relatórios, listas de presença, atas e planos de ação sem sobrepor o logotipo acima.
            </p>
            ${set.letterheadDataUrl
              ? `<div style="border:1px solid var(--border-soft);border-radius:14px;padding:12px;text-align:center;margin-bottom:12px;background:#F8FAFD;">
                  <img src="${set.letterheadDataUrl}" alt="Papel timbrado personalizado" style="max-height:${set.letterheadLayout === 'page' ? '185px' : '115px'};max-width:100%;object-fit:contain;border-radius:6px;box-shadow:0 2px 8px rgba(15,23,42,0.08);" />
                  <div style="font-size:11px;color:#166534;font-weight:600;margin-top:8px;">
                    ✓ Papel timbrado ativo (${set.letterheadLayout === 'page' ? 'Folha inteira A4 — fundo do documento' : 'Faixa de cabeçalho — topo do documento'})
                  </div>
                </div>
                <div class="form-field" style="margin-bottom:12px;">
                  <label>Modo de aplicação do papel timbrado no PDF</label>
                  <select class="select-control" onchange="App.setLetterheadLayout(this.value)">
                    <option value="page" ${set.letterheadLayout === 'page' ? 'selected' : ''}>Folha inteira A4 (imagem completa com cabeçalho/rodapé no fundo)</option>
                    <option value="header" ${set.letterheadLayout !== 'page' ? 'selected' : ''}>Faixa de cabeçalho (imagem apenas no topo da folha)</option>
                  </select>
                </div>`
              : `<div style="border:1.5px dashed var(--border-soft);border-radius:14px;padding:16px;text-align:center;margin-bottom:12px;background:#FAFCFF;">
                  <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Nenhum papel timbrado personalizado enviado</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Aceita imagem PNG ou JPG (folha inteira A4 ou faixa de cabeçalho).</div>
                </div>`}
            <div class="btn-row">
              <label class="btn btn-outline" style="cursor:pointer;">
                Enviar Papel Timbrado
                <input type="file" accept="image/png,image/jpeg,image/webp,image/*" style="display:none;" onchange="App.handleLetterheadUpload(event)" />
              </label>
              ${set.letterheadDataUrl ? `<button type="button" class="btn btn-primary" onclick="App.previewLetterhead()">Testar no PDF</button>` : ''}
              ${set.letterheadDataUrl ? `<button type="button" class="btn btn-danger-soft" onclick="App.clearLetterhead()">Remover Timbrado</button>` : ''}
            </div>
          </section>

          <section class="card">
            <h2 class="card-title" style="margin-bottom:8px;">Backup, Privacidade &amp; LGPD</h2>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:14px;">
              <strong>100% Local-First:</strong> Todos os dados ficam salvos exclusivamente neste dispositivo (<code>localStorage</code>) e nunca são enviados a servidores externos, protegendo a privacidade institucional e a LGPD. Recomendamos exportar um backup JSON periodicamente.
            </p>
            <div class="btn-row" style="margin-bottom:12px;">
              <button class="btn btn-primary" onclick="App.exportBackupJSON()">Exportar Backup (.JSON)</button>
              <label class="btn btn-outline" style="cursor:pointer;">
                Restaurar Backup (.JSON)
                <input type="file" accept=".json,application/json" style="display:none;" onchange="App.importBackupJSON(event)" />
              </label>
            </div>
            <div style="border-top:1px solid var(--border-soft);padding-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-danger-soft" onclick="App.clearDemoData()">Iniciar Base Limpa (Zerar Exemplos)</button>
              <button class="btn btn-sm btn-outline" onclick="App.restoreDemoData()">Carregar Dados de Demonstração</button>
            </div>
          </section>
        </div>
      </div>`;
  }

  /* =========================================================================
     MODALS (TRAINING, ATTENDANCE, CERTIFICATE, PIH, MEETING, BEBE, EMPLOYEE)
     ========================================================================= */

  function openModal(html, wide = false) {
    const bg = document.getElementById('modalBackdrop');
    const dlg = document.getElementById('modalDialog');
    if (!bg || !dlg) return;
    dlg.classList.toggle('modal-wide', !!wide);
    dlg.innerHTML = html;
    bg.classList.remove('hidden');
  }

  function closeModal(evt) {
    if (evt && evt.target && evt.target.id !== 'modalBackdrop') return;
    const bg = document.getElementById('modalBackdrop');
    const dlg = document.getElementById('modalDialog');
    if (dlg) dlg.classList.remove('modal-wide');
    if (bg) bg.classList.add('hidden');
  }

  function openTrainingModal(id, presetDate, presetMandatoryId, presetObj) {
    const existing = id ? (state.trainings || []).find(t => t.id === id) : null;
    const mtPreset = presetMandatoryId ? window.MANDATORY_TOPICS.find(m => m.id === presetMandatoryId) : null;
    const t = existing || Object.assign({
      id: '',
      title: mtPreset ? mtPreset.name : '',
      category: 'Treinamento',
      mandatoryId: presetMandatoryId || '',
      facilitator: mtPreset ? mtPreset.responsible : 'NEPH',
      targetAudience: 'Equipe Multiprofissional',
      sector: 'NEPH',
      durationHours: 1,
      date: presetDate || todayIso,
      time: '14:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: '',
      methodology: 'Dialético-Prático',
      status: 'Planejado',
      participantsCount: 0,
      bebeGestantes: 0,
      bebeAcompanhantes: 0,
      bebeProfissionais: 0,
      reactionScore: '',
      efficacyDueDate: '',
      efficacyDone: false,
      efficacyNotes: ''
    }, presetObj || {});

    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${existing ? 'Editar Treinamento / Ação' : 'Novo Treinamento / Ação NEPH'}</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.saveTraining(event, '${esc(t.id)}')" class="form-grid">
        <div class="form-field full">
          <label>Tema / Nome da Capacitação ou Ação *</label>
          <input name="title" class="input-control" value="${esc(t.title)}" required />
        </div>
        <div class="form-field">
          <label>Categoria (Seção no Relatório Mensal)</label>
          <select name="category" class="select-control" onchange="document.getElementById('bebeExtraFields').classList.toggle('hidden', this.value !== 'Bebê a Bordo')">
            ${['Treinamento', 'Orientação Acompanhantes', 'Bebê a Bordo', 'Aniversariantes do Mês'].map(c =>
              `<option value="${c}" ${t.category === c ? 'selected' : ''}>${c}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Tema Obrigatório Vinculado (Opcional)</label>
          <select name="mandatoryId" class="select-control">
            <option value="">— Não obrigatório / Geral —</option>
            ${window.MANDATORY_TOPICS.map(m => `<option value="${m.id}" ${t.mandatoryId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Facilitador(a) *</label>
          <input name="facilitator" class="input-control" value="${esc(t.facilitator)}" required />
        </div>
        <div class="form-field">
          <label>Setor Principal</label>
          <select name="sector" class="select-control">
            ${window.NEPH_SECTORS.map(s => `<option value="${s}" ${t.sector === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Público-Alvo</label>
          <input name="targetAudience" class="input-control" value="${esc(t.targetAudience)}" />
        </div>
        <div class="form-field">
          <label>Local</label>
          <input name="location" class="input-control" value="${esc(t.location)}" />
        </div>
        <div class="form-field">
          <label>Data *</label>
          <input type="date" name="date" class="input-control" value="${esc(t.date)}" required />
        </div>
        <div class="form-field">
          <label>Horário</label>
          <input name="time" class="input-control" placeholder="14:00" value="${esc(t.time)}" />
        </div>
        <div class="form-field">
          <label>Carga Horária (em horas — ex: 0.5 = 30min) *</label>
          <input type="number" step="0.05" min="0.1" name="durationHours" class="input-control" value="${t.durationHours}" required />
        </div>
        <div class="form-field">
          <label>Total de Participantes (Ouvintes)</label>
          <input type="number" min="0" name="participantsCount" class="input-control" value="${t.participantsCount || 0}" />
        </div>

        <div id="bebeExtraFields" class="form-field full ${t.category === 'Bebê a Bordo' ? '' : 'hidden'}" style="background:var(--bg-subtle);padding:12px;border-radius:14px;">
          <label style="margin-bottom:6px;">Detalhamento Bebê a Bordo</label>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <div><span style="font-size:11px;">Gestantes</span><input type="number" min="0" name="bebeGestantes" class="input-control" style="width:100%;" value="${t.bebeGestantes || 0}" /></div>
            <div><span style="font-size:11px;">Acompanhantes</span><input type="number" min="0" name="bebeAcompanhantes" class="input-control" style="width:100%;" value="${t.bebeAcompanhantes || 0}" /></div>
            <div><span style="font-size:11px;">Profissionais</span><input type="number" min="0" name="bebeProfissionais" class="input-control" style="width:100%;" value="${t.bebeProfissionais || 0}" /></div>
          </div>
        </div>

        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select-control">
            ${['Planejado', 'Realizado', 'Pendente'].map(st => `<option value="${st}" ${t.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Nota de Reação (1 a 5 — Opcional)</label>
          <input type="number" step="0.1" min="1" max="5" name="reactionScore" class="input-control" value="${t.reactionScore ?? ''}" placeholder="Ex: 4.9" />
        </div>
        <div class="form-field full">
          <label>Objetivos</label>
          <input name="objectives" class="input-control" value="${esc(t.objectives)}" />
        </div>
        <div class="form-field full">
          <label>Metodologia</label>
          <input name="methodology" class="input-control" value="${esc(t.methodology)}" />
        </div>
        <div class="form-field">
          <label>Prazo Avaliação de Eficácia (30 dias)</label>
          <input type="date" name="efficacyDueDate" class="input-control" value="${esc(t.efficacyDueDate || '')}" />
        </div>
        <div class="form-field" style="justify-content:center;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px;">
            <input type="checkbox" name="efficacyDone" ${t.efficacyDone ? 'checked' : ''} />
            Avaliação de eficácia já concluída
          </label>
        </div>
        <div class="form-field full">
          <label>Observações de Eficácia / Aprendizagem</label>
          <textarea name="efficacyNotes" class="textarea-control" rows="2">${esc(t.efficacyNotes || '')}</textarea>
        </div>

        <div class="modal-footer form-field full" style="flex-direction:row;justify-content:space-between;">
          <div>
            ${existing ? `<button type="button" class="btn btn-danger-soft" onclick="App.deleteTraining('${existing.id}')">Excluir</button>` : ''}
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar</button>
          </div>
        </div>
      </form>`);
  }

  function openTrainingFromCampaign(campaignId) {
    const hc = window.HEALTH_CALENDAR_DATES.find(d => d.id === campaignId);
    if (!hc) return;
    const dateStr = `${ui.calYear || now.getFullYear()}-${pad(hc.month)}-${pad(hc.day)}`;
    openTrainingModal(null, dateStr, '', {
      title: `Campanha ${hc.title}`,
      facilitator: 'NEPH / GTH',
      targetAudience: hc.suggestedTarget || 'Colaboradores Santa Casa',
      durationHours: hc.suggestedDuration || 1,
      objectives: hc.desc,
      methodology: 'Campanha educativa e roda de conversa'
    });
  }

  function openTrainingFromSuggestion(monthNum, suggestionIdx) {
    const theme = window.HEALTH_MONTH_THEMES.find(m => m.month === monthNum);
    if (!theme) return;
    const text = theme.suggestedActions[suggestionIdx] || theme.campaign;
    const dateStr = `${ui.calYear || now.getFullYear()}-${pad(monthNum)}-15`;
    openTrainingModal(null, dateStr, '', {
      title: text,
      facilitator: 'NEPH / GTH',
      targetAudience: 'Colaboradores da Instituição',
      durationHours: 1.5,
      objectives: `Ação vinculada à campanha ${theme.campaign} — ${theme.focus}.`,
      methodology: 'Oficina / Roda de conversa'
    });
  }

  function saveTraining(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const existing = id ? state.trainings.find(t => t.id === id) : null;
    const dateVal = fd.get('date');
    let effDue = fd.get('efficacyDueDate');
    if (fd.get('status') === 'Realizado' && !effDue && fd.get('category') === 'Treinamento') {
      const d = new Date(dateVal + 'T12:00:00');
      d.setDate(d.getDate() + 30);
      effDue = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    const record = {
      id: existing ? existing.id : uid('tr'),
      title: String(fd.get('title')).trim(),
      category: fd.get('category'),
      mandatoryId: fd.get('mandatoryId') || '',
      facilitator: String(fd.get('facilitator')).trim(),
      sector: fd.get('sector'),
      targetAudience: String(fd.get('targetAudience')).trim(),
      location: String(fd.get('location')).trim(),
      date: dateVal,
      time: String(fd.get('time')).trim(),
      durationHours: Number(fd.get('durationHours')) || 1,
      participantsCount: Number(fd.get('participantsCount')) || 0,
      bebeGestantes: Number(fd.get('bebeGestantes')) || 0,
      bebeAcompanhantes: Number(fd.get('bebeAcompanhantes')) || 0,
      bebeProfissionais: Number(fd.get('bebeProfissionais')) || 0,
      status: fd.get('status'),
      reactionScore: fd.get('reactionScore') ? Number(fd.get('reactionScore')) : null,
      objectives: String(fd.get('objectives')).trim(),
      methodology: String(fd.get('methodology')).trim(),
      efficacyDueDate: effDue || '',
      efficacyDone: fd.get('efficacyDone') === 'on',
      efficacyNotes: String(fd.get('efficacyNotes')).trim(),
      attendeeIds: existing ? (existing.attendeeIds || []) : []
    };

    if (existing) {
      const idx = state.trainings.findIndex(t => t.id === id);
      state.trainings[idx] = record;
    } else {
      state.trainings.unshift(record);
    }
    saveState();
    closeModal();
    toast('Treinamento salvo e indicadores atualizados!');
    render();
  }

  function deleteTraining(id) {
    if (!confirm('Deseja realmente excluir este treinamento?')) return;
    state.trainings = state.trainings.filter(t => t.id !== id);
    saveState();
    closeModal();
    toast('Treinamento excluído.');
    render();
  }

  // Digital Attendance Modal (checks off employees & syncs individual histories!)
  function openAttendanceModal(trainingId) {
    const tr = state.trainings.find(t => t.id === trainingId);
    if (!tr) return;
    const selected = new Set(tr.attendeeIds || []);
    openModal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">Lista de Presença Digital</h3>
          <div style="font-size:12px;color:var(--text-secondary);">${esc(tr.title)} · ${Ind.formatDateBR(tr.date)}</div>
        </div>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <div style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap;">
        <input type="search" class="input-control" style="flex:1;" placeholder="Filtrar colaborador na lista..." oninput="App.filterAttendanceList(this.value)" />
        <button type="button" class="btn btn-sm btn-dark" onclick="App.openPdfImportModal('${tr.id}')">✨ Ler PDF com IA</button>
        <button type="button" class="btn btn-sm btn-outline" onclick="App.printTrainingAttendance('${tr.id}')">Imprimir Lista (PDF)</button>
      </div>
      <form onsubmit="App.saveAttendance(event, '${tr.id}')">
        <div id="attCheckContainer" class="attendance-checklist">
          ${(state.employees || []).map(emp => `
            <label class="att-check-item" data-search="${esc((emp.name + ' ' + emp.sector + ' ' + emp.role).toLowerCase())}">
              <input type="checkbox" name="empId" value="${emp.id}" ${selected.has(emp.id) ? 'checked' : ''} />
              <div>
                <div style="font-weight:700;line-height:1.2;">${esc(emp.name)}</div>
                <div style="font-size:11px;color:var(--text-muted);">${esc(emp.role)} · ${esc(emp.sector)}</div>
              </div>
            </label>`).join('')}
        </div>
        <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="font-size:12px;color:var(--text-secondary);">
            Total manual (se houver avulsos sem cadastro):
            <input type="number" min="0" name="manualCount" class="input-control" style="width:82px;padding:5px 8px;margin-left:6px;" value="${tr.participantsCount || 0}" />
          </div>
          <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" name="markRealized" ${tr.status === 'Realizado' ? 'checked' : ''} />
            Marcar como Realizado
          </label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Fechar</button>
          <button type="submit" class="btn btn-primary">Salvar Presenças</button>
        </div>
      </form>`);
  }

  function filterAttendanceList(val) {
    const q = (val || '').toLowerCase();
    document.querySelectorAll('#attCheckContainer .att-check-item').forEach(el => {
      el.classList.toggle('hidden', q && !el.dataset.search.includes(q));
    });
  }

  function saveAttendance(evt, trainingId) {
    evt.preventDefault();
    const tr = state.trainings.find(t => t.id === trainingId);
    if (!tr) return;
    const fd = new FormData(evt.target);
    const ids = fd.getAll('empId');
    tr.attendeeIds = ids;
    const manual = Number(fd.get('manualCount')) || 0;
    tr.participantsCount = Math.max(manual, ids.length);
    if (fd.get('markRealized') === 'on') tr.status = 'Realizado';
    saveState();
    closeModal();
    toast(`Presenças salvas (${tr.participantsCount} participantes)!`);
    render();
  }

  // =========================================================================
  // LEITOR DE LISTA DE PRESENÇA EM PDF / FOTO COM IA (GOOGLE GEMINI)
  // =========================================================================

  let aiPdfDraft = null;

  function openPdfImportModal(trainingId, forcedTab) {
    const tr = trainingId ? state.trainings.find(t => t.id === trainingId) : null;
    const hasKey = Boolean((state.settings.geminiApiKey || '').trim());
    const defaultTab = forcedTab || (state.settings.geminiMode === 'web-free' ? 'web-free' : 'api-free');
    const activeModel = state.settings.geminiModel || (AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite');
    aiPdfDraft = {
      trainingId: tr ? tr.id : null,
      result: null,
      applyMetadata: !tr,
      markRealized: true,
      modeTab: defaultTab
    };

    openModal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">✨ Importar Lista de Presença em PDF / Foto (Gemini Gratuito)</h3>
          <div style="font-size:12px;color:var(--text-secondary);">
            ${tr ? `Treinamento selecionado: <strong>${esc(tr.title)}</strong> (${Ind.formatDateBR(tr.date)})` : 'Envie o PDF ou foto da lista assinada para criar o treinamento e preencher os participantes automaticamente usando o Gemini Gratuito.'}
          </div>
        </div>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>

      <div class="ai-mode-tabs" style="margin-bottom:14px;" role="tablist" aria-label="Escolha o método gratuito do Gemini">
        <button type="button" class="ai-mode-tab ${defaultTab === 'api-free' ? 'active' : ''}" onclick="App.switchPdfImportMode('api-free')">
          <strong>⚡ Leitura Automática (API Gratuita)</strong>
          <span>Usa sua chave gratuita do Google AI Studio</span>
        </button>
        <button type="button" class="ai-mode-tab ${defaultTab === 'web-free' ? 'active' : ''}" onclick="App.switchPdfImportMode('web-free')">
          <strong>💬 Gemini Web Gratuito (Sem Chave)</strong>
          <span>100% grátis usando gemini.google.com</span>
        </button>
      </div>

      ${!tr ? `
        <div class="form-field" style="margin-bottom:14px;">
          <label>Destino dos participantes lidos:</label>
          <select id="pdfTargetTrainingSelect" class="select-control" onchange="App.setPdfTargetTraining(this.value)">
            <option value="">+ Criar novo treinamento automaticamente com os dados do PDF</option>
            ${(state.trainings || []).map(item => `<option value="${item.id}">Vincular a: ${esc(item.title)} (${Ind.formatDateBR(item.date)})</option>`).join('')}
          </select>
        </div>` : ''}

      <div id="pdfApiFreeSection" class="${defaultTab === 'api-free' ? '' : 'hidden'}">
        ${!hasKey ? `
          <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:14px;padding:12px 14px;margin-bottom:14px;">
            <div style="font-size:12.5px;font-weight:700;color:#92400E;margin-bottom:6px;">🔑 Configure sua Chave Gratuita do Google Gemini (sem cartão de crédito)</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="inlineGeminiKey" type="password" class="input-control" style="flex:1;min-width:200px;" placeholder="Cole aqui sua chave gratuita do Google AI Studio (AIzaSy...)" />
              <button type="button" class="btn btn-sm btn-dark" onclick="App.saveInlineGeminiKey()">Salvar Chave Grátis</button>
            </div>
            <div style="font-size:11px;color:#78350F;margin-top:6px;">
              Não tem versão paga? Sem problema! <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:var(--brand-blue);font-weight:700;">Gere uma chave 100% gratuita no Google AI Studio ↗</a> ou clique na aba <strong>"Gemini Web Gratuito (Sem Chave)"</strong> acima.
            </div>
          </div>` : `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:12px;padding:8px 12px;margin-bottom:14px;font-size:12px;color:#166534;">
            <span><strong>✓ Gemini Gratuito (Free Tier) conectado</strong> · Modelo: <code>${esc(activeModel)}</code></span>
            <button type="button" class="btn btn-sm btn-outline" onclick="App.closeModal();App.navigate('configuracoes')">Configurar</button>
          </div>`}



      <label class="ai-dropzone" for="pdfAttendanceFileInput">
        <div class="ai-dropzone-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/></svg>
        </div>
        <strong style="font-size:14.5px;color:var(--text-primary);">Clique para selecionar o PDF ou Foto da Lista de Presença</strong>
        <span style="font-size:12px;color:var(--text-secondary);">Aceita PDF (várias páginas), JPG ou PNG — listas impressas ou manuscritas (até 18 MB).</span>
        <input id="pdfAttendanceFileInput" type="file" accept=".pdf,application/pdf,image/*" style="display:none;" onchange="App.handlePdfFileSelected(event)" />
      </label>
      </div>

      <div id="pdfWebFreeSection" class="${defaultTab === 'web-free' ? '' : 'hidden'}">
        <div class="ai-free-info-box" style="margin-bottom:12px;">
          <strong>Use o Gemini Web Gratuito sem criar nenhuma chave API:</strong>
          <ol style="margin:6px 0 0 18px;padding:0;font-size:12px;line-height:1.55;">
            <li>Clique em <strong>Copiar Prompt Pronto</strong> abaixo e abra o <strong>gemini.google.com</strong> (conta Google gratuita).</li>
            <li>Anexe o PDF ou foto da lista de presença no chat do Gemini, cole o prompt e envie.</li>
            <li>Copie o texto JSON que o Gemini responder, cole na caixa abaixo e clique em <strong>Carregar para Revisão</strong>.</li>
          </ol>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button type="button" class="btn btn-sm btn-primary" onclick="App.copyGeminiFreePrompt()">1. Copiar Prompt Pronto</button>
            <a href="https://gemini.google.com" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">2. Abrir Gemini Gratuito ↗</a>
          </div>
        </div>
        <div class="form-field" style="margin-bottom:10px;">
          <label>3. Cole aqui a resposta do Gemini Gratuito (JSON):</label>
          <textarea id="manualGeminiJsonInput" class="input-control" rows="6" placeholder='Cole aqui o bloco {"training": {...}, "participants": [...]} retornado pelo Gemini...'></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-primary" onclick="App.processManualGeminiJson()">Carregar Participantes para Revisão →</button>
        </div>
      </div>

      <div id="aiPdfStatusArea"></div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
      </div>`, true);
  }

  function switchPdfImportMode(tab) {
    if (!aiPdfDraft) return;
    openPdfImportModal(aiPdfDraft.trainingId || null, tab === 'web-free' ? 'web-free' : 'api-free');
  }

  async function copyGeminiFreePrompt() {
    const promptText = AI?.getPromptText ? AI.getPromptText() : '';
    if (!promptText) return;
    try {
      await navigator.clipboard.writeText(promptText);
      toast('Prompt copiado! Agora anexe a lista no gemini.google.com e cole o prompt.');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('Prompt copiado! Agora cole no gemini.google.com junto com a lista.');
    }
  }

  function processManualGeminiJson() {
    if (!aiPdfDraft) return;
    const raw = (document.getElementById('manualGeminiJsonInput')?.value || '').trim();
    const statusArea = document.getElementById('aiPdfStatusArea');
    if (!raw) {
      toast('Cole a resposta JSON retornada pelo Gemini antes de continuar.');
      return;
    }
    try {
      const extracted = AI.parseManualGeminiResponse(raw, state.employees, 'Lista via Gemini Web Gratuito');
      aiPdfDraft.result = extracted;
      renderPdfReviewStage();
    } catch (err) {
      if (statusArea) {
        statusArea.innerHTML = `
          <div class="ai-status-box" style="background:#FFF1F2;border-color:#FECDD3;color:#9F1239;margin-top:10px;">
            <div>
              <strong style="font-size:13px;">Não foi possível ler o JSON colado</strong>
              <div style="font-size:12px;margin-top:3px;">${esc(err?.message || 'Verifique se copiou a resposta completa do Gemini.')}</div>
            </div>
          </div>`;
      }
    }
  }

  function setPdfTargetTraining(val) {
    if (!aiPdfDraft) return;
    aiPdfDraft.trainingId = val || null;
    aiPdfDraft.applyMetadata = !val;
  }

  function saveInlineGeminiKey() {
    const inp = document.getElementById('inlineGeminiKey');
    const val = (inp?.value || '').trim();
    if (!val) { toast('Cole uma chave gratuita válida do Gemini.'); return; }
    state.settings.geminiApiKey = val;
    state.settings.geminiMode = 'api-free';
    saveState();
    toast('Chave gratuita do Gemini salva! Agora selecione o PDF.');
    openPdfImportModal(aiPdfDraft?.trainingId || null, 'api-free');
  }

  async function handlePdfFileSelected(evt) {
    const file = evt.target.files?.[0];
    if (!file || !aiPdfDraft) return;
    const statusArea = document.getElementById('aiPdfStatusArea');
    if (statusArea) {
      statusArea.innerHTML = `
        <div class="ai-status-box">
          <div class="ai-spinner"></div>
          <div>
            <strong style="font-size:13px;">Lendo "${esc(file.name)}" com IA (Google Gemini)...</strong>
            <div style="font-size:11.5px;color:var(--text-secondary);">Identificando nomes, cargos, setores e assinaturas. Aguarde alguns segundos.</div>
          </div>
        </div>`;
    }

    try {
      const extracted = await AI.extractFromFile(file, state.settings, state.employees);
      aiPdfDraft.result = extracted;
      renderPdfReviewStage();
    } catch (err) {
      if (statusArea) {
        statusArea.innerHTML = `
          <div class="ai-status-box" style="background:#FFF1F2;border-color:#FECDD3;color:#9F1239;">
            <div>
              <strong style="font-size:13px;">Não foi possível ler o arquivo</strong>
              <div style="font-size:12px;margin-top:3px;">${esc(err?.message || 'Erro ao processar PDF.')}</div>
            </div>
          </div>`;
      }
    }
  }

  function renderPdfReviewStage() {
    if (!aiPdfDraft || !aiPdfDraft.result) return;
    const res = aiPdfDraft.result;
    const tr = aiPdfDraft.trainingId ? state.trainings.find(t => t.id === aiPdfDraft.trainingId) : null;
    const meta = res.training || {};
    const includedCount = res.participants.filter(p => p.included).length;
    const lowConfCount = res.participants.filter(p => p.included && p.confidence !== 'alta').length;
    const newEmpCount = res.participants.filter(p => p.included && !p.matchedEmployeeId).length;

    openModal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">✅ Participantes Preenchidos pela IA — Revisão Necessária</h3>
          <div style="font-size:12px;color:var(--text-secondary);">
            Arquivo: <strong>${esc(res.fileName)}</strong> (${res.fileSizeKB} KB) · Modelo: <code>${esc(res.modelUsed)}</code>
          </div>
        </div>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>

      <div class="ai-review-banner">
        <strong>⚠ Revisão obrigatória antes de salvar</strong>
        A IA identificou e preencheu automaticamente <strong>${includedCount} participante(s)</strong>
        (${includedCount - newEmpCount} já cadastrados e ${newEmpCount} novo(s) colaborador(es)).
        ${lowConfCount ? `<b>${lowConfCount} linha(s) destacada(s) em amarelo</b> possuem escrita manuscrita com confiança média/baixa — confira a grafia abaixo antes de confirmar.` : 'Confira rapidamente os nomes, cargos e setores abaixo antes de confirmar.'}
      </div>

      ${!tr ? `
        <div style="background:#F8FAFD;border:1px solid var(--border-soft);border-radius:14px;padding:12px 14px;margin-bottom:14px;">
          <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:8px;">Dados do Treinamento extraídos do cabeçalho do PDF (edite se necessário):</div>
          <div class="form-grid">
            <div class="form-field full"><label>Tema do Treinamento *</label><input id="pdfMetaTitle" class="input-control" value="${esc(meta.title || res.fileName.replace(/\.[^.]+$/, ''))}" /></div>
            <div class="form-field"><label>Facilitador</label><input id="pdfMetaFacilitator" class="input-control" value="${esc(meta.facilitator || 'NEPH')}" /></div>
            <div class="form-field"><label>Data</label><input id="pdfMetaDate" type="date" class="input-control" value="${esc(meta.date || todayIso)}" /></div>
            <div class="form-field"><label>Carga Horária (h)</label><input id="pdfMetaDuration" type="number" step="0.05" class="input-control" value="${meta.durationHours || 1}" /></div>
            <div class="form-field"><label>Local</label><input id="pdfMetaLocation" class="input-control" value="${esc(meta.location || 'CET "Vera Tripeno Fernandes"')}" /></div>
          </div>
        </div>` : `
        <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:12.5px;color:#1E3A8A;">
          Vinculando participantes ao treinamento: <strong>${esc(tr.title)}</strong> (${Ind.formatDateBR(tr.date)})
        </div>`}

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:13px;">Participantes Extraídos (${includedCount} selecionados)</strong>
        <button type="button" class="btn btn-sm btn-outline" onclick="App.addManualPdfRow()">+ Adicionar participante faltante</button>
      </div>

      <div class="ai-review-table-wrap">
        <table class="ai-review-table">
          <thead>
            <tr>
              <th style="width:36px;">Usar</th>
              <th>Nome Completo</th>
              <th style="width:155px;">Cargo / Categoria</th>
              <th style="width:135px;">Setor</th>
              <th style="width:118px;">Status / IA</th>
            </tr>
          </thead>
          <tbody>
            ${res.participants.length ? res.participants.map((p, idx) => {
              const isLow = p.confidence !== 'alta';
              const confBadge = p.confidence === 'alta'
                ? '<span class="badge badge-green">Alta</span>'
                : p.confidence === 'media'
                  ? '<span class="badge badge-amber">Conferir</span>'
                  : '<span class="badge badge-rose">Revisar!</span>';
              const matchBadge = p.matchedEmployeeId
                ? '<div style="font-size:10px;color:#166534;margin-top:2px;">✓ Já cadastrado</div>'
                : '<div style="font-size:10px;color:#1D4ED8;margin-top:2px;">+ Novo cadastro</div>';
              return `
                <tr class="${isLow ? 'row-low-conf' : ''}">
                  <td style="text-align:center;">
                    <input type="checkbox" ${p.included ? 'checked' : ''} onchange="App.togglePdfRow(${idx}, this.checked)" />
                  </td>
                  <td>
                    <input type="text" value="${esc(p.name)}" onchange="App.updatePdfRowField(${idx}, 'name', this.value)" />
                    ${p.note ? `<div style="font-size:10.5px;color:#92400E;margin-top:2px;">${esc(p.note)}</div>` : ''}
                  </td>
                  <td><input type="text" value="${esc(p.role)}" placeholder="Cargo..." onchange="App.updatePdfRowField(${idx}, 'role', this.value)" /></td>
                  <td><input type="text" value="${esc(p.sector)}" placeholder="Setor..." onchange="App.updatePdfRowField(${idx}, 'sector', this.value)" /></td>
                  <td>${confBadge}${matchBadge}</td>
                </tr>`;
            }).join('') : '<tr><td colspan="5" style="text-align:center;padding:18px;color:var(--text-muted);">Nenhum nome foi identificado neste PDF. Você pode adicionar manualmente acima.</td></tr>'}
          </tbody>
        </table>
      </div>

      <label class="ai-confirm-box">
        <input id="aiReviewConfirmedCheckbox" type="checkbox" />
        <span>Confirmo que revisei os nomes, cargos e setores preenchidos automaticamente pela IA e autorizo aplicar no treinamento e nos indicadores.</span>
      </label>

      <div class="modal-footer" style="justify-content:space-between;">
        <button type="button" class="btn btn-outline" onclick="App.openPdfImportModal(${aiPdfDraft.trainingId ? `'${aiPdfDraft.trainingId}'` : 'null'})">← Enviar outro PDF</button>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
          <button type="button" class="btn btn-primary" onclick="App.confirmPdfReviewAndApply()">Confirmar Revisão e Salvar (${includedCount})</button>
        </div>
      </div>`, true);
  }

  function togglePdfRow(idx, checked) {
    if (!aiPdfDraft?.result?.participants?.[idx]) return;
    aiPdfDraft.result.participants[idx].included = checked;
    renderPdfReviewStage();
  }

  function updatePdfRowField(idx, field, val) {
    if (!aiPdfDraft?.result?.participants?.[idx]) return;
    const row = aiPdfDraft.result.participants[idx];
    row[field] = String(val || '').trim();
    if (field === 'name') {
      const matched = AI.findBestEmployeeMatch(row.name, state.employees);
      row.matchedEmployeeId = matched ? matched.id : null;
      row.confidence = 'alta';
      row.note = 'Revisado manualmente';
    }
  }

  function addManualPdfRow() {
    if (!aiPdfDraft?.result) return;
    aiPdfDraft.result.participants.push({
      rowId: uid('airow'),
      included: true,
      name: '',
      extractedName: '',
      role: '',
      sector: '',
      signed: true,
      confidence: 'alta',
      note: 'Adicionado manualmente',
      matchedEmployeeId: null
    });
    renderPdfReviewStage();
  }

  function confirmPdfReviewAndApply() {
    if (!aiPdfDraft?.result) return;
    const confirmCb = document.getElementById('aiReviewConfirmedCheckbox');
    if (confirmCb && !confirmCb.checked) {
      toast('Marque a caixa confirmando que você revisou a lista antes de salvar.');
      confirmCb.focus();
      return;
    }

    const res = aiPdfDraft.result;
    const selectedRows = res.participants.filter(p => p.included && String(p.name || '').trim());
    const attendeeIdsSet = new Set();
    let newEmpsAdded = 0;

    selectedRows.forEach(p => {
      const cleanName = String(p.name).trim();
      let emp = p.matchedEmployeeId ? state.employees.find(e => e.id === p.matchedEmployeeId) : null;
      if (!emp) emp = AI.findBestEmployeeMatch(cleanName, state.employees);
      if (!emp) {
        emp = {
          id: uid('emp'),
          name: cleanName,
          role: p.role || 'Colaborador(a)',
          sector: p.sector || 'NEPH',
          admissionDate: todayIso,
          status: 'Ativo',
          integrationDone: true,
          notes: `Cadastrado via leitura PDF (${res.fileName})`
        };
        state.employees.push(emp);
        newEmpsAdded++;
      }
      attendeeIdsSet.add(emp.id);
    });
    state.employees.sort((a, b) => a.name.localeCompare(b.name));

    let targetTr = aiPdfDraft.trainingId ? state.trainings.find(t => t.id === aiPdfDraft.trainingId) : null;
    if (!targetTr) {
      const titleVal = (document.getElementById('pdfMetaTitle')?.value || res.training?.title || res.fileName).trim();
      const facVal = (document.getElementById('pdfMetaFacilitator')?.value || res.training?.facilitator || 'NEPH').trim();
      const dateVal = document.getElementById('pdfMetaDate')?.value || res.training?.date || todayIso;
      const durVal = Number(document.getElementById('pdfMetaDuration')?.value || res.training?.durationHours || 1) || 1;
      const locVal = (document.getElementById('pdfMetaLocation')?.value || res.training?.location || 'CET "Vera Tripeno Fernandes"').trim();

      const effD = new Date(dateVal + 'T12:00:00');
      effD.setDate(effD.getDate() + 30);
      const effIso = `${effD.getFullYear()}-${pad(effD.getMonth() + 1)}-${pad(effD.getDate())}`;

      targetTr = {
        id: uid('tr'),
        title: titleVal,
        category: res.training?.category || 'Treinamento',
        mandatoryId: '',
        facilitator: facVal,
        sector: 'NEPH',
        targetAudience: res.training?.targetAudience || 'Equipe Multiprofissional',
        location: locVal,
        date: dateVal,
        time: res.training?.time || '14:00',
        durationHours: durVal,
        participantsCount: attendeeIdsSet.size,
        bebeGestantes: 0, bebeAcompanhantes: 0, bebeProfissionais: 0,
        status: 'Realizado',
        reactionScore: null,
        objectives: res.training?.objectives || '',
        methodology: res.training?.methodology || 'Teórico-Prático',
        efficacyDueDate: effIso,
        efficacyDone: false,
        efficacyNotes: '',
        attendeeIds: Array.from(attendeeIdsSet),
        pdfSourceFile: res.fileName,
        pdfReviewedAt: todayIso
      };
      state.trainings.unshift(targetTr);
    } else {
      const merged = new Set([...(targetTr.attendeeIds || []), ...attendeeIdsSet]);
      targetTr.attendeeIds = Array.from(merged);
      targetTr.participantsCount = Math.max(Number(targetTr.participantsCount) || 0, targetTr.attendeeIds.length);
      targetTr.status = 'Realizado';
      targetTr.pdfSourceFile = res.fileName;
      targetTr.pdfReviewedAt = todayIso;
    }

    aiPdfDraft = null;
    saveState();
    closeModal();
    toast(`Revisão confirmada! ${attendeeIdsSet.size} participantes aplicados (${newEmpsAdded} novo(s) cadastro(s)).`);
    render();
  }

  function setGeminiSettingsMode(mode) {
    const cleanMode = mode === 'web-free' ? 'web-free' : 'api-free';
    const modeInput = document.getElementById('geminiModeInput');
    const apiPanel = document.getElementById('geminiApiFreePanel');
    const webPanel = document.getElementById('geminiWebFreePanel');
    if (modeInput) modeInput.value = cleanMode;
    if (apiPanel) apiPanel.classList.toggle('hidden', cleanMode !== 'api-free');
    if (webPanel) webPanel.classList.toggle('hidden', cleanMode !== 'web-free');
    document.querySelectorAll('.ai-mode-tabs .ai-mode-tab').forEach((btn, idx) => {
      btn.classList.toggle('active', (idx === 0 && cleanMode === 'api-free') || (idx === 1 && cleanMode === 'web-free'));
    });
  }

  function saveGeminiSettings(evt) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const mode = String(fd.get('geminiMode') || 'api-free') === 'web-free' ? 'web-free' : 'api-free';
    state.settings.geminiMode = mode;
    if (fd.has('geminiApiKey')) {
      state.settings.geminiApiKey = String(fd.get('geminiApiKey') || '').trim();
    }
    if (fd.has('geminiModel')) {
      state.settings.geminiModel = String(fd.get('geminiModel') || (AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite'));
    }
    saveState();
    toast(mode === 'web-free'
      ? 'Modo Gemini Web Gratuito salvo como padrão!'
      : 'Configuração do Google Gemini Gratuito salva!');
    render();
  }

  async function testGeminiSettings() {
    const out = document.getElementById('geminiTestResult');
    const keyInput = document.getElementById('geminiKeyInput');
    const modelSelect = document.getElementById('geminiModelSelect');
    const key = (keyInput?.value || state.settings.geminiApiKey || '').trim();
    const model = modelSelect?.value || state.settings.geminiModel || (AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite');
    if (out) out.innerHTML = '<span style="color:var(--text-secondary);">Testando conexão com Google Gemini Gratuito (Free Tier)...</span>';
    try {
      const res = await AI.testGeminiToken(key, model);
      const used = res?.modelUsed || model;
      if (used && state.settings.geminiModel !== used) {
        state.settings.geminiModel = used;
        saveState();
        if (modelSelect && Array.from(modelSelect.options).some(o => o.value === used)) {
          modelSelect.value = used;
        }
      }
      if (out) {
        out.innerHTML = `<span style="color:#166534;font-weight:700;">✓ Conexão gratuita validada com sucesso! Modelo ativo: <code>${esc(used)}</code>. Pronto para ler listas em PDF.</span>`;
      }
      toast(`Gemini Gratuito validado (${used})!`);
    } catch (err) {
      if (out) out.innerHTML = `<span style="color:#9F1239;font-weight:700;">✕ Falha: ${esc(err?.message || 'Chave inválida')}</span>`;
    }
  }

  // Certificate Modal
  function openCertificateModal(trainingId) {
    const tr = state.trainings.find(t => t.id === trainingId);
    if (!tr) return;
    const linkedEmps = (state.employees || []).filter(e => (tr.attendeeIds || []).includes(e.id));
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Emitir Certificado Digital (PDF)</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:14px;">
        Capacitação: <strong>${esc(tr.title)}</strong> (${Ind.formatDateBR(tr.date)} · ${Ind.formatNumberBR(tr.durationHours, 2)}h)
      </p>
      <div class="form-field" style="margin-bottom:14px;">
        <label>Digite o nome do participante (ou escolha abaixo)</label>
        <div style="display:flex;gap:8px;">
          <input id="certCustomName" class="input-control" style="flex:1;" placeholder="Nome completo do colaborador..." />
          <button class="btn btn-primary" onclick="App.printCertificateFor('${tr.id}', document.getElementById('certCustomName').value)">Gerar PDF</button>
        </div>
      </div>
      ${linkedEmps.length ? `
        <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:8px;">Participantes confirmados na lista digital:</div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
          ${linkedEmps.map(e => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:var(--bg-subtle);border-radius:12px;">
              <div><strong>${esc(e.name)}</strong> <span style="font-size:11.5px;color:var(--text-muted);">· ${esc(e.sector)}</span></div>
              <button class="btn btn-sm btn-outline" onclick="App.printCertificateFor('${tr.id}', '${esc(e.name)}')">Emitir PDF</button>
            </div>`).join('')}
        </div>` : ''}
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="App.closeModal()">Fechar</button>
      </div>`);
  }

  function printCertificateFor(trainingId, name) {
    const tr = state.trainings.find(t => t.id === trainingId);
    if (!tr) return;
    Rep.printCertificate(state, tr, (name || '').trim() || 'Participante');
  }

  // PIH Action Modal
  function openPihModal(id) {
    const ex = id ? state.pihActions.find(p => p.id === id) : null;
    const p = ex || { id: '', reference: `Trimestre atual (${now.getFullYear()})`, action: '', projectGroup: 'Humanização Assistencial', development: '', results: '', fragilities: '', nextSteps: '', status: 'Em andamento' };
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${ex ? 'Editar Ação do PIH' : 'Nova Ação / Projeto de Humanização'}</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.savePih(event, '${esc(p.id)}')" class="form-grid">
        <div class="form-field">
          <label>Referência / Período</label>
          <input name="reference" class="input-control" value="${esc(p.reference)}" required />
        </div>
        <div class="form-field">
          <label>Eixo / Grupo</label>
          <input name="projectGroup" class="input-control" value="${esc(p.projectGroup)}" />
        </div>
        <div class="form-field full">
          <label>Ação / Projeto *</label>
          <input name="action" class="input-control" value="${esc(p.action)}" required />
        </div>
        <div class="form-field full">
          <label>Desenvolvimento</label>
          <textarea name="development" class="textarea-control">${esc(p.development)}</textarea>
        </div>
        <div class="form-field full">
          <label>Resultados Alcançados</label>
          <textarea name="results" class="textarea-control">${esc(p.results)}</textarea>
        </div>
        <div class="form-field full">
          <label>Fragilidades, Vulnerabilidades ou Problemas Encontrados</label>
          <textarea name="fragilities" class="textarea-control" rows="2">${esc(p.fragilities)}</textarea>
        </div>
        <div class="form-field full">
          <label>Desdobramentos</label>
          <textarea name="nextSteps" class="textarea-control" rows="2">${esc(p.nextSteps)}</textarea>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select-control">
            ${['Em andamento', 'Concluída', 'Permanente', 'Planejada'].map(s => `<option value="${s}" ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="modal-footer form-field full" style="flex-direction:row;justify-content:space-between;">
          <div>${ex ? `<button type="button" class="btn btn-danger-soft" onclick="App.deletePih('${ex.id}')">Excluir</button>` : ''}</div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar Ação</button>
          </div>
        </div>
      </form>`);
  }

  function savePih(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const rec = {
      id: id || uid('pih'),
      reference: fd.get('reference'),
      projectGroup: fd.get('projectGroup'),
      action: fd.get('action'),
      development: fd.get('development'),
      results: fd.get('results'),
      fragilities: fd.get('fragilities'),
      nextSteps: fd.get('nextSteps'),
      status: fd.get('status')
    };
    const idx = state.pihActions.findIndex(p => p.id === id);
    if (idx >= 0) state.pihActions[idx] = rec; else state.pihActions.unshift(rec);
    saveState();
    closeModal();
    toast('Ação do PIH salva!');
    render();
  }

  function deletePih(id) {
    if (!confirm('Excluir esta ação do PIH?')) return;
    state.pihActions = state.pihActions.filter(p => p.id !== id);
    saveState();
    closeModal();
    render();
  }

  // Meeting (CIH / GTH) Modal
  function openMeetingModal(id) {
    const ex = id ? state.meetings.find(m => m.id === id) : null;
    const m = ex || { id: '', date: todayIso, time: '10:00', group: 'Reunião GTH', topic: '', agenda: '', outcomes: '', participantsCount: 10, status: 'Agendada' };
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${ex ? 'Editar Reunião / Ata' : 'Nova Reunião CIH / GTH'}</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.saveMeeting(event, '${esc(m.id)}')" class="form-grid">
        <div class="form-field">
          <label>Grupo / Comitê</label>
          <select name="group" class="select-control">
            ${['Reunião GTH', 'Reunião CIH', 'Reunião Alta Responsável', 'Reunião NSP / Qualidade', 'Visita Técnica'].map(g =>
              `<option value="${g}" ${m.group === g ? 'selected' : ''}>${g}</option>`
            ).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select-control">
            ${['Agendada', 'Realizada'].map(s => `<option value="${s}" ${m.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Data *</label>
          <input type="date" name="date" class="input-control" value="${esc(m.date)}" required />
        </div>
        <div class="form-field">
          <label>Horário</label>
          <input name="time" class="input-control" value="${esc(m.time)}" />
        </div>
        <div class="form-field full">
          <label>Tema / Assunto Principal *</label>
          <input name="topic" class="input-control" value="${esc(m.topic)}" required />
        </div>
        <div class="form-field full">
          <label>Breve Descrição do Encontro / Pauta</label>
          <textarea name="agenda" class="textarea-control" rows="4">${esc(m.agenda)}</textarea>
        </div>
        <div class="form-field full">
          <label>Desdobramentos / Encaminhamentos</label>
          <textarea name="outcomes" class="textarea-control" rows="3">${esc(m.outcomes)}</textarea>
        </div>
        <div class="form-field">
          <label>Nº Participantes</label>
          <input type="number" min="0" name="participantsCount" class="input-control" value="${m.participantsCount || 0}" />
        </div>
        <div class="modal-footer form-field full" style="flex-direction:row;justify-content:space-between;">
          <div>${ex ? `<button type="button" class="btn btn-danger-soft" onclick="App.deleteMeeting('${ex.id}')">Excluir</button>` : ''}</div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar Ata</button>
          </div>
        </div>
      </form>`);
  }

  function saveMeeting(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const rec = {
      id: id || uid('mt'),
      group: fd.get('group'),
      status: fd.get('status'),
      date: fd.get('date'),
      time: fd.get('time'),
      topic: fd.get('topic'),
      agenda: fd.get('agenda'),
      outcomes: fd.get('outcomes'),
      participantsCount: Number(fd.get('participantsCount')) || 0
    };
    const idx = state.meetings.findIndex(m => m.id === id);
    if (idx >= 0) state.meetings[idx] = rec; else state.meetings.unshift(rec);
    saveState();
    closeModal();
    toast('Reunião/Ata registrada!');
    render();
  }

  function deleteMeeting(id) {
    if (!confirm('Excluir este registro de reunião?')) return;
    state.meetings = state.meetings.filter(m => m.id !== id);
    saveState();
    closeModal();
    render();
  }

  // Bebê a Bordo Survey Modal
  function openBebeModal(id) {
    const ex = id ? state.bebeSurveys.find(s => s.id === id) : null;
    const sv = ex || {
      id: '', date: todayIso, time: '14:30', gestantes: 6, acompanhantes: 5, profissionais: 2,
      preFirstPregnancyYes: 4, preFirstPregnancyNo: 2,
      prePreferenceNormal: 3, prePreferenceCesarean: 2, prePreferenceDoubt: 1,
      channelInstagram: 3, channelUBS: 2, channelFriend: 1, channelFacebook: 0, channelSite: 0, channelOther: 0,
      postNormal25: 1, postNormal50: 1, postNormal75: 2, postNormal100: 2,
      postCesarean25: 2, postCesarean50: 2, postCesarean75: 1, postCesarean100: 1,
      metExpectationsYes: 6, metExpectationsNo: 0, wouldRecommendYes: 6, wouldRecommendNo: 0, comments: ''
    };
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Pesquisa Programa Bebê a Bordo</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.saveBebeSurvey(event, '${esc(sv.id)}')" class="form-grid">
        <div class="form-field"><label>Data *</label><input type="date" name="date" class="input-control" value="${sv.date}" required /></div>
        <div class="form-field"><label>Horário</label><input name="time" class="input-control" value="${esc(sv.time)}" /></div>
        <div class="form-field"><label>Total de Gestantes</label><input type="number" min="0" name="gestantes" class="input-control" value="${sv.gestantes}" /></div>
        <div class="form-field"><label>Acompanhantes</label><input type="number" min="0" name="acompanhantes" class="input-control" value="${sv.acompanhantes}" /></div>
        <div class="form-field"><label>Profissionais</label><input type="number" min="0" name="profissionais" class="input-control" value="${sv.profissionais}" /></div>
        <div class="form-field"><label>1ª Gestação (Sim / Não)</label>
          <div style="display:flex;gap:6px;">
            <input type="number" min="0" name="preFirstPregnancyYes" class="input-control" style="width:50%;" placeholder="Sim" value="${sv.preFirstPregnancyYes}" />
            <input type="number" min="0" name="preFirstPregnancyNo" class="input-control" style="width:50%;" placeholder="Não" value="${sv.preFirstPregnancyNo}" />
          </div>
        </div>
        <div class="form-field full"><label>Pré-Visita · Preferência de Parto (Normal / Cesárea / Dúvida)</label>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <input type="number" min="0" name="prePreferenceNormal" class="input-control" value="${sv.prePreferenceNormal}" title="Normal" />
            <input type="number" min="0" name="prePreferenceCesarean" class="input-control" value="${sv.prePreferenceCesarean}" title="Cesárea" />
            <input type="number" min="0" name="prePreferenceDoubt" class="input-control" value="${sv.prePreferenceDoubt}" title="Dúvida" />
          </div>
        </div>
        <div class="form-field full"><label>Como conheceu (Instagram / UBS / Amigo-Família)</label>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <input type="number" min="0" name="channelInstagram" class="input-control" value="${sv.channelInstagram}" />
            <input type="number" min="0" name="channelUBS" class="input-control" value="${sv.channelUBS}" />
            <input type="number" min="0" name="channelFriend" class="input-control" value="${sv.channelFriend}" />
          </div>
        </div>
        <div class="form-field"><label>Atendeu expectativas (Sim / Não)</label>
          <div style="display:flex;gap:6px;">
            <input type="number" min="0" name="metExpectationsYes" class="input-control" style="width:50%;" value="${sv.metExpectationsYes}" />
            <input type="number" min="0" name="metExpectationsNo" class="input-control" style="width:50%;" value="${sv.metExpectationsNo}" />
          </div>
        </div>
        <div class="form-field"><label>Recomendaria (Sim / Não)</label>
          <div style="display:flex;gap:6px;">
            <input type="number" min="0" name="wouldRecommendYes" class="input-control" style="width:50%;" value="${sv.wouldRecommendYes}" />
            <input type="number" min="0" name="wouldRecommendNo" class="input-control" style="width:50%;" value="${sv.wouldRecommendNo}" />
          </div>
        </div>
        <div class="form-field full"><label>Observações / Sugestões das Gestantes</label>
          <textarea name="comments" class="textarea-control" rows="3">${esc(sv.comments)}</textarea>
        </div>
        <div class="modal-footer form-field full" style="flex-direction:row;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar Pesquisa</button>
        </div>
      </form>`);
  }

  function saveBebeSurvey(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const ex = id ? state.bebeSurveys.find(s => s.id === id) : null;
    const rec = Object.assign({
      channelFacebook: 0, channelSite: 0, channelOther: 0,
      postNormal25: 0, postNormal50: 1, postNormal75: 2, postNormal100: 2,
      postCesarean25: 2, postCesarean50: 1, postCesarean75: 1, postCesarean100: 0
    }, ex || {}, {
      id: id || uid('bb'),
      date: fd.get('date'),
      time: fd.get('time'),
      gestantes: Number(fd.get('gestantes')) || 0,
      acompanhantes: Number(fd.get('acompanhantes')) || 0,
      profissionais: Number(fd.get('profissionais')) || 0,
      preFirstPregnancyYes: Number(fd.get('preFirstPregnancyYes')) || 0,
      preFirstPregnancyNo: Number(fd.get('preFirstPregnancyNo')) || 0,
      prePreferenceNormal: Number(fd.get('prePreferenceNormal')) || 0,
      prePreferenceCesarean: Number(fd.get('prePreferenceCesarean')) || 0,
      prePreferenceDoubt: Number(fd.get('prePreferenceDoubt')) || 0,
      channelInstagram: Number(fd.get('channelInstagram')) || 0,
      channelUBS: Number(fd.get('channelUBS')) || 0,
      channelFriend: Number(fd.get('channelFriend')) || 0,
      metExpectationsYes: Number(fd.get('metExpectationsYes')) || 0,
      metExpectationsNo: Number(fd.get('metExpectationsNo')) || 0,
      wouldRecommendYes: Number(fd.get('wouldRecommendYes')) || 0,
      wouldRecommendNo: Number(fd.get('wouldRecommendNo')) || 0,
      comments: fd.get('comments')
    });
    const idx = state.bebeSurveys.findIndex(s => s.id === id);
    if (idx >= 0) state.bebeSurveys[idx] = rec; else state.bebeSurveys.unshift(rec);
    saveState();
    closeModal();
    toast('Pesquisa Bebê a Bordo salva!');
    render();
  }

  // Employee CRUD & Dossier Modal
  function openEmployeeModal(id) {
    const ex = id ? state.employees.find(e => e.id === id) : null;
    const emp = ex || { id: '', name: '', role: 'Enfermeiro(a)', sector: 'Unidade III', admissionDate: todayIso, status: 'Ativo', integrationDone: false, notes: '' };
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${ex ? 'Editar Colaborador' : 'Cadastrar Colaborador'}</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.saveEmployee(event, '${esc(emp.id)}')" class="form-grid">
        <div class="form-field full"><label>Nome Completo *</label><input name="name" class="input-control" value="${esc(emp.name)}" required /></div>
        <div class="form-field"><label>Cargo / Categoria *</label><input name="role" class="input-control" value="${esc(emp.role)}" required /></div>
        <div class="form-field"><label>Setor</label>
          <select name="sector" class="select-control">
            ${window.NEPH_SECTORS.map(s => `<option value="${s}" ${emp.sector === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field"><label>Data de Admissão</label><input type="date" name="admissionDate" class="input-control" value="${esc(emp.admissionDate)}" /></div>
        <div class="form-field" style="justify-content:center;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px;">
            <input type="checkbox" name="integrationDone" ${emp.integrationDone ? 'checked' : ''} />
            Integração / Treinamento 90 dias concluído
          </label>
        </div>
        <div class="form-field full"><label>Observações</label><textarea name="notes" class="textarea-control" rows="2">${esc(emp.notes || '')}</textarea></div>
        <div class="modal-footer form-field full" style="flex-direction:row;justify-content:space-between;">
          <div>${ex ? `<button type="button" class="btn btn-danger-soft" onclick="App.deleteEmployee('${ex.id}')">Excluir</button>` : ''}</div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar</button>
          </div>
        </div>
      </form>`);
  }

  function saveEmployee(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const rec = {
      id: id || uid('emp'),
      name: String(fd.get('name')).trim(),
      role: String(fd.get('role')).trim(),
      sector: fd.get('sector'),
      admissionDate: fd.get('admissionDate'),
      status: 'Ativo',
      integrationDone: fd.get('integrationDone') === 'on',
      notes: String(fd.get('notes')).trim()
    };
    const idx = state.employees.findIndex(e => e.id === id);
    if (idx >= 0) state.employees[idx] = rec; else state.employees.push(rec);
    state.employees.sort((a, b) => a.name.localeCompare(b.name));
    saveState();
    closeModal();
    toast('Colaborador salvo!');
    render();
  }

  function deleteEmployee(id) {
    if (!confirm('Remover colaborador do cadastro?')) return;
    state.employees = state.employees.filter(e => e.id !== id);
    saveState();
    closeModal();
    render();
  }

  function openEmployeeDossierModal(empId) {
    const emp = state.employees.find(e => e.id === empId);
    if (!emp) return;
    const trs = (state.trainings || []).filter(t => Array.isArray(t.attendeeIds) && t.attendeeIds.includes(emp.id));
    const hrs = trs.reduce((a, t) => a + (Number(t.durationHours) || 0), 0);
    const doneMand = new Set(trs.filter(t => t.mandatoryId).map(t => t.mandatoryId));

    openModal(`
      <div class="modal-header">
        <div>
          <h3 class="modal-title">${esc(emp.name)}</h3>
          <div style="font-size:12.5px;color:var(--text-secondary);">${esc(emp.role)} · ${esc(emp.sector)} · Admissão: ${Ind.formatDateBR(emp.admissionDate)}</div>
        </div>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <div class="stat-grid-2" style="margin-bottom:14px;">
        <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:14px;">
          <div style="font-size:11.5px;color:var(--text-secondary);">Capacitações Registradas</div>
          <strong style="font-size:22px;">${trs.length}</strong>
        </div>
        <div style="background:var(--bg-subtle);padding:12px 14px;border-radius:14px;">
          <div style="font-size:11.5px;color:var(--text-secondary);">Carga Horária Acumulada</div>
          <strong style="font-size:22px;color:var(--brand-blue);">${Ind.formatNumberBR(hrs, 2)} h</strong>
        </div>
      </div>
      <div style="margin-bottom:14px;">
        <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Checklist de Temas Obrigatórios:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${window.MANDATORY_TOPICS.map(mt => {
            const ok = doneMand.has(mt.id);
            return `<span class="badge ${ok ? 'badge-green' : 'badge-gray'}">${ok ? '✓' : '○'} ${esc(mt.name.split('—')[0].trim())}</span>`;
          }).join('')}
        </div>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Histórico de Participações:</div>
      <div style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:7px;">
        ${trs.length ? trs.map(t => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border:1px solid var(--border-soft);border-radius:12px;">
            <div>
              <strong style="font-size:13px;">${esc(t.title)}</strong>
              <div style="font-size:11.5px;color:var(--text-muted);">${Ind.formatDateBR(t.date)} · ${Ind.formatNumberBR(t.durationHours, 2)} h · ${esc(t.facilitator)}</div>
            </div>
            <button class="btn btn-sm btn-outline" onclick="App.printCertificateFor('${t.id}', '${esc(emp.name)}')">Certificado</button>
          </div>`).join('') : '<p style="font-size:12.5px;color:var(--text-muted);">Nenhum treinamento vinculado ainda. Marque presença na aba Treinamentos.</p>'}
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="App.printEmployeeDossier('${emp.id}')">Imprimir Dossiê (PDF)</button>
        <button class="btn btn-primary" onclick="App.closeModal()">Fechar</button>
      </div>`);
  }

  function openImportEmployeesModal() {
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">Importar Colaboradores em Lote</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:10px;">
        Cole linhas no formato <code>Nome; Cargo; Setor</code> (uma pessoa por linha — pode copiar direto do Excel do RH):
      </p>
      <form onsubmit="App.importEmployeesBatch(event)">
        <textarea name="bulk" class="textarea-control" rows="7" placeholder="Maria Clara Silva; Enfermeira; UTI Adulto&#10;José Carlos Souza; Técnico de Enfermagem; Pronto Socorro" required></textarea>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Importar Lista</button>
        </div>
      </form>`);
  }

  function importEmployeesBatch(evt) {
    evt.preventDefault();
    const text = new FormData(evt.target).get('bulk') || '';
    const lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let added = 0;
    lines.forEach(line => {
      const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
      const [name, role, sector] = line.split(sep).map(s => (s || '').trim());
      if (name) {
        state.employees.push({
          id: uid('emp'),
          name,
          role: role || 'Colaborador(a)',
          sector: sector || 'NEPH',
          admissionDate: todayIso,
          status: 'Ativo',
          integrationDone: false,
          notes: 'Importado em lote'
        });
        added++;
      }
    });
    state.employees.sort((a, b) => a.name.localeCompare(b.name));
    saveState();
    closeModal();
    toast(`${added} colaborador(es) importado(s)!`);
    render();
  }

  // Action Plan 5W2H Modal
  function openActionPlanModal(id) {
    const ex = id ? state.actionPlan.find(a => a.id === id) : null;
    const ap = ex || { id: '', title: '', what: '', who: 'NEPH', when: 'Anual', where: 'Institucional', progress: 0, status: 'Em andamento' };
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${ex ? 'Atualizar Frente do Plano de Ação' : 'Nova Frente (5W2H)'}</h3>
        <button class="modal-close" onclick="App.closeModal()">✕</button>
      </div>
      <form onsubmit="App.saveActionPlan(event, '${esc(ap.id)}')" class="form-grid">
        <div class="form-field full"><label>Título *</label><input name="title" class="input-control" value="${esc(ap.title)}" required /></div>
        <div class="form-field full"><label>O Quê (Objetivo)</label><textarea name="what" class="textarea-control" rows="2">${esc(ap.what)}</textarea></div>
        <div class="form-field"><label>Quem (Responsável)</label><input name="who" class="input-control" value="${esc(ap.who)}" /></div>
        <div class="form-field"><label>Quando</label><input name="when" class="input-control" value="${esc(ap.when)}" /></div>
        <div class="form-field"><label>Onde</label><input name="where" class="input-control" value="${esc(ap.where)}" /></div>
        <div class="form-field"><label>Progresso (%): <b id="apPctLabel">${ap.progress}%</b></label>
          <input type="range" min="0" max="100" step="5" name="progress" value="${ap.progress}" oninput="document.getElementById('apPctLabel').textContent=this.value+'%'" />
        </div>
        <div class="modal-footer form-field full" style="flex-direction:row;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar</button>
        </div>
      </form>`);
  }

  function saveActionPlan(evt, id) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    const prog = Number(fd.get('progress')) || 0;
    const rec = {
      id: id || uid('ap'),
      title: fd.get('title'),
      what: fd.get('what'),
      who: fd.get('who'),
      when: fd.get('when'),
      where: fd.get('where'),
      progress: prog,
      status: prog >= 100 ? 'Concluída' : 'Em andamento'
    };
    const idx = state.actionPlan.findIndex(a => a.id === id);
    if (idx >= 0) state.actionPlan[idx] = rec; else state.actionPlan.push(rec);
    saveState();
    closeModal();
    toast('Plano de ação atualizado!');
    render();
  }

  /* =========================================================================
     SETTINGS, BACKUP & ACTIONS HANDLERS
     ========================================================================= */

  function saveAltaResponsavel(evt) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    state.altaResponsavel = {
      quarterLabel: fd.get('quarterLabel'),
      reportDate: fd.get('reportDate'),
      metrics: {
        reunioes: Number(fd.get('reunioes')) || 0,
        visitasAlta: Number(fd.get('visitasAlta')) || 0,
        visitasMelhorEmCasa: Number(fd.get('visitasMelhorEmCasa')) || 0,
        ptsRealizados: Number(fd.get('ptsRealizados')) || 0,
        visitasTecnicas: Number(fd.get('visitasTecnicas')) || 0
      },
      el1: fd.get('el1'),
      el2: fd.get('el2'),
      el3: fd.get('el3'),
      el4: fd.get('el4'),
      el5: fd.get('el5'),
      groupCriticalAnalysis: fd.get('groupCriticalAnalysis'),
      generalNotes: fd.get('generalNotes')
    };
    saveState();
    toast('Análise trimestral (Alta Responsável / PEH) salva!');
  }

  function saveMonthlyParams(evt, monthKey) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    if (!state.monthlyParams) state.monthlyParams = {};
    state.monthlyParams[monthKey] = {
      activeEmployees: Number(fd.get('activeEmployees')) || 580,
      workedHours: Number(fd.get('workedHours')) || 106000,
      targetHours: Number(fd.get('targetHours')) || 550,
      targetActions: 12
    };
    saveState();
    toast('Parâmetros do RH atualizados e indicadores recalculados!');
    render();
  }

  function saveSettings(evt) {
    evt.preventDefault();
    const fd = new FormData(evt.target);
    Object.assign(state.settings, {
      institutionName: fd.get('institutionName'),
      institutionShort: fd.get('institutionShort'),
      institutionFooter: fd.get('institutionFooter'),
      annualHoursGoal: Number(fd.get('annualHoursGoal')) || 6000,
      coordinatorName: fd.get('coordinatorName'),
      coordinatorShort: fd.get('coordinatorShort'),
      coordinatorRole: fd.get('coordinatorRole'),
      department: fd.get('department'),
      hrManagerName: fd.get('hrManagerName'),
      providerName: fd.get('providerName')
    });
    saveState();
    syncHeaderProfile();
    toast('Configurações institucionais salvas!');
    render();
  }

  function readImageForStorage(file, opts) {
    const options = opts || {};
    const maxDim = options.maxDim || 1500;
    const preserveAlpha = Boolean(options.preserveAlpha);
    const quality = options.quality || 0.88;

    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('Nenhum arquivo selecionado.'));
        return;
      }
      const isImage = (file.type && file.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name || '');
      if (!isImage) {
        reject(new Error('Envie uma imagem PNG ou JPG. Arquivos PDF/Word precisam ser convertidos em imagem (PNG/JPG) primeiro.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem.'));
      reader.onload = (e) => {
        const rawDataUrl = String(e.target?.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('Imagem inválida ou formato não suportado pelo navegador. Use PNG ou JPG.'));
        img.onload = () => {
          const origW = img.naturalWidth || img.width || 1;
          const origH = img.naturalHeight || img.height || 1;
          const isFullPage = (origH / origW) >= 0.85;

          // Keep small images as-is if already lightweight (< 350 KB)
          if (rawDataUrl.length < 480000 && Math.max(origW, origH) <= maxDim) {
            resolve({ dataUrl: rawDataUrl, width: origW, height: origH, isFullPage });
            return;
          }

          try {
            const scale = Math.min(1, maxDim / Math.max(origW, origH));
            const targetW = Math.max(1, Math.round(origW * scale));
            const targetH = Math.max(1, Math.round(origH * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!preserveAlpha) {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, targetW, targetH);
            }
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const outMime = preserveAlpha ? 'image/png' : 'image/jpeg';
            const optimized = preserveAlpha
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL(outMime, quality);
            resolve({ dataUrl: optimized, width: targetW, height: targetH, isFullPage });
          } catch (_) {
            resolve({ dataUrl: rawDataUrl, width: origW, height: origH, isFullPage });
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleLogoUpload(evt) {
    const file = evt.target.files?.[0];
    if (!file) return;
    try {
      const prev = state.settings.logoDataUrl;
      const result = await readImageForStorage(file, { maxDim: 700, preserveAlpha: true });
      state.settings.logoDataUrl = result.dataUrl;
      if (!saveState()) {
        state.settings.logoDataUrl = prev;
        return;
      }
      syncHeaderProfile();
      toast('Logotipo atualizado (menu lateral e Certificados)!');
      render();
    } catch (err) {
      toast(err?.message || 'Erro ao carregar logotipo.');
    } finally {
      if (evt.target) evt.target.value = '';
    }
  }

  function clearLogo() {
    state.settings.logoDataUrl = '';
    saveState();
    syncHeaderProfile();
    toast('Logotipo padrão da Santa Casa restaurado.');
    render();
  }

  async function handleLetterheadUpload(evt) {
    const file = evt.target.files?.[0];
    if (!file) return;
    try {
      const prevUrl = state.settings.letterheadDataUrl;
      const prevLayout = state.settings.letterheadLayout;
      const result = await readImageForStorage(file, { maxDim: 1600, preserveAlpha: false, quality: 0.88 });
      state.settings.letterheadDataUrl = result.dataUrl;
      state.settings.letterheadLayout = result.isFullPage ? 'page' : 'header';
      if (!saveState()) {
        state.settings.letterheadDataUrl = prevUrl;
        state.settings.letterheadLayout = prevLayout;
        return;
      }
      toast(result.isFullPage
        ? 'Papel timbrado salvo (modo Folha Inteira A4 detectado)!'
        : 'Papel timbrado salvo (modo Faixa de Cabeçalho detectado)!');
      render();
    } catch (err) {
      toast(err?.message || 'Erro ao carregar papel timbrado.');
    } finally {
      if (evt.target) evt.target.value = '';
    }
  }

  function setLetterheadLayout(layout) {
    state.settings.letterheadLayout = layout === 'page' ? 'page' : 'header';
    saveState();
    toast(state.settings.letterheadLayout === 'page'
      ? 'Timbrado configurado como Folha Inteira A4.'
      : 'Timbrado configurado como Faixa de Cabeçalho.');
    render();
  }

  function previewLetterhead() {
    Rep.printLetterheadPreview(state);
  }

  function clearLetterhead() {
    state.settings.letterheadDataUrl = '';
    state.settings.letterheadLayout = 'auto';
    saveState();
    toast('Papel timbrado removido.');
    render();
  }

  function exportBackupJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WorkspaceNEPH-Backup-${todayIso}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Backup JSON exportado com sucesso!');
  }

  function importBackupJSON(evt) {
    const file = evt.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.settings || !Array.isArray(parsed.trainings)) {
          throw new Error('Formato inválido');
        }
        saveState(parsed);
        syncHeaderProfile();
        toast('Backup restaurado com sucesso!');
        render();
      } catch (err) {
        alert('Arquivo de backup inválido. Selecione um arquivo .json exportado pelo WorkspaceNEPH.');
      }
    };
    reader.readAsText(file);
  }

  function clearDemoData() {
    if (!confirm('Isso apagará os registros de exemplo (mantendo suas configurações institucionais e o Calendário da Saúde). Deseja iniciar uma base limpa?')) return;
    state.trainings = [];
    state.employees = [];
    state.meetings = [];
    state.bebeSurveys = [];
    state.settings.isDemoData = false;
    saveState();
    toast('Base limpa pronta para seus registros reais!');
    render();
  }

  function restoreDemoData() {
    if (!confirm('Deseja restaurar os dados de demonstração do NEPH?')) return;
    const fresh = window.createSeedState();
    fresh.settings.logoDataUrl = state.settings.logoDataUrl || '';
    fresh.settings.letterheadDataUrl = state.settings.letterheadDataUrl || '';
    fresh.settings.letterheadLayout = state.settings.letterheadLayout || 'auto';
    fresh.settings.geminiMode = state.settings.geminiMode || 'api-free';
    fresh.settings.geminiApiKey = state.settings.geminiApiKey || '';
    fresh.settings.geminiModel = state.settings.geminiModel || (AI?.DEFAULT_FREE_MODEL || 'gemini-3.5-flash-lite');
    saveState(fresh);
    syncHeaderProfile();
    toast('Dados de demonstração restaurados!');
    render();
  }

  function exportIndicatorsCSV(monthKey) {
    const s = Ind.computeMonthSummary(state, monthKey);
    const headers = ['Data', 'Tema / Ação', 'Categoria', 'Facilitador', 'Local', 'Nº Ouvintes', 'Carga Horária (h)', 'Total Horas (h/h)'];
    const rows = s.realized.map(t => [
      Ind.formatDateBR(t.date),
      t.title,
      t.category,
      t.facilitator,
      t.location,
      Ind.getParticipantsCount(t),
      Ind.formatNumberBR(t.durationHours, 2),
      Ind.formatNumberBR(Ind.getTrainingManHours(t), 2)
    ]);
    rows.push(['', 'TOTAL', '', '', '', s.totalParticipants, Ind.formatNumberBR(s.totalDurationSum, 2), Ind.formatNumberBR(s.totalManHours, 2)]);
    rows.push(['', 'Taxa de Hora de Treinamento', '', '', '', '', '', Ind.formatNumberBR(s.taxaHoraTreinamento, 2)]);
    rows.push(['', 'Índice de Hora de Treinamento', '', '', '', '', '', Ind.formatNumberBR(s.indiceHoraTreinamento, 2)]);
    Ind.exportCSV(`Indicadores-EP-${monthKey}.csv`, headers, rows);
    toast('Planilha Excel (.CSV) gerada!');
  }

  function runDocumentTemplate(type) {
    if (type === 'monthly_ep') Rep.printMonthlyEPReport(state, ui.indMonth || currentMonthKey);
    else if (type === 'attendance_blank') Rep.printAttendanceSheet(state, null);
    else if (type === 'peh_pih') Rep.printPehPihReport(state);
    else if (type === 'alta_responsavel') Rep.printAltaResponsavelReport(state);
    else if (type === 'bebe_bordo') Rep.printBebeBordoReport(state, state.bebeSurveys[0]);
    else if (type === 'action_plan') Rep.printActionPlanReport(state);
  }

  /* =========================================================================
     RENDER DISPATCHER & INIT
     ========================================================================= */

  function render() {
    syncHeaderProfile();
    const main = document.getElementById('mainContent');
    if (!main) return;
    if (ui.view === 'painel') main.innerHTML = renderPainelView();
    else if (ui.view === 'treinamentos') main.innerHTML = renderTreinamentosView();
    else if (ui.view === 'calendario') main.innerHTML = renderCalendarioView();
    else if (ui.view === 'humanizacao') main.innerHTML = renderHumanizacaoView();
    else if (ui.view === 'indicadores') main.innerHTML = renderIndicadoresView();
    else if (ui.view === 'colaboradores') main.innerHTML = renderColaboradoresView();
    else if (ui.view === 'documentos') main.innerHTML = renderDocumentosView();
    else if (ui.view === 'configuracoes') main.innerHTML = renderConfiguracoesView();
  }

  // Close popovers on outside click
  document.addEventListener('click', (e) => {
    const searchWrap = document.querySelector('.search-pill-wrap');
    const searchRes = document.getElementById('globalSearchResults');
    if (searchWrap && searchRes && !searchWrap.contains(e.target)) searchRes.classList.add('hidden');
    const notifWrap = document.querySelector('.notif-wrap');
    const notifPop = document.getElementById('notifPopover');
    if (notifWrap && notifPop && !notifWrap.contains(e.target)) notifPop.classList.add('hidden');
  });

  document.addEventListener('DOMContentLoaded', () => {
    render();
  });

  return {
    navigate,
    toggleSidebar,
    handleGlobalSearch,
    selectSearchResult,
    toggleNotifications,
    // Painel controls
    shiftHero: (d) => { ui.heroIdx += d; render(); },
    setChartMode: (m) => { ui.chartMode = m; ui.chartSelectedIdx = m === 'M' ? 5 : 2; render(); },
    shiftChartWeek: (d) => { ui.chartWeekOffset += d; render(); },
    selectChartBar: (i) => { ui.chartSelectedIdx = i; render(); },
    setProgressFilter: (v) => { ui.progressFilter = v; render(); },
    shiftScheduleWeek: (d) => { ui.scheduleWeekOffset += d; render(); },
    selectScheduleDay: (iso) => { ui.scheduleSelectedIso = iso; render(); },
    // Filters
    setTrFilter: (k, v) => { ui[k] = v; render(); },
    selectCalMonth: (m) => { ui.calMonth = m; ui.calSelectedDay = 1; render(); },
    selectCalDay: (d) => { ui.calSelectedDay = d; render(); },
    shiftCalYear: (d) => { ui.calYear += d; render(); },
    setHumTab: (t) => { ui.humTab = t; render(); },
    setIndMonth: (m) => { ui.indMonth = m; render(); },
    setEmpFilter: (k, v) => { ui[k] = v; render(); },
    // Modals & CRUD
    closeModal,
    openTrainingModal,
    openTrainingFromCampaign,
    openTrainingFromSuggestion,
    saveTraining,
    deleteTraining,
    openAttendanceModal,
    filterAttendanceList,
    saveAttendance,
    openPdfImportModal,
    switchPdfImportMode,
    copyGeminiFreePrompt,
    processManualGeminiJson,
    setPdfTargetTraining,
    saveInlineGeminiKey,
    handlePdfFileSelected,
    togglePdfRow,
    updatePdfRowField,
    addManualPdfRow,
    confirmPdfReviewAndApply,
    setGeminiSettingsMode,
    saveGeminiSettings,
    testGeminiSettings,
    openCertificateModal,
    printCertificateFor,
    openPihModal,
    savePih,
    deletePih,
    openMeetingModal,
    saveMeeting,
    deleteMeeting,
    openBebeModal,
    saveBebeSurvey,
    saveAltaResponsavel,
    saveMonthlyParams,
    openEmployeeModal,
    saveEmployee,
    deleteEmployee,
    openEmployeeDossierModal,
    openImportEmployeesModal,
    importEmployeesBatch,
    openActionPlanModal,
    saveActionPlan,
    saveSettings,
    handleLogoUpload,
    clearLogo,
    handleLetterheadUpload,
    setLetterheadLayout,
    previewLetterhead,
    clearLetterhead,
    exportBackupJSON,
    importBackupJSON,
    clearDemoData,
    restoreDemoData,
    exportIndicatorsCSV,
    runDocumentTemplate,
    // Print shortcuts
    quickPrintCurrentMonthReport: () => Rep.printMonthlyEPReport(state, currentMonthKey),
    printMonthlyReport: (mk) => Rep.printMonthlyEPReport(state, mk),
    printBlankAttendance: () => Rep.printAttendanceSheet(state, null),
    printTrainingAttendance: (id) => {
      const tr = state.trainings.find(t => t.id === id);
      if (tr) Rep.printAttendanceSheet(state, tr);
    },
    printPehPih: () => Rep.printPehPihReport(state),
    printAltaResponsavel: () => Rep.printAltaResponsavelReport(state),
    printBebeReport: (id) => {
      const sv = state.bebeSurveys.find(s => s.id === id);
      Rep.printBebeBordoReport(state, sv);
    },
    printEmployeeDossier: (id) => {
      const emp = state.employees.find(e => e.id === id);
      if (emp) Rep.printEmployeeDossier(state, emp);
    },
    printActionPlan: () => Rep.printActionPlanReport(state)
  };
})();
