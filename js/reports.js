// Gerador de Relatórios Oficiais em Papel Timbrado (PDF / Impressão A4)
// Reproduz com fidelidade os modelos oficiais do NEPH — Santa Casa de Fernandópolis

window.NEPHReports = (function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getOfficialLogoUrl() {
    try {
      return new URL('assets/logo-santa-casa.png', window.location.href).href;
    } catch (e) {
      return 'assets/logo-santa-casa.png';
    }
  }

  function getCertificateLogoUrl(settings) {
    return (settings && settings.logoDataUrl) ? settings.logoDataUrl : getOfficialLogoUrl();
  }

  function defaultLetterheadSVG(settings) {
    if (settings.letterheadDataUrl) {
      if (settings.letterheadLayout === 'page') {
        return '';
      }
      return `
        <div class="lh-custom-wrap">
          <img src="${settings.letterheadDataUrl}" alt="Papel Timbrado Oficial" class="lh-custom-img" />
        </div>`;
    }
    const logoUrl = getOfficialLogoUrl();
    return `
      <div class="lh-header">
        <div class="lh-line"></div>
        <div class="lh-brand">
          <img src="${logoUrl}" alt="${esc(settings.institutionShort || 'Santa Casa Fernandópolis')}" class="lh-official-logo" />
        </div>
        <div class="lh-line"></div>
      </div>`;
  }

  function footerHTML(settings) {
    return `
      <div class="lh-footer">
        <div class="lh-footer-line"></div>
        <p>${esc(settings.institutionFooter || settings.institutionName)}</p>
      </div>`;
  }

  function openPrintPreview(title, bodyHTML, settings, options) {
    const opts = options || {};
    const useLetterhead = opts.useLetterhead !== false;
    const hasLetterhead = useLetterhead && Boolean(settings && settings.letterheadDataUrl);
    const isFullPageLetterhead = hasLetterhead && settings.letterheadLayout === 'page';
    const pageBgHTML = isFullPageLetterhead
      ? `<img src="${settings.letterheadDataUrl}" alt="Papel Timbrado Oficial" class="lh-page-bg" />`
      : '';
    const headerBlock = useLetterhead ? defaultLetterheadSVG(settings) : '';
    const footerBlock = (useLetterhead && !isFullPageLetterhead) ? footerHTML(settings) : '';

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <style>
    @page { size: A4; margin: ${isFullPageLetterhead ? '0' : '14mm 14mm 16mm 14mm'}; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #1e293b;
      margin: 0;
      padding: 20px;
      background: #f1f5f9;
      font-size: 11.5px;
      line-height: 1.45;
    }
    .sheet {
      position: relative;
      max-width: 820px;
      margin: 0 auto;
      background: #fff;
      padding: ${isFullPageLetterhead ? '138px 46px 86px' : '28px 34px 36px'};
      min-height: ${isFullPageLetterhead ? '1120px' : 'auto'};
      border-radius: 10px;
      box-shadow: 0 8px 30px rgba(15, 23, 42, 0.08);
      overflow: hidden;
    }
    .lh-page-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: fill;
      z-index: 0;
      pointer-events: none;
    }
    .sheet-content {
      position: relative;
      z-index: 1;
    }
    .print-toolbar {
      max-width: 820px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }
    .print-btn {
      background: #1F87FF;
      color: #fff;
      border: none;
      padding: 10px 18px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    .print-btn.secondary {
      background: #fff;
      color: #334155;
      border: 1px solid #cbd5e1;
    }
    .lh-header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 18px;
    }
    .lh-line {
      flex: 1;
      height: 4px;
      background: linear-gradient(90deg, #16336B, #1BC1C2);
      border-radius: 4px;
    }
    .lh-brand {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 6px;
    }
    .lh-official-logo {
      height: 52px;
      width: auto;
      max-width: 240px;
      object-fit: contain;
      display: block;
    }
    .lh-title {
      font-size: 19px;
      font-weight: 800;
      color: #1e293b;
      letter-spacing: -0.02em;
      line-height: 1.05;
    }
    .lh-sub {
      font-size: 10px;
      color: #64748b;
      font-weight: 600;
    }
    .lh-custom-wrap { text-align: center; margin-bottom: 16px; width: 100%; }
    .lh-custom-img { width: 100%; max-height: 170px; object-fit: contain; display: block; margin: 0 auto; }
    h1.doc-title {
      text-align: center;
      font-size: 14.5px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      margin: 8px 0 4px;
      color: #0f172a;
    }
    .doc-subtitle {
      text-align: center;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
      margin-bottom: 14px;
    }
    h2.sec-title {
      font-size: 12.5px;
      text-transform: uppercase;
      border-bottom: 1.5px solid #cbd5e1;
      padding-bottom: 4px;
      margin: 18px 0 10px;
      color: #0f172a;
    }
    p.lead { text-align: justify; margin: 0 0 12px; color: #334155; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      page-break-inside: auto;
    }
    tr { page-break-inside: avoid; }
    th, td {
      border: 1px solid #94a3b8;
      padding: 5.5px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #e2e8f0;
      font-weight: 700;
      color: #0f172a;
    }
    .t-center { text-align: center; }
    .t-right { text-align: right; }
    .item-card-table { margin-bottom: 10px; }
    .item-card-table th.item-head {
      background: #cbd5e1;
      text-align: center;
      text-transform: uppercase;
      font-size: 11px;
    }
    .item-card-table td.item-total {
      background: #e2e8f0;
      text-align: center;
      font-weight: 700;
    }
    .kpi-box {
      border: 1.5px solid #334155;
      border-radius: 6px;
      padding: 10px 14px;
      margin: 12px 0;
      background: #f8fafc;
    }
    .lgpd-note {
      font-size: 10px;
      color: #475569;
      background: #f8fafc;
      border-left: 3px solid #1F87FF;
      padding: 6px 10px;
      margin: 8px 0 12px;
    }
    .signatures {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 28px 36px;
      margin-top: 34px;
      page-break-inside: avoid;
    }
    .sig-box {
      text-align: center;
      padding-top: 26px;
    }
    .sig-line {
      border-top: 1px solid #334155;
      padding-top: 5px;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
    }
    .sig-role { font-size: 10.5px; color: #475569; font-style: italic; }
    .lh-footer {
      margin-top: 26px;
      text-align: center;
      font-size: 9.5px;
      color: #475569;
    }
    .lh-footer-line {
      height: 2px;
      background: #334155;
      margin-bottom: 6px;
    }
    .cert-frame {
      border: 6px double #1F87FF;
      padding: 32px;
      text-align: center;
      border-radius: 12px;
      background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
    }
    .cert-logo {
      max-height: 76px;
      max-width: 240px;
      object-fit: contain;
      display: block;
      margin: 0 auto 14px;
    }
    .cert-title {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #0f172a;
      margin: 14px 0 6px;
    }
    .cert-name {
      font-size: 22px;
      font-weight: 800;
      color: #1F87FF;
      margin: 14px 0;
      border-bottom: 1.5px solid #cbd5e1;
      display: inline-block;
      padding: 0 24px 4px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .print-toolbar { display: none !important; }
      .sheet {
        box-shadow: none;
        border-radius: 0;
        padding: ${isFullPageLetterhead ? '36mm 14mm 22mm 14mm' : '0'};
        min-height: auto;
        max-width: 100%;
        overflow: visible;
      }
      .lh-page-bg {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
      }
    }
  </style>
</head>
<body>
  <div class="print-toolbar">
    <span style="font-size:13px;font-weight:600;color:#334155;">Pré-visualização Oficial · ${useLetterhead ? 'Papel Timbrado' : 'Certificado'}</span>
    <div style="display:flex;gap:8px;">
      <button class="print-btn secondary" onclick="window.close()">Fechar</button>
      <button class="print-btn" onclick="window.print()">Imprimir / Salvar em PDF</button>
    </div>
  </div>
  <div class="sheet">
    ${pageBgHTML}
    <div class="sheet-content">
      ${headerBlock}
      ${bodyHTML}
      ${footerBlock}
    </div>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=940,height=780');
    if (!win) {
      alert('Permita pop-ups no navegador para visualizar e salvar o relatório em PDF.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  function renderTrainingBlock(indexPrefix, idx, t) {
    const count = window.NEPHIndicators.getParticipantsCount(t);
    const durLabel = Number(t.durationHours) < 1
      ? `${Math.round(Number(t.durationHours) * 60)} minutos`
      : `${window.NEPHIndicators.formatNumberBR(t.durationHours, t.durationHours % 1 === 0 ? 0 : 2)} hora(s)`;
    let extraRows = '';
    if (t.category === 'Bebê a Bordo') {
      extraRows = `
        <tr><td class="t-center"><strong>Total de gestantes participantes:</strong> ${Number(t.bebeGestantes) || 0}</td></tr>
        <tr><td class="t-center"><strong>Total de acompanhantes:</strong> ${Number(t.bebeAcompanhantes) || 0}</td></tr>
        <tr><td class="t-center"><strong>Total de profissionais:</strong> ${Number(t.bebeProfissionais) || 0}</td></tr>`;
    }
    return `
      <table class="item-card-table">
        <tr><th class="item-head">${indexPrefix}.${idx + 1} - ${esc(t.title)}</th></tr>
        <tr><td><strong>Facilitador:</strong> ${esc(t.facilitator)}</td></tr>
        <tr><td><strong>Público-alvo:</strong> ${esc(t.targetAudience)}</td></tr>
        <tr><td><strong>Duração:</strong> ${esc(durLabel)}</td></tr>
        <tr><td><strong>Data:</strong> ${window.NEPHIndicators.formatDateBR(t.date)}</td></tr>
        <tr><td><strong>Local:</strong> ${esc(t.location)}</td></tr>
        ${extraRows}
        <tr><td class="item-total">Total de participações: ${count}</td></tr>
      </table>`;
  }

  function printMonthlyEPReport(state, monthKey) {
    const s = window.NEPHIndicators.computeMonthSummary(state, monthKey);
    const set = state.settings;
    const todayStr = window.NEPHIndicators.formatDateBR(new Date().toISOString().slice(0, 10));

    const sec1 = s.byCategory.treinamentos.length
      ? s.byCategory.treinamentos.map((t, i) => renderTrainingBlock('1', i, t)).join('')
      : '<p>Nenhum treinamento finalizado neste mês.</p>';
    const sec2 = s.byCategory.acompanhantes.length
      ? s.byCategory.acompanhantes.map((t, i) => renderTrainingBlock('2', i, t)).join('')
      : '<p>Nenhuma reunião de acompanhantes registrada neste mês.</p>';
    const sec3 = s.byCategory.bebeBordo.length
      ? s.byCategory.bebeBordo.map((t, i) => renderTrainingBlock('3', i, t)).join('')
      : '<p>Nenhuma edição do Programa Bebê a Bordo registrada neste mês.</p>';
    const sec4 = s.byCategory.aniversariantes.length
      ? s.byCategory.aniversariantes.map((t, i) => renderTrainingBlock('4', i, t)).join('')
      : '<p>Nenhuma comemoração de aniversariantes registrada neste mês.</p>';

    const sumPart = (arr) => arr.reduce((a, t) => a + window.NEPHIndicators.getParticipantsCount(t), 0);
    const bbGest = s.byCategory.bebeBordo.reduce((a, t) => a + (Number(t.bebeGestantes) || 0), 0);
    const bbAcomp = s.byCategory.bebeBordo.reduce((a, t) => a + (Number(t.bebeAcompanhantes) || 0), 0);
    const bbProf = s.byCategory.bebeBordo.reduce((a, t) => a + (Number(t.bebeProfissionais) || 0), 0);

    const indicatorRows = s.realized.map(t => {
      const p = window.NEPHIndicators.getParticipantsCount(t);
      const ch = Number(t.durationHours) || 0;
      const tot = p * ch;
      return `<tr>
        <td>${esc(t.title)}</td>
        <td class="t-center">${p}</td>
        <td class="t-center">${window.NEPHIndicators.formatNumberBR(ch, 2)}</td>
        <td class="t-right">${window.NEPHIndicators.formatNumberBR(tot, 2)}</td>
      </tr>`;
    }).join('');

    const body = `
      <h1 class="doc-title">ATIVIDADES DE EDUCAÇÃO PERMANENTE</h1>
      <div class="doc-subtitle">MÊS DE REFERÊNCIA: ${esc(s.monthLabel.toUpperCase())}</div>

      <h2 class="sec-title">1. Treinamentos</h2>
      <p class="lead">Relação dos treinamentos realizados no mês de referência, contemplando tanto as capacitações previstas no cronograma anual quanto aquelas realizadas de forma complementar, a partir da identificação de demandas específicas, necessidades emergentes e lacunas de conhecimento apontadas pelos líderes e setores da instituição.</p>
      ${sec1}

      <h2 class="sec-title">2. Orientações aos Acompanhantes</h2>
      <p class="lead">Registro do número total de acompanhantes que participaram e receberam orientações por meio de escuta qualificada, esclarecimentos sobre normas, rotinas e demais informações relevantes.</p>
      ${sec2}

      <h2 class="sec-title">3. Programa Bebê a Bordo — Visita das Famílias Grávidas à Maternidade</h2>
      ${sec3}

      <h2 class="sec-title">4. Aniversariantes do Mês / Valorização do Colaborador</h2>
      ${sec4}

      <h2 class="sec-title">5. Conclusão — Quantitativo</h2>
      <table>
        <tr><th colspan="2" class="t-center">RESUMO QUANTITATIVO DO MÊS</th></tr>
        <tr><td>Treinamentos realizados</td><td class="t-center" style="width:120px;"><strong>${s.byCategory.treinamentos.length}</strong></td></tr>
        <tr><td>Total de participações em treinamentos</td><td class="t-center"><strong>${sumPart(s.byCategory.treinamentos)}</strong></td></tr>
        <tr><td>Reuniões de acompanhantes</td><td class="t-center"><strong>${s.byCategory.acompanhantes.length}</strong> (${sumPart(s.byCategory.acompanhantes)} orientados)</td></tr>
        <tr><td>Programa Bebê a Bordo (Gestantes / Acompanhantes / Profissionais)</td><td class="t-center"><strong>${bbGest} / ${bbAcomp} / ${bbProf}</strong></td></tr>
        <tr><td>Aniversariantes do mês (participantes)</td><td class="t-center"><strong>${sumPart(s.byCategory.aniversariantes)}</strong></td></tr>
        <tr><th>TOTAL DE CAPACITAÇÕES / AÇÕES REALIZADAS</th><th class="t-center">${s.totalCapacitations}</th></tr>
        <tr><th>TOTAL GERAL DE PARTICIPAÇÕES</th><th class="t-center">${s.totalParticipants}</th></tr>
      </table>

      <h2 class="sec-title">6. Indicadores de Educação Permanente</h2>
      <p><strong>Indicador 1: Taxa de Hora de Treinamento por Funcionário</strong><br/>
      Fórmula: (∑(Nº funcionários ouvintes × carga horária) × 1000) / Nº de horas-homem trabalhadas<br/>
      Responsável: ${esc(set.coordinatorName)}</p>
      <table>
        <tr>
          <th rowspan="2" class="t-center" style="width:40%;">Taxa de Hora de Treinamento por Funcionário</th>
          <th colspan="2" class="t-center">Resultado</th>
        </tr>
        <tr>
          <td colspan="2" class="t-center">${window.NEPHIndicators.formatNumberBR(s.totalManHours, 2)} × 1000 / ${s.params.workedHours} = <strong>${window.NEPHIndicators.formatNumberBR(s.taxaHoraTreinamento, 2)}</strong></td>
        </tr>
        <tr>
          <td class="t-center"><strong>${window.NEPHIndicators.formatNumberBR(s.taxaHoraTreinamento, 2)}</strong></td>
          <td colspan="2" class="t-center">Horas/homem treinadas por 1000 horas/homem trabalhadas</td>
        </tr>
      </table>

      <table>
        <tr>
          <th>TREINAMENTOS / AÇÕES</th>
          <th class="t-center" style="width:95px;">Nº OUVINTES</th>
          <th class="t-center" style="width:85px;">CARGA HORÁRIA (h)</th>
          <th class="t-right" style="width:105px;">TOTAL HORAS</th>
        </tr>
        ${indicatorRows || '<tr><td colspan="4" class="t-center">Sem registros realizados no mês.</td></tr>'}
        <tr>
          <th>TOTAL</th>
          <th class="t-center">${s.totalParticipants}</th>
          <th class="t-center">${window.NEPHIndicators.formatNumberBR(s.totalDurationSum, 2)}</th>
          <th class="t-right">${window.NEPHIndicators.formatNumberBR(s.totalManHours, 2)}</th>
        </tr>
      </table>

      <table style="width:60%;">
        <tr><th colspan="2" class="t-center">NÚMERO DE HORAS/HOMEM TRABALHADAS</th></tr>
        <tr><td>Total de funcionários ativos</td><td class="t-right"><strong>${s.params.activeEmployees}</strong></td></tr>
        <tr><td>Total de horas trabalhadas</td><td class="t-right"><strong>${s.params.workedHours} horas</strong></td></tr>
      </table>

      <p><strong>Indicador 2: Índice de Hora de Treinamento por Funcionário</strong><br/>
      Fórmula: Total de horas de treinamento / Nº total de funcionários ativos</p>
      <table>
        <tr>
          <th class="t-center" style="width:45%;">Índice de Hora de Treinamento por Funcionário</th>
          <td class="t-center">${window.NEPHIndicators.formatNumberBR(s.totalManHours, 2)} / ${s.params.activeEmployees} = <strong>${window.NEPHIndicators.formatNumberBR(s.indiceHoraTreinamento, 2)} h/funcionário</strong></td>
        </tr>
      </table>

      <p style="text-align:right;margin-top:18px;">Fernandópolis, ${todayStr}.</p>
      <div class="signatures">
        <div class="sig-box">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">${esc(set.coordinatorRole)}<br/>${esc(set.department)}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${esc(set.hrManagerName)}</div>
          <div class="sig-role">${esc(set.hrManagerRole)}</div>
        </div>
        <div class="sig-box" style="grid-column:1 / -1;max-width:340px;margin:0 auto;">
          <div class="sig-line">${esc(set.providerName)}</div>
          <div class="sig-role">${esc(set.providerRole)}</div>
        </div>
      </div>`;

    openPrintPreview(`Relatório Mensal EP - ${s.monthLabel}`, body, set);
  }

  function printAttendanceSheet(state, training) {
    const set = state.settings;
    const t = training || {
      title: '', facilitator: '', date: '', time: '', durationHours: '', targetAudience: '', location: '', objectives: '', methodology: '', attendeeIds: []
    };
    const empMap = new Map((state.employees || []).map(e => [e.id, e]));
    const attendees = (t.attendeeIds || []).map(id => empMap.get(id)).filter(Boolean);
    const totalRows = Math.max(20, attendees.length + 4);
    let rowsHTML = '';
    for (let i = 0; i < totalRows; i++) {
      const emp = attendees[i];
      rowsHTML += `<tr>
        <td class="t-center" style="width:38px;">${String(i + 1).padStart(2, '0')}</td>
        <td>${emp ? esc(emp.name) : ''}</td>
        <td style="width:155px;">${emp ? esc(emp.role) : ''}</td>
        <td style="width:120px;">${emp ? esc(emp.sector) : ''}</td>
        <td style="width:140px;">${emp ? '<span style="color:#94a3b8;font-size:10px;">Confirmado digitalmente</span>' : ''}</td>
      </tr>`;
    }

    const body = `
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
        <h1 class="doc-title" style="text-align:left;margin:0;">LISTA DE PRESENÇA — TREINAMENTO</h1>
        <span style="font-size:10px;color:#64748b;">vers. 3 | CFA cód. 014</span>
      </div>
      <table>
        <tr><td colspan="4"><strong>Nome/tema do treinamento:</strong> ${esc(t.title)}</td></tr>
        <tr>
          <td style="width:45%;"><strong>Facilitador:</strong> ${esc(t.facilitator)}</td>
          <td style="width:18%;"><strong>Data:</strong> ${t.date ? window.NEPHIndicators.formatDateBR(t.date) : ''}</td>
          <td style="width:17%;"><strong>Horário:</strong> ${esc(t.time)}</td>
          <td style="width:20%;"><strong>Carga horária:</strong> ${t.durationHours ? `${window.NEPHIndicators.formatNumberBR(t.durationHours, 2)} h` : ''}</td>
        </tr>
        <tr>
          <td colspan="2"><strong>Público-alvo:</strong> ${esc(t.targetAudience)}</td>
          <td colspan="2"><strong>Local:</strong> ${esc(t.location)}</td>
        </tr>
        <tr><td colspan="4"><strong>Objetivos:</strong> ${esc(t.objectives)}</td></tr>
        <tr><td colspan="4"><strong>Metodologia:</strong> ${esc(t.methodology)}</td></tr>
      </table>
      <div class="lgpd-note">
        O armazenamento e a utilização dos dados pessoais são sigilosos e estão em conformidade com a Política de Privacidade e Uso de Dados da Instituição, bem como com a Lei Geral de Proteção de Dados — LGPD (Lei nº 13.709/2018).
      </div>
      <table>
        <tr>
          <th class="t-center">QTD</th>
          <th>NOME COMPLETO</th>
          <th>CATEGORIA PROFISSIONAL</th>
          <th>SETOR</th>
          <th>ASSINATURA</th>
        </tr>
        ${rowsHTML}
      </table>`;

    openPrintPreview(`Lista de Presença - ${t.title || 'Modelo Oficial'}`, body, set);
  }

  function printCertificate(state, training, participantName) {
    const set = state.settings;
    const dur = Number(training.durationHours) || 1;
    const durText = dur < 1 ? `${Math.round(dur * 60)} minutos` : `${window.NEPHIndicators.formatNumberBR(dur, dur % 1 === 0 ? 0 : 2)} hora(s)`;
    const certLogoUrl = getCertificateLogoUrl(set);
    const body = `
      <div class="cert-frame">
        <img src="${certLogoUrl}" alt="${esc(set.institutionShort || set.institutionName)}" class="cert-logo" />
        <div style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.08em;">
          ${esc(set.institutionName)}
        </div>
        <div class="cert-title">CERTIFICADO</div>
        <p style="font-size:13px;color:#475569;margin:12px 0;">Certificamos para os devidos fins que</p>
        <div class="cert-name">${esc(participantName || 'Colaborador(a) Participante')}</div>
        <p style="font-size:13.5px;color:#1e293b;max-width:620px;margin:14px auto;line-height:1.7;">
          participou da capacitação <strong>“${esc(training.title)}”</strong>, promovida pelo
          <strong>${esc(set.department)}</strong>, ministrada por <strong>${esc(training.facilitator)}</strong>,
          em <strong>${window.NEPHIndicators.formatDateBR(training.date)}</strong>, nas dependências de
          <strong>${esc(training.location)}</strong>, com carga horária total de <strong>${durText}</strong>.
        </p>
        <p style="font-size:11.5px;color:#64748b;margin-top:16px;">Fernandópolis/SP, ${window.NEPHIndicators.formatDateBR(training.date)}.</p>
        <div class="signatures" style="margin-top:26px;">
          <div class="sig-box">
            <div class="sig-line">${esc(set.coordinatorName)}</div>
            <div class="sig-role">${esc(set.coordinatorRole)}<br/>${esc(set.department)}</div>
          </div>
          <div class="sig-box">
            <div class="sig-line">${esc(training.facilitator)}</div>
            <div class="sig-role">Facilitador(a) Responsável</div>
          </div>
        </div>
      </div>`;
    openPrintPreview(`Certificado - ${participantName || training.title}`, body, set, { useLetterhead: false });
  }

  function printBebeBordoReport(state, survey) {
    const set = state.settings;
    const sv = survey || state.bebeSurveys[0];
    if (!sv) { alert('Nenhuma pesquisa Bebê a Bordo cadastrada.'); return; }
    const body = `
      <h1 class="doc-title">INDICADOR — PESQUISA PROGRAMA BEBÊ A BORDO</h1>
      <div class="doc-subtitle">VISITA DA GESTANTE À MATERNIDADE</div>
      <table>
        <tr>
          <td><strong>Data:</strong> ${window.NEPHIndicators.formatDateBR(sv.date)}</td>
          <td><strong>Horário:</strong> ${esc(sv.time)}</td>
          <td><strong>Gestantes:</strong> ${sv.gestantes}</td>
          <td><strong>Acompanhantes:</strong> ${sv.acompanhantes}</td>
          <td><strong>Profissionais:</strong> ${sv.profissionais}</td>
        </tr>
      </table>
      <table>
        <tr><th colspan="2" class="t-center">PRÉ-VISITA</th></tr>
        <tr><td colspan="2" class="t-center"><strong>1 — Essa é sua primeira gestação?</strong></td></tr>
        <tr><td>Sim</td><td class="t-center" style="width:140px;">${sv.preFirstPregnancyYes}</td></tr>
        <tr><td>Não</td><td class="t-center">${sv.preFirstPregnancyNo}</td></tr>
        <tr><td colspan="2" class="t-center"><strong>2 — Qual é o tipo de parto que você prefere?</strong></td></tr>
        <tr><td>Parto normal</td><td class="t-center">${sv.prePreferenceNormal}</td></tr>
        <tr><td>Cesariana</td><td class="t-center">${sv.prePreferenceCesarean}</td></tr>
        <tr><td>Ainda não sei / Tô em dúvida</td><td class="t-center">${sv.prePreferenceDoubt}</td></tr>
        <tr><td colspan="2" class="t-center"><strong>3 — Como você conheceu o projeto “Visita da Gestante à Maternidade”?</strong></td></tr>
        <tr><td>Instagram</td><td class="t-center">${sv.channelInstagram}</td></tr>
        <tr><td>Unidade de Saúde (UBS)</td><td class="t-center">${sv.channelUBS}</td></tr>
        <tr><td>Amigo / Familiar</td><td class="t-center">${sv.channelFriend}</td></tr>
        <tr><td>Facebook / Site / Outros</td><td class="t-center">${(sv.channelFacebook || 0) + (sv.channelSite || 0) + (sv.channelOther || 0)}</td></tr>
      </table>
      <table>
        <tr><th colspan="3" class="t-center">PÓS-VISITA</th></tr>
        <tr>
          <th>Probabilidade</th>
          <th class="t-center">1 — Optar pelo parto normal</th>
          <th class="t-center">2 — Optar pelo parto cesariana</th>
        </tr>
        <tr><td>25%</td><td class="t-center">${sv.postNormal25}</td><td class="t-center">${sv.postCesarean25}</td></tr>
        <tr><td>50%</td><td class="t-center">${sv.postNormal50}</td><td class="t-center">${sv.postCesarean50}</td></tr>
        <tr><td>75%</td><td class="t-center">${sv.postNormal75}</td><td class="t-center">${sv.postCesarean75}</td></tr>
        <tr><td>100%</td><td class="t-center">${sv.postNormal100}</td><td class="t-center">${sv.postCesarean100}</td></tr>
        <tr>
          <th>Avaliação</th>
          <th class="t-center">3 — A visita atendeu expectativas?</th>
          <th class="t-center">4 — Recomendaria para outra gestante?</th>
        </tr>
        <tr><td>Sim</td><td class="t-center"><strong>${sv.metExpectationsYes}</strong></td><td class="t-center"><strong>${sv.wouldRecommendYes}</strong></td></tr>
        <tr><td>Não</td><td class="t-center">${sv.metExpectationsNo}</td><td class="t-center">${sv.wouldRecommendNo}</td></tr>
        <tr><td colspan="3"><strong>5 — Observações / Sugestões:</strong><br/>${esc(sv.comments)}</td></tr>
      </table>
      <div class="signatures">
        <div class="sig-box" style="grid-column:1/-1;max-width:360px;margin:0 auto;">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">${esc(set.coordinatorRole)}<br/>${esc(set.department)}</div>
        </div>
      </div>`;
    openPrintPreview(`Pesquisa Bebê a Bordo - ${sv.date}`, body, set);
  }

  function printPehPihReport(state) {
    const set = state.settings;
    const ar = state.altaResponsavel;
    const meetingRows = (state.meetings || []).map(m => `
      <tr>
        <td style="width:82px;">${window.NEPHIndicators.formatDateBR(m.date)}</td>
        <td style="width:125px;"><strong>${esc(m.group)}</strong><br/>${esc(m.topic)}</td>
        <td>${esc(m.agenda).replace(/\n/g, '<br/>')}</td>
        <td>${esc(m.outcomes)}</td>
      </tr>`).join('');

    const pihRows = (state.pihActions || []).map(p => `
      <tr>
        <td style="width:76px;">${esc(p.reference)}</td>
        <td style="width:120px;"><strong>${esc(p.action)}</strong></td>
        <td>${esc(p.development)}</td>
        <td>${esc(p.results)}</td>
        <td>${esc(p.fragilities || '—')}</td>
        <td>${esc(p.nextSteps || '—')}</td>
        <td class="t-center" style="width:72px;"><strong>${esc(p.status)}</strong></td>
      </tr>`).join('');

    const body = `
      <p><strong>Nome da Unidade de Saúde:</strong> ${esc(set.institutionName)}<br/>
      <strong>Referente ao período:</strong> ${esc(ar.quarterLabel)}<br/>
      <strong>Data do relatório:</strong> ${window.NEPHIndicators.formatDateBR(ar.reportDate)}</p>

      <div class="kpi-box" style="text-align:center;">
        <strong>INDICADOR DE QUALIDADE — POLÍTICA ESTADUAL DE HUMANIZAÇÃO (PEH)</strong><br/>
        <strong>ELEMENTO GRUPALIDADES (CIH / GTH)</strong>
      </div>

      <h2 class="sec-title">Atividades Realizadas pelas Equipes do CIH e GTH</h2>
      <table>
        <tr>
          <th>Data</th>
          <th>Atividades / Tema</th>
          <th>Breve descrição do encontro / pauta</th>
          <th>Desdobramentos / Encaminhamentos</th>
        </tr>
        ${meetingRows || '<tr><td colspan="4" class="t-center">Nenhuma reunião registrada.</td></tr>'}
      </table>

      <h2 class="sec-title">Análise Crítica da Grupalidade</h2>
      <p class="lead">${esc(ar.groupCriticalAnalysis)}</p>

      <h2 class="sec-title">Relatório de Acompanhamento do Plano Institucional de Humanização (PIH)</h2>
      <table>
        <tr>
          <th>Referência</th>
          <th>Ações</th>
          <th>Desenvolvimento</th>
          <th>Resultados Alcançados</th>
          <th>Fragilidades / Problemas</th>
          <th>Desdobramentos</th>
          <th>Status</th>
        </tr>
        ${pihRows || '<tr><td colspan="7" class="t-center">Nenhuma ação do PIH registrada.</td></tr>'}
      </table>

      <div class="signatures">
        <div class="sig-box">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">${esc(set.coordinatorRole)} · NEPH / CIH / GTH</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${esc(set.providerName)}</div>
          <div class="sig-role">${esc(set.providerRole)}</div>
        </div>
      </div>`;
    openPrintPreview(`Indicador PEH e PIH - ${ar.quarterLabel}`, body, set);
  }

  function printAltaResponsavelReport(state) {
    const set = state.settings;
    const ar = state.altaResponsavel;
    const mt = ar.metrics || {};
    const body = `
      <h1 class="doc-title">ANEXO A — RELATÓRIO DE ACOMPANHAMENTO E MONITORAMENTO DO INDICADOR ALTA RESPONSÁVEL</h1>
      <div class="doc-subtitle">Diretriz Transição do Cuidado e Produção de Redes · Núcleo Gestor de Humanização (SES-SP / DRS-XV)</div>
      <p><strong>Nome da Unidade de Saúde:</strong> ${esc(set.institutionName)}<br/>
      <strong>Referente ao período:</strong> ${esc(ar.quarterLabel)}<br/>
      <strong>Data do relatório:</strong> ${window.NEPHIndicators.formatDateBR(ar.reportDate)}</p>

      <table>
        <tr>
          <th style="width:28%;">Elemento do Indicador</th>
          <th>Análise Crítica Coletiva</th>
        </tr>
        <tr>
          <td><strong>1. Produção permanente de equipe multiprofissional</strong></td>
          <td>
            ${esc(ar.el1).replace(/\n/g, '<br/>')}<br/><br/>
            <strong>Dados quantitativos do trimestre:</strong><br/>
            • Reuniões da Alta Responsável: ${mt.reunioes || 0}<br/>
            • Visitas da Alta Responsável: ${mt.visitasAlta || 0}<br/>
            • Visitas conjuntas com Melhor em Casa: ${mt.visitasMelhorEmCasa || 0}<br/>
            • PTS realizados: ${mt.ptsRealizados || 0}<br/>
            • Visitas técnicas recebidas/realizadas: ${mt.visitasTecnicas || 0}
          </td>
        </tr>
        <tr>
          <td><strong>2. Produção de encontros para construção de Plano de Transição do Cuidado</strong></td>
          <td>${esc(ar.el2).replace(/\n/g, '<br/>')}</td>
        </tr>
        <tr>
          <td><strong>3. Produção de encontros e conexões com outros serviços de saúde do território (produção de redes)</strong></td>
          <td>${esc(ar.el3).replace(/\n/g, '<br/>')}</td>
        </tr>
        <tr>
          <td><strong>4. Estratégias de inclusão da rede afetiva e familiar dos usuários</strong></td>
          <td>${esc(ar.el4).replace(/\n/g, '<br/>')}</td>
        </tr>
        <tr>
          <td><strong>5. Gestão participativa e Equipe permanente de trabalho de transição do cuidado</strong></td>
          <td>${esc(ar.el5).replace(/\n/g, '<br/>')}</td>
        </tr>
        <tr>
          <td colspan="2"><strong>Considerações gerais:</strong> ${esc(ar.generalNotes || '---')}</td>
        </tr>
      </table>

      <div class="signatures">
        <div class="sig-box">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">Enfermeira / NEPH / CIH</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${esc(set.providerName)}</div>
          <div class="sig-role">${esc(set.providerRole)}</div>
        </div>
      </div>`;
    openPrintPreview(`Anexo A - Alta Responsável - ${ar.quarterLabel}`, body, set);
  }

  function printEmployeeDossier(state, employee) {
    const set = state.settings;
    const empTrainings = (state.trainings || []).filter(t => Array.isArray(t.attendeeIds) && t.attendeeIds.includes(employee.id));
    const totalHours = empTrainings.reduce((a, t) => a + (Number(t.durationHours) || 0), 0);
    const rows = empTrainings.map(t => `
      <tr>
        <td>${window.NEPHIndicators.formatDateBR(t.date)}</td>
        <td><strong>${esc(t.title)}</strong></td>
        <td>${esc(t.facilitator)}</td>
        <td class="t-center">${window.NEPHIndicators.formatNumberBR(t.durationHours, 2)} h</td>
        <td class="t-center">${esc(t.status)}</td>
      </tr>`).join('');

    const body = `
      <h1 class="doc-title">HISTÓRICO INDIVIDUAL DE CAPACITAÇÕES E TREINAMENTOS</h1>
      <div class="doc-subtitle">Rastreio Individual — Núcleo de Educação Permanente e Humanização (NEPH)</div>
      <table>
        <tr>
          <td><strong>Colaborador(a):</strong> ${esc(employee.name)}</td>
          <td><strong>Cargo / Categoria:</strong> ${esc(employee.role)}</td>
        </tr>
        <tr>
          <td><strong>Setor:</strong> ${esc(employee.sector)}</td>
          <td><strong>Admissão:</strong> ${window.NEPHIndicators.formatDateBR(employee.admissionDate)} · <strong>Integração:</strong> ${employee.integrationDone ? 'Concluída' : 'Pendente'}</td>
        </tr>
        <tr>
          <td><strong>Total de capacitações registradas:</strong> ${empTrainings.length}</td>
          <td><strong>Carga horária acumulada:</strong> ${window.NEPHIndicators.formatNumberBR(totalHours, 2)} hora(s)</td>
        </tr>
      </table>
      <table>
        <tr>
          <th style="width:90px;">Data</th>
          <th>Treinamento / Ação</th>
          <th>Facilitador</th>
          <th class="t-center" style="width:85px;">Carga Horária</th>
          <th class="t-center" style="width:85px;">Status</th>
        </tr>
        ${rows || '<tr><td colspan="5" class="t-center">Nenhum treinamento vinculado até o momento.</td></tr>'}
      </table>
      <div class="signatures">
        <div class="sig-box" style="grid-column:1/-1;max-width:340px;margin:0 auto;">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">${esc(set.coordinatorRole)}<br/>${esc(set.department)}</div>
        </div>
      </div>`;
    openPrintPreview(`Histórico Individual - ${employee.name}`, body, set);
  }

  function printActionPlanReport(state) {
    const set = state.settings;
    const rows = (state.actionPlan || []).map((a, idx) => `
      <tr>
        <td class="t-center">${idx + 1}</td>
        <td><strong>${esc(a.title)}</strong><br/>${esc(a.what)}</td>
        <td>${esc(a.who)}</td>
        <td>${esc(a.when)}</td>
        <td>${esc(a.where)}</td>
        <td class="t-center"><strong>${a.progress}%</strong><br/>${esc(a.status)}</td>
      </tr>`).join('');
    const body = `
      <h1 class="doc-title">PLANO DE AÇÃO — EDUCAÇÃO PERMANENTE (5W2H)</h1>
      <div class="doc-subtitle">${esc(set.institutionName)}</div>
      <table>
        <tr>
          <th class="t-center" style="width:36px;">#</th>
          <th>O Quê (Objetivo / Meta)</th>
          <th>Quem (Responsável)</th>
          <th>Quando</th>
          <th>Onde</th>
          <th class="t-center">Progresso</th>
        </tr>
        ${rows}
      </table>
      <div class="signatures">
        <div class="sig-box">
          <div class="sig-line">${esc(set.coordinatorName)}</div>
          <div class="sig-role">${esc(set.coordinatorRole)}</div>
        </div>
        <div class="sig-box">
          <div class="sig-line">${esc(set.providerName)}</div>
          <div class="sig-role">${esc(set.providerRole)}</div>
        </div>
      </div>`;
    openPrintPreview('Plano de Ação Anual - NEPH', body, set);
  }

  function printLetterheadPreview(state) {
    const set = state.settings;
    const body = `
      <h1 class="doc-title">PRÉ-VISUALIZAÇÃO DO PAPEL TIMBRADO</h1>
      <div class="doc-subtitle">${esc(set.institutionName)} · ${esc(set.department)}</div>
      <p class="lead">
        Este documento de teste demonstra como o seu <strong>Papel Timbrado Oficial</strong> aparecerá nos relatórios mensais, listas de presença, atas, planos de ação e relatórios de humanização (PEH/PIH e Alta Responsável).
      </p>
      <table>
        <tr>
          <th>Configuração Atual</th>
          <th>Status</th>
        </tr>
        <tr>
          <td>Papel Timbrado personalizado</td>
          <td><strong>${set.letterheadDataUrl ? 'Ativo' : 'Não enviado (usando cabeçalho padrão)'}</strong></td>
        </tr>
        <tr>
          <td>Modo de exibição do timbrado</td>
          <td><strong>${set.letterheadLayout === 'page' ? 'Folha inteira A4 (fundo do documento)' : 'Faixa de cabeçalho (topo do documento)'}</strong></td>
        </tr>
      </table>`;
    openPrintPreview('Pré-visualização do Papel Timbrado', body, set, { useLetterhead: true });
  }

  return {
    printMonthlyEPReport,
    printAttendanceSheet,
    printCertificate,
    printBebeBordoReport,
    printPehPihReport,
    printAltaResponsavelReport,
    printEmployeeDossier,
    printActionPlanReport,
    printLetterheadPreview
  };
})();
