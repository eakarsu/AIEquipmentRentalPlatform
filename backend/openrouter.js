const fetch = require('node-fetch');
require('dotenv').config({ path: '../.env' });

/**
 * parseAIJson — 3-strategy JSON parser for AI responses.
 * Strategy 1: Direct JSON.parse on trimmed content.
 * Strategy 2: Strip ```json ... ``` (or ``` ... ```) markdown fences and parse.
 * Strategy 3: Greedy regex extraction of first {...} or [...] block.
 * Returns parsed object or null if all strategies fail.
 */
function parseAIJson(content) {
  if (!content || typeof content !== 'string') return null;

  // Strategy 1: direct parse
  try {
    return JSON.parse(content.trim());
  } catch {}

  // Strategy 2: strip markdown code fences
  try {
    const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
  } catch {}

  // Strategy 3: greedy first JSON object/array
  try {
    const objMatch = content.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]);
  } catch {}
  try {
    const arrMatch = content.match(/\[[\s\S]*\]/);
    if (arrMatch) return JSON.parse(arrMatch[0]);
  } catch {}

  return null;
}

async function callOpenRouter(systemPrompt, userPrompt, options = {}) {
  const unavailable = (reason) => JSON.stringify({
    status: 'unavailable',
    message: 'AI analysis is temporarily unavailable. Your input was not analyzed.',
    reason,
  });
  if (!process.env.OPENROUTER_API_KEY) {
    return unavailable('The AI provider is not configured.');
  }
  const baseUrl = (process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'AI Equipment Rental Platform',
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3-5-sonnet-20241022',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: options.maxTokens || 2000,
        temperature: options.temperature || 0.7,
      }),
    });

    if (!response.ok) return unavailable('The AI provider rejected the request. Please try again later.');
    const data = await response.json();

    if (data.error || typeof data.choices?.[0]?.message?.content !== 'string') {
      return unavailable('The AI provider did not return a usable response. Please try again later.');
    }
    return data.choices[0].message.content;
  } catch (_) {
    return unavailable('The AI provider could not be reached. Please try again later.');
  }
}

module.exports = { callOpenRouter, parseAIJson };
