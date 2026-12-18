// Leitor Inteligente de Lista de Presença (PDF / Foto) usando Google Gemini Gratuito (Free Tier)
// Suporta:
// 1) API Gratuita do Google AI Studio (sem cartão de crédito, com fallback automático entre modelos gratuitos)
// 2) Modo Manual 100% Gratuito via Gemini Web (gemini.google.com — sem necessidade de chave API)
// 3) Endpoint serverless /api/extract-attendance (quando GEMINI_API_KEY estiver no Vercel)

window.NEPHAttendanceAI = (function () {
  const FREE_GEMINI_MODELS = [
    {
      id: 'gemini-3.5-flash-lite',
      label: 'Gemini 3.5 Flash-Lite (Gratuito — Recomendado para novas contas)',
      hint: 'Modelo oficial recomendado no plano gratuito; rápido, alta cota e ótima leitura de listas'
    },
    {
      id: 'gemini-flash-lite-latest',
      label: 'Gemini Flash-Lite Latest (Gratuito — Automático / Alta cota)',
      hint: 'Acompanha automaticamente o Flash-Lite gratuito mais recente'
    },
    {
      id: 'gemini-flash-latest',
      label: 'Gemini Flash Latest (Gratuito — Automático)',
      hint: 'Acompanha automaticamente o Gemini Flash gratuito mais recente'
    },
    {
      id: 'gemini-3.1-flash-lite',
      label: 'Gemini 3.1 Flash-Lite (Gratuito — Alternativo)',
      hint: 'Modelo leve gratuito alternativo'
    }
  ];

  const DEPRECATED_MODELS = new Set([
    'gemini-1.5-flash',
    'gemini-1.5-pro',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro'
  ]);

  const DEFAULT_FREE_MODEL = 'gemini-3.5-flash-lite';

  const ATTENDANCE_PROMPT = `Você é um especialista em leitura de Listas de Presença hospitalares do NEPH (Núcleo de Educação Permanente e Humanização — Santa Casa), incluindo listas impressas, escaneadas e manuscritas (CFA cód. 014, FORM cód. 049, Reunião e Projeto Bebê a Bordo).

Analise TODAS as páginas do documento enviado e extraia com máxima precisão:
1) Cabeçalho do treinamento/reunião (quando presente):
   - title: Nome/tema do treinamento ou pauta
   - facilitator: Facilitador / Responsável
   - date: Data no formato YYYY-MM-DD (se só houver DD/MM, complete com o ano atual; se não houver, deixe "")
   - time: Horário (ex: "14:00")
   - durationHours: Carga horária convertida em número decimal de horas (ex: "30 min" -> 0.5, "15 min" -> 0.25, "1h30" -> 1.5, "2 horas" -> 2)
   - targetAudience: Público-alvo
   - location: Local
   - objectives: Objetivos
   - methodology: Metodologia
   - category: Uma destas opções exatas: "Treinamento", "Orientação Acompanhantes", "Bebê a Bordo" ou "Aniversariantes do Mês"
2) Lista completa de participantes:
   - IGNORE linhas vazias e linhas riscadas na diagonal!
   - Para cada pessoa preenchida, extraia:
     - name: Nome completo em Title Case (ex: "Ana Paula Silva")
     - role: Categoria profissional / cargo (ou "" se ausente)
     - sector: Setor / Unidade (ou "" se ausente)
     - signed: true se houver assinatura ou rubrica na linha, false caso contrário
     - confidence: "alta" se nítido/impresso, "media" se manuscrito razoável, "baixa" se caligrafia difícil e precisar conferência humana
     - note: Breve observação apenas quando confidence for "media" ou "baixa" (ex: "Sobrenome manuscrito — conferir")

Retorne EXCLUSIVAMENTE um JSON válido nesta estrutura:
{
  "training": {
    "title": "",
    "facilitator": "",
    "date": "",
    "time": "",
    "durationHours": null,
    "targetAudience": "",
    "location": "",
    "objectives": "",
    "methodology": "",
    "category": "Treinamento"
  },
  "participants": [
    {
      "name": "",
      "role": "",
      "sector": "",
      "signed": true,
      "confidence": "alta",
      "note": ""
    }
  ],
  "warnings": []
}`;

  function normalizeText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findBestEmployeeMatch(name, employees) {
    const norm = normalizeText(name);
    if (!norm) return null;
    // 1) Exact normalized match
    const exact = employees.find(e => normalizeText(e.name) === norm);
    if (exact) return exact;
    // 2) Containment or strong token overlap (first + last name)
    const tokens = norm.split(' ').filter(t => t.length > 1);
    if (tokens.length < 2) return null;
    for (const emp of employees) {
      const eNorm = normalizeText(emp.name);
      const eTokens = eNorm.split(' ').filter(t => t.length > 1);
      if (eNorm.includes(norm) || norm.includes(eNorm)) return emp;
      const overlap = tokens.filter(t => eTokens.includes(t));
      if (overlap.length >= 2 && overlap[0] === tokens[0]) return emp;
    }
    return null;
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
      reader.readAsDataURL(file);
    });
  }

  function buildFreeModelQueue(preferredModel) {
    const cleanPref = preferredModel && !DEPRECATED_MODELS.has(preferredModel)
      ? preferredModel
      : DEFAULT_FREE_MODEL;
    return [
      cleanPref,
      'gemini-3.5-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-3.1-flash-lite'
    ].filter((v, i, a) => v && a.indexOf(v) === i);
  }

  function extractRecommendedModel(errorMsg) {
    const m = String(errorMsg || '').match(/use\s+models\/(gemini-[a-z0-9.\-]+)/i);
    return m ? m[1].replace(/[.\-,;:]+$/, '') : null;
  }

  function isAuthKeyError(status, msg) {
    const text = String(msg || '');
    if (/model|no longer available|not found|deprecated/i.test(text)) return false;
    return (status === 400 || status === 401 || status === 403) &&
      /api key|api_key_invalid|permission denied|unauthenticated/i.test(text);
  }

  function extractJsonObject(rawText) {
    const cleaned = String(rawText || '')
      .replace(/```json\s*/gi, '')
      .replace(/```/g, '')
      .trim();
    if (!cleaned) {
      throw new Error('A resposta do Gemini veio vazia. Tente novamente.');
    }
    try {
      return JSON.parse(cleaned);
    } catch (_) {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error('Não foi possível interpretar o JSON retornado pelo Gemini. Verifique se copiou a resposta completa.');
    }
  }

  function friendlyGeminiError(status, message) {
    const msg = String(message || '').trim();
    if (isAuthKeyError(status, msg)) {
      return `Chave gratuita do Gemini inválida ou sem permissão. Gere uma nova chave gratuita no Google AI Studio (sem cartão). Detalhe: ${msg}`;
    }
    if (status === 429 || /quota|resource_exhausted|rate limit/i.test(msg)) {
      return 'Limite temporário do plano gratuito (Free Tier) do Gemini atingido. Aguarde ~1 minuto, troque para o modelo Gemini 3.5 Flash-Lite (maior cota gratuita) ou use a aba "Gemini Web Gratuito" sem chave API.';
    }
    return msg || `Erro HTTP ${status} ao comunicar com o Gemini.`;
  }

  async function discoverAvailableFreeModels(apiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (!res.ok) return [];
      const payload = await res.json().catch(() => ({}));
      const list = Array.isArray(payload?.models) ? payload.models : [];
      const candidates = list
        .filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          /gemini/i.test(m.name || '') &&
          /flash/i.test(m.name || '') &&
          !/audio|tts|image-generation|robotics|computer-use|exp-image/i.test(m.name || '')
        )
        .map(m => String(m.name).replace(/^models\//, ''))
        .filter(id => !DEPRECATED_MODELS.has(id));
      // Prefer gemini-3.5-flash-lite / flash-lite / newer flash models first
      candidates.sort((a, b) => {
        const score = id => (
          id === 'gemini-3.5-flash-lite' ? 0
            : /flash-lite/.test(id) ? 1
              : /flash-latest/.test(id) ? 2
                : 3
        );
        return score(a) - score(b);
      });
      return candidates.slice(0, 6);
    } catch (_) {
      return [];
    }
  }

  async function callGeminiDirect(base64Data, mimeType, apiKey, preferredModel) {
    const tried = new Set();
    let queue = buildFreeModelQueue(preferredModel);
    let discovered = false;
    let lastStatus = 0;
    let lastErr = 'Não foi possível comunicar com a API gratuita do Gemini.';

    while (queue.length > 0) {
      const model = queue.shift();
      if (!model || tried.has(model)) continue;
      tried.add(model);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: ATTENDANCE_PROMPT },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data
                  }
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastStatus = res.status;
        lastErr = payload?.error?.message || `Erro HTTP ${res.status} (${model})`;
        if (isAuthKeyError(res.status, lastErr)) {
          throw new Error(friendlyGeminiError(res.status, lastErr));
        }
        const suggested = extractRecommendedModel(lastErr);
        if (suggested && !tried.has(suggested)) {
          queue.unshift(suggested);
        }
        if (queue.length === 0 && !discovered) {
          discovered = true;
          const extra = await discoverAvailableFreeModels(apiKey);
          extra.forEach(m => { if (!tried.has(m)) queue.push(m); });
        }
        continue;
      }

      const rawText = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const parsed = extractJsonObject(rawText);
      return { modelUsed: model, data: parsed };
    }

    throw new Error(friendlyGeminiError(lastStatus, lastErr));
  }

  async function callServerlessExtractor(base64Data, mimeType, preferredModel) {
    const res = await fetch('/api/extract-attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data, mimeType, model: preferredModel || DEFAULT_FREE_MODEL })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload?.error || `Falha no servidor (HTTP ${res.status}). Configure sua chave gratuita do Gemini em Configurações ou use o modo Gemini Web Gratuito.`);
    }
    return { modelUsed: payload.modelUsed || preferredModel || DEFAULT_FREE_MODEL, data: payload.data };
  }

  function enrichExtractedResult(data, employees, meta) {
    const safeData = data || {};
    const rawList = Array.isArray(safeData.participants) ? safeData.participants : [];

    // Deduplicate & match against existing employees
    const seen = new Set();
    const enriched = [];
    rawList.forEach((p, idx) => {
      const cleanName = String(p?.name || '').trim();
      if (!cleanName) return;
      const key = normalizeText(cleanName);
      if (seen.has(key)) return;
      seen.add(key);

      const matched = findBestEmployeeMatch(cleanName, employees || []);
      enriched.push({
        rowId: `ai-row-${idx}-${Date.now()}`,
        included: true,
        name: matched ? matched.name : cleanName,
        extractedName: cleanName,
        role: String(p?.role || (matched ? matched.role : '')).trim(),
        sector: String(p?.sector || (matched ? matched.sector : '')).trim(),
        signed: p?.signed !== false,
        confidence: ['alta', 'media', 'baixa'].includes(p?.confidence) ? p.confidence : 'media',
        note: String(p?.note || '').trim(),
        matchedEmployeeId: matched ? matched.id : null
      });
    });

    return {
      fileName: meta?.fileName || 'Lista de Presença (Gemini Gratuito)',
      fileSizeKB: meta?.fileSizeKB || 0,
      modelUsed: meta?.modelUsed || DEFAULT_FREE_MODEL,
      training: safeData.training || {},
      participants: enriched,
      warnings: Array.isArray(safeData.warnings) ? safeData.warnings : []
    };
  }

  async function extractFromFile(file, settings, employees) {
    if (!file) throw new Error('Selecione um arquivo PDF ou imagem da lista de presença.');
    const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
    const maxMB = 18;
    if (file.size > maxMB * 1024 * 1024) {
      throw new Error(`Arquivo muito grande (${(file.size / 1024 / 1024).toFixed(1)} MB). Envie arquivos de até ${maxMB} MB.`);
    }

    const base64Data = await fileToBase64(file);
    const apiKey = (settings?.geminiApiKey || '').trim();
    const preferredModel = settings?.geminiModel || DEFAULT_FREE_MODEL;

    let result;
    if (apiKey) {
      result = await callGeminiDirect(base64Data, mimeType, apiKey, preferredModel);
    } else {
      result = await callServerlessExtractor(base64Data, mimeType, preferredModel);
    }

    return enrichExtractedResult(result.data, employees, {
      fileName: file.name,
      fileSizeKB: Math.round(file.size / 1024),
      modelUsed: result.modelUsed
    });
  }

  function parseManualGeminiResponse(rawText, employees, fileName) {
    const parsed = extractJsonObject(rawText);
    return enrichExtractedResult(parsed, employees, {
      fileName: (fileName || '').trim() || 'Importação via Gemini Web Gratuito',
      fileSizeKB: 0,
      modelUsed: 'Gemini Web Gratuito (gemini.google.com)'
    });
  }

  async function testGeminiToken(apiKey, preferredModel) {
    const key = (apiKey || '').trim();
    if (!key) throw new Error('Informe a chave gratuita do Gemini antes de testar.');

    const tried = new Set();
    let queue = buildFreeModelQueue(preferredModel);
    let discovered = false;
    let lastStatus = 0;
    let lastErr = 'Não foi possível validar a chave gratuita do Gemini.';

    while (queue.length > 0) {
      const model = queue.shift();
      if (!model || tried.has(model)) continue;
      tried.add(model);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Responda apenas OK.' }] }]
        })
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastStatus = res.status;
        lastErr = payload?.error?.message || `Erro HTTP ${res.status}`;
        if (isAuthKeyError(res.status, lastErr)) {
          throw new Error(friendlyGeminiError(res.status, lastErr));
        }
        const suggested = extractRecommendedModel(lastErr);
        if (suggested && !tried.has(suggested)) {
          queue.unshift(suggested);
        }
        if (queue.length === 0 && !discovered) {
          discovered = true;
          const extra = await discoverAvailableFreeModels(key);
          extra.forEach(m => { if (!tried.has(m)) queue.push(m); });
        }
        continue;
      }
      return { ok: true, modelUsed: model };
    }

    throw new Error(friendlyGeminiError(lastStatus, lastErr));
  }

  function getPromptText() {
    return ATTENDANCE_PROMPT;
  }

  return {
    FREE_GEMINI_MODELS,
    DEFAULT_FREE_MODEL,
    getPromptText,
    extractFromFile,
    parseManualGeminiResponse,
    testGeminiToken,
    findBestEmployeeMatch,
    normalizeText
  };
})();
