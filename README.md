# WorkspaceNEPH — Núcleo de Educação Permanente e Humanização (Santa Casa)

Ferramenta digital de apoio desenvolvida sob medida para o **Núcleo de Educação Permanente e Humanização (NEPH — Santa Casa)**, integrando planejamento de treinamentos, leitura inteligente de listas de presença em PDF com IA (Google Gemini), **Calendário da Saúde**, ações de Humanização (PIH, CIH, GTH, Bebê a Bordo e Alta Responsável), rastreio individual de colaboradores e cálculo automático de indicadores institucionais.

## Principais Recursos

- **Painel Gerencial Inteligente**: Visão executiva com campanhas em destaque do Calendário da Saúde, horas de treinamento, aderência, metas do plano anual, gráfico interativo semanal/mensal e agenda diária.
- **Educação Permanente (Treinamentos) + Leitor de PDF com IA (Gemini)**:
  - Cadastro completo, lista de presença digital por colaborador e controle de treinamentos obrigatórios/renovações.
  - **Importação de Lista de Presença em PDF / Foto com IA (Google Gemini)**: lê listas impressas ou manuscritas, identifica automaticamente cabeçalho e participantes, vincula colaboradores já cadastrados e solicita revisão obrigatória antes de confirmar.
  - Avaliação de reação e eficácia (30 dias), impressão da Lista de Presença oficial (`CFA cód. 014`) e emissão de Certificados em PDF.
- **Calendário da Saúde & Ações**: Os 12 meses temáticos do Ministério da Saúde e datas hospitalares estratégicas, com criação de ações/treinamentos em 1 clique.
- **Humanização (PIH · CIH · GTH · Bebê a Bordo · Alta Responsável)**: Gestão de projetos permanentes, atas de reuniões, pesquisa Pré/Pós-Visita do Programa Bebê a Bordo e geração automática dos relatórios trimestrais **PEH / PIH** e **Anexo A — Alta Responsável (DRS-XV / SES-SP)**.
- **Indicadores Automáticos**: Cálculo instantâneo da **Taxa de Hora de Treinamento por Funcionário** e do **Índice de Hora de Treinamento por Funcionário**, com comparativos mensais, exportação em Excel (`.CSV`) e PDF oficial no papel timbrado.
- **Colaboradores (Rastreio Individual)**: Histórico individual de capacitações, horas acumuladas, controle de integração (90 dias) e dossiê individual em PDF.
- **Integração Google Gemini Gratuito (Free) & LGPD**: Funciona 100% no plano gratuito do Google Gemini (sem versão paga nem cartão de crédito) — tanto com chave gratuita do Google AI Studio em **Configurações → Integração IA — Google Gemini Gratuito** quanto no modo **Gemini Web Gratuito (`gemini.google.com`) sem chave API** (copiar prompt e colar resposta). Também suporta variável `GEMINI_API_KEY` no Vercel.
