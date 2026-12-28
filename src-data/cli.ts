#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { claimIdFor } from './identity.js';
import { DataError } from './files.js';
import { evaluateData, lockFor, compareLock, LOCK_FILE, type DataLock, type DataResult } from './evaluate.js';
import { renderSite, writeSite } from './site/build.js';
import { saveRun, SaveRunError } from './from-run.js';
import { recordProblems, unexplainedMoves } from './checks.js';
import { workingOf } from './working.js';

/**
 * The data tool. No network, no key, no cost.
 *
 *   id "<restatement>"   print the claim id (and file name) a restatement derives
 *   check [dir]          validate everything; report claims whose band is stale. Writes nothing.
 *   evaluate [dir]       validate, evaluate, write the lock (data/verdicts.lock.json)
 *   working <claim-id>   every step behind one claim's answer, in order
 *   moves <old-lock>     claims whose band differs from an older lock with no reason in data/band-changes.md
 *   import <run.json>    write a completed pipeline run into data/ (and the lock)
 *   build [dir] [out]    check, then write the site and the dataset (default out: dist-site)
 *
 * dir defaults to data/. `check` and `build` exit non-zero on any invalid file or stale band,
 * so CI can refuse a pull request that would publish a band the repository does not record.
 */

const EXIT = { ok: 0, stale: 1, invalid: 2, usage: 4 } as const;

/** Used for "propose a correction" links. GitHub Actions sets GITHUB_REPOSITORY. */
const DEFAULT_REPOSITORY = 'joshcentner/Truthseeker';

function usage(): never {
  console.error('Usage: npm run data -- id "<restatement>"');
  console.error('       npm run data -- check [data-dir]');
  console.error('       npm run data -- evaluate [data-dir]');
  console.error('       npm run data -- working <claim-id>');
  console.error('       npm run data -- moves <old-lock.json>');
  console.error('       npm run data -- import <run.json> [data-dir]');
  console.error('       npm run data -- build [data-dir] [out-dir]');
  process.exit(EXIT.usage);
}

function readLock(file: string): DataLock | null {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8')) as DataLock;
}

function evaluateOrExit(dir: string): DataResult {
  try {
    return evaluateData(dir);
  } catch (err) {
    if (err instanceof DataError) {
      console.error(err.message);
      process.exit(EXIT.invalid);
    }
    throw err;
  }
}

function printBands(result: DataResult): void {
  for (const id of [...result.order].reverse()) {
    const r = result.results.get(id)!;
    const band = r.verdict.band ?? `no band (${r.verdict.refusalReason})`;
    console.log(`${band}${r.verdict.qualifier ? ` (${r.verdict.qualifier})` : ''}  ${id}`);
  }
  for (const o of result.uncitedOrigins) console.log(`note: origin "${o}" is cited by no claim`);
}

/** Prints staleness and returns how many claims are out of step with the lock. */
function reportStaleness(result: DataResult, lockFile: string, dirArg: string): number {
  const staleness = compareLock(result, readLock(lockFile));
  for (const s of staleness.stale) {
    const moved = s.lockedBand !== s.currentBand ? `, band ${s.lockedBand} -> ${s.currentBand}` : '';
    console.log(`stale: ${s.id} (inputs changed${moved})`);
  }
  for (const id of staleness.added) console.log(`not in lock: ${id}`);
  for (const id of staleness.removed) console.log(`in lock but no file: ${id}`);
  const dirty = staleness.stale.length + staleness.added.length + staleness.removed.length;
  console.log(dirty ? `${dirty} claim(s) need re-evaluation: npm run data -- evaluate ${dirArg}` : 'lock is current');
  return dirty;
}

const [command, ...rest] = process.argv.slice(2);
if (!command) usage();

if (command === 'id') {
  if (!rest[0]) usage();
  console.log(claimIdFor(rest[0]));
  process.exit(EXIT.ok);
}
if (command === 'import') {
  if (!rest[0]) usage();
  const record = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
  const run = record.result ?? record;
  if (run.kind !== 'completed') {
    console.error('not a completed run');
    process.exit(EXIT.invalid);
  }
  try {
    const saved = saveRun(run.ledger, run.trace, path.resolve(rest[1] ?? 'data'));
    console.log(saved.alreadyRecorded ? `already recorded: ${saved.claimId}` : `saved (${saved.band}):\n${saved.files.join('\n')}`);
  } catch (err) {
    if (!(err instanceof SaveRunError || err instanceof DataError)) throw err;
    console.error(err.message);
    process.exit(EXIT.invalid);
  }
  process.exit(EXIT.ok);
}
if (command === 'working' || command === 'moves') {
  if (!rest[0]) usage();
  const data = evaluateOrExit(path.resolve('data'));
  if (command === 'moves') {
    const old = readLock(rest[0]);
    if (!old) usage();
    const missing = unexplainedMoves(data, old);
    console.log(missing.length ? missing.join('\n') : 'every band that moved has a reason');
    process.exit(missing.length ? EXIT.invalid : EXIT.ok);
  }
  const r = data.results.get(rest[0]);
  if (!r) {
    console.error(`no claim "${rest[0]}"`);
    process.exit(EXIT.invalid);
  }
  console.log(`${r.claim.restatement.trim()}\n${r.verdict.band ?? 'no band'}\n`);
  for (const w of workingOf(r, data)) {
    console.log(`${w.step.name}  [${w.how}]`);
    for (const line of w.found) console.log(`   ${line}`);
  }
  process.exit(EXIT.ok);
}
if (command !== 'evaluate' && command !== 'check' && command !== 'build') usage();

const dirArg = rest[0] ?? 'data';
const dir = path.resolve(dirArg);
const lockFile = path.join(dir, LOCK_FILE);
const result = evaluateOrExit(dir);
printBands(result);

if (command === 'evaluate') {
  fs.writeFileSync(lockFile, JSON.stringify(lockFor(result), null, 2) + '\n');
  console.log(`wrote ${path.relative(process.cwd(), lockFile)}`);
  process.exit(EXIT.ok);
}

const unsaid = recordProblems(result);
if (unsaid.length) {
  console.error(`${unsaid.length} check(s) not answered in the record:\n${unsaid.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(EXIT.invalid);
}
const dirty = reportStaleness(result, lockFile, dirArg);
if (command === 'check' || dirty) process.exit(dirty ? EXIT.stale : EXIT.ok);

const outDir = path.resolve(rest[1] ?? 'dist-site');
const files = renderSite(result, { repository: process.env.GITHUB_REPOSITORY || DEFAULT_REPOSITORY, branch: 'main' });
writeSite(files, outDir);
console.log(`wrote ${files.size} files to ${path.relative(process.cwd(), outDir) || outDir}`);
process.exit(EXIT.ok);
