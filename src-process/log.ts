import { createHash } from 'node:crypto';
import type { LlmClient } from '../src-pipeline/llm-client.js';
import { stepFor, type Worker } from './steps.js';

/**
 * The process log: one entry for every rule that ran and every call to a model, written as it
 * happens, so a run that crashes or is stopped still leaves everything up to that point.
 *
 * Each entry says what ran, why it ran, what went in and what came out. Entries are chained: each
 * holds the previous one's hash, so a removed or edited line shows (verifyLog).
 */

export const LOG_VERSION = 1;

export interface AiDetail {
  model: string;
  prompt: string;
  response: string;
  /** Pages a search returned. */
  urls?: string[];
  /** As reported by the provider; absent when it does not say. */
  tokens?: { in: number; out: number };
}

export interface LogEntry {
  log: typeof LOG_VERSION;
  runId: string;
  seq: number;
  /** The step, with what it was working on after a colon. */
  step: string;
  worker: Worker;
  /** Why this ran. For an AI step this is the rule that called it. */
  because: string;
  startedAt: string;
  ms: number;
  inHash: string;
  outHash: string;
  /** One line a person can scan. */
  result: string;
  failed: boolean;
  /** What a rule produced, or the model's prompt and reply. */
  detail: unknown;
  prev: string | null;
  hash: string;
}

const sha = (value: unknown): string =>
  createHash('sha256').update(typeof value === 'string' ? value : (JSON.stringify(value) ?? 'undefined')).digest('hex');

function hashOf(entry: Omit<LogEntry, 'hash'>): string {
  const { log, runId, seq, step, worker, because, startedAt, ms, inHash, outHash, result, failed, prev } = entry;
  // `detail` is covered through inHash/outHash, so the public copy (publicEntry) still verifies.
  return sha([log, runId, seq, step, worker, because, startedAt, ms, inHash, outHash, result, failed, prev]);
}

export type LogSink = (entry: LogEntry) => Promise<void>;

export interface CallContext {
  step: string;
  because: string;
}

export class ProcessLog {
  readonly entries: LogEntry[] = [];
  private pending: Promise<void> = Promise.resolve();

  constructor(
    readonly runId: string,
    private readonly sink: LogSink = async () => {},
  ) {}

  private add(step: string, worker: Worker, because: string, started: Date, input: unknown, output: unknown, result: string, detail: unknown, failed = false): void {
    if (step !== 'start' && step !== 'stop') stepFor(step);
    const body = {
      log: LOG_VERSION as typeof LOG_VERSION,
      runId: this.runId,
      seq: this.entries.length + 1,
      step,
      worker,
      because,
      startedAt: started.toISOString(),
      ms: Date.now() - started.getTime(),
      inHash: sha(input),
      outHash: sha(output),
      result,
      failed,
      detail,
      prev: this.entries.at(-1)?.hash ?? null,
    };
    const entry: LogEntry = { ...body, hash: hashOf(body) };
    this.entries.push(entry);
    this.pending = this.pending.then(() => this.sink(entry));
    // Handled in flush(); without this a failed write would surface as an unhandled rejection first.
    this.pending.catch(() => {});
  }

  /** Runs a deterministic step and logs what went in, what came out and why it ran. */
  async rule<T>(step: string, because: string, input: unknown, run: () => T | Promise<T>, say: (out: T) => string, show: (out: T) => unknown = (o) => o): Promise<T> {
    const started = new Date();
    try {
      const out = await run();
      this.add(step, 'rule', because, started, input, show(out), say(out), show(out));
      return out;
    } catch (err) {
      this.add(step, 'rule', because, started, input, null, `failed: ${nameOf(err)}`, null, true);
      throw err;
    }
  }

  /** A client that behaves exactly like `llm` and logs every call made through it. */
  watch(llm: LlmClient): LlmClient {
    const call = async <R extends { text: string; groundingUrls?: string[]; tokens?: { in: number; out: number } }>(
      prompt: string,
      context: CallContext | undefined,
      run: () => Promise<R>,
    ): Promise<R> => {
      if (!context) throw new Error('a model call must say which step it belongs to');
      const started = new Date();
      const base = { model: llm.modelId, prompt };
      try {
        const out = await run();
        const detail: AiDetail = { ...base, response: out.text, ...(out.groundingUrls ? { urls: out.groundingUrls } : {}), ...(out.tokens ? { tokens: out.tokens } : {}) };
        const say = out.groundingUrls ? `found ${out.groundingUrls.length} page(s)` : `replied, ${out.text.length} characters`;
        this.add(context.step, 'ai', context.because, started, prompt, [out.text, out.groundingUrls ?? null], say, detail);
        return out;
      } catch (err) {
        // The error's name only: a provider's message can echo the key back.
        this.add(context.step, 'ai', context.because, started, prompt, null, `failed: ${nameOf(err)}`, { ...base, response: '' }, true);
        throw err;
      }
    };
    return {
      modelId: llm.modelId,
      generate: (prompt, context) => call(prompt, context, () => llm.generate(prompt, context)),
      generateWithSearch: (prompt, context) => call(prompt, context, () => llm.generateWithSearch(prompt, context)),
    };
  }

  /** Waits for every entry to be written. Throws if any could not be: an unlogged run is not a valid one. */
  async flush(): Promise<void> {
    await this.pending;
  }
}

const nameOf = (err: unknown): string => (err instanceof Error ? err.constructor.name : 'unknown error');

const PAGE_TEXT = /(<untrusted-web-content source-id="[^"]*">\n)([\s\S]*?)(\n<\/untrusted-web-content>)/g;

/**
 * The copy that goes in the public repository. The page text sent to the model is someone else's
 * writing, so it is replaced by its fingerprint; the instructions and the reply stay.
 */
export function publicEntry(entry: LogEntry): LogEntry {
  const detail = entry.detail as Partial<AiDetail> | null;
  if (entry.worker !== 'ai' || typeof detail?.prompt !== 'string') return entry;
  const prompt = detail.prompt.replace(PAGE_TEXT, (_, open: string, page: string, close: string) => `${open}[page text left out, sha256 ${sha(page)}]${close}`);
  return { ...entry, detail: { ...detail, prompt } };
}

function detailMatches(e: LogEntry): boolean {
  if (e.failed) return true;
  if (e.worker === 'rule') return e.outHash === sha(e.detail);
  const d = e.detail as AiDetail;
  return e.outHash === sha([d.response, d.urls ?? null]) && (d.prompt.includes('[page text left out, sha256 ') || e.inHash === sha(d.prompt));
}

/** The entries that were edited, or do not follow from the one before. Empty means the log is whole. */
export function verifyLog(entries: LogEntry[]): number[] {
  return entries
    .filter((e, i) => e.seq !== i + 1 || e.prev !== (entries[i - 1]?.hash ?? null) || e.hash !== hashOf(e) || !detailMatches(e))
    .map((e) => e.seq);
}

export function parseLog(jsonl: string): LogEntry[] {
  return jsonl.split('\n').filter(Boolean).map((line) => JSON.parse(line) as LogEntry);
}
