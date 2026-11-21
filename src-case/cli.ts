#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { claimIdFor } from '../src-corpus/identity.js';
import { CaseError } from './case-files.js';
import { evaluateCase, lockFor, compareLock, type CaseLock } from './evaluate-case.js';
import { renderReport } from './report.js';

/**
 * The case tool (protocol-template/README.md, "Commands"). No network, no key.
 *
 *   id "<restatement>"   print the claim id a restatement derives
 *   evaluate <dir>       validate, evaluate, write REPORT.md and case.lock.json
 *   check <dir>          validate and report staleness against case.lock.json; writes nothing
 */

const EXIT = { ok: 0, stale: 1, invalid: 2, usage: 4 } as const;

function usage(): never {
  console.error('Usage: npm run case -- id "<restatement>"');
  console.error('       npm run case -- evaluate <case-dir>');
  console.error('       npm run case -- check <case-dir>');
  process.exit(EXIT.usage);
}

function readLock(file: string): CaseLock | null {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8')) as CaseLock;
}

const [command, arg] = process.argv.slice(2);
if (!command || !arg) usage();

if (command === 'id') {
  console.log(claimIdFor(arg));
  process.exit(EXIT.ok);
}
if (command !== 'evaluate' && command !== 'check') usage();

const dir = path.resolve(arg);
let result;
try {
  result = evaluateCase(dir);
} catch (err) {
  if (err instanceof CaseError) {
    console.error(err.message);
    process.exit(EXIT.invalid);
  }
  throw err;
}

for (const id of [...result.order].reverse()) {
  const r = result.results.get(id)!;
  const band = r.verdict.band ?? `no band (${r.verdict.refusalReason})`;
  console.log(`${band}${r.verdict.qualifier ? ` (${r.verdict.qualifier})` : ''}  ${id}`);
}
for (const o of result.uncitedOrigins) console.log(`note: origin "${o}" is cited by no claim`);

const lockFile = path.join(dir, 'case.lock.json');
if (command === 'evaluate') {
  fs.writeFileSync(lockFile, JSON.stringify(lockFor(result), null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'REPORT.md'), renderReport(result));
  console.log(`wrote ${path.relative(process.cwd(), lockFile)} and REPORT.md`);
  process.exit(EXIT.ok);
}

const staleness = compareLock(result, readLock(lockFile));
for (const s of staleness.stale) {
  const moved = s.lockedBand !== s.currentBand ? `, band ${s.lockedBand} -> ${s.currentBand}` : '';
  console.log(`stale: ${s.id} (inputs changed${moved})`);
}
for (const id of staleness.added) console.log(`not in lock: ${id}`);
for (const id of staleness.removed) console.log(`in lock but no file: ${id}`);
const dirty = staleness.stale.length + staleness.added.length + staleness.removed.length;
console.log(dirty ? `${dirty} claim(s) need re-evaluation: npm run case -- evaluate ${arg}` : 'lock is current');
process.exit(dirty ? EXIT.stale : EXIT.ok);
