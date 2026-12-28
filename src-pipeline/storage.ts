import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseLog, type LogEntry } from '../src-process/log.js';

/** Read lazily (not cached at module load) so tests can override it per-test
 * via PIPELINE_RUNS_DIR without needing to reset module state. */
function runsDirPath(): string {
  return process.env.PIPELINE_RUNS_DIR ?? path.join(process.cwd(), 'runs');
}

/**
 * Appends one JSON-encoded record as a line to a file under runs/ (research.md
 * §4). Creates the directory if needed. Never overwrites — this is an
 * append-only log, matching a review queue's and a fetch archive's actual
 * shape (many independent records, never edited in place).
 */
export async function appendJsonLine(filename: string, record: unknown): Promise<void> {
  const dir = runsDirPath();
  await mkdir(path.dirname(path.join(dir, filename)), { recursive: true });
  const line = JSON.stringify(record) + '\n';
  await appendFile(path.join(dir, filename), line, 'utf-8');
}

export const REVIEW_QUEUE_FILE = 'review-queue.jsonl';
export const FETCH_ARCHIVE_FILE = 'fetch-archive.jsonl';

/** One process log per run, under runs/logs/ (src-process/log.ts). */
export const runLogFile = (runId: string): string => path.join('logs', `${runId}.jsonl`);

/** Every entry logged for a run so far. */
export async function readRunLog(runId: string): Promise<LogEntry[]> {
  return parseLog(await readFile(path.join(runsDirPath(), runLogFile(runId)), 'utf-8'));
}

/** Exposed for tests that need to point at a scratch directory instead of the real runs/. */
export function runsDir(): string {
  return runsDirPath();
}
