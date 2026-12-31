/** The home page's stylesheet (app.ts). System fonts and drawn shapes only: nothing is fetched. */
export const APP_STYLE = `
:root { --ink: #f3f7f2; --soft: #c9d8d6; --night: #0a2c36; --sun: #ffd9a0; --water: #123f4b; color-scheme: dark; }
* { box-sizing: border-box; min-width: 0; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--water); color: var(--ink); font: 17px/1.5 ui-rounded, "SF Pro Rounded", "Avenir Next", Nunito, system-ui, sans-serif; overflow-x: hidden; }
h1, h2, h3, p, ul { margin: 0; padding: 0; font-weight: 400; } ul { list-style: none; }
h1:focus { outline: 0; }
a { color: inherit; text-underline-offset: 4px; }
button, input { font: inherit; color: inherit; }
[hidden] { display: none !important; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.icon, .pile, .wide { display: block; } .icon { flex: none; }
.in { width: 100%; max-width: 560px; margin: 0 auto; padding: 0 22px; }

.view { display: none; flex-direction: column; min-height: 100vh; min-height: 100svh; }
.view:target, #home { display: flex; }
.view:target ~ #home { display: none; }

.sky { background: linear-gradient(#f3bd94, #dba08f); color: var(--night); padding-top: 14px; }
.asked { display: flex; gap: 2px; align-items: flex-start; }
.asked h1, .asked p { font-size: 19px; line-height: 1.3; font-weight: 500; padding-top: 9px; text-wrap: balance; }
.asked .said { font-size: 15px; font-weight: 400; padding-bottom: 0; } .said + h1 { padding-top: 3px; }
.back { display: grid; place-items: center; width: 44px; height: 44px; margin-left: -14px; flex: none; }
.answer { font-size: clamp(38px, 12.500vw, 50px); line-height: 1; font-weight: 500; margin-top: 12px; }
.gloss { font-size: 18px; line-height: 1.35; margin-top: 7px; }
.checked { font-size: 15px; margin-top: 5px; }
.shore { position: relative; height: 58px; background: #dba08f; overflow: hidden; flex: none; }
.sun { position: absolute; left: 50%; top: 0; margin-left: -30px; }
.hills { position: absolute; left: 0; bottom: -1px; width: 100%; height: 60px; }
.lake { flex: 1; display: flex; flex-direction: column; padding-bottom: 18px; }

.cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0 -14px; }
.col { text-align: center; }
.col h2 { font-size: 16px; font-weight: 500; color: var(--sun); padding: 14px 0 0; }
.stone { display: block; width: 100%; background: none; border: 0; padding: 4px 3px 10px; cursor: pointer; border-radius: 26px; font-size: 16px; line-height: 1.15; font-weight: 500; }
.stone .pile, .nothing .pile { width: 100%; max-width: 124px; margin: 0 auto; }
.stone span { display: block; margin-top: -8px; text-wrap: balance; }
.stone[aria-expanded="true"] { box-shadow: inset 0 0 0 3px var(--sun); }
div.stone { cursor: default; } .stone.small { padding-bottom: 0; margin-bottom: -10px; }
.nothing { font-size: 16px; line-height: 1.2; color: var(--soft); padding: 14px 4px; }
.ripple { transform-box: fill-box; transform-origin: center; animation: ripple 8s ease-in-out infinite; }
@keyframes ripple { 50% { transform: scale(1.06); } }
summary { min-height: 44px; display: flex; align-items: center; justify-content: center; cursor: pointer; text-decoration: underline; text-underline-offset: 4px; list-style: none; font-size: 16px; }
summary::-webkit-details-marker { display: none; }
.story summary { justify-content: flex-start; }

.parts { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 14px; padding-top: 18px; }
.part { flex: 0 1 calc(50% - 7px); max-width: 230px; text-decoration: none; text-align: center; font-size: 16px; line-height: 1.3; }
.part-stone { position: relative; display: block; } .part-stone strong { position: absolute; left: 0; right: 0; top: 38%; font-weight: 500; font-size: 17px; line-height: 1; color: var(--night); }

.part:has(.side) .part-stone { max-width: 124px; margin: 0 auto; }
.part:has(.side) strong { font-size: 15px; }
.part:has(.side) { flex-basis: 78%; max-width: 300px; }
.part .side { display: block; font-size: 15px; color: var(--sun); margin-top: 4px; }
.why { padding-top: 10px; font-size: 18px; } .hint { font-size: 15px; color: var(--soft); margin-top: 8px; }
.story { padding-top: 16px; animation: rise .5s both; } @keyframes rise { from { opacity: 0; } }
.story .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.note { color: var(--sun); padding-top: 8px; line-height: 1.35; } .shut { background: none; border: 0; width: 44px; height: 44px; padding: 10px; margin-right: -10px; cursor: pointer; flex: none; }
.clue { margin-bottom: 14px; } .clue h3 { font-size: 20px; line-height: 1.25; font-weight: 500; } .clue a { display: inline-block; padding: 10px 6px; margin: -10px -6px; }
.js .story, .told .why { display: none; } .js .story.on { display: block; }
.shut { display: none; } .js .shut { display: block; }
.dive { margin: auto auto 0; padding: 14px 24px 4px; min-height: 60px; display: flex; flex-direction: column; align-items: center; text-decoration: none; }
.dive .icon { transform: rotate(90deg); animation: bob 3.5s ease-in-out infinite; } @keyframes bob { 50% { translate: 0 5px; } }

.bar { position: sticky; top: 0; z-index: 2; background: var(--water); padding: 6px 0; }
.bar h1 { font-size: 16px; line-height: 1.25; font-weight: 400; padding: 2px 0; } .bar .asked { align-items: center; }
.depth { padding: 32px 0 44px; } .depth-1 { background: #123f4b; } .depth-2 { background: #0f3742; } .depth-3 { background: #0b2d37; } .depth-4 { background: #08232c; flex: 1; }
.depth h2 { font-size: 28px; line-height: 1.15; font-weight: 500; margin-bottom: 18px; text-wrap: balance; }
.depth .in > p { font-size: 18px; margin-top: 12px; } .depth .in > p.aside { font-size: 16px; color: var(--soft); margin-top: 16px; }
.wide { width: 100%; max-width: 460px; margin: 0 auto; }
.level { display: grid; grid-template-columns: minmax(0, 1fr) 148px; gap: 10px; align-items: center; min-height: 88px; padding: 10px 0; border-top: 1px solid #ffffff2b; }
.level h3 { font-size: 18px; font-weight: 500; } .level p { font-size: 15px; line-height: 1.35; color: var(--soft); } .level.bare { min-height: 54px; color: #9fb8ba; }
.row { display: flex; flex-wrap: wrap; justify-content: flex-end; }
.gap { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 14px; align-items: center; min-height: 76px; font-size: 18px; line-height: 1.3; }
.framed { align-items: start; padding: 12px 0; } .framed h3 { font-size: 16px; font-weight: 500; color: var(--sun); } .framed .was { font-size: 16px; color: var(--soft); }
.slab { display: block; background: #f6f0e4; color: var(--night); border-radius: 34px 40px 30px 38px; padding: 20px 26px; margin-bottom: 26px; font-size: 18px; line-height: 1.3; text-decoration: none; }
.slab strong { display: block; margin-top: 8px; font-size: 25px; font-weight: 500; }
.step { border-top: 1px solid #ffffff2b; } .step summary, .step.plain { display: flex; justify-content: space-between; align-items: center; gap: 14px; min-height: 58px; padding: 10px 0; text-decoration: none; font-size: 18px; line-height: 1.3; }
.step p { font-size: 16px; line-height: 1.45; margin-bottom: 8px; color: var(--soft); } .step p strong { font-weight: 500; color: var(--ink); } .step[open] > :last-child { padding-bottom: 14px; } .step summary span::after { content: ' +'; color: var(--sun); } .step[open] summary span::after { content: ' \\2212'; } .step a { display: inline-block; padding: 8px 0; }
.src { border-radius: 26px 30px 24px 28px; background: #ffffff12; padding: 16px 18px 10px; margin: 12px 0; overflow-wrap: anywhere; } .src h3 { font-size: 19px; font-weight: 500; line-height: 1.25; margin-bottom: 6px; } .src h4 { font-size: 16px; font-weight: 500; color: var(--sun); margin: 14px 0 6px; } .src a { color: var(--ink); }
.rating { display: grid; grid-template-columns: 92px 66px minmax(0, 1fr); gap: 10px; align-items: center; min-height: 40px; font-size: 15px; line-height: 1.25; } .rating strong { font-weight: 500; } .rating span { color: var(--soft); }
.step .src summary { font-size: 16px; min-height: 48px; } .step .src summary::after { content: '+'; color: var(--sun); font-size: 20px; } .step .src details[open] summary::after { content: '\\2212'; } .step p.reason a { text-indent: 0; } .step p.reason { padding-left: 22px; text-indent: -22px; margin-bottom: 6px; }
.tag { flex: none; font-size: 14px; border-radius: 14px; padding: 4px 11px; background: #ffffff1f; } .tag.rule { background: var(--sun); color: var(--night); } .tag.off { background: none; border: 1.5px dashed #6d8a8e; color: #a9bfc0; }
.lean { margin-top: 10px; font-size: 16px; color: var(--sun); } .answer.three { font-size: 34px; line-height: 1.1; } .clue p + p { margin-top: 10px; } .clue .was { color: var(--sun); }
.ends a { display: flex; align-items: center; min-height: 48px; }

.pyramid-link { align-self: center; display: flex; align-items: center; justify-content: center; text-align: center; min-height: 48px; margin-top: 14px; padding: 8px 22px; border: 1.5px solid var(--sun); border-radius: 26px; color: var(--sun); text-decoration: none; font-size: 16px; line-height: 1.25; }
.pyramid .depth { padding-top: 14px; flex: 1; } .tiers { margin: 0 -16px; }
.tier { position: relative; isolation: isolate; display: grid; text-align: center; font-size: 15px; line-height: 1.25; margin-bottom: 5px; }
.tier::before { content: ''; position: absolute; inset: 0; z-index: -1; }
.peak { padding: 12px 25% 16px; } .peak::before { background: #3a6672; clip-path: polygon(26% 0, 74% 0, 91% 100%, 9% 100%); } .peak .block { font-size: 16px; } .peak .part-stone { max-width: 170px; margin: 0 auto; } .peak .part-stone strong { font-size: 19px; }
.mid { padding: 12px 8% 14px; gap: 8px; } .mid::before { background: #295763; clip-path: polygon(7.5% 0, 92.5% 0, 96% 100%, 4% 100%); }
.foot { padding: 8px 5% 18px; gap: 8px; } .foot::before { background: #1b4753; clip-path: polygon(3% 0, 97% 0, 100% 100%, 0 100%); }
.wide-two .mid, .wide-two .foot { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wide-three .mid, .wide-three .foot { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.block { display: block; text-decoration: none; overflow-wrap: break-word; } .mid .part-stone { max-width: 130px; margin: 0 auto; } .mid .part-stone strong { font-size: 15px; } .wide-three .mid .part-stone strong { font-size: 14px; }
.block .side, .clues .side { display: block; color: var(--sun); font-size: 15px; } .block .side { margin-top: 6px; } .clues .side { padding: 8px 0 2px; font-weight: 500; }
.clues .stone { font-size: 15px; } .clues .stone .pile { max-width: 92px; } .clues a { display: flex; min-height: 44px; align-items: center; justify-content: center; font-size: 15px; }
.aside .part-stone { opacity: .75; } .own-clues .part-stone strong { color: var(--ink); }
.wide-three .mid { font-size: 14px; padding-left: 7%; padding-right: 7%; } .wide-three .clues .stone { font-size: 14px; } .wide-three .clues .stone span { hyphens: auto; }
.foot.joined { grid-template-columns: minmax(0, 1fr); } .both-note { color: var(--soft); } .group { display: flex; flex-wrap: wrap; justify-content: center; } .group .side { flex: 0 0 100%; } .group .stone { width: 33%; }

.essay .depth { padding: 26px 0 34px; } .essay .depth .in > p { font-size: 19px; line-height: 1.5; margin-top: 16px; } .essay .depth h2 { margin-bottom: 4px; } .essay .answer.three { padding-bottom: 14px; } .essay .wide { max-width: 390px; margin-top: 22px; }
.essay .depth .in > p.caption { font-size: 16px; color: var(--sun); text-align: center; margin: 4px 0 22px; } .essay .depth .in > p.signed { color: var(--soft); font-size: 17px; }
.asks { margin: 16px 0 0; } .asks li { font-size: 21px; line-height: 1.3; color: var(--sun); padding: 7px 0; } .essay .pyramid-link { width: fit-content; margin: 26px auto 0; }

.how .sky { min-height: 176px; } .how .why { text-align: center; } .how .why h1 { font-size: 27px; line-height: 1.2; font-weight: 500; } .how .asked p { flex: 1; }
.how .lake > .wide { margin-top: 14px; } .how .why { padding-top: 26px; }
.steps { display: grid; grid-template-columns: 60px 1fr 60px; align-items: center; text-align: center; margin-top: auto; padding-top: 18px; } .steps a { display: grid; place-items: center; width: 60px; height: 60px; border-radius: 30px; } .steps p { color: var(--soft); font-size: 16px; }
.go { background: var(--sun); color: var(--night); }

.start .sky { padding-top: 34px; text-align: center; } .start h1 { font-size: 50px; line-height: 1; font-weight: 500; }
.start .wide { margin-top: 12px; }
.low { margin-top: auto; padding-top: 10px; width: 100%; max-width: 460px; align-self: center; }
input { width: 100%; min-height: 52px; border: 0; border-radius: 26px; padding: 0 20px; margin: 0; appearance: none; -webkit-appearance: none; } input::placeholder { color: inherit; opacity: 1; }
.own { background: none; border: 1.5px dashed #6d8a8e; color: #a9bfc0; cursor: not-allowed; opacity: 1; -webkit-text-fill-color: #a9bfc0; }
.off p { font-size: 15px; line-height: 1.4; margin: 7px 6px 0; } .off .get { display: flex; gap: 26px; margin-top: 0; font-size: 16px; } .get a { min-height: 44px; min-width: 44px; display: flex; align-items: center; }
.pick { position: relative; margin-top: 4px; } #claim-search { background: var(--sun); color: var(--night); font-weight: 500; }
#claim-list { background: #fdf3e3; color: var(--night); border-radius: 20px; margin-top: 8px; }
#claim-list li + li { border-top: 1px solid #0a2c361f; } #claim-list a { display: flex; justify-content: space-between; align-items: center; gap: 14px; min-height: 64px; padding: 10px 18px; text-decoration: none; font-size: 16px; line-height: 1.25; } #claim-list a:focus-visible { outline-offset: -4px; border-radius: 18px; } #claim-list strong { font-weight: 500; font-size: 15px; flex: none; }
.js #claim-list, .js #claim-none { position: absolute; left: 0; right: 0; bottom: 60px; max-height: 344px; overflow: auto; margin: 0; }
#claim-none { background: #fdf3e3; color: var(--night); border-radius: 20px; padding: 18px; }
.js .low.open .off { visibility: hidden; }
.more { display: flex; justify-content: center; gap: 28px; font-size: 16px; } .more a { min-height: 48px; display: flex; align-items: center; }
@media (min-width: 700px) { .low { margin-top: 22px; } .cols { margin: 0; } .sky .in { padding-top: 8px; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
`;
