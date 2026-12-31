import { el, svg, escapeText, link, pageLink, join, empty, document as htmlDocument, tapButton, closeButton, claimPicker, siteScript, CLOSED_CLAIM_BOX, type Html } from './html.js';
import { APP_STYLE } from './app-style.js';
import { describeSource, type SiteOptions } from './pages.js';
import { lookup } from './vocabulary.js';
import type { ClaimResult, DataResult } from '../evaluate.js';
import { SAVED_RUN_PROVENANCE, type OriginFile, type Picture } from '../files.js';
import { CHECKS, type Finding } from '../../src-process/checks.js';
import { PILLARS, STEPS as PROCESS, type Pillar } from '../../src-process/steps.js';
import { RULES } from '../../src-process/rules.js';
import { findingsFor, LOG_FOLDER } from '../checks.js';
import { workingOf, type Worked } from '../working.js';
import { rateSource, type Rating } from '../ratings.js';

/**
 * F-26: the home page, design F "Stones on water" (docs/ux/). One page holding every view: home, each
 * claim's answer, what sits under it, and how it works. The address's #fragment picks the view, in
 * plain CSS, so it loads once and still works with scripts off.
 *
 * What a stone looks like is read off the engine's result, never written by hand:
 *   side    the claim column of the diagnosticity matrix
 *   pile    the engine's cluster, so copies take one place
 *   sunk    the engine could not use it to back up the side it is on
 *   dashed  nobody could open it
 * The words come from each record's "In plain words" tables, with the record's own fields behind them.
 */

const NIGHT = '#0a2c36';
const SIDES = [
  { mark: 'inconsistent', key: 'against', word: 'Against' },
  { mark: 'not_applicable', key: 'neither', word: 'Can’t tell' },
  { mark: 'consistent', key: 'for', word: 'For' },
] as const;
type Side = (typeof SIDES)[number];

/** Each band in a few words a child can follow. The full definition stays on the record page. */
const GLOSS: Record<string, string> = {
  established: 'Strong clues agree, and they held up when tested.',
  probable: 'Likely true, but not fully tested yet.',
  contested: 'The clues don’t settle it.',
  doubtful: 'The clues lean against it.',
  unsupported: 'Nothing solid backs it up. That doesn’t prove it false.',
  refuted: 'It’s false, not just unproven.',
  unresolvable: 'It’s too tangled to give an honest answer.',
  unfalsifiable: 'Nothing could ever show it was wrong, so clues can’t help.',
};

const LEVELS = [
  { name: 'Anyone can redo it', grades: ['re_testable'] },
  { name: 'A photo or a record', grades: ['physical_documentary', 'contemporaneous_record'] },
  { name: 'Someone’s account', grades: ['testimony'] },
  { name: 'Just someone’s say-so', grades: ['assertion'] },
  { name: 'Couldn’t be opened', grades: [] as string[] },
] as const;

interface Clue {
  origin: OriginFile;
  name: string;
  says: string;
  picture: Picture;
  state: 'floats' | 'sunk' | 'unopened';
  /** Clues with the same root count once. */
  root: string;
  hasStake: boolean;
  /** Its side rests only on sources with a stake, so the engine set it aside. */
  stakeOnly: boolean;
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

const PICTURES: Record<Picture | 'unopened' | 'root' | 'weigh' | 'shield' | 'pen' | 'back' | 'next' | 'close', string> = {
  photo: 'M5 6H8L9.500 4H14.500L16 6H19Q21 6 21 8V17Q21 19 19 19H5Q3 19 3 17V8Q3 6 5 6ZM8.500 12.500A3.500 3.500 0 1 0 15.500 12.500A3.500 3.500 0 1 0 8.500 12.500',
  sum: 'M4 7H11M7.500 3.500V10.500M14 7H20M4 17H11M14 15H20M14 19H20',
  satellite: 'M9 12L12 9L15 12L12 15ZM8 5L11 8L8 11L5 8ZM16 13L19 16L16 19L13 16ZM9.500 14.500L7 17M5 15A4 4 0 0 0 9 19',
  report: 'M6 3H15L19 7V21H6ZM9 12H16M9 16H16M9 8H12',
  check: 'M4 10.500A6.500 6.500 0 1 0 17 10.500A6.500 6.500 0 1 0 4 10.500M15.500 15.500L21 21',
  laser: 'M3 4L12 16L21 4M16.500 4.500L21 4L21.500 8.500M5 20H19',
  radio: 'M12 12V21M9 21H15M12 9A1.500 1.500 0 1 0 12 12A1.500 1.500 0 1 0 12 9M8 14.500A5.500 5.500 0 0 1 8 6.500M16 6.500A5.500 5.500 0 0 1 16 14.500M5 17.500A9.500 9.500 0 0 1 5 3.500M19 3.500A9.500 9.500 0 0 1 19 17.500',
  unopened: 'M6 3H15L19 7V21H6ZM9.500 10.500L14.500 15.500M14.500 10.500L9.500 15.500',
  root: 'M12 3V12M12 12L6 20M12 12L18 20M12 12V21M8 5Q12 2 16 5',
  weigh: 'M12 4V20M7 20H17M5 7H19M5 7L2 14H8ZM19 7L16 14H22Z',
  shield: 'M12 3L20 6V12Q20 18 12 21Q4 18 4 12V6ZM8.500 12L11 14.500L16 9.500',
  pen: 'M4 20L5 16L16 5L19 8L8 19ZM14 7L17 10',
  back: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19',
  close: 'M6 6L18 18M18 6L6 18',
};
const LINE = { fill: 'none', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

const icon = (name: keyof typeof PICTURES) =>
  svg('svg', { class: 'icon', viewBox: '0 0 24 24', width: 24, height: 24 }, svg('path', { d: PICTURES[name], stroke: 'currentColor', ...LINE }));

const n = (v: number) => Math.round(v * 10) / 10;

function pebble(x: number, y: number, w: number, h: number, attrs: Record<string, string | number>): Html {
  const p = (dx: number, dy: number) => `${n(x + w * dx)} ${n(y + h * dy)}`;
  const d = `M${p(-0.5, 0.08)}C${p(-0.5, -0.42)} ${p(-0.22, -0.5)} ${p(0.06, -0.5)}S${p(0.5, -0.3)} ${p(0.5, 0.1)}S${p(0.24, 0.5)} ${p(-0.04, 0.5)}S${p(-0.5, 0.42)} ${p(-0.5, 0.08)}Z`;
  return svg('path', { d, ...attrs });
}

function stone(x: number, y: number, w: number, h: number, picture: keyof typeof PICTURES | null, state: Clue['state'] = 'floats'): Html {
  const glyph = (colour: string) =>
    picture ? svg('g', { transform: `translate(${n(x - 11)} ${n(y - 12)}) scale(0.92)` }, svg('path', { d: PICTURES[state === 'unopened' ? 'unopened' : picture], stroke: colour, ...LINE })) : empty;
  if (state === 'unopened') return join([pebble(x, y, w, h, { fill: '#123f4b', stroke: '#c9d8d6', 'stroke-width': 2, 'stroke-dasharray': '5 5' }), glyph('#c9d8d6')]);
  if (state === 'sunk') return join([pebble(x, y, w, h, { fill: '#2b5561', stroke: '#8fa8aa', 'stroke-width': 1.5, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }), glyph('#c9d8d6')]);
  return join([pebble(x, y, w, h, { fill: '#e6ddcd' }), pebble(x - w * 0.06, y - h * 0.12, w * 0.78, h * 0.6, { fill: '#f6f0e4' }), glyph(NIGHT)]);
}

const ripple = (x: number, y: number, rx: number, ry: number) => svg('ellipse', { class: 'ripple', cx: x, cy: y, rx, ry, fill: 'none', stroke: '#f3f7f2', 'stroke-opacity': 0.28 });

/** One place on the water: a single stone, or up to three stacked when they share a root. */
function drawPile(pile: Clue[]): Html {
  const shown = pile.slice(0, 3);
  const base = 34 + (shown.length - 1) * 28;
  return svg(
    'svg',
    { viewBox: `0 0 124 ${base + 36}`, class: 'pile' },
    ripple(62, base + 17, 58, 13),
    ...shown.map((c, i) => stone(62 + [0, 3, -3][i]!, base - i * 28, 104 - i * 10, i ? 36 : 48, c.picture, c.state)),
  );
}

/** The horizon. The sun and the hills are the same for every answer, so the sky never hints at one. */
const SHORE = el(
  'div',
  { class: 'shore' },
  svg('svg', { class: 'sun', viewBox: '0 0 60 60', width: 60, height: 60 }, svg('circle', { cx: 30, cy: 46, r: 30, fill: '#ffe7bd' })),
  svg('svg', { class: 'hills', viewBox: '0 0 390 60', preserveAspectRatio: 'none' }, svg('path', { d: 'M0 50C70 12 120 20 176 44C240 14 300 10 390 46V60H0Z', fill: '#6f7c89' })),
);

// ---------------------------------------------------------------------------
// Reading a result
// ---------------------------------------------------------------------------

/** Did this side rest only on people with a stake, and give way to the other side? */
function stakeOnly(r: ClaimResult, side: Side): boolean {
  return r.verdict.conditionsMet.some((c) => c.id === `T1-STAKE-ONLY-${side.key.toUpperCase()}`);
}

/** Did the engine find that clues on this side could not back it up? Its own condition says so. */
function sideFails(r: ClaimResult, side: Side): boolean {
  const met = new Set(r.verdict.conditionsMet.map((c) => c.id));
  if (side.key === 'neither') return false;
  if (stakeOnly(r, side)) return true;
  return met.has('T1-ALL-NONDIAGNOSTIC') || (side.key === 'for' && met.has('T1-UNSUPPORTED-NO-SUPPORT'));
}

const SAYS: Record<Side['key'], string> = {
  against: 'What it shows is not what you’d expect if the claim were true.',
  for: 'What it shows is what you’d expect if the claim were true.',
  neither: 'It doesn’t help us tell either way.',
};

function cluesOn(r: ClaimResult, side: Side, data: DataResult): Clue[] {
  const ev = r.claim.evaluated;
  if (!ev) return [];
  return ev.matrix
    .filter((m) => m.claim === side.mark)
    .map((m) => {
      const origin = data.files.origins.get(m.originId)!;
      const unopened = origin.retrievalStatus === 'could_not_retrieve';
      const survives = r.clusterOf.has(origin.id);
      const described = describeSource(origin);
      return {
        origin,
        name: origin.plain?.name ?? described.site,
        says: r.claim.plain?.sources.find((s) => s.originId === origin.id)?.says ?? (unopened ? 'Nobody here could open it, so it counts for nothing.' : described.what || SAYS[side.key]),
        picture: origin.plain?.picture ?? 'report',
        state: unopened ? 'unopened' : side.key !== 'neither' && (!survives || r.fitsRival.has(origin.id) || sideFails(r, side)) ? 'sunk' : 'floats',
        root: r.clusterOf.get(origin.id) ?? origin.id,
        hasStake: ev.lines.find((l) => l.originId === origin.id)?.interestedParty ?? false,
        stakeOnly: stakeOnly(r, side),
      } satisfies Clue;
    });
}

function piles(clues: Clue[]): Clue[][] {
  const byRoot = new Map<string, Clue[]>();
  for (const c of clues) byRoot.set(c.root, [...(byRoot.get(c.root) ?? []), c]);
  return [...byRoot.values()];
}

function pileName(pile: Clue[]): string {
  const [first] = pile;
  const data = first!.origin.channels.data;
  const shared = data && pile.every((c) => c.origin.channels.data === data) ? 'same data' : 'same source';
  const name = pile.length > 1 ? `${pile.length} clues, ${shared}` : first!.name;
  if (pile.every((c) => c.stakeOnly)) return `${name}, has a stake`;
  return pile.every((c) => c.state === 'sunk') ? `${name}, too shaky` : name;
}

/** Every clue under a claim, including those under the smaller claims it is made of. */
function allClues(r: ClaimResult, data: DataResult): Clue[] {
  const own = SIDES.flatMap((s) => cluesOn(r, s, data));
  const below = r.claim.needs.flatMap((need) => allClues(data.results.get(need.id)!, data));
  return [...new Map([...own, ...below].map((c) => [c.origin.id, c])).values()];
}

/** How far to trust the check itself. It sits above the clues, so nobody reads them without it (SC-005). */
function howChecked(r: ClaimResult): string {
  if (r.claim.protocolClean) return 'Checked step by step, each step blind to the others.';
  if (r.claim.provenance.startsWith(SAVED_RUN_PROVENANCE)) return 'Checked by AI. No person has gone over it yet.';
  return 'An example, checked by hand.';
}

const answerOf = (r: ClaimResult) => (r.verdict.band ? lookup(r.verdict.band).plain : 'No answer');

function reasonOf(r: ClaimResult): string {
  if (r.claim.plain) return r.claim.plain.why;
  if (!r.verdict.band) return 'The rules couldn’t reach an answer from what was written down.';
  if (r.claim.aggregated) return 'This claim is made of smaller ones. It can only be as strong as the weakest part it depends on.';
  return 'Nobody has put the reason into plain words yet. Tap the stones to see each clue.';
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

const view = (id: string, css: string, ...children: Html[]) => el('section', { class: `view ${css}`, id }, ...children);
const p = (text: string, css?: string) => el('p', { class: css }, escapeText(text));
/** Focused when a view opens, so a screen reader starts at the top of it. */
const h1 = (text: string, css?: string) => el('h1', { class: css, tabindex: '-1' }, escapeText(text));
const backTo = (id: string, label: string, name: 'back' | 'close' = 'back') => pageLink(`#${id}`, icon(name), { class: 'back', title: label });

function story(id: string, side: Side, pile: Clue[]): Html {
  const notes = [side.word, ...(pile.every((c) => c.stakeOnly) ? ['Has a stake in the answer, so it can’t count alone'] : pile.every((c) => c.state === 'sunk') ? ['Too shaky to back it up'] : []), ...(pile.length > 1 ? ['Same root, so they count once'] : [])];
  const tell = (c: Clue) =>
    el('div', { class: 'clue' }, el('h3', {}, escapeText(c.name)), el('p', {}, escapeText(`${c.says} `), link(c.origin.url, 'See it')));
  const rest = pile.slice(3);
  return el(
    'div',
    { class: 'story', id },
    el('div', { class: 'top' }, p(`${notes.join('. ')}.`, 'note'), closeButton(icon('close'))),
    ...pile.slice(0, 3).map(tell),
    rest.length ? el('details', {}, el('summary', {}, escapeText(`Show ${rest.length} more`)), ...rest.map(tell)) : empty,
  );
}

/** Said on the answer itself, so nobody takes an answer hanging on one source for a sturdier one. */
function leansOn(r: ClaimResult, data: DataResult): Html {
  const findings = findingsFor(r, data);
  const lean = findings.find((f) => f.check === 'take-one-away' && f.outcome === 'flag');
  if (!lean) return empty;
  const names = lean.sources.map((s) => nameOf(s.originId, data));
  const unread = findings.some((f) => f.check === 'not-opened' && f.outcome === 'flag');
  return p(names.length === 1 ? `It leans on one source: ${names[0]}${unread ? ', which we’ve only read in part' : ''}.` : `Losing any one of these would change it: ${names.join(', ')}.`, 'lean');
}

const nameOf = (id: string, data: DataResult) => {
  const origin = data.files.origins.get(id)!;
  return origin.plain?.name ?? describeSource(origin);
};

function claimView(r: ClaimResult, data: DataResult): Html {
  const id = r.claim.id;
  const stories: Html[] = [];
  let water: Html;
  if (r.claim.aggregated) {
    water = el(
      'div',
      { class: 'parts' },
      ...r.claim.needs.map((need) => {
        const child = data.results.get(need.id)!;
        return pageLink(
          `#${need.id}`,
          join([
            el('span', { class: 'part-stone' }, svg('svg', { viewBox: '0 0 160 84', class: 'pile' }, ripple(80, 64, 76, 17), stone(80, 40, 148, 64, null)), el('strong', {}, escapeText(answerOf(child)))),
            el('span', {}, escapeText(child.claim.restatement)),
            need.role === 'supplementary' ? el('span', { class: 'side' }, escapeText('A side question. The answer doesn’t rest on it.')) : empty,
          ]),
          { class: 'part' },
        );
      }),
    );
  } else {
    water = el(
      'div',
      { class: 'cols' },
      ...SIDES.map((side) => {
        const all = piles(cluesOn(r, side, data));
        const buttons = all.map((pile, i) => {
          const storyId = `${id}-${side.key}-${i + 1}`;
          stories.push(story(storyId, side, pile));
          return tapButton('stone', storyId, drawPile(pile), el('span', {}, escapeText(pileName(pile))));
        });
        const shown = buttons.length > 4 ? 3 : 4;
        const rest = buttons.slice(shown);
        return el(
          'div',
          { class: 'col' },
          el('h2', {}, escapeText(side.word)),
          buttons.length ? join(buttons.slice(0, shown)) : el('p', { class: 'nothing' }, svg('svg', { viewBox: '0 0 124 40', class: 'pile' }, ripple(62, 22, 44, 10)), escapeText('None found')),
          rest.length ? el('details', {}, el('summary', {}, escapeText(`${rest.length} more`)), ...rest) : empty,
        );
      }),
    );
  }
  return view(
    id,
    'claim',
    el(
      'div',
      { class: 'sky' },
      el('div', { class: 'in' }, el('div', { class: 'asked' }, backTo('home', 'Back to the start'), el('div', {}, r.claim.plain?.said ? p(`People say “${r.claim.plain.said.replace(/\.$/, '')}”. We checked:`, 'said') : empty, h1(r.claim.restatement))), p(answerOf(r), 'answer'), p(r.verdict.band ? GLOSS[r.verdict.band]! : 'We couldn’t reach one.', 'gloss'), p(howChecked(r), 'checked')),
    ),
    SHORE,
    el(
      'div',
      { class: 'in lake' },
      water,
      el('div', { class: 'why' }, p(reasonOf(r)), leansOn(r, data), p(r.claim.aggregated ? 'Tap a stone to open that part.' : 'Tap a stone to see its story.', 'hint')),
      ...stories,
      r.claim.needs.length ? pageLink(`#${id}-pyramid`, escapeText('See the whole pyramid'), { class: 'pyramid-link' }) : empty,
      ...r.neededBy.map((whole) => pageLink(`#${whole}-pyramid`, escapeText(r.neededBy.length > 1 ? `See where this fits: ${data.results.get(whole)!.claim.restatement}` : 'See where this fits'), { class: 'pyramid-link' })),
      pageLink(`#${id}-deeper`, join([escapeText('Go deeper'), icon('next')]), { class: 'dive' }),
    ),
  );
}

/**
 * A claim standing on the smaller claims it needs, standing on their clues. Only for a claim that has
 * smaller claims: any other is one stone on its own clues, which its answer page already shows.
 * Every answer here is the engine's, read off each claim's own result.
 */
function pyramidView(r: ClaimResult, data: DataResult): Html {
  const { claim } = r;
  const id = `${claim.id}-pyramid`;
  const stories: Html[] = [];
  const answerStone = (word: string) => el('span', { class: 'part-stone' }, svg('svg', { viewBox: '0 0 160 84', class: 'pile' }, stone(80, 42, 148, 64, null)), el('strong', {}, escapeText(word)));

  const base = (of: ClaimResult, css = 'clues') =>
    el(
      'div',
      { class: css },
      css === 'clues' ? empty : p('The same clues answer both.', 'both-note'),
      ...SIDES.flatMap((side) => {
        const found = piles(cluesOn(of, side, data));
        if (!found.length) return [];
        const group = [
          p(side.word, 'side'),
          ...found.map((pile, i) => {
            const storyId = `${id}-${of.claim.id}-${side.key}-${i + 1}`;
            stories.push(story(storyId, side, pile));
            return tapButton('stone', storyId, drawPile(pile), el('span', {}, escapeText(pileName(pile))));
          }),
        ];
        return css === 'clues' ? group : [el('div', { class: 'group' }, ...group)];
      }),
      of !== r && of.claim.needs.length ? pageLink(`#${of.claim.id}-pyramid`, escapeText('It has a pyramid too')) : empty,
    );

  // A cause and its pattern can stand on exactly the same clues. Drawing them twice would look like twice the evidence.
  const marks = (of: ClaimResult) => SIDES.map((s) => `${s.key}: ${piles(cluesOn(of, s, data)).map((x) => x.map((c) => c.origin.id + c.state).sort().join('+')).sort().join(' ')}`).join('|');
  const shared = claim.evaluated && claim.needs.length === 1 && marks(r) === marks(data.results.get(claim.needs[0]!.id)!);

  const columns = claim.needs.map((need) => {
    const child = data.results.get(need.id)!;
    return {
      top: pageLink(
        `#${need.id}`,
        join([
          answerStone(answerOf(child)),
          el('span', {}, escapeText(child.claim.restatement)),
          need.role === 'supplementary' ? el('span', { class: 'side' }, escapeText('A side question. The answer doesn’t rest on it.')) : empty,
        ]),
        { class: need.role === 'supplementary' ? 'block aside' : 'block' },
      ),
      under: shared ? empty : base(child),
    };
  });
  // A cause claim also has clues of its own, about whether the one thing makes the other happen.
  if (claim.evaluated) {
    columns.push({
      top: el('div', { class: 'block own-clues' }, el('span', { class: 'part-stone' }, svg('svg', { viewBox: '0 0 160 84', class: 'pile' }, pebble(80, 42, 148, 64, { fill: 'none', stroke: '#c9d8d6', 'stroke-width': 2, 'stroke-dasharray': '5 6' })), el('strong', {}, escapeText('Is it the cause?'))), el('span', {}, escapeText('Clues about whether one thing really makes the other happen.'))),
      under: shared ? empty : base(r),
    });
  }
  const rule = claim.aggregated
    ? 'The top can’t be stronger than the weakest claim it rests on.'
    : 'If the pattern isn’t real, the cause can’t be either.';

  return view(
    id,
    'deeper pyramid',
    el('div', { class: 'bar' }, el('div', { class: 'in asked' }, backTo(claim.id, 'Back to the answer'), h1('What this answer stands on'))),
    el(
      'div',
      { class: 'depth depth-1' },
      el(
        'div',
        { class: 'in' },
        el(
          'div',
          { class: `tiers wide-${columns.length > 2 ? 'three' : 'two'}` },
          el('div', { class: 'tier peak' }, pageLink(`#${claim.id}`, join([answerStone(answerOf(r)), el('span', {}, escapeText(claim.restatement))]), { class: 'block' })),
          el('div', { class: 'tier mid' }, ...columns.map((c) => c.top)),
          el('div', { class: shared ? 'tier foot joined' : 'tier foot' }, ...(shared ? [base(r, 'clues both')] : columns.map((c) => c.under))),
        ),
        ...stories,
        el('div', { class: 'why' }, p(rule), p('Tap a claim to open it. Tap a clue to see its story.', 'hint')),
      ),
    ),
  );
}

/** A stone above the line and its broken reflection: the same thing, seen wrong. */
const REFLECTION = svg(
  'svg',
  { viewBox: '0 0 342 150', class: 'wide' },
  stone(171, 46, 150, 60, null),
  svg('path', { d: 'M20 84Q60 78 100 84T180 84T260 84T322 84', fill: 'none', stroke: '#ffd9a0', 'stroke-opacity': 0.6, 'stroke-width': 2 }),
  svg('path', { d: 'M104 98Q140 90 171 98T240 98L232 108Q200 102 171 109T110 107Z', fill: '#e6ddcd', opacity: 0.5 }),
  svg('path', { d: 'M118 116Q146 110 176 117T226 115L214 126Q190 120 168 127T128 124Z', fill: '#e6ddcd', opacity: 0.35 }),
  svg('path', { d: 'M142 134Q160 130 178 135T206 133L196 141Q176 138 150 141Z', fill: '#e6ddcd', opacity: 0.22 }),
);

function deeperView(r: ClaimResult, data: DataResult, options: SiteOptions): Html {
  const { claim } = r;
  const clues = allClues(r, data);
  const depths: Html[] = [];

  if (claim.framing.length) {
    depths.push(
      join([
        el('h2', {}, escapeText('What does the short version leave out?')),
        ...claim.framing.map((f) =>
          el(
            'div',
            { class: 'gap framed' },
            svg('svg', { viewBox: '0 0 104 60', width: 104, height: 60 }, pebble(52, 30, 92, 46, { fill: 'none', stroke: '#ffd9a0', 'stroke-width': 2, 'stroke-dasharray': '5 6' }), stone(52, 30, 72, 32, null)),
            el('div', {}, el('h3', {}, escapeText(f.ask)), p(f.said, 'was'), p(f.checked)),
          ),
        ),
        p('“X causes Y” always skips these. So we fill them in before we check it.', 'aside'),
      ]),
    );
  }

  if (clues.length) {
    const rows = LEVELS.map((level) => {
      const here = clues.filter((c) => (c.state === 'unopened' ? level.grades.length === 0 : (level.grades as readonly string[]).includes(c.origin.startingGrade)));
      if (!here.length && level.grades[0] === 'assertion') return empty;
      return el(
        'div',
        { class: here.length ? 'level' : 'level bare' },
        el('div', {}, el('h3', {}, escapeText(level.name)), here.length ? p(here.map((c) => c.name).join('. ')) : empty),
        el('div', { class: 'row' }, ...here.slice(0, 6).map((c) => svg('svg', { viewBox: '0 0 72 42', width: 72, height: 42 }, stone(36, 21, 66, 34, c.picture, c.state === 'unopened' ? 'unopened' : 'floats')))),
      );
    });
    const stake = clues.some((c) => c.hasStake) ? ' Some come from a group with a stake in the answer, so they get checked harder.' : '';
    depths.push(join([el('h2', {}, escapeText('What kind of clues are they?')), ...rows, p(`Strongest kind at the top, before any problems are counted.${stake}`, 'aside')]));
  }

  const elses = claim.plain?.elses.length ? claim.plain.elses : (claim.evaluated?.rivals ?? []).filter((v) => v.plausibility !== null).map((v) => v.statement);
  if (elses.length) depths.push(join([el('h2', {}, escapeText('What else could explain it?')), REFLECTION, ...elses.map((t) => p(t))]));

  if (claim.plain?.changes.length) {
    depths.push(
      join([
        el('h2', {}, escapeText('What could change this?')),
        ...claim.plain.changes.map((t) =>
          el('div', { class: 'gap' }, svg('svg', { viewBox: '0 0 104 60', width: 104, height: 60 }, pebble(52, 30, 92, 46, { fill: 'none', stroke: '#ffd9a0', 'stroke-width': 2, 'stroke-dasharray': '5 6' })), p(t)),
        ),
        p('These are the stones we’d still like to find.', 'aside'),
      ]),
    );
  }

  const findings = findingsFor(r, data);
  if (findings.some((f) => f.outcome !== 'not_needed')) {
    depths.push(join([el('h2', {}, escapeText('How sturdy is it?')), ...findings.filter((f) => f.outcome !== 'not_needed').map((f) => checkRow(f, r, data))]));
  }

  const near = claim.point ? data.results.get(claim.point)! : null;
  const slab = (c: ClaimResult) => pageLink(`#${c.claim.id}`, join([escapeText(c.claim.restatement), el('strong', {}, escapeText(answerOf(c)))]), { class: 'slab' });
  const wholes = r.neededBy.map((w) => data.results.get(w)!);
  // A cause rests on the pattern being real, which is a claim of its own.
  const base = claim.needs.filter((need) => need.role === 'prerequisite').map((need) => data.results.get(need.id)!);
  depths.push(
    join([
      base.length ? join([el('h2', {}, escapeText('First, is the pattern real?')), ...base.map(slab)]) : empty,
      near ? join([el('h2', {}, escapeText('A closer claim')), slab(near)]) : empty,
      wholes.length ? join([el('h2', {}, escapeText('Part of a bigger claim')), ...wholes.map(slab)]) : empty,
      near || wholes.length || base.length ? empty : el('h2', {}, escapeText('That’s everything')),
      el(
        'div',
        { class: 'ends' },
        pageLink(`#${claim.id}-steps`, escapeText('See every step')),
        pageLink(`claims/${claim.id}.html`, escapeText('Read the full record')),
        link(`https://github.com/${options.repository}/blob/${options.branch}/data/claims/${claim.id}.md`, 'Suggest a fix'),
        pageLink('#home', escapeText('Pick another claim')),
      ),
    ]),
  );

  return view(
    `${claim.id}-deeper`,
    'deeper',
    el('div', { class: 'bar' }, el('div', { class: 'in asked' }, backTo(claim.id, 'Back to the answer'), h1(claim.restatement))),
    ...depths.map((d, i) => el('div', { class: `depth depth-${Math.max(1, i + 1 + (4 - depths.length))}` }, el('div', { class: 'in' }, d))),
  );
}

function checkRow(f: Finding, r: ClaimResult, data: DataResult): Html {
  const flagged = f.outcome === 'flag';
  const found = f.sources.map((s) =>
    f.check === 'take-one-away'
      ? `Without “${nameOf(s.originId, data)}”, ${answerOf(r)} becomes ${s.bandWithout ? lookup(s.bandWithout).plain : 'no answer'}.`
      : `${nameOf(s.originId, data)}: ${s.found}`,
  );
  return el(
    'div',
    { class: 'gap framed' },
    svg('svg', { viewBox: '0 0 104 60', width: 104, height: 60 }, flagged ? pebble(52, 30, 92, 46, { fill: 'none', stroke: '#ffd9a0', 'stroke-width': 2, 'stroke-dasharray': '5 6' }) : ripple(52, 40, 46, 11), stone(52, 30, flagged ? 60 : 84, flagged ? 28 : 40, null)),
    el('div', {}, el('h3', {}, escapeText(CHECKS[f.check].name)), p(CHECKS[f.check].say, 'was'), ...(flagged ? found.map((t) => p(t)) : [p('It passed.')])),
  );
}

const HOW: Record<Worked['how'], string> = { rule: 'Rule', logged: 'AI, logged', 'by hand': 'By hand', 'not needed': 'Not needed', 'not done': 'Not done' };

/** What actually happened for one claim, step by step. */
function stepsView(r: ClaimResult, data: DataResult, options: SiteOptions): Html {
  const worked = workingOf(r, data);
  const log = data.logs.has(r.claim.id);
  const intro = log
    ? 'A computer ran these steps and logged each one as it happened.'
    : 'We worked this one through by hand, so the steps that took judgement weren’t logged. The rules ran by computer.';
  return view(
    `${r.claim.id}-steps`,
    'deeper',
    el('div', { class: 'bar' }, el('div', { class: 'in asked' }, backTo(`${r.claim.id}-deeper`, 'Back'), h1(r.claim.restatement))),
    el(
      'div',
      { class: 'depth depth-1' },
      el(
        'div',
        { class: 'in' },
        el('h2', {}, escapeText('Every step we took')),
        p(intro),
        log ? el('p', {}, link(`https://github.com/${options.repository}/blob/${options.branch}/data/${LOG_FOLDER}/${r.claim.id}.jsonl`, 'Open the log')) : empty,
        ...worked.map((w) => stepRow(w.step.name, HOW[w.how], w.how === 'rule' ? 'rule' : w.how === 'not done' || w.how === 'not needed' ? 'off' : 'ai', insideStep(r, w, data))),
        el('div', { class: 'ends' }, pageLink('#process', escapeText('What each step is for')), pageLink(`#${r.claim.id}`, escapeText('Back to the answer'))),
      ),
    ),
  );
}

/**
 * What a step found. Under "Look for sources" each source gets a full card; under the three steps
 * after it, just the part that step settled. Where the sources are listed, the summary line that
 * would only name them again is dropped.
 */
function insideStep(r: ClaimResult, w: Worked, data: DataResult): Html[] {
  if (!w.sources) return w.found.map((t) => p(t));
  const clues = allClues({ ...r, claim: { ...r.claim, needs: [] } }, data);
  const cards = w.sources.map((id) => {
    const clue = clues.find((c) => c.origin.id === id)!;
    const rated = rateSource(r, id, data);
    const see = el('p', {}, link(clue.origin.url, clue.origin.opened === 'no' ? 'Try the source' : clue.origin.readFrom === 'account' ? 'Open what we read' : 'Open the source'));
    const name = el('h3', {}, escapeText(clue.name));
    if (w.step.id === 'source-gate') return el('div', { class: 'src' }, name, rating('Where from', rated.provenance), p(trailOf(clue.origin)), see);
    if (w.step.id === 'retrieve') return el('div', { class: 'src' }, name, p(`${{ full: 'Read in full', part: 'Read in part', no: 'Couldn’t be opened' }[clue.origin.opened]}, on ${plainDate(clue.origin.retrieved)}.`), see);
    if (w.step.id === 'track-record') return el('div', { class: 'src' }, name, rating('Who said it', rated.trust), ...rated.trust.why.map(reason));
    if (w.step.id === 'grade') return el('div', { class: 'src' }, name, rating('How strong', rated.warrant), ...rated.warrant.why.map(reason));
    // An unopened source has nothing of its own to tell: whatever the record says came from elsewhere.
    const more = clue.origin.opened === 'no' ? '' : whatItIs(clue.origin);
    return el(
      'div',
      { class: 'src' },
      name,
      p(clue.says),
      see,
      rating('Where from', rated.provenance),
      rating('How strong', rated.warrant),
      rating('Who said it', rated.trust),
      el(
        'details',
        {},
        el('summary', {}, escapeText('Why these ratings')),
        ...(more ? [el('h4', {}, escapeText('The source in more detail')), p(capital(more))] : []),
        el('h4', {}, escapeText('Where from: how close to the original?')),
        ...rated.provenance.why.map(reason),
        el('h4', {}, escapeText('How strong is this kind of clue?')),
        ...rated.warrant.why.map(reason),
        el('h4', {}, escapeText('Who said it: have they told the truth before?')),
        ...rated.trust.why.map(reason),
      ),
    );
  });
  const lead = w.step.id === 'grade' ? [] : [p(w.found[0]!)];
  const note = w.step.id === 'search' ? [p('Each source is rated out of 3, three ways. The ratings describe the source. They don’t decide the answer.')] : [];
  return [...lead, ...note, ...cards];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** From the record's own YYYY-MM-DD, so no clock or time zone is read. */
const plainDate = (d: string) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const reason = (w: Rating['why'][number]) => el('p', { class: 'reason' }, escapeText(`${w.ok ? '✓' : '✗'} ${w.text}${w.url ? ' ' : ''}`), w.url ? link(w.url, 'See the proof') : empty);

/** Three small stones, filled up to the score. The words beside them say the same thing. */
function rating(name: string, r: Rating): Html {
  return el(
    'div',
    { class: 'rating' },
    el('strong', {}, escapeText(name)),
    svg('svg', { viewBox: '0 0 66 18', width: 66, height: 18 }, ...[0, 1, 2].map((i) => svg('ellipse', { cx: 11 + i * 22, cy: 9, rx: 8.5, ry: 6, fill: i < (r.score ?? 0) ? '#ffd9a0' : 'none', ...(r.score === null ? { 'stroke-dasharray': '3 3' } : {}), stroke: i < (r.score ?? 0) ? '#ffd9a0' : '#6d8a8e', 'stroke-width': 1.5 }))),
    el('span', {}, escapeText(r.score === null ? r.word : `${r.score} of 3. ${r.word}`)),
  );
}

/** One bold-labelled paragraph from a source's record, as plain text. */
const authored = (o: OriginFile, label: RegExp) => (o.body.split(/\n\s*\n|\n(?=\*\*)/).find((t) => label.test(t.trim())) ?? '').trim().replace(label, '').replace(/\s+/g, ' ').replace(/[*`]/g, '').trim();
const whatItIs = (o: OriginFile) => authored(o, /^\*\*What it is:\*\*/);
/** The record's own trail from what was read back to where it began. */
const trailOf = (o: OriginFile) => {
  const t = authored(o, /^\*\*Chain\*\*[^:\n]*:/).replace(/\s*->\s*/g, ' → ');
  return t && t !== 'unknown.' ? capital(t) : 'We don’t know where it began.';
};

function stepRow(name: string, tag: string, css: 'rule' | 'ai' | 'off', inside: Html[]): Html {
  const head = join([el('span', {}, escapeText(name)), el('small', { class: `tag ${css}` }, escapeText(tag))]);
  return inside.length ? el('details', { class: 'step' }, el('summary', {}, head), ...inside) : el('div', { class: 'step plain' }, head);
}

const APPROACH: { pillar: Pillar; picture: 'root' | 'weigh' | 'shield'; say: string[]; example: string }[] = [
  {
    pillar: 'provenance',
    picture: 'root',
    say: ['We follow a claim back to where it first appeared. Ten articles copying one report are one source, not ten.', 'If nobody can open the original, it counts for nothing.'],
    example: '“80 people own 80% of the wealth” began as something else: 80 people owning as much as the poorest half.',
  },
  {
    pillar: 'warrant',
    picture: 'weigh',
    say: ['Something anyone can redo is strongest. Then a photo or a record. Then someone’s account. A bare say-so counts for nothing, however often it’s repeated.', 'And a clue has to tell the claim apart from other explanations.'],
    example: 'A mirror on the Moon shows that something landed. It can’t show that people did, because robots left mirrors too.',
  },
  {
    pillar: 'trust',
    picture: 'shield',
    say: ['Has this source told the truth before? A source that keeps being right earns trust. Each proven lie takes trust away. After one, its word counts for nothing. After two, its records don’t count either.', 'A good name never turns a say-so into proof. And a liar’s photo still counts if anyone can check it.', 'Then we ask who gains if we believe it, whether the sources share a root, and whether anyone tried to break it. Both sides get the same questions.'],
    example: 'Oxfam said 62 people owned as much as the poorest half. A year later it said better data made that nine. Being wrong costs trust. Owning up keeps most of it.',
  },
];

/** Ten claims about one thing. Three are false, and they sit at the core. */
function tenStones(whole: boolean): Html {
  const FALSE = [1, 2, 4];
  const spots = [1, 2, 3, 4].flatMap((count, row) => Array.from({ length: count }, (_, i) => [195 + (i - (count - 1) / 2) * 92, 34 + row * 58] as const));
  return svg(
    'svg',
    { viewBox: '0 0 390 242', class: 'wide' },
    ...spots.map(([x, y], i) => {
      const isFalse = FALSE.includes(i);
      if (whole) return stone(x, y, 84, 46, isFalse ? 'close' : null, isFalse ? 'sunk' : 'floats');
      return isFalse ? stone(x, y, 84, 46, null) : pebble(x, y, 84, 46, { fill: 'none', stroke: '#6d8a8e', 'stroke-width': 1.5, 'stroke-dasharray': '3 6' });
    }),
  );
}

/** The owner's own case for why this exists, in his voice. Prose, so it is written here and not drawn from any record. */
function whyView(data: DataResult): Html {
  const moon = 'humans-landed-on-the-moon-in-1969-ba911e9f';
  const depth = (i: number, title: string, ...rest: Html[]) => el('div', { class: `depth depth-${i}` }, el('div', { class: 'in' }, el('h2', {}, escapeText(title)), ...rest));
  return view(
    'why',
    'deeper essay',
    el(
      'div',
      { class: 'sky' },
      el('div', { class: 'in' }, el('div', { class: 'asked' }, backTo('home', 'Back to the start'), p('Why this matters')), h1('You were only shown three stones', 'answer three')),
    ),
    SHORE,
    el(
      'div',
      { class: 'depth depth-1' },
      el(
        'div',
        { class: 'in' },
        p('We’ve split ourselves into camps. Left and right. Up and down. This country and that one. In every camp, we’re the good ones and they’re the bad ones.'),
        p('Then you sit down with one of them. You walk through what they believe, and why. Most of the time you find a person who wants good things for the people around them.'),
        p('Researchers in the US measured this in 2019. Republicans guessed that 52% of Democrats think most police are bad people. The real number was 15%. Democrats guessed that 49% of Republicans deny racism exists. The real number was 21%.'),
        el('p', {}, escapeText('Both sides were angry at people who mostly weren’t there. '), link('https://amp.cnn.com/cnn/2019/11/14/opinions/perception-gap-republican-democrat-yudkin', 'See the numbers')),
      ),
    ),
    depth(
      2,
      'Same ideals, different facts',
      p('We don’t all live in the same reality. I grew up in Melbourne. Someone who grew up in the middle of Russia was told different things, by people they had every reason to trust. So was someone born 200 years ago.'),
      p('Different values are fine. We should argue about those. The trouble starts when we can’t agree on the facts.'),
      p('Two people can share the same ideals, be given different facts, and do opposite things. Both will be sure they’re doing right.'),
      p('That’s how good people end up doing harm. Plenty of bigotry comes from people who think they’re protecting someone. That doesn’t excuse it, and the harm is just as real. But it tells us where to start.'),
      p('History is full of it. Wars, persecutions, massacres. Greed and power drove them too. But again and again, ordinary people went along because they’d been told something false about other people. It’s still happening.'),
    ),
    depth(
      3,
      'Ten stones',
      p('Picture everything there is to know about something as a pyramid of ten stones. Each stone is a claim. Seven are true. Three are false, and they sit right at the core.'),
      p('Now say those three are the only ones you were ever shown.'),
      tenStones(false),
      p('What you were shown', 'caption'),
      p('The people who taught you said the others were evil. Maybe they punished you for asking. So you believed your three stones, and you acted on them. I would have too.'),
      tenStones(true),
      p('What was there all along. The crossed stones are false.', 'caption'),
      p('You weren’t stupid. You weren’t bad. You were shown three stones.'),
    ),
    depth(
      4,
      'Democracy needs all ten',
      el('p', {}, escapeText('In 1947 Winston Churchill told the British parliament that democracy is “the worst form of Government except for all those other forms” that have been tried. He was repeating a saying. Nobody knows who said it first. '), link('https://www.winstonchurchill.org/resources/quotes/the-worst-form-of-government', 'See the quote')),
      p('It’s the best we’ve got because we all get a say, and we can change our minds. But it leans on one thing. We have to know enough to choose what’s good for us.'),
      p('Right now, too many of us are choosing with three stones. And some of the people who decide what we see do better when it stays that way. Politicians can win votes with fear. Media can sell outrage. Tech companies can sell our attention.'),
      el('p', {}, escapeText('It doesn’t take a secret plan. When researchers tested Twitter’s feed in 2023, it pushed angry posts attacking the other side. People said those posts made them feel worse about the other side. They didn’t even prefer them. '), link('https://pmc.ncbi.nlm.nih.gov/articles/PMC11894805/', 'See the study')),
      p('A few gain and the rest of us pay for it. As AI gets more powerful, that gets easier to do.'),
      p('There’s an old line in the Bible: “the truth shall make you free.” It was about faith. It works for votes too. The more of us who can see what’s true, the better we choose, and the harder it is for anyone to choose for us.'),
      p('Democracy can be amazing. It just needs us to see the whole pyramid.'),
    ),
    depth(
      2,
      'See the whole pyramid',
      p('That’s why I built Truthseeker. It takes a claim, breaks it into the smaller claims it stands on, and asks three questions of all the evidence, on every side:'),
      el('ul', { class: 'asks' }, ...(['provenance', 'warrant', 'trust'] as const).map((k) => el('li', {}, escapeText(PILLARS[k].question)))),
      p('Then fixed rules work out the answer. The same evidence gets the same answer every time, no matter who’s asking.'),
      p('You see what holds up the thing you believe. You also see what you’d have to ignore to keep believing it.'),
      p('AI can make a lie look as good as the truth. It can also help us check far more than any one person could. This is my attempt at the second one.'),
    ),
    depth(
      3,
      'What it can’t do',
      p('The rules don’t take sides. The people and the AI feeding them still can. Someone picks the sources. Someone judges them. So every step is out in the open. If we got one wrong, show us and we’ll fix it.'),
      p('And it only works on facts. It can’t tell you what to value.'),
    ),
    depth(
      4,
      'If one of your stones is false',
      p('Some claims turn out to be false, with a mountain of evidence against them. One of them might be yours. That’s a rotten feeling, but it isn’t a failing. Someone handed you that stone. Someone probably handed it to them.'),
      p('So share the rest of the pyramid. Ask them where they heard it. Then ask that person. Keep going until you find where it started.'),
      p('We’ll never agree on everything. We don’t need to. We need to be looking at the same pyramid.'),
      p('Josh Centner', 'signed'),
      data.results.get(moon)?.claim.needs.length ? pageLink(`#${moon}-pyramid`, escapeText('See a real pyramid'), { class: 'pyramid-link' }) : pageLink('#home', escapeText('Pick a claim'), { class: 'pyramid-link' }),
    ),
  );
}

function approachView(): Html {
  return view(
    'approach',
    'claim',
    el(
      'div',
      { class: 'sky' },
      el('div', { class: 'in' }, el('div', { class: 'asked' }, backTo('home', 'Back to the start'), p('Our approach')), h1('Three questions, every time', 'answer three'), p('The answer is only as good as what’s under it.', 'gloss')),
    ),
    SHORE,
    el(
      'div',
      { class: 'in lake' },
      el(
        'div',
        { class: 'cols' },
        ...APPROACH.map((a) => el('div', { class: 'col' }, tapButton('stone', `approach-${a.pillar}`, svg('svg', { viewBox: '0 0 124 78', class: 'pile' }, ripple(62, 58, 58, 14), stone(62, 38, 112, 56, a.picture)), el('span', {}, escapeText(PILLARS[a.pillar].name))))),
      ),
      el('div', { class: 'why' }, ...APPROACH.map((a) => p(PILLARS[a.pillar].question)), p('Tap a stone to see how we answer it.', 'hint')),
      ...APPROACH.map((a) =>
        el(
          'div',
          { class: 'story', id: `approach-${a.pillar}` },
          el('div', { class: 'top' }, p(PILLARS[a.pillar].name, 'note'), closeButton(icon('close'))),
          el('div', { class: 'clue' }, el('h3', {}, escapeText(PILLARS[a.pillar].question)), ...a.say.map((t) => p(t)), p(a.example, 'was')),
        ),
      ),
      pageLink('#process', join([escapeText('See every step'), icon('next')]), { class: 'dive' }),
    ),
  );
}

/** Drawn from the list the pipeline itself runs from (src-process/steps.ts), so it cannot say one thing and do another. */
function processView(data: DataResult, options: SiteOptions): Html {
  const built = PROCESS.filter((s) => s.built);
  const byRule = built.filter((s) => s.worker === 'rule').length;
  const code = (file: string) => link(`https://github.com/${options.repository}/blob/${options.branch}/${file}`, 'See the code');
  const fact = (label: string, value: string) => el('p', {}, el('strong', {}, escapeText(`${label} `)), escapeText(value));
  const pillars = Object.entries(PILLARS) as [Pillar, (typeof PILLARS)[Pillar]][];
  const logged = data.logs.size;
  const depths = [
    join([
      el('h2', {}, escapeText('Rules run the show')),
      p(`${byRule} of the ${built.length} steps are fixed rules. The other ${built.length - byRule} need reading and judgement, so an AI does them.`),
      p('A rule always decides which step runs next. An AI never picks the answer.'),
      el('div', { class: 'ends' }, pageLink('#how', escapeText('Watch one claim go through'))),
    ]),
    ...pillars.map(([key, pillar]) =>
      join([
        el('h2', {}, escapeText(pillar.name)),
        p(pillar.question),
        ...PROCESS.filter((s) => s.pillar === key).map((s) =>
          stepRow(s.name, s.built ? (s.worker === 'rule' ? 'Rule' : 'AI') : 'Not built yet', s.built ? s.worker : 'off', [p(s.say), fact('Goes in:', s.takes), fact('Comes out:', s.gives), fact('Runs:', s.when), fact('Weak spot:', s.limit), el('p', {}, code(s.code))]),
        ),
      ]),
    ),
    join([
      el('h2', {}, escapeText('Checks on the answer')),
      p('Rules work out which checks an answer needs. If one finds a weak spot, an AI goes back for more, once.'),
      ...Object.values(CHECKS).map((c) => stepRow(c.name, 'Rule', 'rule', [p(c.say), fact('If it finds something:', c.next)])),
      stepRow('Explain every change', 'Rule', 'rule', [p('An answer on this site can’t change unless the reason is written down.'), el('p', {}, link(`https://github.com/${options.repository}/blob/${options.branch}/data/band-changes.md`, 'See the changes'))]),
      stepRow('Test every rule both ways', 'Rule', 'rule', [p('Each rule below is tested on evidence for a claim and on evidence against it, every time the code changes.'), el('p', {}, code('tests/suite/protocol-rules.test.ts'))]),
    ]),
    join([
      el('h2', {}, escapeText('The rules')),
      p('They pick the answer. They’re the same for both sides, except where it says so.'),
      ...RULES.map((rule) => ('uneven' in rule ? stepRow(rule.say, 'Differs', 'off', [p(rule.uneven)]) : stepRow(rule.say, 'Same both ways', 'rule', []))),
      el('p', {}, link(`https://github.com/${options.repository}/blob/${options.branch}/AGENT-PROTOCOL-v3.md`, 'Read the whole method')),
    ]),
    join([
      el('h2', {}, escapeText('Everything gets written down')),
      p('Each step an automatic check takes is logged as it happens: what ran, why, what went in, what came out, how long it took. Each entry locks the one before, so a changed log shows.'),
      p('We read the logs to find steps that are slow, waste effort or don’t help, and fix those.'),
      p(logged ? `${logged} of the ${data.results.size} claims here have a full log.` : 'The claims here so far were worked by hand, before logging was built. Their rules ran by computer. Their judgement calls have no log.', 'aside'),
      el('div', { class: 'ends' }, pageLink('#approach', escapeText('Our approach')), pageLink('#home', escapeText('Pick a claim'))),
    ]),
  ];
  return view(
    'process',
    'deeper',
    el('div', { class: 'bar' }, el('div', { class: 'in asked' }, backTo('approach', 'Back to our approach'), h1('Our process, step by step'))),
    ...depths.map((d, i) => el('div', { class: `depth depth-${Math.min(4, Math.floor((i * 4) / depths.length) + 1)}` }, el('div', { class: 'in' }, d))),
  );
}

const WALK = [
  { name: 'Write it down', say: 'Say exactly what is being checked.' },
  { name: 'Look for clues', say: 'For it and against it.' },
  { name: 'Weigh each one', say: 'Which side is it on? Can others check it?' },
  { name: 'Spot the copycats', say: 'Clues with the same root pile up and count once.' },
  { name: 'Follow the rules', say: 'Fixed rules pick the answer. An AI doesn’t.' },
  { name: 'Show the working', say: 'Anyone can check it and suggest a fix.' },
] as const;

/** How it works is one real claim's picture being built: the one with the biggest pile, since that shows every step. */
function howViews(data: DataResult): Html[] {
  const biggest = (r: ClaimResult) => Math.max(0, ...SIDES.flatMap((s) => piles(cluesOn(r, s, data)).map((q) => q.length)));
  const example = [...data.results.values()].filter((r) => r.claim.evaluated?.matrix.length).sort((a, b) => biggest(b) - biggest(a) || a.claim.id.localeCompare(b.claim.id))[0];
  const stepId = (i: number) => (i === 0 ? 'how' : `how-${i + 1}`);
  const cols = (cell: (side: Side, clues: Clue[]) => Html) =>
    example ? el('div', { class: 'cols' }, ...SIDES.map((s) => el('div', { class: 'col' }, el('h2', {}, escapeText(s.word)), cell(s, cluesOn(example, s, data))))) : empty;
  const piled = cols((_, clues) => join(piles(clues).slice(0, 2).map((q) => el('div', { class: 'stone' }, drawPile(q), el('span', {}, escapeText(pileName(q)))))));
  const loose = example ? SIDES.flatMap((s) => cluesOn(example, s, data)).slice(0, 4) : [];
  const spots = [[80, 50], [306, 44], [138, 134], [270, 128]] as const;
  const pictures = [
    svg('svg', { viewBox: '0 0 390 180', class: 'wide' }, ripple(195, 122, 110, 22), stone(195, 92, 150, 66, 'pen')),
    svg('svg', { viewBox: '0 0 390 180', class: 'wide' }, ...loose.map((c, i) => stone(spots[i]![0], spots[i]![1], 100, 46, c.picture))),
    cols((_, clues) => join(clues.slice(0, 3).map((c) => el('div', { class: 'stone small' }, drawPile([c]))))),
    piled,
    piled,
    piled,
  ];
  return WALK.map((step, i) =>
    view(
      stepId(i),
      'claim how',
      el(
        'div',
        { class: 'sky' },
        el('div', { class: 'in' }, el('div', { class: 'asked' }, backTo('process', 'Close', 'close'), p(example ? example.claim.restatement : 'How it works')), example && i > 3 ? p(answerOf(example), 'answer') : empty),
      ),
      SHORE,
      el(
        'div',
        { class: 'in lake' },
        pictures[i]!,
        el('div', { class: 'why' }, h1(step.name), p(step.say)),
        el(
          'nav',
          { class: 'steps' },
          i ? pageLink(`#${stepId(i - 1)}`, icon('back'), { title: 'Step back' }) : el('span', {}),
          p(`${i + 1} of ${WALK.length}`),
          i < WALK.length - 1
            ? pageLink(`#${stepId(i + 1)}`, icon('next'), { class: 'go', title: 'Next step' })
            : pageLink(example ? `#${example.claim.id}` : '#home', icon('next'), { class: 'go', title: 'See this claim' }),
        ),
      ),
    ),
  );
}

function homeView(data: DataResult, options: SiteOptions): Html {
  const all = [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id));
  // Whole claims first, then the parts they rest on and the points behind them.
  const whole = (r: ClaimResult) => r.neededBy.length === 0 && r.pointOf.length === 0;
  const items = [...all.filter(whole), ...all.filter((r) => !whole(r))].map((r) =>
    el('li', {}, pageLink(`#${r.claim.id}`, join([el('span', {}, escapeText(r.claim.plain?.said ?? r.claim.restatement)), el('strong', {}, escapeText(answerOf(r)))]))),
  );
  const repoUrl = `https://github.com/${options.repository}`;
  const drift = [[92, 34, 112, 50, 'photo'], [300, 50, 100, 44, 'report'], [196, 122, 128, 56, 'sum']] as const;
  return view(
    'home',
    'start',
    el('div', { class: 'sky' }, el('div', { class: 'in' }, h1('Is it true?'), p('See the clues, for and against.', 'gloss'))),
    SHORE,
    el(
      'div',
      { class: 'in lake' },
      svg('svg', { viewBox: '0 0 390 178', class: 'wide' }, ...drift.flatMap(([x, y, w, h, pic]) => [ripple(x, y + h * 0.4, n(w * 0.66), n(w * 0.16)), ripple(x, y + h * 0.4, n(w * 0.9), n(w * 0.22)), stone(x, y, w, h, pic)])),
      el(
        'div',
        { class: 'low' },
        el(
          'div',
          { class: 'off' },
          CLOSED_CLAIM_BOX,
          p('Off on this website. To test your own, run it on your computer.'),
          el('p', { class: 'get' }, link(`${repoUrl}/archive/refs/heads/${options.branch}.zip`, 'Download'), link(repoUrl, 'GitHub')),
        ),
        claimPicker(el('ul', { id: 'claim-list' }, ...items)),
        el('p', { class: 'more' }, pageLink('#why', escapeText('Why this matters'))),
        el('p', { class: 'more' }, pageLink('#approach', escapeText('Our approach')), pageLink('#process', escapeText('Our process')), pageLink('records.html', escapeText('Records'))),
      ),
    ),
  );
}

export function renderHomePage(data: DataResult, options: SiteOptions): string {
  const claims = [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id));
  const views = [
    ...claims.flatMap((r) => [claimView(r, data), ...(r.claim.needs.length ? [pyramidView(r, data)] : []), deeperView(r, data, options), stepsView(r, data, options)]),
    whyView(data),
    approachView(),
    processView(data, options),
    ...howViews(data),
    // Last, because CSS shows it only when no view before it is the address's target.
    homeView(data, options),
  ];
  return htmlDocument('Truthseeker: is it true?', APP_STYLE, join([el('main', {}, ...views), siteScript()]));
}
