// AI/llm.js - provider-agnostic text generation (Gemini or OpenAI).
// Set GEMINI_API_KEY or OPENAI_API_KEY in .env. Returns null if none is set.

async function postJson(url, headers, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function generate(system, prompt) {
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const data = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { "x-goog-api-key": process.env.GEMINI_API_KEY },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
      }
    );
    return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || null;
  }

  if (process.env.OPENAI_API_KEY) {
    const data = await postJson(
      "https://api.openai.com/v1/chat/completions",
      { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      {
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 600,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }
    );
    return data.choices?.[0]?.message?.content || null;
  }

  return null; // no provider configured
}

module.exports = { generate };
