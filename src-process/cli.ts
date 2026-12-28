#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseLog, verifyLog, type LogEntry } from './log.js';
import { printReport, reportOn } from './report.js';

/**
 * Reads process logs. No network, no key.
 *
 *   show <log.jsonl> [--full]   every step of one run, in order; --full adds what went in and came out
 *   report [folder]             where the process is slow, costly or not helping (default: runs/logs)
 */
const [command, target, ...rest] = process.argv.slice(2);

const readLog = (file: string): LogEntry[] => parseLog(fs.readFileSync(file, 'utf8'));

if (command === 'show' && target) {
  const entries = readLog(target);
  const bad = verifyLog(entries);
  for (const e of entries) {
    console.log(`${String(e.seq).padStart(3)}  ${e.worker.padEnd(4)}  ${(e.ms / 1000).toFixed(1).padStart(6)}s  ${e.step}`);
    console.log(`      why: ${e.because}\n      got: ${e.result}`);
    if (rest.includes('--full')) console.log(JSON.stringify(e.detail, null, 2).replace(/^/gm, '      | '));
  }
  console.log(bad.length ? `\nEDITED OR INCOMPLETE at entry ${bad.join(', ')}` : '\nThe log is whole: every entry follows from the one before.');
  process.exit(bad.length ? 1 : 0);
}
if (command === 'report') {
  const dir = target ?? path.join('runs', 'logs');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort() : [];
  if (!files.length) {
    console.log(`no logs in ${dir}. Run a claim first.`);
    process.exit(0);
  }
  console.log(printReport(reportOn(files.map((f) => readLog(path.join(dir, f))))));
  process.exit(0);
}
console.error('Usage: npm run log -- show <log.jsonl> [--full]\n       npm run log -- report [folder]');
process.exit(4);
