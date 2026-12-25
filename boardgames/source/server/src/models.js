// Asks a language model for a move. The request holds only the checked facts of one position, so nobody can use this as a free chat.
import Anthropic from '@anthropic-ai/sdk';
import { prompt } from './llm-prompt.js';
export const models = (env) => [env.ANTHROPIC_API_KEY && { id: 'claude', name: 'Claude', note: '雲端' }, env.GEMINI_API_KEY && { id: 'gemini', name: 'Gemini', note: '雲端' }].filter(Boolean);
const KINDS = { go: /^(pass|虛手|[A-HJ-T]\d{1,2})$/, xiangqi: /^[\p{Script=Han}\d]{4,5}$/u, chess: /^[KQRBNOa-h1-8x=+#-]{2,8}$/ }, BOARD = { go: /^[ .XOA-T\d\n]{100,1200}$/, xiangqi: /^[ \da-i\n　．帥仕相俥傌炮兵將士象車馬包卒]{90,400}$/, chess: /^[ .KQRBNPkqrbnpa-h\d\n]{120,260}$/ };
// Returns a clean copy, or null when anything does not look like a position from the game.
export function tidy(f) {
  if (!f || typeof f !== 'object' || !Object.hasOwn(KINDS, f.kind) || ![0, 1].includes(f.side) || typeof f.board !== 'string' || !BOARD[f.kind].test(f.board) || !Number.isInteger(f.ply) || f.ply < 0 || f.ply > 900) return null;
  const list = (l, n) => (Array.isArray(l) && l.length <= n && l.every((m) => typeof m === 'string' && KINDS[f.kind].test(m)) ? l.slice() : null), history = list(f.history, 60), legal = list(f.legal, 220), ban = list(f.ban, 60);
  if (!history || !legal || !ban || (f.kind !== 'go' && !legal.length) || (f.kind === 'go' && ![5.5, 6.5, 7.5, 3.75].includes(f.komi))) return null; return { kind: f.kind, side: f.side, board: f.board, history, ply: f.ply, legal, ban, check: f.check === true, komi: f.komi };
}
const sorry = (hint) => Object.assign(new Error(hint), { hint });
async function claude(env, text) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.CLAUDE_BASE || undefined, maxRetries: 1, timeout: 60000 });
  const r = await client.messages.create({ model: env.CLAUDE_MODEL, max_tokens: 6000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: text }] });
  if (r.stop_reason === 'refusal') throw sorry('Claude 不想回答這一題，請再試一次'); return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}
async function gemini(env, text) {
  const r = await fetch(`${env.GEMINI_BASE || 'https://generativelanguage.googleapis.com'}/v1beta/models/${env.GEMINI_MODEL}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { maxOutputTokens: 6000, thinkingConfig: { thinkingLevel: 'low' } } }) });
  if (!r.ok) throw Object.assign(new Error('gemini ' + r.status), { status: r.status }); const j = await r.json(); return (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
}
export async function ask(env, id, facts, bad) {
  try { return (await (id === 'claude' ? claude : gemini)(env, prompt(facts, bad))).slice(0, 4000); }
  catch (e) { if (e.hint) throw e; console.error(id, e?.status, e?.name); throw sorry(e?.status === 429 ? 'AI 模型現在太忙，等一下再試' : e?.status === 401 || e?.status === 403 ? '伺服器的金鑰不能用，請檢查設定' : 'AI 模型沒有回應，請再試一次'); }
}
