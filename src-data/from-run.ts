/**
 * F-21: writes a completed pipeline run as data/ claim and origin files, for a pull request.
 * Nothing is kept unless the engine, reading the new files back, reaches the same verdict as it
 * did on the run. Anything the template cannot hold faithfully is refused, never guessed.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { evaluate, type LedgerInput, type Warrant } from '../src/index.js';
import { claimIdFor } from './identity.js';
import { readDataFiles, SAVED_RUN_PROVENANCE, TEMPLATE_VERSION, TRIGGER_ROWS, UPGRADE_ROWS } from './files.js';
import { evaluateData, lockFor, LOCK_FILE } from './evaluate.js';
import type { RunTrace } from '../src-pipeline/types.js';
import { publicEntry, verifyLog, type LogEntry } from '../src-process/log.js';
import { LOG_FOLDER } from './checks.js';

export interface SavedRun {
  claimId: string;
  band: string;
  files: string[];
  alreadyRecorded: boolean;
}

export class SaveRunError extends Error {}

/** Model and web text goes into markdown tables and frontmatter: keep it on one line and inert. */
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/\|/g, '/').replace(/</g, '(').replace(/>/g, ')').trim();

function originIdFor(url: string): string {
  const slug = url.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug.slice(0, 48).replace(/-$/, '')}-${createHash('sha256').update(url).digest('hex').slice(0, 6)}`;
}

function originFile(id: string, url: string, origin: LedgerInput['origins'][number], warrant: Warrant, date: string): string {
  const triggers = new Map<string, string>();
  const upgrades = new Map<string, string>();
  for (const t of warrant.firedTriggers) {
    const mechanism = clean(t.mechanism);
    let row: string | undefined;
    if (t.direction === 'downgrade') {
      const code = /^(D1[a-d]|D2|D4)\b/.exec(mechanism)?.[1];
      row = code && TRIGGER_ROWS.find((r) => r.startsWith(`${code} `));
    } else {
      row = UPGRADE_ROWS.find((r) => mechanism.toLowerCase().includes(r.replace('independent ', '')));
    }
    const target = t.direction === 'downgrade' ? triggers : upgrades;
    if (!row || target.has(row)) {
      throw new SaveRunError(`cannot file a ${t.direction} trigger under one template row: "${mechanism}" (${url})`);
    }
    target.set(row, mechanism);
  }
  const reliability = { reliable: 'strong', mixed: 'mixed', not_rated: 'unknown', poor: 'poor', fabricator: 'fabricator' } as const;
  return `---
templateVersion: ${TEMPLATE_VERSION}
claimKind: origin
id: ${id}
url: ${clean(url)}
retrieved: ${date}
retrievalStatus: ${origin.retrievalStatus}
opened: ${origin.retrievalStatus === 'retrieved' ? 'full' : 'no'}
readFrom: untraced
status: ${origin.retracted ? 'retracted' : 'current'}
correctedFormOf: none
startingGrade: ${warrant.startingGrade}
reliability: ${reliability[warrant.sourceReliabilityGrade]}
by: none
channelData: none
channelMethod: none
channelInstitution: none
channelMotive: none
---

## Provenance

Saved automatically from a pipeline run. Not yet checked by a person.

## Warrant

### Downgrade triggers

| Trigger | Fired | Mechanism |
|---|---|---|
${TRIGGER_ROWS.map((r) => `| ${r} | ${triggers.has(r) ? 'yes' : 'no'} | ${triggers.get(r) ?? ''} |`).join('\n')}

### Upgrades

| Upgrade | Verified | Where verified |
|---|---|---|
${UPGRADE_ROWS.map((r) => `| ${r} | ${upgrades.has(r) ? 'yes' : 'no'} | ${upgrades.get(r) ?? ''} |`).join('\n')}
`;
}

export function saveRun(ledger: LedgerInput, trace: Pick<RunTrace, 'runId' | 'modelIds' | 'completedAt'>, dataDir: string, log: LogEntry[] = []): SavedRun {
  if (ledger.classification.primary !== 'simple_factual') {
    throw new SaveRunError(`only simple factual claims can be saved yet, not ${ledger.classification.primary}`);
  }
  const restatement = ledger.claimRestatement.replace(/\s+/g, ' ').trim();
  if (/[<>]/.test(restatement)) throw new SaveRunError('a claim containing < or > cannot be saved');

  const existing = readDataFiles(dataDir);
  const already = [...existing.claims.values()].find((c) => c.restatement.trim() === restatement);
  if (already) {
    const band = evaluateData(dataDir).results.get(already.id)!.verdict.band ?? '';
    return { claimId: already.id, band, files: [], alreadyRecorded: true };
  }

  const date = trace.completedAt.slice(0, 10);
  const added = new Map<string, string>();
  const originIds = new Map<string, string>();
  for (const origin of ledger.origins) {
    const warrant = ledger.warrants.find((w) => w.originId === origin.id)!;
    // A source is graded once: an origin already recorded at this URL keeps its grade.
    const known = [...existing.origins.values()].find((o) => o.url === origin.id);
    const id = known?.id ?? originIdFor(origin.id);
    originIds.set(origin.id, id);
    if (!known) added.set(`origins/${id}.md`, originFile(id, origin.id, origin, warrant, date));
  }

  const rivals = ledger.rivals;
  const mark = { consistent: 'C', inconsistent: 'I', not_applicable: 'N' } as const;
  const markFor = (originId: string, rivalId?: string) => {
    const entry = ledger.diagnosticityEntries.find(
      (e) => e.lineOriginId === originId && (rivalId ? e.against !== 'claim' && e.against.rivalId === rivalId : e.against === 'claim'),
    );
    return mark[entry?.mark ?? 'not_applicable'];
  };
  const lines = ledger.origins.map((o) => {
    const w = ledger.warrants.find((x) => x.originId === o.id)!;
    const late = w.startingGrade === 'contemporaneous_record' && w.interestedParty;
    const created = late ? (w.partyControlledCreationAfterStakesVisible ? 'yes' : 'no') : 'n/a';
    return `| ${originIds.get(o.id)} | ${w.interestedParty ? 'yes' : 'no'} | ${created} | no |`;
  });
  const claimId = claimIdFor(restatement);
  const extraordinary = ledger.screens.priorPlausibility === 'extraordinary';
  const models = clean(trace.modelIds.join(', '));

  // From the log where there is one: 'untested' also covers a counter-steelman that ran and found a weakness.
  const counterRan = ledger.counterAdversarialStatus === 'survived' || log.some((e) => e.step === 'counter-steelman' && (e.detail as { performed?: boolean }).performed);

  const claim = (id: string) => `---
templateVersion: ${TEMPLATE_VERSION}
claimKind: claim
id: ${id}
canonicalRestatement: |
  ${restatement}
protocolClean: no
provenance: |
  ${SAVED_RUN_PROVENANCE} ${clean(trace.runId)} (${models}) on ${date}.
  Not yet checked by a person. ${counterRan ? 'The silence check was' : 'The counter-steelman and silence check were'} not performed by the run.
point: none
quantity: none
type: simple_factual
classificationConfidence: ${ledger.classification.confidence}
alternativeType: ${ledger.classification.alternative ?? 'none'}
falsifiable: ${ledger.screens.falsifiability === 'pass' ? 'yes' : 'no'}
extraordinary: ${extraordinary ? 'yes' : 'no'}
adversarialStatus: ${ledger.adversarialStatus}
counterAdversarialStatus: ${ledger.counterAdversarialStatus ?? 'untested'}
silenceFinding: ${ledger.silenceFinding}
steelmanPerformed: ${ledger.steelman.performed ? 'yes' : 'no'}
steelmanRevisedAssessment: ${ledger.steelman.revisionOccurred ? 'yes' : 'no'}
extraordinaryClusterSurvived: ${extraordinary ? (ledger.extraordinaryClusterSurvivedAdversarialTesting ? 'yes' : 'no') : 'n/a'}
needs: none
---

## 3. Evidence ledger

### Lines

| Origin | Interested party | Created by party after stakes visible | D3 indirectness |
|---|---|---|---|
${lines.join('\n')}

### Diagnosticity matrix

| Origin | claim |${rivals.map((r) => ` ${r.id} |`).join('')}
|---|---|${rivals.map(() => '---|').join('')}
${ledger.origins.map((o) => `| ${originIds.get(o.id)} | ${markFor(o.id)} |${rivals.map((r) => ` ${markFor(o.id, r.id)} |`).join('')}`).join('\n')}

## 6. Rivals

| Rival | Statement | Plausibility vs claim |
|---|---|---|
${rivals.map((r) => `| ${r.id} | ${clean(r.description)} | ${r.plausibilityRelativeToClaim === 'more_plausible' ? 'more' : 'less_or_equal'} |`).join('\n')}
`;
  added.set(`claims/${claimId}.md`, claim(claimId));

  if (log.length) {
    const broken = verifyLog(log);
    if (broken.length) throw new SaveRunError(`the process log was edited or is incomplete (entry ${broken.join(', ')}), so nothing was saved`);
    added.set(`${LOG_FOLDER}/${claimId}.jsonl`, log.map((e) => JSON.stringify(publicEntry(e)) + '\n').join(''));
  }

  // Try it on a copy first, so a bad record never lands in data/.
  const trial = fs.mkdtempSync(path.join(os.tmpdir(), 'save-run-'));
  try {
    fs.cpSync(dataDir, trial, { recursive: true });
    const write = (dir: string) => {
      if (log.length) fs.mkdirSync(path.join(dir, LOG_FOLDER), { recursive: true });
      for (const [file, text] of added) fs.writeFileSync(path.join(dir, file), text);
    };
    write(trial);
    const result = evaluateData(trial);
    const saved = result.results.get(claimId)!.verdict;
    const original = evaluate({ ...ledger, schemaVersion: saved.schemaVersion, counterAdversarialStatus: ledger.counterAdversarialStatus ?? 'untested' });
    if (saved.band === null || saved.band !== original.band || saved.qualifier !== original.qualifier) {
      throw new SaveRunError(`the saved files would give "${saved.band}" but the run gave "${original.band}", so nothing was saved`);
    }
    write(dataDir);
    fs.writeFileSync(path.join(dataDir, LOCK_FILE), JSON.stringify(lockFor(result), null, 2) + '\n');
    return {
      claimId,
      band: saved.band,
      files: [...added.keys(), LOCK_FILE].map((f) => `data/${f}`),
      alreadyRecorded: false,
    };
  } finally {
    fs.rmSync(trial, { recursive: true, force: true });
  }
}
