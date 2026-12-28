import { parseLog, verifyLog, type AiDetail, type LogEntry } from './log.js';
import { STEPS } from './steps.js';

/**
 * Reads finished logs and says where the process is slow, costly or not helping. It ranks and lists;
 * it sets no pass mark, because any cut-off would be a number nobody could justify.
 */
export interface StepUse {
  step: string;
  worker: string;
  runs: number;
  /** Model calls made only because the reply before was not usable. */
  retries: number;
  failures: number;
  ms: number;
  tokens: number;
  /** Entries whose provider reported no token count, so `tokens` is short by these. */
  uncounted: number;
}

export interface ProcessReport {
  runs: number;
  broken: string[];
  steps: StepUse[];
  notes: string[];
}

export const RETRY = 'Retry: ';

export function reportOn(logs: LogEntry[][]): ProcessReport {
  const use = new Map<string, StepUse>(STEPS.map((s) => [s.id, { step: s.id, worker: s.worker, runs: 0, retries: 0, failures: 0, ms: 0, tokens: 0, uncounted: 0 }]));
  let second = 0;
  let changed = 0;
  let fetched = 0;
  let weightless = 0;
  const flags = new Map<string, number>();
  for (const e of logs.flat()) {
    const u = use.get(e.step.split(':')[0]!);
    if (!u) continue; // `start`, which does no work
    u.runs++;
    u.ms += e.ms;
    if (e.failed) u.failures++;
    if (e.because.startsWith(RETRY)) u.retries++;
    if (e.worker === 'ai') {
      const t = (e.detail as AiDetail).tokens;
      if (t) u.tokens += t.in + t.out;
      else u.uncounted++;
    }
    if (e.step === 'follow-up:outcome') {
      const d = e.detail as { before: string | null; after: string | null };
      second++;
      if (d.before !== d.after) changed++;
    }
    if (e.step === 'checks') {
      for (const f of e.detail as { check: string; outcome: string }[]) if (f.outcome === 'flag') flags.set(f.check, (flags.get(f.check) ?? 0) + 1);
    }
  }
  for (const log of logs) {
    // The last table of a run: a second look re-weighs the same sources.
    const last = log.filter((e) => e.step === 'evaluate').at(-1)?.detail as { sources?: { counts: boolean }[] } | undefined;
    fetched += last?.sources?.length ?? 0;
    weightless += last?.sources?.filter((s) => !s.counts).length ?? 0;
  }

  const steps = [...use.values()];
  const top = (key: 'ms' | 'tokens' | 'retries') => steps.filter((s) => s[key] > 0).sort((a, b) => b[key] - a[key])[0];
  const share = (n: number, key: 'ms' | 'tokens') => `${Math.round((100 * n) / steps.reduce((sum, s) => sum + s[key], 0))}%`;
  const notes: string[] = [];
  const slow = top('ms');
  const costly = top('tokens');
  const redo = top('retries');
  if (slow) notes.push(`Most time: ${slow.step}, ${share(slow.ms, 'ms')} of the total.`);
  if (costly) notes.push(`Most tokens: ${costly.step}, ${share(costly.tokens, 'tokens')} of those counted.`);
  if (redo) notes.push(`Most retries: ${redo.step}, ${redo.retries} of its ${redo.runs} entries. Its instructions may be unclear.`);
  if (weightless) notes.push(`${weightless} of ${fetched} sources ended up carrying no weight. Look at where the search is finding them.`);
  if (second) notes.push(`A second look ran ${second} time(s) and changed the answer ${changed} time(s).`);
  for (const [check, n] of flags) notes.push(`Flagged by "${check}": ${n} time(s).`);
  const idle = STEPS.filter((s) => s.built && use.get(s.id)!.runs === 0).map((s) => s.id);
  if (logs.length && idle.length) notes.push(`Never ran in these logs: ${idle.join(', ')}.`);
  return { runs: logs.length, broken: logs.filter((l) => verifyLog(l).length > 0).map((l) => l[0]?.runId ?? 'empty log'), steps, notes };
}

export function printReport(r: ProcessReport): string {
  const cells = [['step', 'by', 'entries', 'retries', 'failed', 'seconds', 'tokens'], ...r.steps.filter((s) => s.runs).map((s) => [s.step, s.worker, s.runs, s.retries, s.failures, (s.ms / 1000).toFixed(1), s.worker === 'ai' ? `${s.tokens}${s.uncounted ? ` (${s.uncounted} not reported)` : ''}` : '-'].map(String))];
  const wide = cells[0]!.map((_, i) => Math.max(...cells.map((c) => c[i]!.length)));
  return [
    `${r.runs} run(s)${r.broken.length ? `. EDITED OR INCOMPLETE: ${r.broken.join(', ')}` : ', every log whole'}`,
    '',
    ...cells.map((c) => c.map((x, i) => x.padEnd(wide[i]!)).join('  ').trimEnd()),
    '',
    ...r.notes.map((n) => `- ${n}`),
  ].join('\n');
}

export { parseLog };
