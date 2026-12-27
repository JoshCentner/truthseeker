import { el, svg, escapeText, link, pageLink, join, empty, document as htmlDocument, tapButton, closeButton, claimPicker, siteScript, CLOSED_CLAIM_BOX, type Html } from './html.js';
import { APP_STYLE } from './app-style.js';
import { describeSource, type SiteOptions } from './pages.js';
import { lookup } from './vocabulary.js';
import type { ClaimResult, DataResult } from '../evaluate.js';
import { SAVED_RUN_PROVENANCE, type OriginFile, type Picture } from '../files.js';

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

const PICTURES: Record<Picture | 'unopened' | 'pen' | 'back' | 'next' | 'close', string> = {
  photo: 'M5 6H8L9.500 4H14.500L16 6H19Q21 6 21 8V17Q21 19 19 19H5Q3 19 3 17V8Q3 6 5 6ZM8.500 12.500A3.500 3.500 0 1 0 15.500 12.500A3.500 3.500 0 1 0 8.500 12.500',
  sum: 'M4 7H11M7.500 3.500V10.500M14 7H20M4 17H11M14 15H20M14 19H20',
  satellite: 'M9 12L12 9L15 12L12 15ZM8 5L11 8L8 11L5 8ZM16 13L19 16L16 19L13 16ZM9.500 14.500L7 17M5 15A4 4 0 0 0 9 19',
  report: 'M6 3H15L19 7V21H6ZM9 12H16M9 16H16M9 8H12',
  check: 'M4 10.500A6.500 6.500 0 1 0 17 10.500A6.500 6.500 0 1 0 4 10.500M15.500 15.500L21 21',
  laser: 'M3 4L12 16L21 4M16.500 4.500L21 4L21.500 8.500M5 20H19',
  radio: 'M12 12V21M9 21H15M12 9A1.500 1.500 0 1 0 12 12A1.500 1.500 0 1 0 12 9M8 14.500A5.500 5.500 0 0 1 8 6.500M16 6.500A5.500 5.500 0 0 1 16 14.500M5 17.500A9.500 9.500 0 0 1 5 3.500M19 3.500A9.500 9.500 0 0 1 19 17.500',
  unopened: 'M6 3H15L19 7V21H6ZM9.500 10.500L14.500 15.500M14.500 10.500L9.500 15.500',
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
      el('div', { class: 'why' }, p(reasonOf(r)), p(r.claim.aggregated ? 'Tap a stone to open that part.' : 'Tap a stone to see its story.', 'hint')),
      ...stories,
      pageLink(`#${id}-deeper`, join([escapeText('Go deeper'), icon('next')]), { class: 'dive' }),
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

const STEPS = [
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
  return STEPS.map((step, i) =>
    view(
      stepId(i),
      'claim how',
      el(
        'div',
        { class: 'sky' },
        el('div', { class: 'in' }, el('div', { class: 'asked' }, backTo('home', 'Close', 'close'), p(example ? example.claim.restatement : 'How it works')), example && i > 3 ? p(answerOf(example), 'answer') : empty),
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
          p(`${i + 1} of ${STEPS.length}`),
          i < STEPS.length - 1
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
        el('p', { class: 'more' }, pageLink('#how', escapeText('How it works')), pageLink('records.html', escapeText('All the records'))),
      ),
    ),
  );
}

export function renderHomePage(data: DataResult, options: SiteOptions): string {
  const claims = [...data.results.values()].sort((a, b) => a.claim.id.localeCompare(b.claim.id));
  const views = [
    ...claims.flatMap((r) => [claimView(r, data), deeperView(r, data, options)]),
    ...howViews(data),
    // Last, because CSS shows it only when no view before it is the address's target.
    homeView(data, options),
  ];
  return htmlDocument('Truthseeker: is it true?', APP_STYLE, join([el('main', {}, ...views), siteScript()]));
}
