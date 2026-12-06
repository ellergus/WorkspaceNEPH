// Calendário Oficial da Saúde (Ministério da Saúde / Rotina Hospitalar NEPH)
// Cada mês possui campanhas temáticas (cores da saúde) e datas comemorativas estratégicas
// para Educação Permanente e Humanização.

window.HEALTH_MONTH_THEMES = [
  {
    month: 1,
    name: 'Janeiro',
    short: 'Jan',
    campaign: 'Janeiro Branco & Roxo',
    focus: 'Saúde Mental, Bem-estar Emocional e Conscientização sobre Hanseníase',
    color: '#64748B',
    accentBg: '#F1F5F9',
    badgeText: '#334155',
    suggestedActions: [
      'Roda de conversa sobre Saúde Mental do Trabalhador (NR-1)',
      'Acolhimento e sensibilização dos novos colaboradores',
      'Campanha educativa de prevenção e acolhimento emocional'
    ]
  },
  {
    month: 2,
    name: 'Fevereiro',
    short: 'Fev',
    campaign: 'Fevereiro Roxo & Laranja',
    focus: 'Alzheimer, Lúpus, Fibromialgia e Conscientização sobre Leucemia / Doação de Medula',
    color: '#9333EA',
    accentBg: '#F3E8FF',
    badgeText: '#6B21A8',
    suggestedActions: [
      'Ação informativa sobre doação de medula óssea',
      'Capacitação da equipe sobre manejo humanizado de dor crônica e demências'
    ]
  },
  {
    month: 3,
    name: 'Março',
    short: 'Mar',
    campaign: 'Março Lilás & Azul-Marinho',
    focus: 'Prevenção do Câncer do Colo do Útero, Saúde da Mulher e Câncer Colorretal',
    color: '#A855F7',
    accentBg: '#FAF5FF',
    badgeText: '#7E22CE',
    suggestedActions: [
      'Ação de valorização no Dia Internacional da Mulher (08/03)',
      'Roda de orientação sobre prevenção e autocuidado feminino',
      'Divulgação do protocolo Sala Lilás / Não se Cale'
    ]
  },
  {
    month: 4,
    name: 'Abril',
    short: 'Abr',
    campaign: 'Abril Verde & Segurança do Paciente',
    focus: 'Segurança no Trabalho (SESMT/CIPA), Segurança do Paciente e Conscientização do Autismo',
    color: '#16A34A',
    accentBg: '#DCFCE7',
    badgeText: '#166534',
    suggestedActions: [
      'Campanha das 6 Metas Internacionais de Segurança do Paciente',
      'Treinamento NR-32, uso correto de EPIs e prevenção de acidentes com perfurocortantes',
      'Sensibilização sobre acolhimento a pacientes com TEA (02/04)'
    ]
  },
  {
    month: 5,
    name: 'Maio',
    short: 'Mai',
    campaign: 'Maio Amarelo · Enfermagem · Mãos Limpas',
    focus: 'Higienização das Mãos (05/05), Semana da Enfermagem (12–20/05) e Controle de Infecção (15/05)',
    color: '#D97706',
    accentBg: '#FEF3C7',
    badgeText: '#92400E',
    suggestedActions: [
      'Blitz educativa dos 5 Momentos de Higienização das Mãos com SCIH',
      'Programação especial da Semana da Enfermagem (valorização e capacitação)',
      'Capacitação anual de prevenção de IRAS (PAV, Cateter, Sonda e Sítio Cirúrgico)'
    ]
  },
  {
    month: 6,
    name: 'Junho',
    short: 'Jun',
    campaign: 'Junho Vermelho & Laranja',
    focus: 'Incentivo à Doação de Sangue (14/06) e Conscientização sobre Anemia e Leucemia',
    color: '#DC2626',
    accentBg: '#FEE2E2',
    badgeText: '#991B1B',
    suggestedActions: [
      'Campanha interna e comunitária de Doação de Sangue (GTH / Hemonúcleo)',
      'Ação de integração junina / Valorização do colaborador (Arraiá / Festa Julina)'
    ]
  },
  {
    month: 7,
    name: 'Julho',
    short: 'Jul',
    campaign: 'Julho Amarelo',
    focus: 'Luta e Prevenção contra as Hepatites Virais e Testagem Rápida',
    color: '#CA8A04',
    accentBg: '#FEF9C3',
    badgeText: '#854D0E',
    suggestedActions: [
      'Capacitação sobre fluxo de acidente biológico e hepatites virais',
      'Mutirão de orientação sobre testagem rápida e vacinação ocupacional'
    ]
  },
  {
    month: 8,
    name: 'Agosto',
    short: 'Ago',
    campaign: 'Agosto Dourado & Lilás',
    focus: 'Aleitamento Materno (SMAM) e Enfrentamento à Violência contra a Mulher (Sala Lilás)',
    color: '#EAB308',
    accentBg: '#FEFCE8',
    badgeText: '#854D0E',
    suggestedActions: [
      'Treinamento de Assistência à Puérpera e Recém-Nascido no Aleitamento Materno',
      'Fórum Agosto Lilás: Fortalecimento da Rede de Proteção (Sala Lilás)',
      'Edição especial do Programa Bebê a Bordo & GESTA(AÇÃO)'
    ]
  },
  {
    month: 9,
    name: 'Setembro',
    short: 'Set',
    campaign: 'Setembro Amarelo & Laranja',
    focus: 'Valorização da Vida, Prevenção ao Suicídio e Dia Mundial da Segurança do Paciente (17/09)',
    color: '#F59E0B',
    accentBg: '#FFFBEB',
    badgeText: '#92400E',
    suggestedActions: [
      'Fórum Setembro Amarelo — Manejo, Escuta Qualificada e Prevenção ao Suicídio',
      'Ação do Dia Mundial da Segurança do Paciente (17/09) com NSP/Qualidade',
      'Campanha de Doação de Órgãos — Setembro Verde (27/09)'
    ]
  },
  {
    month: 10,
    name: 'Outubro',
    short: 'Out',
    campaign: 'Outubro Rosa',
    focus: 'Prevenção e Diagnóstico Precoce do Câncer de Mama e Saúde da Mulher',
    color: '#EC4899',
    accentBg: '#FCE7F3',
    badgeText: '#9D174D',
    suggestedActions: [
      'Campanha Outubro Rosa com roda de conversa e orientações às colaboradoras',
      'Ação humanizada do Dia das Crianças na Pediatria (12/10)',
      'Homenagem do Dia do Médico (18/10) e Dia do Fisioterapeuta (13/10)'
    ]
  },
  {
    month: 11,
    name: 'Novembro',
    short: 'Nov',
    campaign: 'Novembro Azul & Roxo',
    focus: 'Saúde Integral do Homem, Prevenção do Câncer de Próstata, Diabetes e Prematuridade (17/11)',
    color: '#2563EB',
    accentBg: '#DBEAFE',
    badgeText: '#1E40AF',
    suggestedActions: [
      'Ação Novembro Azul voltada aos colaboradores homens',
      'Sensibilização Novembro Roxo — Cuidado Humanizado ao Prematuro (17/11)',
      'Ação educativa Dia Mundial do Diabetes (14/11) e Dia da Humanização (29/11)'
    ]
  },
  {
    month: 12,
    name: 'Dezembro',
    short: 'Dez',
    campaign: 'Dezembro Vermelho & Laranja',
    focus: 'Prevenção ao HIV/Aids e ISTs, Prevenção ao Câncer de Pele e Encerramento Humanizado',
    color: '#E11D48',
    accentBg: '#FFE4E6',
    badgeText: '#9F1239',
    suggestedActions: [
      'Capacitação de atualização em Testagem Rápida e acolhimento IST/HIV (01/12)',
      'Ações de Natal Humanizado nas enfermarias e valorização das equipes',
      'Consolidação do Relatório Anual EP e planejamento do Cronograma do próximo ano'
    ]
  }
];

window.HEALTH_CALENDAR_DATES = [
  { id: 'hc-0101', month: 1, day: 1, title: 'Abertura Janeiro Branco — Saúde Mental', type: 'Campanha', pillar: 'Humanização', color: '#64748B', desc: 'Campanha nacional de promoção da saúde mental e bem-estar emocional dos trabalhadores e usuários.', suggestedTarget: 'Todos os colaboradores', suggestedDuration: 1 },
  { id: 'hc-0126', month: 1, day: 26, title: 'Dia Mundial contra a Hanseníase (Janeiro Roxo)', type: 'Campanha', pillar: 'Educação Permanente', color: '#7C3AED', desc: 'Sensibilização sobre diagnóstico precoce, acolhimento sem estigma e fluxo assistencial.', suggestedTarget: 'Equipe Assistencial', suggestedDuration: 1 },
  { id: 'hc-0204', month: 2, day: 4, title: 'Dia Mundial do Câncer', type: 'Campanha', pillar: 'Humanização', color: '#EA580C', desc: 'Ação educativa de prevenção e humanização do cuidado oncológico.', suggestedTarget: 'Equipe Multiprofissional', suggestedDuration: 1 },
  { id: 'hc-0215', month: 2, day: 15, title: 'Fevereiro Laranja — Conscientização sobre Leucemia', type: 'Campanha', pillar: 'Humanização', color: '#F97316', desc: 'Campanha de informação sobre leucemia e estímulo ao cadastro de doadores de medula óssea.', suggestedTarget: 'Colaboradores e Acompanhantes', suggestedDuration: 1 },
  { id: 'hc-0308', month: 3, day: 8, title: 'Dia Internacional da Mulher & Março Lilás', type: 'Humanização', pillar: 'Humanização', color: '#A855F7', desc: 'Homenagem às colaboradoras, prevenção do câncer do colo do útero e divulgação da Sala Lilás.', suggestedTarget: 'Colaboradoras SCF', suggestedDuration: 2 },
  { id: 'hc-0321', month: 3, day: 21, title: 'Dia Internacional da Síndrome de Down', type: 'Humanização', pillar: 'Humanização', color: '#3B82F6', desc: 'Ação de inclusão, empatia e acolhimento humanizado.', suggestedTarget: 'Todos os setores', suggestedDuration: 1 },
  { id: 'hc-0402', month: 4, day: 2, title: 'Dia Mundial da Conscientização do Autismo', type: 'Humanização', pillar: 'Humanização', color: '#2563EB', desc: 'Orientação sobre acolhimento sensorial e comunicação humanizada para pacientes com TEA.', suggestedTarget: 'Recepção, PS e Enfermagem', suggestedDuration: 1 },
  { id: 'hc-0407', month: 4, day: 7, title: 'Dia Mundial da Saúde & Abril pela Segurança do Paciente', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#16A34A', desc: 'Reforço das 6 Metas Internacionais de Segurança do Paciente em parceria com NSP e Qualidade.', suggestedTarget: 'Equipe Multiprofissional', suggestedDuration: 1.5 },
  { id: 'hc-0428', month: 4, day: 28, title: 'Dia Mundial da Segurança e Saúde no Trabalho (Abril Verde)', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#15803D', desc: 'Capacitação NR-32, EPIs, PGRSS e prevenção de acidentes em conjunto com SESMT e CIPA.', suggestedTarget: 'Todos os colaboradores', suggestedDuration: 2 },
  { id: 'hc-0505', month: 5, day: 5, title: 'Dia Mundial de Higienização das Mãos', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#0284C7', desc: 'Blitz prática dos 5 Momentos de Higienização das Mãos com SCIH (renovação obrigatória anual).', suggestedTarget: 'Toda Equipe Assistencial', suggestedDuration: 1 },
  { id: 'hc-0512', month: 5, day: 12, title: 'Dia Internacional da Enfermagem (Abertura da Semana)', type: 'Humanização', pillar: 'Humanização', color: '#1F87FF', desc: 'Abertura da Semana da Enfermagem (12 a 20/05): valorização, palestras e capacitações.', suggestedTarget: 'Enfermeiros, Técnicos e Auxiliares', suggestedDuration: 3 },
  { id: 'hc-0515', month: 5, day: 15, title: 'Dia Nacional do Controle das Infecções Hospitalares', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#0EA5E9', desc: 'Treinamento anual sobre prevenção de IRAS (PAV, Cateter Central, Sonda Vesical e Sítio Cirúrgico).', suggestedTarget: 'UTI, CC, PS e Enfermarias', suggestedDuration: 1.5 },
  { id: 'hc-0520', month: 5, day: 20, title: 'Dia Nacional do Técnico e Auxiliar de Enfermagem', type: 'Humanização', pillar: 'Humanização', color: '#1F87FF', desc: 'Encerramento da Semana da Enfermagem com ação de reconhecimento e acolhimento.', suggestedTarget: 'Técnicos e Auxiliares de Enfermagem', suggestedDuration: 2 },
  { id: 'hc-0614', month: 6, day: 14, title: 'Dia Mundial do Doador de Sangue (Junho Vermelho)', type: 'Campanha', pillar: 'Humanização', color: '#DC2626', desc: 'Campanha de mobilização e incentivo à doação voluntária de sangue promovida pelo GTH.', suggestedTarget: 'Colaboradores e Comunidade', suggestedDuration: 2 },
  { id: 'hc-0727', month: 7, day: 27, title: 'Dia Nacional de Prevenção de Acidentes de Trabalho', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#CA8A04', desc: 'Reforço de protocolos de segurança ocupacional e manejo de perfurocortantes.', suggestedTarget: 'Todos os colaboradores', suggestedDuration: 1 },
  { id: 'hc-0728', month: 7, day: 28, title: 'Dia Mundial de Luta contra as Hepatites Virais (Julho Amarelo)', type: 'Campanha', pillar: 'Educação Permanente', color: '#EAB308', desc: 'Orientação sobre prevenção, vacinação e testagem rápida de hepatites B e C.', suggestedTarget: 'Equipe Multiprofissional', suggestedDuration: 1 },
  { id: 'hc-0801', month: 8, day: 1, title: 'Abertura Agosto Dourado — Semana Mundial do Aleitamento Materno', type: 'Campanha', pillar: 'Humanização', color: '#D97706', desc: 'Capacitação de assistência à puérpera e RN no aleitamento materno e ações no Materno-Infantil.', suggestedTarget: 'Materno-Infantil e Gestantes', suggestedDuration: 2 },
  { id: 'hc-0807', month: 8, day: 7, title: 'Agosto Lilás — Enfrentamento à Violência contra a Mulher', type: 'Humanização', pillar: 'Humanização', color: '#9333EA', desc: 'Fórum Agosto Lilás e atualização do fluxo humanizado da Sala Lilás / Projeto Não se Cale.', suggestedTarget: 'Equipe Multiprofissional e Rede', suggestedDuration: 3 },
  { id: 'hc-0831', month: 8, day: 31, title: 'Dia do Nutricionista', type: 'Humanização', pillar: 'Humanização', color: '#10B981', desc: 'Valorização do SND e ações integradas do projeto NutriFit SCF.', suggestedTarget: 'SND e Colaboradores', suggestedDuration: 1 },
  { id: 'hc-0910', month: 9, day: 10, title: 'Dia Mundial de Prevenção ao Suicídio (Setembro Amarelo)', type: 'Campanha', pillar: 'Humanização', color: '#F59E0B', desc: 'Fórum Setembro Amarelo: psicoeducação, escuta acolhedora e cuidado com a saúde mental.', suggestedTarget: 'Todos os colaboradores SCF', suggestedDuration: 3 },
  { id: 'hc-0917', month: 9, day: 17, title: 'Dia Mundial da Segurança do Paciente', type: 'Obrigatório', pillar: 'Educação Permanente', color: '#EA580C', desc: 'Mobilização institucional sobre segurança do cuidado, prescrição segura e comunicação efetiva (SBAR).', suggestedTarget: 'Equipe Assistencial e Lideranças', suggestedDuration: 2 },
  { id: 'hc-0927', month: 9, day: 27, title: 'Dia Nacional da Doação de Órgãos (Setembro Verde)', type: 'Campanha', pillar: 'Humanização', color: '#16A34A', desc: 'Sensibilização sobre acolhimento familiar e conscientização para doação de órgãos e tecidos.', suggestedTarget: 'UTI, PS, CIHDOTT e Colaboradores', suggestedDuration: 1.5 },
  { id: 'hc-1010', month: 10, day: 10, title: 'Dia Mundial da Saúde Mental', type: 'Humanização', pillar: 'Humanização', color: '#6366F1', desc: 'Acompanhamento das ações da NR-1 e promoção do bem-estar psicossocial no trabalho.', suggestedTarget: 'Colaboradores SCF', suggestedDuration: 1.5 },
  { id: 'hc-1012', month: 10, day: 12, title: 'Dia das Crianças — Ação Humanizada na Pediatria', type: 'Humanização', pillar: 'Humanização', color: '#EC4899', desc: 'Entrega de lembranças, acolhimento lúdico às crianças internadas e familiares.', suggestedTarget: 'Pediatria e GTH', suggestedDuration: 2 },
  { id: 'hc-1019', month: 10, day: 19, title: 'Dia Internacional contra o Câncer de Mama (Outubro Rosa)', type: 'Campanha', pillar: 'Humanização', color: '#DB2777', desc: 'Roda de conversa, orientações preventivas e iluminação/ambientação Outubro Rosa.', suggestedTarget: 'Colaboradoras e Usuárias', suggestedDuration: 2 },
  { id: 'hc-1114', month: 11, day: 14, title: 'Dia Mundial do Diabetes', type: 'Campanha', pillar: 'Educação Permanente', color: '#2563EB', desc: 'Atualização sobre manejo glicêmico seguro e orientação nutricional.', suggestedTarget: 'Enfermagem e SND', suggestedDuration: 1 },
  { id: 'hc-1117', month: 11, day: 17, title: 'Dia Mundial da Prematuridade (Novembro Roxo) & Novembro Azul', type: 'Campanha', pillar: 'Humanização', color: '#7C3AED', desc: 'Ação de sensibilização sobre cuidado ao recém-nascido prematuro e saúde integral do homem.', suggestedTarget: 'Materno-Infantil e Colaboradores', suggestedDuration: 2 },
  { id: 'hc-1129', month: 11, day: 29, title: 'Dia Nacional da Humanização', type: 'Humanização', pillar: 'Humanização', color: '#1F87FF', desc: 'Mostra anual das ações do PIH, GTH, CIH, Bebê a Bordo, Carimbo da Vida e Alta Responsável.', suggestedTarget: 'Toda a Instituição', suggestedDuration: 3 },
  { id: 'hc-1201', month: 12, day: 1, title: 'Dia Mundial de Luta contra a Aids (Dezembro Vermelho)', type: 'Campanha', pillar: 'Educação Permanente', color: '#E11D48', desc: 'Atualização em testagem rápida, profilaxia pós-exposição (PEP) e acolhimento sem estigma.', suggestedTarget: 'Equipe Multiprofissional', suggestedDuration: 2 },
  { id: 'hc-1215', month: 12, day: 15, title: 'Natal Humanizado & Encerramento Anual NEPH', type: 'Humanização', pillar: 'Humanização', color: '#DC2626', desc: 'Ações de acolhimento natalino nas unidades e fechamento do Relatório Anual de EP e Humanização.', suggestedTarget: 'Pacientes, Familiares e Equipes', suggestedDuration: 2 }
];
