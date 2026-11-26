import { S } from './store.js';

export const PRESETS = {
  gemini: { label: 'Google Gemini (miễn phí, cần API key)', model: 'gemini-flash-latest' },
  groq: { label: 'Groq (miễn phí, cần API key)', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  openrouter: { label: 'OpenRouter – model :free', baseUrl: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free' },
};

export const aiReady = () => S.settings.aiProvider !== 'none' && !!S.settings.aiKey;
export const online = () => navigator.onLine;

const SYSTEM = 'Bạn là gia sư tiếng Anh cho người Việt đang ôn thi TOEIC. Trả lời ngắn gọn, chính xác, bằng tiếng Việt (giữ nguyên từ/câu tiếng Anh khi cần). Không bịa thông tin; nếu không chắc thì nói rõ.';

async function withTimeout(promiseFn, ms = 30000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await promiseFn(ctrl.signal); }
  catch (e) {
    if (e.name === 'AbortError') throw new Error('Phản hồi quá lâu, thử lại sau');
    if (e instanceof TypeError) throw new Error('Không kết nối được máy chủ — kiểm tra mạng hoặc địa chỉ API');
    throw e;
  }
  finally { clearTimeout(t); }
}

function explainHttp(status, body) {
  const msg = (body && (body.error?.message || body.message)) || '';
  if (status === 400 && /api key/i.test(msg)) return 'API key không hợp lệ. Kiểm tra lại trong Cài đặt › AI.';
  if (status === 401 || status === 403) return 'API key không hợp lệ hoặc chưa được cấp quyền.';
  if (status === 404) return 'Không tìm thấy model “' + S.settings.aiModel + '”. Đổi tên model trong Cài đặt › AI.';
  if (status === 429) return 'Đã chạm giới hạn miễn phí (quá nhiều yêu cầu). Đợi một lúc rồi thử lại.';
  return `AI báo lỗi ${status}${msg ? ': ' + msg.slice(0, 160) : ''}`;
}

async function callGemini(prompt, { json = false, temperature = 0.3 } = {}) {
  const model = (S.settings.aiModel || 'gemini-flash-latest').trim();
  return withTimeout(async (signal) => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': S.settings.aiKey.trim() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    });
    let body = null;
    try { body = await r.json(); } catch {}
    if (!r.ok) throw new Error(explainHttp(r.status, body));
    const parts = body?.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) throw new Error(body?.promptFeedback?.blockReason ? 'AI từ chối trả lời yêu cầu này' : 'AI không trả về nội dung');
    return text;
  });
}

async function callOpenAICompat(prompt, { json = false, temperature = 0.3 } = {}) {
  const base = (S.settings.aiBaseUrl || '').replace(/\/+$/, '');
  if (!base) throw new Error('Chưa nhập địa chỉ API (Base URL) trong Cài đặt › AI');
  return withTimeout(async (signal) => {
    const r = await fetch(base + '/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.settings.aiKey.trim() },
      body: JSON.stringify({
        model: S.settings.aiModel,
        temperature,
        messages: [
          { role: 'system', content: SYSTEM + (json ? ' Chỉ trả về JSON hợp lệ, không thêm chữ nào khác.' : '') },
          { role: 'user', content: prompt },
        ],
      }),
    });
    let body = null;
    try { body = await r.json(); } catch {}
    if (!r.ok) throw new Error(explainHttp(r.status, body));
    const text = body?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('AI không trả về nội dung');
    return text;
  });
}

export async function askText(prompt, opts = {}) {
  if (!online()) throw new Error('Đang offline — cần mạng để dùng AI');
  if (!aiReady()) throw new Error('Chưa bật AI. Vào Cài đặt › Trợ lý AI để nhập API key miễn phí.');
  return S.settings.aiProvider === 'gemini' ? callGemini(prompt, opts) : callOpenAICompat(prompt, opts);
}

export function parseJSONLoose(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch {}
  const first = Math.min(...['{', '['].map((ch) => { const i = t.indexOf(ch); return i < 0 ? Infinity : i; }));
  const last = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (first < Infinity && last > first) { try { return JSON.parse(t.slice(first, last + 1)); } catch {} }
  throw new Error('Không đọc được kết quả AI, thử lại');
}

export async function askJSON(prompt, opts = {}) {
  const text = await askText(prompt, { ...opts, json: true });
  return parseJSONLoose(text);
}

/* ---------- Tasks ---------- */
export async function aiWordInfo(word, context = '') {
  const p = `Từ/cụm từ tiếng Anh: "${word}".${context ? ` Ngữ cảnh: "${context}".` : ''}
Trả về JSON với các khoá:
"meaningVi" (nghĩa tiếng Việt ngắn gọn, phổ biến trong TOEIC${context ? ', ưu tiên nghĩa đúng ngữ cảnh' : ''}),
"defEn" (giải nghĩa tiếng Anh ngắn, phong cách từ điển learner),
"pos" (loại từ viết tắt: n, v, adj, adv, prep, conj, phrase),
"ipaUK" (phiên âm IPA Anh-Anh, có dấu /…/),
"ipaUS" (phiên âm IPA Anh-Mỹ, có dấu /…/),
"examples" (mảng 2 câu ví dụ ngữ cảnh công sở/TOEIC),
"family" (chuỗi họ từ dạng "obligation (n), obligatory (adj)", có thể rỗng),
"tip" (1 câu mẹo nhớ hoặc lưu ý dùng từ, tiếng Việt).`;
  return askJSON(p);
}

export async function aiTranslateParagraphs(paragraphs) {
  const p = `Dịch các đoạn tiếng Anh sau sang tiếng Việt tự nhiên, đúng văn phong công việc. Giữ đúng số đoạn và thứ tự.
Trả về JSON: {"vi": ["đoạn 1", "đoạn 2", ...]}.
Các đoạn:
${JSON.stringify(paragraphs)}`;
  const r = await askJSON(p);
  const arr = Array.isArray(r) ? r : r.vi;
  if (!Array.isArray(arr)) throw new Error('AI trả về sai định dạng bản dịch');
  return paragraphs.map((_, i) => String(arr[i] || ''));
}

export async function aiCheckSentence(word, sentence) {
  const p = `Người học đặt câu với từ "${word}": "${sentence}".
Chấm câu này. Trả về JSON: {"ok": true/false (câu đúng ngữ pháp và dùng từ đúng nghĩa), "corrected": "câu đã sửa (giữ ý người học, nếu đúng thì lặp lại)", "explain": "giải thích ngắn bằng tiếng Việt các lỗi và cách dùng đúng"}.`;
  return askJSON(p);
}

export async function aiExplainSentence(sentence) {
  return askText(`Phân tích ngắn gọn câu tiếng Anh sau cho người học TOEIC: "${sentence}".
Gồm: (1) dịch nghĩa, (2) cấu trúc câu (chủ ngữ, động từ, mệnh đề), (3) từ loại của các từ quan trọng và vì sao, (4) cụm từ/cấu trúc đáng nhớ. Dùng gạch đầu dòng, tối đa 12 dòng.`);
}

export async function aiAskGrammar(question) {
  return askText(`Câu hỏi ngữ pháp/từ loại: ${question}
Trả lời dễ hiểu, có ví dụ TOEIC, nhấn mạnh dấu hiệu nhận biết và lỗi hay gặp. Tối đa khoảng 15 dòng.`);
}

export async function aiExplainPart5(q, options, answer) {
  return askText(`Câu TOEIC Part 5: "${q}". Các lựa chọn: ${options.join(' / ')}. Đáp án đúng: "${answer}".
Giải thích ngắn: vị trí chỗ trống cần loại từ gì, vì sao đáp án đúng và vì sao các lựa chọn khác sai. Tối đa 8 dòng.`);
}

/* ---------- MyMemory (free, no key, limited) ---------- */
export async function translateMyMemory(text, pair = 'en|vi') {
  if (!online()) throw new Error('Đang offline — cần mạng để dịch');
  const chunks = [];
  let cur = '';
  for (const s of (String(text).match(/[^.!?]+[.!?]*\s*/g) || [String(text)]).map((x) => x.trim()).filter(Boolean)) {
    if ((cur + ' ' + s).length > 450) { if (cur) chunks.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
  }
  if (cur) chunks.push(cur);
  const out = [];
  for (const c of chunks) {
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(c) + '&langpair=' + encodeURIComponent(pair) + (S.settings.mmEmail ? '&de=' + encodeURIComponent(S.settings.mmEmail) : '');
    const r = await withTimeout((signal) => fetch(url, { signal }), 15000);
    const b = await r.json().catch(() => null);
    if (!r.ok || !b || (b.responseStatus && Number(b.responseStatus) !== 200)) {
      throw new Error(b?.responseDetails ? 'MyMemory: ' + String(b.responseDetails).slice(0, 120) : 'Dịch miễn phí đang quá tải, thử lại sau');
    }
    out.push(b.responseData?.translatedText || '');
  }
  return out.join(' ');
}

// Translate paragraphs with AI if ready, else MyMemory
export async function translateParagraphs(paras) {
  if (aiReady()) return aiTranslateParagraphs(paras);
  const out = [];
  for (const p of paras) out.push(await translateMyMemory(p));
  return out;
}

export async function quickMeaningVi(word) {
  if (aiReady()) { const r = await aiWordInfo(word); return r.meaningVi || ''; }
  return translateMyMemory(word);
}

export async function testAI() {
  const t = await askText('Trả lời đúng một từ: "OK"', { temperature: 0 });
  return t;
}
