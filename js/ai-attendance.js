// Leitor Inteligente de Lista de Presença (PDF / Foto) usando Google Gemini
// Suporta leitura direta com o Token Gemini configurado pelo usuário (até 20 MB)
// ou via endpoint serverless /api/extract-attendance (quando GEMINI_API_KEY estiver no Vercel).

window.NEPHAttendanceAI = (function () {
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

  async function callGeminiDirect(base64Data, mimeType, apiKey, preferredModel) {
    const models = [preferredModel || 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']
      .filter((v, i, a) => v && a.indexOf(v) === i);

    let lastErr = 'Não foi possível comunicar com a API do Gemini.';

    for (const model of models) {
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
        lastErr = payload?.error?.message || `Erro HTTP ${res.status} (${model})`;
        if ((res.status === 400 || res.status === 401 || res.status === 403) && /api key|permission|invalid/i.test(lastErr)) {
          throw new Error(`Token do Gemini inválido ou sem permissão: ${lastErr}`);
        }
        continue;
      }

      const rawText = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      return { modelUsed: model, data: parsed };
    }

    throw new Error(lastErr);
  }

  async function callServerlessExtractor(base64Data, mimeType, preferredModel) {
    const res = await fetch('/api/extract-attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data, mimeType, model: preferredModel })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload?.error || `Falha no servidor (HTTP ${res.status}). Configure o token do Gemini em Configurações.`);
    }
    return { modelUsed: payload.modelUsed || preferredModel, data: payload.data };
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
    const preferredModel = settings?.geminiModel || 'gemini-2.5-flash';

    let result;
    if (apiKey) {
      result = await callGeminiDirect(base64Data, mimeType, apiKey, preferredModel);
    } else {
      result = await callServerlessExtractor(base64Data, mimeType, preferredModel);
    }

    const data = result.data || {};
    const rawList = Array.isArray(data.participants) ? data.participants : [];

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
      fileName: file.name,
      fileSizeKB: Math.round(file.size / 1024),
      modelUsed: result.modelUsed,
      training: data.training || {},
      participants: enriched,
      warnings: Array.isArray(data.warnings) ? data.warnings : []
    };
  }

  async function testGeminiToken(apiKey, preferredModel) {
    const key = (apiKey || '').trim();
    if (!key) throw new Error('Informe o token do Gemini antes de testar.');
    const model = preferredModel || 'gemini-2.5-flash';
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
      throw new Error(payload?.error?.message || `Erro HTTP ${res.status}`);
    }
    return true;
  }

  return {
    extractFromFile,
    testGeminiToken,
    findBestEmployeeMatch,
    normalizeText
  };
})();
