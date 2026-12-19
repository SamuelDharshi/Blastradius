import { chat } from '@forge/llm';
import type { RiskResult } from './score';

const MODEL = 'claude-haiku-5-5';
const TIMEOUT_MS = 8000;

/** Optional two-sentence summary. Never affects the score; returns null on any failure. */
export async function summarize(r: RiskResult): Promise<string | null> {
  try {
    const facts = JSON.stringify({ score: r.score, verdict: r.verdict, reasons: r.reasons });
    const call = chat({
      model: MODEL,
      messages: [
        {
          role: 'user',
          content: `Summarize this change risk result in at most two sentences. Use only these facts and keep issue keys exact:\n${facts}`,
        },
      ],
    });
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS));
    const res: any = await Promise.race([call, timeout]);
    const content = res?.choices?.[0]?.message?.content;
    const text = Array.isArray(content) ? content.map((p: any) => p.text ?? '').join('') : content;
    return typeof text === 'string' && text.trim() ? text.trim() : null;
  } catch (e) {
    console.warn('LLM summary unavailable', e instanceof Error ? e.message : e);
    return null;
  }
}
