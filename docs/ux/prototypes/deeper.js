// What sits under each answer, for approach F. Drawn from sections 6, 8, 10 and 11 of the records in
// data/claims, and from each origin's starting grade. The short wording is a draft for the owner to validate.
Object.assign(MEANS, {
  Established: 'Strong clues agree, and they held up when tested.',
  Probable: 'Likely true, but not fully tested yet.',
  Refuted: 'It’s false. The clues against it held up when tested.',
});
const LEVELS = [[4, 'Anyone can redo it'], [3, 'A photo or a record'], [2, 'Someone’s account'], [0, 'Couldn’t be opened']];
const LEVEL = { 'Astronaut’s photo': 3, 'Eyesight maths': 4, 'Satellite picture': 3, 'A paper we couldn’t open': 0, 'Oxfam report, 2015': 4, 'Oxfam report, 2016': 4, 'Oxfam report, 2017': 4, 'PolitiFact check, 2016': 4, 'Oxfam Hong Kong, 2026': 2, 'Bank wealth report, 2026': 3 };
const STAKE = 'Oxfam campaigns about wealth, so its reports get checked harder.';
const DEEP = {
  wall: { mix: ['People may have spotted a river, a road or a canal instead.', 'And “space” can mean just above the air, or as far as the Moon.'], change: ['The paper we couldn’t open', 'Astronauts’ own words, first hand', 'A fair test: are long thin lines easier to spot?'] },
  eighty: { mix: ['It looks like a mix-up. Oxfam said 80 people own as much as the poorest half of the world. That half owns under 1%.', 'Somewhere along the way, “the poorest half” became “80%”.'], change: ['A count of the world’s wealth from someone else', 'A fair go at proving the claim right'], near: 'half16', stake: STAKE },
  eight: { mix: ['It looks like an old number. In 2017 Oxfam counted 8 men who owned as much as the poorest half.', 'That was never 80% of everything.'], change: ['The 2026 rich list itself', 'How Oxfam did its 2026 sums'], near: 'half26', stake: STAKE },
  both: { mix: ['The counts of 80 and 8 are real. They come from Oxfam’s yearly reports.', 'But they compare a few people with the poorest half, not with 80% of everything.'], change: ['A new answer on either half'], near: 'half' },
  half16: { mix: ['The poorest half may own more than the estimates say.', 'Then it could take over 100 rich people to match them.'], change: ['A count of the poorest half’s wealth from someone else'], stake: STAKE },
  half26: { mix: ['The poorest half may own more than the estimates say.', 'Then it could take over 100 rich people to match them.'], change: ['Oxfam’s own count for 2026', 'The 2026 rich list, checked against a different count'], stake: STAKE },
  half: { mix: ['Both years lean on one family of estimates.', 'And the 2026 half uses a count that is ten years old.'], change: ['A new answer on either year'] },
};
// Invented, to show answers the real records do not have yet. Never listed in the picker.
const FAKE = 'Made-up sample, to show the layout.';
const k = (side, icon, name, say, group, more) => ({ side, icon, name, say, kind: 3, group, ...more });
const SAMPLES = [
  { id: 'sample-yes', sample: 1, text: 'Larkwater pond froze over on 3 July.', band: 'Established', why: 'Three clues that don’t lean on each other all show ice, and nobody could knock them down.', clues: [
    k('for', 'report', 'Weather log', 'The town’s weather station recorded 6 below zero for two nights.', 'a'), k('for', 'photo', 'Dated photo', 'It shows ducks standing on the ice that morning.', 'b'), k('for', 'maths', 'Ice thickness sum', 'At that cold, 4 cm of ice is what you’d expect.', 'c')] },
  { id: 'sample-no', sample: 1, text: 'Larkwater bridge was built in 1850.', band: 'Refuted', why: 'The building papers and the steel itself both say 1912. The best case for 1850 was tried, and it failed.', clues: [
    k('against', 'report', 'Building papers', 'The council signed off the work in 1912.', 'a'), k('against', 'lens', 'Steel test', 'This type of steel wasn’t made until the 1900s.', 'b'), k('for', 'photo', 'Old postcard', 'It says 1850, but the words were added years later.', 'c', { shaky: true })] },
  { id: 'sample-split', sample: 1, text: 'Larkwater market is busier than last year.', band: 'Contested', why: 'Stalls sold more, but fewer people came through the gate. Both clues are good, and they disagree.', clues: [
    k('against', 'maths', 'Gate counter', 'It counted fewer people than last year.', 'a'), k('for', 'report', 'Stall takings', 'Stalls sold more than last year.', 'b')] },
  { id: 'sample-many', sample: 1, text: 'Swans at Larkwater nest on the north shore.', band: 'Probable', why: 'Most clues point north. But nobody has yet tried hard to prove them wrong.', clues: [
    ...[1, 2, 3, 4, 5, 6].map(n => k('for', 'report', `Bird count, year ${n}`, 'Nests were mapped on the north shore.', 'a', { root: 'one survey' })), k('for', 'photo', 'Drone photos', 'They show nine nests, all to the north.', 'b'), k('for', 'maths', 'Eggshell finds', 'Shells were found mostly to the north.', 'c'), k('for', 'report', 'Ranger’s diary', 'It notes the nests each spring.', 'd'),
    k('against', 'photo', 'Walker’s photo', 'It shows one nest on the south side.', 'e'), ...[1, 2, 3].map(n => k('neither', 'report', `News story ${n}`, 'It mentions swans, but not where they nest.', 'f', { root: 'one story' })), k('neither', 'shut', 'A lost survey', 'Nobody could find a copy.', 'g', { kind: 0 })] },
];
const find = id => byId(id) || SAMPLES.find(c => c.id === id);
