import type { ClaimResult, DataResult } from './evaluate.js';
import type { OriginFile } from './files.js';

/**
 * Three ratings for one source, as used for one claim: provenance, warrant and trust (ADR 0005).
 *
 * They are for a reader and nothing else. Every one is worked out from fields already in the record,
 * none feeds the engine, and they are never added together or shown on an answer: the constitution
 * (Principle I) forbids a score on a verdict, and one total would be read as a score for the claim.
 */
export interface Rating {
  /** Out of 3. */
  score: 0 | 1 | 2 | 3;
  /** What the score means, in a few words. */
  word: string;
  /** Each reason behind it. `ok` is false where it cost the source something. */
  why: { ok: boolean; text: string }[];
}
export interface SourceRatings {
  provenance: Rating;
  warrant: Rating;
  trust: Rating;
}

const CHANNELS = ['data', 'method', 'institution', 'motive'] as const;

/** How close what we read is to where it began. Not a probability: nobody has measured one. */
export function provenanceOf(o: Pick<OriginFile, 'opened' | 'readFrom'>): Rating {
  if (o.opened === 'no') return { score: 0, word: 'Couldn’t be opened', why: [{ ok: false, text: 'Nobody here could open it.' }] };
  if (o.readFrom === 'untraced') return { score: 1, word: 'Not traced yet', why: [{ ok: true, text: 'We opened the page.' }, { ok: false, text: 'Nobody has checked if this is where it began.' }] };
  if (o.readFrom === 'account') return { score: 1, word: 'Someone else’s account', why: [{ ok: true, text: 'We know what the original is.' }, { ok: false, text: 'We read someone else’s account of it, not the original.' }] };
  return o.opened === 'full'
    ? { score: 3, word: 'The original, in full', why: [{ ok: true, text: 'We read the original, all of it that matters here.' }] }
    : { score: 2, word: 'The original, in part', why: [{ ok: true, text: 'We read the original.' }, { ok: false, text: 'Only part of it, such as its summary.' }] };
}

const GRADE = {
  assertion: [0, 'Just a say-so'],
  testimony: [1, 'Someone’s account'],
  contemporaneous_record: [2, 'Written down at the time'],
  physical_documentary: [3, 'A photo or a physical record'],
} as const;

/** The template's own row labels, in a reader's words. The full reason stays on the source's own page. */
const FAULT: Record<string, string> = {
  'D1a comparison or control': 'it had nothing to compare with.',
  'D1b blinded, automated or independent measurement': 'whoever measured it knew what they hoped to find.',
  'D1c selection method stated and non-arbitrary': 'it doesn’t say how the cases were picked.',
  'D1d outcomes specified before results': 'it didn’t say beforehand what it would measure.',
  'D2 imprecision presented as precision': 'it sounds more exact than it is.',
  'D4 internal inconsistency': 'parts of it disagree with each other.',
};
const BOOST: Record<string, string> = {
  'independent replication': 'another team got the same result.',
  'pre-registration': 'the plan was published before the results.',
};
const plainly = (words: Record<string, string>, text: string) => Object.entries(words).find(([label]) => text.startsWith(label))?.[1] ?? 'see its own page.';

/** What kind of evidence it is: the engine's own grade, after any faults it was marked down for. */
export function warrantOf(o: Pick<OriginFile, 'opened' | 'status' | 'startingGrade' | 'downgrades' | 'upgrades'>, graded: keyof typeof GRADE | undefined, indirect: string | null): Rating {
  if (o.opened === 'no') return { score: 0, word: 'Counts for nothing', why: [{ ok: false, text: 'Nobody could read it, so it’s only a say-so.' }] };
  if (o.status === 'retracted' || !graded) return { score: 0, word: 'Counts for nothing', why: [{ ok: false, text: 'It was withdrawn, so our rules drop it.' }] };
  const redo = o.startingGrade === 're_testable';
  const [score, kind] = GRADE[graded];
  const faults = [...o.downgrades.map((d) => plainly(FAULT, d)), ...(indirect ? ['it measured something close to the claim, not the claim itself.'] : [])];
  return {
    score,
    // A source marked down is not the kind of clue its lower grade usually means, so say what happened.
    word: score < GRADE[redo ? 'physical_documentary' : (o.startingGrade as keyof typeof GRADE)][0] ? 'Marked down for a fault' : redo && graded === 'physical_documentary' ? 'Anyone can redo it' : kind,
    why: [
      { ok: true, text: redo ? 'Someone else could do it again and check.' : `Kind of clue: ${GRADE[o.startingGrade as keyof typeof GRADE][1].toLowerCase()}.` },
      ...faults.map((f) => ({ ok: false, text: `Marked down: ${f}` })),
      ...o.upgrades.map((u) => ({ ok: true, text: `Marked up: ${plainly(BOOST, u)}` })),
      ...(faults.length ? [] : [{ ok: true, text: 'We found no fault to mark it down for.' }]),
    ],
  };
}

/** One point each for having no stake, standing on its own, and a track record somebody looked up. */
export function trustOf(o: Pick<OriginFile, 'status' | 'reliability'>, stake: boolean, sharesWith: string[]): Rating {
  if (o.status === 'retracted') return { score: 0, word: 'Withdrawn', why: [{ ok: false, text: 'Its own publisher took it back.' }, ...(stake ? [{ ok: false, text: 'Has a stake in the answer.' }] : [])] };
  if (o.reliability === 'fabricator') return { score: 0, word: 'Known to make things up', why: [{ ok: false, text: 'It has been caught inventing evidence.' }] };
  const record = {
    strong: { ok: true, text: 'Good track record.' },
    mixed: { ok: false, text: 'Mixed track record.' },
    poor: { ok: false, text: 'Poor track record.' },
    unknown: { ok: false, text: 'Track record not looked up yet.' },
  }[o.reliability];
  const why = [
    { ok: !stake, text: stake ? 'Has a stake in the answer.' : 'No stake in the answer that we know of.' },
    { ok: !sharesWith.length, text: sharesWith.length ? `Shares a root with: ${sharesWith.join(', ')}.` : 'Shares no root with the other sources here.' },
    record,
  ];
  const score = why.filter((w) => w.ok).length as Rating['score'];
  // The word names what cost it most, so the number never stands alone.
  const word = stake ? 'Has a stake' : sharesWith.length ? 'Shares a root' : record.ok ? 'Nothing against it' : o.reliability === 'unknown' ? 'Track record not checked' : record.text.replace('.', '');
  return { score, word, why };
}

export function rateSource(r: ClaimResult, originId: string, data: DataResult): SourceRatings {
  const origin = data.files.origins.get(originId)!;
  const lines = r.claim.evaluated?.lines ?? [];
  const line = lines.find((l) => l.originId === originId);
  const sharesWith = lines
    .map((l) => data.files.origins.get(l.originId)!)
    .filter((x) => x.id !== originId && CHANNELS.some((c) => origin.channels[c] !== null && origin.channels[c] === x.channels[c]))
    .map((x) => x.plain?.name ?? x.id);
  return {
    provenance: provenanceOf(origin),
    warrant: warrantOf(origin, r.gradeOf.get(originId), line?.d3Mechanism ?? null),
    trust: trustOf(origin, line?.interestedParty ?? false, sharesWith),
  };
}
