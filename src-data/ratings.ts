import type { ClaimResult, DataResult } from './evaluate.js';
import type { OriginFile } from './files.js';
import type { TrackRecord } from './track-record.js';

/**
 * Three ratings for one source, as used for one claim: provenance, warrant and trust (ADR 0005).
 *
 * They are for a reader and nothing else. Every one is worked out from fields already in the record,
 * none feeds the engine, and they are never added together or shown on an answer: the constitution
 * (Principle I) forbids a score on a verdict, and one total would be read as a score for the claim.
 */
export interface Rating {
  /** Out of 3. Null when there is nothing to go on, which is not the same as none. */
  score: 0 | 1 | 2 | 3 | null;
  /** What the score means, in a few words. */
  word: string;
  /** Each reason behind it. `ok` is false where it cost the source something. */
  why: { ok: boolean; text: string; url?: string }[];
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

const KIND = { 'held up': 'It was right', corrected: 'It was wrong, and fixed it', 'not corrected': 'It was wrong, and left it', lied: 'It lied' } as const;

/**
 * Who is speaking, and have they told the truth before? The level is the track record alone (ADR 0006).
 * A stake and a shared root are said beside it: they are about this claim, not about the source's honesty.
 */
export function trustOf(o: Pick<OriginFile, 'status'>, record: TrackRecord | null, stake: boolean, sharesWith: string[]): Rating {
  const beside: Rating['why'] = [
    { ok: !stake, text: stake ? 'Has a stake in this answer.' : 'No stake in this answer that we know of.' },
    { ok: !sharesWith.length, text: sharesWith.length ? `Shares a root with: ${sharesWith.join(', ')}.` : 'Shares no root with the other sources here.' },
  ];
  const past: Rating['why'] = (record?.findings ?? []).map((f) => ({
    ok: f.kind === 'held up' || f.kind === 'corrected',
    text: `${f.date.slice(0, 4)}. ${f.counts ? `${KIND[f.kind]}. ` : ''}${f.what}${f.counts ? '' : ' Reported by others. We haven’t checked it ourselves, so it doesn’t change the level.'}`,
    url: f.proof,
  }));
  if (o.status === 'retracted') return { score: 0, word: 'Withdrawn', why: [{ ok: false, text: 'Its own publisher took it back.' }, ...past, ...beside] };
  const grade = record ? record.grade : 'unknown';
  const LEVEL = {
    strong: [3, 'Keeps being right'],
    mixed: [2, 'Makes mistakes, fixes them'],
    poor: [1, 'Has misled people'],
    fabricator: [0, 'Can’t be relied on'],
    unknown: [null, 'No track record yet'],
  } as const;
  const [score, word] = LEVEL[grade];
  const why = grade === 'unknown' && !past.length ? [{ ok: false, text: 'Nobody has looked up what it got right or wrong before.' }] : past;
  return { score, word, why: [...why, ...beside] };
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
    trust: trustOf(origin, origin.by ? data.records.get(origin.by)! : null, line?.interestedParty ?? false, sharesWith),
  };
}
