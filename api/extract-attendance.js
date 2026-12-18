// Vercel Serverless Function — Extração de Lista de Presença (PDF / Imagem) via Google Gemini
// Usa process.env.GEMINI_API_KEY configurada no Vercel (ou token informado no corpo da requisição).

const ATTENDANCE_PROMPT = `Você é um especialista em leitura de Listas de Presença hospitalares do NEPH (Núcleo de Educação Permanente e Humanização da Santa Casa de Fernandópolis), incluindo listas manuscritas e escaneadas (formulários CFA cód. 014, FORM cód. 049, Reunião e Bebê a Bordo).

Analise TODAS as páginas do documento enviado e extraia com máxima precisão:
1) Cabeçalho do treinamento/reunião (quando presente):
   - title: Nome/tema do treinamento ou pauta
   - facilitator: Facilitador / Responsável
   - date: Data no formato YYYY-MM-DD (se aparecer apenas DD/MM, use o ano atual ou null)
   - time: Horário (ex: "14:00")
   - durationHours: Carga horária convertida em número decimal de horas (ex: "30 min" -> 0.5, "15 min" -> 0.25, "1h30" -> 1.5, "2 horas" -> 2)
   - targetAudience: Público-alvo
   - location: Local
   - objectives: Objetivos
   - methodology: Metodologia
   - category: Uma destas opções exatas: "Treinamento", "Orientação Acompanhantes", "Bebê a Bordo" ou "Aniversariantes do Mês"
2) Lista completa de participantes presentes:
   - IGNORE linhas em branco e linhas riscadas com traço diagonal!
   - Para cada pessoa com nome preenchido (e preferencialmente assinatura), extraia:
     - name: Nome completo (corrija apenas maiúsculas/minúsculas para Title Case, preservando a grafia fiel)
     - role: Categoria profissional / cargo (ex: "Enfermeira", "Técnico de Enfermagem", "Fisioterapeuta", "Psicóloga", etc., ou vazio se não constar)
     - sector: Setor / Unidade (ex: "UTI", "Pronto Socorro", "Unidade III", "SCIH", "NEPH", etc., ou vazio se não constar)
     - signed: true se houver assinatura ou rubrica na linha, false caso contrário
     - confidence: "alta" se o nome estiver legível/impresso, "media" se manuscrito parcialmente legível, "baixa" se caligrafia difícil e precisar conferência humana
     - note: Breve observação apenas quando confidence for "baixa" ou "media" (ex: "Sobrenome manuscrito pouco legível")

Retorne EXCLUSIVAMENTE um JSON válido no seguinte formato:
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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST com o arquivo em base64.' });
  }

  try {
    const { base64Data, mimeType, apiKey: clientKey, model: preferredModel } = req.body || {};
    const apiKey = (clientKey || process.env.GEMINI_API_KEY || '').trim();

    if (!apiKey) {
      return res.status(400).json({
        error: 'Chave gratuita do Google Gemini não configurada. Informe sua chave gratuita em Configurações → Integração IA — Google Gemini Gratuito (sem cartão) ou use a aba Gemini Web Gratuito.'
      });
    }
    if (!base64Data || !mimeType) {
      return res.status(400).json({ error: 'Arquivo PDF ou imagem não enviado.' });
    }

    const deprecatedModels = new Set([
      'gemini-1.5-flash',
      'gemini-1.5-pro',
      'gemini-2.0-flash',
      'gemini-2.0-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-pro'
    ]);
    const cleanPreferred = preferredModel && !deprecatedModels.has(preferredModel)
      ? preferredModel
      : 'gemini-3.5-flash-lite';

    const queue = [
      cleanPreferred,
      'gemini-3.5-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-3.1-flash-lite'
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    const tried = new Set();
    let discovered = false;
    let lastStatus = 502;
    let lastError = 'Não foi possível contactar a API gratuita do Gemini.';

    while (queue.length > 0) {
      const model = queue.shift();
      if (!model || tried.has(model)) continue;
      tried.add(model);

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(endpoint, {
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

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        lastStatus = response.status;
        lastError = payload?.error?.message || `Erro HTTP ${response.status} no modelo ${model}`;
        // If invalid key (not a model error), fail fast
        const isModelErr = /model|no longer available|not found|deprecated/i.test(lastError);
        if (!isModelErr && (response.status === 400 || response.status === 401 || response.status === 403)) {
          if (/api key|api_key_invalid|permission denied|unauthenticated/i.test(lastError)) break;
        }
        const suggestedMatch = String(lastError).match(/use\s+models\/(gemini-[a-z0-9.\-]+)/i);
        const suggestedModel = suggestedMatch ? suggestedMatch[1].replace(/[.\-,;:]+$/, '') : null;
        if (suggestedModel && !tried.has(suggestedModel)) {
          queue.unshift(suggestedModel);
        }
        if (queue.length === 0 && !discovered) {
          discovered = true;
          try {
            const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
            if (listRes.ok) {
              const listJson = await listRes.json().catch(() => ({}));
              const extras = (listJson?.models || [])
                .filter(m =>
                  Array.isArray(m.supportedGenerationMethods) &&
                  m.supportedGenerationMethods.includes('generateContent') &&
                  /gemini/i.test(m.name || '') &&
                  /flash/i.test(m.name || '') &&
                  !/audio|tts|image-generation|robotics|computer-use|exp-image/i.test(m.name || '')
                )
                .map(m => String(m.name).replace(/^models\//, ''))
                .filter(id => !deprecatedModels.has(id))
                .slice(0, 6);
              extras.forEach(m => { if (!tried.has(m)) queue.push(m); });
            }
          } catch (_) {
            // ignore discovery failure
          }
        }
        continue;
      }

      const text = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      return res.status(200).json({
        ok: true,
        modelUsed: model,
        data: parsed
      });
    }

    if (lastStatus === 429 || /quota|resource_exhausted|rate limit/i.test(lastError)) {
      return res.status(429).json({
        error: 'Limite temporário do plano gratuito (Free Tier) do Gemini atingido. Aguarde ~1 minuto, troque para o modelo Flash-Lite ou use a aba "Gemini Web Gratuito".'
      });
    }

    return res.status(502).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Erro interno ao processar lista com Gemini.' });
  }
}
