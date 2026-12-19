// Base inicial demonstrativa para o WorkspaceAmanda (NEPH — Santa Casa de Fernandópolis)
// LGPD: Nomes de colaboradores de exemplo são ilustrativos e podem ser limpos em 1 clique em Configurações.

window.NEPH_SECTORS = [
  'NEPH', 'Pronto Socorro', 'UTI Adulto', 'Centro Cirúrgico', 'Materno-Infantil / CO',
  'Unidade III', 'Unidade IV', 'Unidade V', 'Unidade VI', 'Pediatria', 'Berçário',
  'SCIH', 'Qualidade / NSP', 'Alta Responsável / NIR', 'Farmácia', 'SND / Nutrição',
  'Fisioterapia', 'Psicologia', 'Serviço Social', 'Fonoaudiologia', 'Estomaterapia',
  'CME', 'Hemodiálise', 'SPP', 'NRH / RH', 'SESMT', 'Ouvidoria', 'Recepção / Portaria',
  'Hotelaria / Lavanderia', 'Administração / Provedoria', 'ASCOM', 'TI'
];

window.MANDATORY_TOPICS = [
  { id: 'mt-maos', name: 'Higienização das Mãos (5 Momentos)', periodicityMonths: 12, responsible: 'SCIH / NEPH', norm: 'ANVISA / Meta 5' },
  { id: 'mt-metas', name: '6 Metas Internacionais de Segurança do Paciente', periodicityMonths: 12, responsible: 'NSP / Qualidade / NEPH', norm: 'PNSP / OMS' },
  { id: 'mt-iras', name: 'Prevenção de IRAS (PAV, Cateter Central, Sonda e Sítio Cirúrgico)', periodicityMonths: 12, responsible: 'SCIH / NEPH', norm: 'ANVISA' },
  { id: 'mt-nr32', name: 'NR-32 — Segurança e Saúde em Serviços de Saúde / EPIs', periodicityMonths: 12, responsible: 'SESMT / NEPH', norm: 'NR-32' },
  { id: 'mt-pgrss', name: 'PGRSS — Gerenciamento de Resíduos de Serviços de Saúde', periodicityMonths: 12, responsible: 'SESMT / Hotelaria', norm: 'RDC 222/2018' },
  { id: 'mt-integracao', name: 'Integração Institucional & Enfermagem (Novos Colaboradores)', periodicityMonths: 3, responsible: 'NEPH / NRH', norm: 'Plano EP 6.6 / 6.8' },
  { id: 'mt-nr1', name: 'NR-1 — Saúde Mental e Gestão de Riscos Psicossociais', periodicityMonths: 12, responsible: 'RH / SESMT / Psicologia / NEPH', norm: 'NR-1' },
  { id: 'mt-humanizacao', name: 'Humanização no Contexto Hospitalar & PNH', periodicityMonths: 12, responsible: 'NEPH / GTH / CIH', norm: 'PEH / SES-SP' }
];

window.createSeedState = function createSeedState() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // 1..12
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

  // Helper to get offset month (e.g. -1, -2, -3)
  const shiftMonth = (delta) => {
    const d = new Date(y, m - 1 + delta, 1);
    return { y: d.getFullYear(), m: d.getMonth() + 1, key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}` };
  };

  const cur = shiftMonth(0);
  const prev1 = shiftMonth(-1);
  const prev2 = shiftMonth(-2);
  const prev3 = shiftMonth(-3);
  const prev4 = shiftMonth(-4);
  const next1 = shiftMonth(1);

  const todayDay = Math.min(now.getDate(), 25);
  const clampDay = (d) => Math.max(1, Math.min(28, d));

  // Illustrative employees (anonymized demo dataset)
  const employees = [
    { id: 'emp-1', name: 'Ana Beatriz Almeida', role: 'Enfermeira', sector: 'UTI Adulto', admissionDate: iso(y - 2, 3, 10), status: 'Ativo', integrationDone: true, notes: 'Facilitadora setorial de segurança em UTI.' },
    { id: 'emp-2', name: 'Carla Fernanda Mendes', role: 'Técnica de Enfermagem', sector: 'Pronto Socorro', admissionDate: iso(y - 1, 7, 15), status: 'Ativo', integrationDone: true, notes: '' },
    { id: 'emp-3', name: 'Daniela Cristina Souza', role: 'Enfermeira', sector: 'Materno-Infantil / CO', admissionDate: iso(y - 3, 5, 2), status: 'Ativo', integrationDone: true, notes: 'Apoio ativo no Programa Bebê a Bordo.' },
    { id: 'emp-4', name: 'Eduardo Henrique Ramos', role: 'Fisioterapeuta', sector: 'Fisioterapia', admissionDate: iso(y - 2, 11, 1), status: 'Ativo', integrationDone: true, notes: 'Integrante GTH.' },
    { id: 'emp-5', name: 'Fernanda Oliveira Costa', role: 'Psicóloga', sector: 'Psicologia', admissionDate: iso(y - 1, 2, 18), status: 'Ativo', integrationDone: true, notes: 'Referência NR-1 e Avaliação Psicológica Inicial.' },
    { id: 'emp-6', name: 'Gabriel Martins Rocha', role: 'Técnico de Enfermagem', sector: 'Unidade III', admissionDate: iso(y, Math.max(1, m - 1), 5), status: 'Ativo', integrationDone: false, notes: 'Admitido recentemente — prazo de 90 dias para treinamento setorial.' },
    { id: 'emp-7', name: 'Helena Aparecida Lima', role: 'Assistente Social', sector: 'Serviço Social', admissionDate: iso(y - 4, 8, 22), status: 'Ativo', integrationDone: true, notes: 'Conduz Reuniões de Acompanhantes.' },
    { id: 'emp-8', name: 'Isabela Santos Ferreira', role: 'Enfermeira', sector: 'Alta Responsável / NIR', admissionDate: iso(y - 3, 1, 12), status: 'Ativo', integrationDone: true, notes: 'Referência Alta Responsável / CIH.' },
    { id: 'emp-9', name: 'João Pedro Nogueira', role: 'Farmacêutico', sector: 'Farmácia', admissionDate: iso(y - 2, 6, 4), status: 'Ativo', integrationDone: true, notes: '' },
    { id: 'emp-10', name: 'Larissa Gomes Barbosa', role: 'Nutricionista', sector: 'SND / Nutrição', admissionDate: iso(y - 1, 9, 9), status: 'Ativo', integrationDone: true, notes: 'Coordenadora do projeto NutriFit SCF.' },
    { id: 'emp-11', name: 'Mariana Ribeiro Teixeira', role: 'Enfermeira', sector: 'SCIH', admissionDate: iso(y - 5, 4, 1), status: 'Ativo', integrationDone: true, notes: 'Parceira em Higienização das Mãos e IRAS.' },
    { id: 'emp-12', name: 'Patrícia Alves Cardoso', role: 'Técnica de Enfermagem', sector: 'Unidade V', admissionDate: iso(y, Math.max(1, m - 1), 14), status: 'Ativo', integrationDone: false, notes: 'Pendente integração de enfermagem.' },
    { id: 'emp-13', name: 'Rafael Augusto Pereira', role: 'Técnico de Segurança', sector: 'SESMT', admissionDate: iso(y - 3, 10, 7), status: 'Ativo', integrationDone: true, notes: 'Facilitador NR-32 e PGRSS.' },
    { id: 'emp-14', name: 'Renata Moura Duarte', role: 'Secretária de Unidade', sector: 'Unidade IV', admissionDate: iso(y - 1, 5, 20), status: 'Ativo', integrationDone: true, notes: '' }
  ];

  // Trainings spanning current and previous 4 months so charts & indicators look alive and mathematically authentic
  const trainings = [
    // Current month — Realizados & Planejados
    {
      id: 'tr-101',
      title: 'Alinhamento sobre Processos e Fluxos Assistenciais',
      category: 'Treinamento',
      mandatoryId: 'mt-metas',
      facilitator: 'Gestão Assistencial / Qualidade',
      targetAudience: 'Equipe Multiprofissional',
      sector: 'Qualidade / NSP',
      durationHours: 0.5,
      date: iso(cur.y, cur.m, clampDay(todayDay - 4)),
      time: '09:00',
      location: 'Laboratório de Habilidades',
      objectives: 'Alinhar fluxos de comunicação segura, passagem de plantão (SBAR) e metas internacionais.',
      methodology: 'Dialético-Prático',
      status: 'Realizado',
      participantsCount: 24,
      attendeeIds: ['emp-1', 'emp-2', 'emp-3', 'emp-4', 'emp-5', 'emp-7', 'emp-8', 'emp-9', 'emp-11'],
      reactionScore: 4.8,
      efficacyDueDate: iso(next1.y, next1.m, clampDay(todayDay - 4)),
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-102',
      title: 'Higienização das Mãos, Precauções de Isolamento e Dispositivos Invasivos',
      category: 'Treinamento',
      mandatoryId: 'mt-maos',
      facilitator: 'SCIH / NEPH',
      targetAudience: 'Equipe de Enfermagem e UTI',
      sector: 'SCIH',
      durationHours: 1.0,
      date: iso(cur.y, cur.m, clampDay(todayDay - 2)),
      time: '14:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Reforçar os 5 Momentos de Higienização das Mãos e prevenção de IRAS.',
      methodology: 'Teórico-Prático com caixa pedagógica',
      status: 'Realizado',
      participantsCount: 48,
      attendeeIds: ['emp-1', 'emp-2', 'emp-3', 'emp-6', 'emp-11', 'emp-12'],
      reactionScore: 4.9,
      efficacyDueDate: iso(next1.y, next1.m, clampDay(todayDay - 2)),
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-103',
      title: 'Orientação sobre Prescrição Médica Segura, Medicação e Diluentes',
      category: 'Treinamento',
      mandatoryId: 'mt-metas',
      facilitator: 'Supervisão de Enfermagem',
      targetAudience: 'Equipe de Enfermagem',
      sector: 'Unidade III',
      durationHours: 0.5,
      date: iso(cur.y, cur.m, clampDay(todayDay - 1)),
      time: '15:00',
      location: 'Unidade III (In loco)',
      objectives: 'Orientar a equipe quanto à leitura atenta das observações em prescrição médica e diluições seguras.',
      methodology: 'Roda de conversa in loco',
      status: 'Realizado',
      participantsCount: 58,
      attendeeIds: ['emp-2', 'emp-3', 'emp-6', 'emp-9', 'emp-12'],
      reactionScore: 4.7,
      efficacyDueDate: iso(next1.y, next1.m, clampDay(todayDay - 1)),
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-104',
      title: 'Capacitação em Testagem Rápida na Modalidade Executor',
      category: 'Treinamento',
      mandatoryId: '',
      facilitator: 'Equipe CADIP / NEPH',
      targetAudience: 'Equipe Multiprofissional',
      sector: 'Materno-Infantil / CO',
      durationHours: 2.0,
      date: iso(cur.y, cur.m, clampDay(todayDay)),
      time: '10:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Capacitação prática na execução e registro adequado de testes rápidos.',
      methodology: 'Dialético-Prático',
      status: 'Realizado',
      participantsCount: 44,
      attendeeIds: ['emp-1', 'emp-3', 'emp-5', 'emp-8', 'emp-9', 'emp-11'],
      reactionScore: 4.9,
      efficacyDueDate: iso(next1.y, next1.m, clampDay(todayDay)),
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-105',
      title: 'Reunião de Acompanhantes — Direitos, Deveres e Ouvidoria',
      category: 'Orientação Acompanhantes',
      mandatoryId: '',
      facilitator: 'Serviço Social',
      targetAudience: 'Acompanhantes',
      sector: 'Serviço Social',
      durationHours: 1.0,
      date: iso(cur.y, cur.m, clampDay(todayDay)),
      time: '14:00',
      location: 'Unidades de Internação',
      objectives: 'Escuta qualificada, normas e rotinas da instituição, direitos e deveres dos pacientes e acompanhantes.',
      methodology: 'Roda de conversa',
      status: 'Realizado',
      participantsCount: 22,
      attendeeIds: ['emp-7'],
      reactionScore: 4.9,
      efficacyDueDate: '',
      efficacyDone: true,
      efficacyNotes: 'Alta adesão dos acompanhantes.'
    },
    {
      id: 'tr-106',
      title: 'Programa Bebê a Bordo — Visita das Famílias Grávidas à Maternidade',
      category: 'Bebê a Bordo',
      mandatoryId: '',
      facilitator: 'NEPH / Materno-Infantil / GTH',
      targetAudience: 'Gestantes e Acompanhantes',
      sector: 'Materno-Infantil / CO',
      durationHours: 3.0,
      date: iso(cur.y, cur.m, clampDay(todayDay)),
      time: '14:30',
      location: 'Sala COREME / Maternidade',
      objectives: 'Acolhimento, vinculação das gestantes e familiares antes do parto e visita guiada à maternidade.',
      methodology: 'Roda de conversa + Visita guiada',
      status: 'Realizado',
      participantsCount: 16,
      bebeGestantes: 8,
      bebeAcompanhantes: 6,
      bebeProfissionais: 2,
      attendeeIds: ['emp-3', 'emp-5'],
      reactionScore: 5.0,
      efficacyDueDate: '',
      efficacyDone: true,
      efficacyNotes: '100% recomendariam o curso.'
    },
    {
      id: 'tr-107',
      title: 'Fórum Temático de Saúde Mental & NR-1 — Valorização da Vida',
      category: 'Treinamento',
      mandatoryId: 'mt-nr1',
      facilitator: 'Psicologia / Psiquiatria / NEPH',
      targetAudience: 'Colaboradores Santa Casa',
      sector: 'Psicologia',
      durationHours: 3.0,
      date: iso(cur.y, cur.m, clampDay(todayDay + 1)),
      time: '14:00',
      location: 'Sala COREME',
      objectives: 'Psicoeducação, prevenção do adoecimento mental e gestão de riscos psicossociais (NR-1).',
      methodology: 'Palestras e roda de diálogo',
      status: 'Realizado',
      participantsCount: 53,
      attendeeIds: ['emp-1', 'emp-4', 'emp-5', 'emp-7', 'emp-8', 'emp-10', 'emp-13', 'emp-14'],
      reactionScore: 4.9,
      efficacyDueDate: iso(next1.y, next1.m, clampDay(todayDay + 1)),
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-108',
      title: 'Boas Práticas em Curativos de Cateter Central e Prevenção de Lesões',
      category: 'Treinamento',
      mandatoryId: 'mt-iras',
      facilitator: 'Estomaterapia / Supervisão de Enfermagem',
      targetAudience: 'Enfermeiros e Técnicos',
      sector: 'Estomaterapia',
      durationHours: 1.0,
      date: iso(cur.y, cur.m, clampDay(todayDay + 2)),
      time: '09:30',
      location: 'Laboratório de Habilidades',
      objectives: 'Padronizar condutas em curativos de cateter central, avaliação da pele e fragilidade cutânea.',
      methodology: 'Teórico-Prático',
      status: 'Planejado',
      participantsCount: 25,
      attendeeIds: ['emp-1', 'emp-2', 'emp-3'],
      reactionScore: null,
      efficacyDueDate: '',
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-109',
      title: 'Integração Institucional & Enfermagem — Novos Colaboradores',
      category: 'Treinamento',
      mandatoryId: 'mt-integracao',
      facilitator: 'NEPH / NRH / SCIH / SESMT / Qualidade',
      targetAudience: 'Novos Colaboradores',
      sector: 'NEPH',
      durationHours: 4.0,
      date: iso(cur.y, cur.m, clampDay(todayDay + 3)),
      time: '08:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Acolhimento institucional, normas internas, segurança do paciente, NR-32 e rotinas de enfermagem.',
      methodology: 'Expositivo e prático',
      status: 'Planejado',
      participantsCount: 15,
      attendeeIds: ['emp-6', 'emp-12'],
      reactionScore: null,
      efficacyDueDate: '',
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-110',
      title: 'Comemoração dos Aniversariantes do Mês — Valorização do Trabalhador',
      category: 'Aniversariantes do Mês',
      mandatoryId: '',
      facilitator: 'NRH / GTH',
      targetAudience: 'Colaboradores Aniversariantes',
      sector: 'NRH / RH',
      durationHours: 1.0,
      date: iso(cur.y, cur.m, clampDay(todayDay + 4)),
      time: '14:30',
      location: 'Espaço Convivência',
      objectives: 'Ação de valorização, integração e motivação aos colaboradores aniversariantes do mês.',
      methodology: 'Encontro de integração',
      status: 'Planejado',
      participantsCount: 18,
      attendeeIds: ['emp-4', 'emp-10', 'emp-14'],
      reactionScore: null,
      efficacyDueDate: '',
      efficacyDone: false,
      efficacyNotes: ''
    },
    {
      id: 'tr-111',
      title: '2ª Etapa de Medidas e Pesagem — Projeto NutriFit SCF',
      category: 'Treinamento',
      mandatoryId: '',
      facilitator: 'SND / Nutrição',
      targetAudience: 'Colaboradores da Instituição',
      sector: 'SND / Nutrição',
      durationHours: 2.0,
      date: iso(cur.y, cur.m, clampDay(todayDay - 3)),
      time: '10:00',
      location: 'Sala SND',
      objectives: 'Qualidade de vida do colaborador e acompanhamento nutricional contínuo.',
      methodology: 'Atendimento antropométrico e orientação',
      status: 'Realizado',
      participantsCount: 14,
      attendeeIds: ['emp-10', 'emp-13', 'emp-14'],
      reactionScore: 4.8,
      efficacyDueDate: '',
      efficacyDone: true,
      efficacyNotes: ''
    },
    // Previous months (for realistic comparative charts & efficacy 30-day pending alert!)
    {
      id: 'tr-201',
      title: 'Capacitação Presencial TeleUTI — Protocolo Sepse',
      category: 'Treinamento',
      mandatoryId: 'mt-metas',
      facilitator: 'Coordenação UTI / NEPH',
      targetAudience: 'Equipe UTI e PS',
      sector: 'UTI Adulto',
      durationHours: 4.0,
      date: iso(prev1.y, prev1.m, 12),
      time: '08:30',
      location: 'Sala COREME',
      objectives: 'Identificação precoce e pacote da 1ª hora no manejo da sepse.',
      methodology: 'Simulação clínica e estudos de caso',
      status: 'Realizado',
      participantsCount: 38,
      attendeeIds: ['emp-1', 'emp-2', 'emp-8', 'emp-11'],
      reactionScore: 4.9,
      efficacyDueDate: iso(cur.y, cur.m, clampDay(todayDay)),
      efficacyDone: false,
      efficacyNotes: 'Aguardando retorno da liderança UTI (30 dias).'
    },
    {
      id: 'tr-202',
      title: 'Treinamento de Humanização no Contexto Hospitalar (PNH)',
      category: 'Treinamento',
      mandatoryId: 'mt-humanizacao',
      facilitator: 'NEPH / GTH',
      targetAudience: 'Todos os colaboradores',
      sector: 'NEPH',
      durationHours: 1.5,
      date: iso(prev1.y, prev1.m, 19),
      time: '14:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Fortalecer o acolhimento, escuta qualificada e diretrizes da PNH/PEH.',
      methodology: 'Oficina participativa',
      status: 'Realizado',
      participantsCount: 72,
      attendeeIds: ['emp-1', 'emp-2', 'emp-3', 'emp-4', 'emp-5', 'emp-7', 'emp-8', 'emp-9', 'emp-10', 'emp-11', 'emp-13', 'emp-14'],
      reactionScore: 5.0,
      efficacyDueDate: iso(cur.y, cur.m, clampDay(todayDay + 2)),
      efficacyDone: true,
      efficacyNotes: 'Excelente aplicação prática observada nas unidades.'
    },
    {
      id: 'tr-203',
      title: 'NR-32, Paramentação e Prevenção de Acidentes com Perfurocortantes',
      category: 'Treinamento',
      mandatoryId: 'mt-nr32',
      facilitator: 'SESMT / SCIH',
      targetAudience: 'Equipe Assistencial e Apoio',
      sector: 'SESMT',
      durationHours: 1.5,
      date: iso(prev1.y, prev1.m, 24),
      time: '09:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Cumprimento anual da NR-32 e descarte seguro de perfurocortantes.',
      methodology: 'Expositivo e prático',
      status: 'Realizado',
      participantsCount: 64,
      attendeeIds: ['emp-1', 'emp-2', 'emp-11', 'emp-13'],
      reactionScore: 4.7,
      efficacyDueDate: iso(cur.y, cur.m, clampDay(todayDay + 5)),
      efficacyDone: true,
      efficacyNotes: ''
    },
    {
      id: 'tr-204',
      title: 'PGRSS — Segregação e Manejo de Resíduos Hospitalares',
      category: 'Treinamento',
      mandatoryId: 'mt-pgrss',
      facilitator: 'SESMT / Hotelaria',
      targetAudience: 'Todos os setores',
      sector: 'Hotelaria / Lavanderia',
      durationHours: 1.0,
      date: iso(prev2.y, prev2.m, 14),
      time: '14:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Correta segregação dos resíduos grupos A, B, D e E conforme RDC 222.',
      methodology: 'Oficina prática',
      status: 'Realizado',
      participantsCount: 95,
      attendeeIds: ['emp-2', 'emp-7', 'emp-10', 'emp-13', 'emp-14'],
      reactionScore: 4.8,
      efficacyDueDate: iso(prev1.y, prev1.m, 14),
      efficacyDone: true,
      efficacyNotes: 'Redução de não conformidades na segregação.'
    },
    {
      id: 'tr-205',
      title: 'Assistência à Puérpera e Recém-Nascido no Aleitamento Materno',
      category: 'Treinamento',
      mandatoryId: '',
      facilitator: 'Materno-Infantil / NEPH',
      targetAudience: 'Equipe Materno-Infantil',
      sector: 'Materno-Infantil / CO',
      durationHours: 2.0,
      date: iso(prev2.y, prev2.m, 22),
      time: '13:30',
      location: 'Laboratório de Habilidades',
      objectives: 'Boas práticas no parto, nascimento e manejo clínico da amamentação (SS-42).',
      methodology: 'Teórico-Prático',
      status: 'Realizado',
      participantsCount: 62,
      attendeeIds: ['emp-3', 'emp-5', 'emp-10'],
      reactionScore: 5.0,
      efficacyDueDate: iso(prev1.y, prev1.m, 22),
      efficacyDone: true,
      efficacyNotes: ''
    },
    {
      id: 'tr-206',
      title: 'Visita Multiprofissional e Plano Terapêutico — Alta Responsável',
      category: 'Treinamento',
      mandatoryId: '',
      facilitator: 'Alta Responsável / Psicologia',
      targetAudience: 'Equipe Multiprofissional',
      sector: 'Alta Responsável / NIR',
      durationHours: 2.0,
      date: iso(prev3.y, prev3.m, 16),
      time: '14:00',
      location: 'CET "Vera Tripeno Fernandes"',
      objectives: 'Integrar fluxos da visita multiprofissional, plano de cuidados e transição segura.',
      methodology: 'Dialético',
      status: 'Realizado',
      participantsCount: 54,
      attendeeIds: ['emp-4', 'emp-5', 'emp-7', 'emp-8', 'emp-9', 'emp-10'],
      reactionScore: 4.9,
      efficacyDueDate: iso(prev2.y, prev2.m, 16),
      efficacyDone: true,
      efficacyNotes: ''
    },
    {
      id: 'tr-207',
      title: 'Semana da Enfermagem — Segurança Assistencial e Valorização',
      category: 'Treinamento',
      mandatoryId: 'mt-metas',
      facilitator: 'NEPH / Gerência Assistencial',
      targetAudience: 'Enfermagem SCF',
      sector: 'NEPH',
      durationHours: 3.0,
      date: iso(prev4.y, prev4.m, 15),
      time: '08:00',
      location: 'Auditório Santa Casa',
      objectives: 'Atualização técnico-científica e valorização da equipe de enfermagem.',
      methodology: 'Ciclo de palestras e workshops',
      status: 'Realizado',
      participantsCount: 118,
      attendeeIds: ['emp-1', 'emp-2', 'emp-3', 'emp-8', 'emp-11'],
      reactionScore: 4.9,
      efficacyDueDate: iso(prev3.y, prev3.m, 15),
      efficacyDone: true,
      efficacyNotes: ''
    }
  ];

  // Monthly HR parameters (Employees count & Worked man-hours) for exact Taxa & Índice calculation
  const monthlyParams = {
    [cur.key]: { activeEmployees: 583, workedHours: 107805, targetHours: 550, targetActions: 12 },
    [prev1.key]: { activeEmployees: 580, workedHours: 106275, targetHours: 500, targetActions: 10 },
    [prev2.key]: { activeEmployees: 576, workedHours: 105400, targetHours: 500, targetActions: 10 },
    [prev3.key]: { activeEmployees: 572, workedHours: 104900, targetHours: 480, targetActions: 10 },
    [prev4.key]: { activeEmployees: 568, workedHours: 104100, targetHours: 480, targetActions: 10 }
  };

  // Humanization Permanent Projects & PIH Actions (from Amanda's CSV + PEH PDF)
  const pihActions = [
    {
      id: 'pih-1',
      reference: `Trimestre atual (${cur.y})`,
      action: 'Implantação da Avaliação Psicológica Inicial para Pacientes',
      projectGroup: 'PIH · Acolhimento',
      development: 'Alinhamento com o serviço de Psicologia para padronização do instrumento de triagem emocional inicial, definição de fluxos de encaminhamento e integração com a equipe multiprofissional.',
      results: 'Fortalecimento do acolhimento, identificação precoce de vulnerabilidades emocionais e qualificação do cuidado integral.',
      fragilities: 'Necessidade de ampliação de cobertura nos plantões de fim de semana.',
      nextSteps: 'Monitoramento mensal das avaliações realizadas e feedback em reunião do GTH.',
      status: 'Concluída'
    },
    {
      id: 'pih-2',
      reference: `Trimestre atual (${cur.y})`,
      action: 'Adequação à NR-1 — Saúde Mental e Avaliação de Riscos Psicossociais',
      projectGroup: 'Valorização do Trabalhador',
      development: 'Articulação integrada entre RH, SESMT, Qualidade, Psicologia e NEPH para levantamento diagnóstico de riscos psicossociais e ações preventivas de bem-estar laboral.',
      results: 'Direcionamento estruturado de estratégias de prevenção ao adoecimento mental e melhoria do clima organizacional.',
      fragilities: 'Engajamento de turnos noturnos nas rodas presenciais.',
      nextSteps: 'Avaliação anual contínua, atualização do diagnóstico institucional e plano de intervenção.',
      status: 'Em andamento'
    },
    {
      id: 'pih-3',
      reference: 'Permanente',
      action: 'Programa Bebê a Bordo & GESTA(AÇÃO) — Visita das Gestantes à Maternidade',
      projectGroup: 'Materno-Infantil',
      development: 'Encontros mensais com roda de conversa sobre tipos de parto, aleitamento materno, cartilha informativa, pesquisa pré/pós-visita e tour guiado pela maternidade.',
      results: 'Vínculo antecipado das gestantes e familiares, redução da ansiedade e 100% de recomendação nas pesquisas.',
      fragilities: 'Divulgação contínua junto às UBS dos municípios da região.',
      nextSteps: 'Manter calendário mensal fixo e envio de convites à rede básica.',
      status: 'Permanente'
    },
    {
      id: 'pih-4',
      reference: 'Permanente',
      action: 'Sala Lilás / Projeto "Não se Cale" — Acolhimento à Mulher em Situação de Violência',
      projectGroup: 'Rede de Proteção',
      development: 'Manutenção do espaço sigiloso e humanizado, fluxo multiprofissional de notificação e articulação com a rede municipal de proteção.',
      results: 'Atendimento sigiloso, qualificado e sem revitimização.',
      fragilities: 'Rotatividade de plantonistas exigindo reforço contínuo do fluxo.',
      nextSteps: 'Reciclagem semestral com Pronto Socorro e Recepção.',
      status: 'Permanente'
    },
    {
      id: 'pih-5',
      reference: 'Permanente',
      action: 'Carimbo da Vida, Luto Perinatal & Visita Terapêutica',
      projectGroup: 'Humanização Assistencial',
      development: 'Ações sensíveis de acolhimento no nascimento (Carimbo da Vida), protocolo de suporte humanizado em perdas gestacionais (Luto Perinatal) e flexibilização terapêutica de visitas.',
      results: 'Cuidado centrado na pessoa e memória afetiva respeitosa para as famílias.',
      fragilities: 'Manutenção de insumos personalizados.',
      nextSteps: 'Acompanhamento trimestral junto ao GTH e Materno-Infantil.',
      status: 'Permanente'
    },
    {
      id: 'pih-6',
      reference: 'Permanente',
      action: 'Café com o Provedor, NutriFit SCF & Aniversariantes do Mês',
      projectGroup: 'Valorização do Trabalhador',
      development: 'Espaços de escuta direta com a diretoria, acompanhamento nutricional dos trabalhadores e celebração mensal dos aniversariantes.',
      results: 'Maior proximidade entre gestão e equipes, pertencimento e promoção de hábitos saudáveis.',
      fragilities: 'Compatibilizar horários de escala 12x36.',
      nextSteps: 'Ofertar horários alternativos para equipes noturnas.',
      status: 'Permanente'
    }
  ];

  // GTH / CIH Meetings (Elemento Grupalidades — PEH)
  const meetings = [
    {
      id: 'mt-1',
      date: iso(cur.y, cur.m, clampDay(todayDay - 3)),
      time: '10:00',
      group: 'Reunião GTH',
      topic: 'Acompanhamento do PIH e Planejamento de Campanhas da Saúde',
      agenda: '- Acompanhamento das ações implantadas no PIH;\n- Organização mensal do Programa Bebê a Bordo;\n- Planejamento das campanhas do Calendário da Saúde do mês;\n- Integração com CIPA/SESMT para ações de valorização do colaborador.',
      outcomes: 'Definido cronograma de ações temáticas, responsáveis por setor e lista de divulgação junto à ASCOM.',
      participantsCount: 12,
      status: 'Realizada'
    },
    {
      id: 'mt-2',
      date: iso(cur.y, cur.m, clampDay(todayDay + 1)),
      time: '15:00',
      group: 'Reunião CIH',
      topic: 'Alinhamento Trimestral PEH / Alta Responsável (DRS-XV)',
      agenda: '- Consolidação das evidências do trimestre para envio à Articuladora de Humanização do DRS-XV;\n- Revisão dos 5 elementos críticos da Alta Responsável;\n- Validação da análise crítica coletiva da grupalidade.',
      outcomes: 'Relatórios consolidados e assinaturas programadas para fechamento trimestral.',
      participantsCount: 8,
      status: 'Agendada'
    },
    {
      id: 'mt-3',
      date: iso(prev1.y, prev1.m, 18),
      time: '10:00',
      group: 'Reunião GTH',
      topic: 'Organização de Fóruns Temáticos e Protocolo Aleitamento',
      agenda: '- Validação do protocolo assistencial de Aleitamento Materno;\n- Organização do Fórum de Enfrentamento à Violência (Sala Lilás);\n- Alinhamento com Núcleo de Segurança do Paciente (NSP).',
      outcomes: 'Protocolo encaminhado à Qualidade e fórum agendado com participação da rede municipal.',
      participantsCount: 11,
      status: 'Realizada'
    },
    {
      id: 'mt-4',
      date: iso(prev1.y, prev1.m, 24),
      time: '14:00',
      group: 'Reunião Alta Responsável',
      topic: 'Apresentação de Indicadores e Fluxo de Planos de Alta',
      agenda: '- Apresentação dos indicadores de visitas multiprofissionais;\n- Alinhamento das visitas conjuntas com o Melhor em Casa;\n- Padronização de abertura e fechamento dos planos de alta.',
      outcomes: 'Fluxo padronizado e compartilhado com as unidades de internação.',
      participantsCount: 10,
      status: 'Realizada'
    }
  ];

  // Bebê a Bordo Surveys (exact structure from 01 - Pesquisa Bebe a Bordo)
  const bebeSurveys = [
    {
      id: 'bb-1',
      date: iso(cur.y, cur.m, clampDay(todayDay)),
      time: '14:30',
      gestantes: 8,
      acompanhantes: 6,
      profissionais: 2,
      preFirstPregnancyYes: 6,
      preFirstPregnancyNo: 2,
      prePreferenceNormal: 4,
      prePreferenceCesarean: 2,
      prePreferenceDoubt: 2,
      channelInstagram: 4,
      channelUBS: 3,
      channelFriend: 1,
      channelFacebook: 0,
      channelSite: 0,
      channelOther: 0,
      postNormal25: 1, postNormal50: 2, postNormal75: 3, postNormal100: 2,
      postCesarean25: 3, postCesarean50: 2, postCesarean75: 2, postCesarean100: 1,
      metExpectationsYes: 8,
      metExpectationsNo: 0,
      wouldRecommendYes: 8,
      wouldRecommendNo: 0,
      comments: '1 - Parabéns pelo acolhimento, esclarecimentos e carinho na visita! 2 - Me senti muito mais segura para o parto.'
    },
    {
      id: 'bb-2',
      date: iso(prev1.y, prev1.m, 20),
      time: '14:30',
      gestantes: 7,
      acompanhantes: 5,
      profissionais: 1,
      preFirstPregnancyYes: 5,
      preFirstPregnancyNo: 2,
      prePreferenceNormal: 3,
      prePreferenceCesarean: 2,
      prePreferenceDoubt: 2,
      channelInstagram: 3,
      channelUBS: 2,
      channelFriend: 2,
      channelFacebook: 0,
      channelSite: 0,
      channelOther: 0,
      postNormal25: 1, postNormal50: 1, postNormal75: 3, postNormal100: 2,
      postCesarean25: 2, postCesarean50: 2, postCesarean75: 2, postCesarean100: 1,
      metExpectationsYes: 7,
      metExpectationsNo: 0,
      wouldRecommendYes: 7,
      wouldRecommendNo: 0,
      comments: 'Excelente iniciativa da maternidade, equipe muito atenciosa e didática.'
    }
  ];

  // Alta Responsável Quarterly Analysis (Anexo A — SES-SP)
  const altaResponsavel = {
    quarterLabel: `${Math.ceil(cur.m / 3)}º trimestre de ${cur.y}`,
    reportDate: iso(cur.y, cur.m, clampDay(todayDay)),
    metrics: {
      reunioes: 2,
      visitasAlta: 21,
      visitasMelhorEmCasa: 11,
      ptsRealizados: 2,
      visitasTecnicas: 1
    },
    el1: 'Realizadas reuniões periódicas da equipe multiprofissional da Alta Responsável para alinhamento de processos, discussão de casos de alta complexidade e monitoramento de indicadores. As visitas multiprofissionais ocorrem às segundas, terças e sextas-feiras com abertura de Plano de Cuidados; às terças-feiras acontecem visitas conjuntas com o Programa Melhor em Casa. Nas quartas e quintas-feiras há busca ativa nas unidades de internação, além de huddles diários no Pronto Socorro, UTI e Centro Cirúrgico.',
    el2: 'Os casos elegíveis com necessidade de continuidade de cuidados pós-alta passaram por reuniões interdisciplinares para construção do Plano de Transição do Cuidado e orientação estruturada sobre dispositivos, medicações e retorno ambulatorial.',
    el3: 'Mantida a articulação ativa com a Rede de Atenção à Saúde dos municípios de referência mediante envio formal dos planos de alta às Unidades de Saúde, visitas semanais integradas ao Melhor em Casa e troca de experiências em visitas técnicas regionais.',
    el4: 'A equipe atua diariamente no acolhimento e capacitação de familiares e rede afetiva dos pacientes de maior complexidade, utilizando cartilhas educativas sobre cuidados pós-alta, nutrição e prevenção de quedas.',
    el5: 'O NIR opera em retaguarda 24h em parceria com Gerenciamento de Leitos, Enfermagem, Recepção Central e médico regulador do Pronto Socorro, garantindo gestão participativa e respostas ágeis conforme pactuações regionais.',
    generalNotes: 'Equipes integradas com melhoria contínua nos registros de transição do cuidado.',
    groupCriticalAnalysis: 'O grupo (CIH/GTH) apresenta boa integração, participação ativa e comprometimento na condução das ações propostas no PIH. Os encontros favorecem o diálogo, a troca de experiências e a reflexão coletiva sobre os processos de trabalho, fortalecendo a construção compartilhada de estratégias e a continuidade das ações de humanização na instituição.'
  };

  // Plano de Ação Anual EP (5W2H — from Plano de Trabalho 2025 PDF)
  const actionPlan = [
    { id: 'ap-1', title: 'Plano de Desenvolvimento Individual (PDI)', what: 'Elaborar PDI para colaboradores com potencial identificado pelos líderes.', who: 'NEPH, RH e Líderes', when: 'Anual', where: 'RH e In loco', progress: 75, status: 'Em andamento' },
    { id: 'ap-2', title: 'Cronograma de Treinamentos Anual por Setor', what: 'Consolidar levantamento de necessidades de treinamento de cada setor.', who: 'Líderes e NEPH', when: 'Anual', where: 'In loco / Digital', progress: 95, status: 'Em andamento' },
    { id: 'ap-3', title: 'Cronograma com a Rede de Atenção à Saúde (RAS)', what: 'Capacitações integradas com os municípios da região via Alta Responsável.', who: 'NEPH / Alta Responsável / RAS', when: 'Trimestral', where: 'CET / COREME', progress: 60, status: 'Em andamento' },
    { id: 'ap-4', title: 'Emissão Digital de Certificados de Participação', what: 'Disponibilizar certificados digitais padronizados para participantes dos treinamentos.', who: 'NEPH / ASCOM', when: 'Contínuo', where: 'WorkspaceNEPH', progress: 100, status: 'Concluída' },
    { id: 'ap-5', title: 'Avaliação de Eficácia de Treinamentos (30 dias)', what: 'Aplicar avaliação crítica de aprendizagem e absorção 30 dias após capacitações-chave.', who: 'Liderança do setor e NEPH', when: '30 dias pós-treino', where: 'Posto de trabalho', progress: 70, status: 'Em andamento' },
    { id: 'ap-6', title: 'Treinamento Setorial & Integração de Novos Colaboradores (90 dias)', what: 'Garantir integração de enfermagem e rotinas setoriais em até 90 dias da admissão.', who: 'NEPH, NRH e Lideranças', when: 'Mensal (até 90 dias)', where: 'CET / In loco', progress: 85, status: 'Em andamento' }
  ];

  // Institutional Documents & Templates Repository
  const documents = [
    { id: 'doc-1', title: 'Relatório Mensal de Educação Permanente + Indicadores', code: 'NEPH-REL-01', category: 'Indicador Mensal', updatedAt: iso(cur.y, cur.m, clampDay(todayDay)), reportType: 'monthly_ep', description: 'Descritivo de treinamentos, acompanhantes, Bebê a Bordo, aniversariantes, Taxa e Índice de Treinamento.' },
    { id: 'doc-2', title: 'Lista de Presença Oficial — Treinamento', code: 'vers. 3 | CFA cód. 014', category: 'Formulário Oficial', updatedAt: iso(cur.y, cur.m, 1), reportType: 'attendance_blank', description: 'Modelo oficial com cabeçalho institucional e cláusula LGPD para impressão ou assinatura.' },
    { id: 'doc-3', title: 'Indicador Trimestral PEH (Elemento Grupalidades) & PIH', code: 'PEH / DRS-XV', category: 'Indicador Trimestral', updatedAt: iso(cur.y, cur.m, clampDay(todayDay)), reportType: 'peh_pih', description: 'Atividades do CIH/GTH, análise crítica da grupalidade e acompanhamento completo do PIH.' },
    { id: 'doc-4', title: 'ANEXO A — Relatório Indicador Alta Responsável', code: 'SES-SP / NGH', category: 'Indicador Trimestral', updatedAt: iso(cur.y, cur.m, clampDay(todayDay)), reportType: 'alta_responsavel', description: 'Análise crítica coletiva dos 5 elementos fundamentais do dispositivo Alta Responsável.' },
    { id: 'doc-5', title: 'Pesquisa Programa Bebê a Bordo (Pré e Pós-Visita)', code: 'NEPH-BB-01', category: 'Humanização', updatedAt: iso(cur.y, cur.m, clampDay(todayDay)), reportType: 'bebe_bordo', description: 'Consolidado quantitativo e qualitativo da visita das gestantes à maternidade.' },
    { id: 'doc-6', title: 'Plano de Ação Anual — Educação Permanente (5W2H)', code: 'NEPH-PA-2026', category: 'Planejamento', updatedAt: iso(cur.y, 1, 10), reportType: 'action_plan', description: 'Plano anual de trabalho do NEPH estruturado na metodologia 5W2H.' }
  ];

  // Settings (pre-configured for Amanda / Santa Casa Fernandópolis, fully editable)
  const settings = {
    institutionName: 'Irmandade da Santa Casa de Misericórdia de Fernandópolis',
    institutionShort: 'Santa Casa Fernandópolis',
    institutionFooter: 'Irmandade da Santa Casa de Misericórdia de Fernandópolis | Fundada em 01/02/1948 | CNPJ 47.844.287/0001-08 · Av. Afonso Cáfaro, 2630 | Jd. Santista | Fernandópolis/SP | Tel. (17) 3465-6122 · www.santacasafernandopolis.com.br',
    coordinatorName: 'Amanda Aparecida Cardoso Silva',
    coordinatorShort: 'Amanda Silva',
    coordinatorRole: 'Enfermeira - COREN-SP-673439-ENF',
    department: 'Núcleo de Educação Permanente e Humanização (NEPH)',
    email: 'humanizacao@santacasafernandopolis.com.br',
    hrManagerName: 'Gerência de Recursos Humanos',
    hrManagerRole: 'Gerente de Recursos Humanos',
    providerName: 'Provedoria / Administração',
    providerRole: 'Provedor / Administrador',
    annualHoursGoal: 6000,
    monthlyHoursGoal: 550,
    logoDataUrl: '', // Logotipo institucional (PNG/JPG) exibido no menu lateral e nos Certificados
    letterheadDataUrl: '', // Papel timbrado oficial (PNG/JPG) exclusivo para relatórios e documentos PDF
    letterheadLayout: 'auto', // 'auto' | 'page' (folha inteira A4) | 'header' (faixa de cabeçalho)
    geminiMode: 'api-free', // 'api-free' (Google AI Studio Free Tier) ou 'web-free' (gemini.google.com sem chave)
    geminiApiKey: '', // Chave gratuita do Google AI Studio (sem cartão de crédito)
    geminiModel: 'gemini-3.5-flash-lite',
    isDemoData: true
  };

  return {
    version: 1,
    settings,
    monthlyParams,
    employees,
    trainings,
    pihActions,
    meetings,
    bebeSurveys,
    altaResponsavel,
    actionPlan,
    documents
  };
};
