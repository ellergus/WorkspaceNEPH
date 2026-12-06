// Motor de Cálculo Automático de Indicadores do NEPH
// Fórmulas oficiais da Santa Casa de Fernandópolis:
// 1) Taxa de Hora de Treinamento por Funcionário = (Σ(ouvintes_i * carga_horaria_i) * 1000) / Horas-homem trabalhadas
// 2) Índice de Hora de Treinamento por Funcionário = Total de horas de treinamento / Nº total de funcionários ativos

window.NEPHIndicators = (function () {
  function pad(n) { return String(n).padStart(2, '0'); }

  function getMonthKey(dateStr) {
    if (!dateStr || dateStr.length < 7) return '';
    return dateStr.slice(0, 7); // YYYY-MM
  }

  function formatNumberBR(num, decimals = 2) {
    const val = Number(num) || 0;
    return val.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '—';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function getMonthLabel(monthKey) {
    if (!monthKey) return '';
    const [y, m] = monthKey.split('-').map(Number);
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    return `${months[(m || 1) - 1]} / ${y}`;
  }

  function getMonthShortLabel(monthKey) {
    if (!monthKey) return '';
    const [y, m] = monthKey.split('-').map(Number);
    const shorts = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return `${shorts[(m || 1) - 1]}/${String(y).slice(-2)}`;
  }

  function getParticipantsCount(training) {
    if (training.category === 'Bebê a Bordo') {
      const sum = (Number(training.bebeGestantes) || 0) + (Number(training.bebeAcompanhantes) || 0) + (Number(training.bebeProfissionais) || 0);
      if (sum > 0) return sum;
    }
    const manual = Number(training.participantsCount) || 0;
    const linked = Array.isArray(training.attendeeIds) ? training.attendeeIds.length : 0;
    return Math.max(manual, linked);
  }

  function getTrainingManHours(training) {
    return getParticipantsCount(training) * (Number(training.durationHours) || 0);
  }

  function computeMonthSummary(state, monthKey) {
    const allInMonth = (state.trainings || []).filter(t => getMonthKey(t.date) === monthKey);
    const realized = allInMonth.filter(t => t.status === 'Realizado');
    const planned = allInMonth.filter(t => t.status === 'Planejado' || t.status === 'Pendente');

    const params = (state.monthlyParams && state.monthlyParams[monthKey]) || {
      activeEmployees: 580,
      workedHours: 106000,
      targetHours: state.settings?.monthlyHoursGoal || 550,
      targetActions: 12
    };

    const byCategory = {
      treinamentos: realized.filter(t => t.category === 'Treinamento'),
      acompanhantes: realized.filter(t => t.category === 'Orientação Acompanhantes'),
      bebeBordo: realized.filter(t => t.category === 'Bebê a Bordo'),
      aniversariantes: realized.filter(t => t.category === 'Aniversariantes do Mês')
    };

    const totalParticipants = realized.reduce((acc, t) => acc + getParticipantsCount(t), 0);
    const totalDurationSum = realized.reduce((acc, t) => acc + (Number(t.durationHours) || 0), 0);
    const totalManHours = realized.reduce((acc, t) => acc + getTrainingManHours(t), 0);

    const activeEmployees = Math.max(1, Number(params.activeEmployees) || 1);
    const workedHours = Math.max(1, Number(params.workedHours) || 1);

    const taxaHoraTreinamento = (totalManHours * 1000) / workedHours;
    const indiceHoraTreinamento = totalManHours / activeEmployees;

    const reactionScores = realized.map(t => Number(t.reactionScore)).filter(n => !isNaN(n) && n > 0);
    const avgReaction = reactionScores.length ? (reactionScores.reduce((a, b) => a + b, 0) / reactionScores.length) : 0;

    const completionRate = allInMonth.length ? Math.round((realized.length / allInMonth.length) * 100) : 0;

    return {
      monthKey,
      monthLabel: getMonthLabel(monthKey),
      allInMonth,
      realized,
      planned,
      byCategory,
      params,
      totalCapacitations: realized.length,
      totalPlannedCount: allInMonth.length,
      totalParticipants,
      totalDurationSum,
      totalManHours,
      taxaHoraTreinamento,
      indiceHoraTreinamento,
      avgReaction,
      completionRate
    };
  }

  function getLastNMonthsSeries(state, count = 6) {
    const now = new Date();
    const series = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      const summary = computeMonthSummary(state, key);
      series.push({
        key,
        label: getMonthShortLabel(key),
        fullLabel: getMonthLabel(key),
        manHours: Number(summary.totalManHours.toFixed(2)),
        participants: summary.totalParticipants,
        capacitations: summary.totalCapacitations,
        taxa: Number(summary.taxaHoraTreinamento.toFixed(2)),
        indice: Number(summary.indiceHoraTreinamento.toFixed(2)),
        isEmpty: summary.realized.length === 0
      });
    }
    return series;
  }

  function getWeekSeries(state, referenceDate) {
    // Monday to Sunday of referenceDate's week
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    const dayOfWeek = d.getDay(); // 0=Sun..6=Sat
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
    const dayNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const days = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const iso = `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`;
      const dayTrainings = (state.trainings || []).filter(t => t.date === iso);
      const manHours = dayTrainings.reduce((acc, t) => acc + getTrainingManHours(t), 0);
      const duration = dayTrainings.reduce((acc, t) => acc + (Number(t.durationHours) || 0), 0);
      const dayMeetings = (state.meetings || []).filter(m => m.date === iso);
      days.push({
        iso,
        dateObj: cur,
        dayNum: cur.getDate(),
        label: dayNames[i],
        manHours: Number(manHours.toFixed(2)),
        duration: Number(duration.toFixed(2)),
        trainings: dayTrainings,
        meetings: dayMeetings,
        isEmpty: dayTrainings.length === 0
      });
    }
    return { monday, days };
  }

  function getAlerts(state) {
    const alerts = [];
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

    // 1. Efficacy evaluations due (30 days post training)
    (state.trainings || []).forEach(t => {
      if (t.status === 'Realizado' && t.efficacyDueDate && !t.efficacyDone && t.efficacyDueDate <= todayIso) {
        alerts.push({
          id: `eff-${t.id}`,
          type: 'warning',
          category: 'Eficácia (30 dias)',
          title: `Avaliação de eficácia pendente: ${t.title}`,
          detail: `Prazo: ${formatDateBR(t.efficacyDueDate)} · Setor: ${t.sector}`,
          targetTab: 'treinamentos'
        });
      }
    });

    // 2. New employees pending integration / 90-day sector training
    (state.employees || []).forEach(e => {
      if (e.status === 'Ativo' && !e.integrationDone) {
        alerts.push({
          id: `int-${e.id}`,
          type: 'info',
          category: 'Integração (90 dias)',
          title: `${e.name} aguarda integração/treinamento setorial`,
          detail: `${e.role} · ${e.sector} · Admissão: ${formatDateBR(e.admissionDate)}`,
          targetTab: 'colaboradores'
        });
      }
    });

    // 3. Upcoming Health Calendar dates in next 20 days
    const curMonth = today.getMonth() + 1;
    const curDay = today.getDate();
    (window.HEALTH_CALENDAR_DATES || []).forEach(hc => {
      const eventDate = new Date(today.getFullYear(), hc.month - 1, hc.day);
      const diffDays = Math.ceil((eventDate - today) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 25) {
        alerts.push({
          id: `hc-${hc.id}`,
          type: 'campaign',
          category: 'Calendário da Saúde',
          title: `${hc.title} (${pad(hc.day)}/${pad(hc.month)})`,
          detail: diffDays === 0 ? 'Acontece hoje! Clique para organizar ação.' : `Em ${diffDays} dia(s) · ${hc.pillar}`,
          targetTab: 'calendario'
        });
      }
    });

    // 4. Planned trainings pending execution
    const pendingCount = (state.trainings || []).filter(t => t.status === 'Planejado' && t.date < todayIso).length;
    if (pendingCount > 0) {
      alerts.push({
        id: 'pending-tr',
        type: 'danger',
        category: 'Pendências',
        title: `${pendingCount} treinamento(s) planejado(s) com data vencida`,
        detail: 'Atualize o status para Realizado ou reagende a data.',
        targetTab: 'treinamentos'
      });
    }

    return alerts;
  }

  function exportCSV(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = String(val ?? '').replace(/\r?\n/g, ' ');
      if (s.includes(';') || s.includes('"')) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const bom = '\uFEFF';
    const csv = bom + [headers.map(escapeCell).join(';'), ...rows.map(r => r.map(escapeCell).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return {
    getMonthKey,
    formatNumberBR,
    formatDateBR,
    getMonthLabel,
    getMonthShortLabel,
    getParticipantsCount,
    getTrainingManHours,
    computeMonthSummary,
    getLastNMonthsSeries,
    getWeekSeries,
    getAlerts,
    exportCSV
  };
})();
