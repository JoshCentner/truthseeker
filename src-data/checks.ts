import fs from 'node:fs';
import path from 'node:path';
import { CHECKS, runChecks, type Finding } from '../src-process/checks.js';
import { SAVED_RUN_PROVENANCE, parseTables } from './files.js';
import type { ClaimResult, DataLock, DataResult } from './evaluate.js';

/**
 * The checks of ADR 0003 on the committed records. A flag is not a mistake: an answer may honestly
 * rest on one source. What is refused is a record that does not say so.
 */

/** Public copies of process logs, one per claim whose run was logged: data/logs/<claim-id>.jsonl. */
export const LOG_FOLDER = 'logs';
export const MOVES_FILE = 'band-changes.md';

export function findingsFor(r: ClaimResult, data: DataResult): Finding[] {
  if (!r.ledger) return [];
  return runChecks(r.ledger, r.verdict, (id) => data.files.origins.get(id)?.opened ?? 'no');
}

/** The record's own "What would change this verdict" section. */
function whatWouldChange(r: ClaimResult): string {
  return /^## 10\. .*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(r.claim.body)?.[1] ?? '';
}

export function recordProblems(data: DataResult): string[] {
  const problems: string[] = [];
  for (const r of data.results.values()) {
    // A saved run has no hand-written sections. The site shows its flags until a person reviews it.
    if (r.claim.provenance.startsWith(SAVED_RUN_PROVENANCE)) continue;
    const listed = whatWouldChange(r);
    for (const f of findingsFor(r, data)) {
      if (f.outcome !== 'flag') continue;
      for (const s of f.sources) {
        if (f.check === 'fits-both') {
          problems.push(`${r.claim.file}: "${s.originId}" is marked C for the claim and C for "${s.rivalId}". It cannot tell them apart, so mark it N for the claim (${CHECKS['fits-both'].name})`);
        } else if (!listed.includes(s.originId)) {
          problems.push(`${r.claim.file}: section 10 must name "${s.originId}". ${s.found} (${CHECKS[f.check].name})`);
        }
      }
    }
  }
  return problems;
}

const MOVES_HEADER = ['Date', 'Claim', 'From', 'To', 'Why'];

/** Bands that differ from an earlier lock and have no line in data/band-changes.md saying why. */
export function unexplainedMoves(data: DataResult, before: DataLock): string[] {
  const file = path.join(data.dir, MOVES_FILE);
  const table = fs.existsSync(file) ? parseTables(fs.readFileSync(file, 'utf8')).find((t) => t.header.join() === MOVES_HEADER.join()) : undefined;
  const out: string[] = [];
  for (const [id, was] of Object.entries(before.claims)) {
    const now = data.results.get(id)?.verdict.band;
    if (now === undefined || now === was.band) continue;
    const row = table?.rows.find(([, claim, from, to, why]) => claim === id && from === String(was.band) && to === String(now) && why);
    if (!row) out.push(`${id}: ${was.band} -> ${now} has no line in data/${MOVES_FILE}`);
  }
  return out;
}
