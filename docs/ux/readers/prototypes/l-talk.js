// Draws a page that argues back. Everything it says comes from PAGE.
const $=s=>document.querySelector(s);
const stone=(x,y,on,r=1)=>`<ellipse cx="${x}" cy="${y}" rx="${6.3*r}" ry="${4.6*r}" ${on?'fill="#ff9d5c"':'fill="#5f8792"'}/>`;
function ten(n,x0,part){let o='';for(let i=0;i<100;i++){const k=(i*37+13)%100;o+=stone(x0+(i%10)*15.6,12+Math.floor(i/10)*13,k<n)+(part&&k===44?`<ellipse cx="${x0+(i%10)*15.6}" cy="${12+Math.floor(i/10)*13}" rx="6.300" ry="4.600" fill="none" stroke="#ff9d5c" stroke-width="2"/>`:'')}return o}
function pair(a,an,at,b,bn,bt){const t=(x,n,v)=>`<text x="${x}" y="164" text-anchor="middle" class="v">${v}</text><text x="${x}" y="187" text-anchor="middle">${n}</text>`;
 return`<svg viewBox="0 0 342 196" role="img" aria-label="${an}: ${at} in 100. ${bn}: ${bt} in 100.">${ten(a,10)}${ten(b,192,1)}${t(80,an,at)}${t(262,bn,bt)}</svg>`}
function times(a,an,b,bn){const w=Math.max(8,300*a/b);return`<div class="bars" role="img" aria-label="${an}: ${a}. ${bn}: ${b}."><p>${an}</p><i style="width:${w/3}%;background:#5f8792"></i><b>${a===1?'1 times':a}</b><p>${bn}</p><i style="width:100%;background:#ff9d5c"></i><b>${a===1?b+' times':b}</b></div>`.replace('1 times','1')}
function row(){let o='';for(let i=0;i<119;i++)o+=stone(9+(i%17)*20.2,10+Math.floor(i/17)*17,1,1.25);return`<svg viewBox="0 0 342 126" role="img" aria-label="119 men who died of lung cancer. All of them had smoked.">${o}</svg>`}
const figure=(n,t)=>`<div class="fig"><b>${n}</b><p>${t}</p></div>`;
const added=[];
const fair=()=>{const P=PAGE;return`<div class="fair"><p>${P.fair}</p><h2>${P.base}${added.map((a,i)=>` <em>${a}</em>`).join('')}</h2><p>${P.means}</p></div>`};
const seen=new Set(),T=k=>PAGE.talk[k],btn=(k,c='st')=>`<button class="${c}${seen.has(k)?' done':''}" data-go="${k}">${T(k).said}</button>`;
const small=s=>s?`<details><summary>Small print</summary><p><b>Who counted.</b> ${s[0]}</p><p><b>The catch.</b> ${s[1]}</p><p><a href="${s[2]}">Read it yourself</a></p></details>`:'';
function show(h){const m=$('#m');m.innerHTML=h;m.classList.remove('in');void m.offsetWidth;m.classList.add('in');scrollTo(0,0)}
function go(k){const P=PAGE,E=P.end;
if(k==='home')return show(`<div class="sky"><h1>${P.title}</h1><p>${P.dare}</p><button class="ln ask" data-go="who">${P.who}</button></div><div class="sea"><div>${P.first.map(x=>btn(x)).join('')}</div><button class="ln" data-go="more">Something else</button></div>`);
if(k==='more')return show(`<div class="sea"><h2>What else?</h2><div>${[...P.first,...P.rest].sort((a,b)=>seen.has(a)-seen.has(b)).map(x=>btn(x)).join('')}</div><button class="ln" data-go="end">Where could this be wrong?</button></div>`);
if(k==='end')return show(`<div class="sea"><h2>Where this could be wrong</h2>${E.gap}<p>${E.gapsay}</p>${E.wrong.map(x=>`<p>${x}</p>`).join('')}<p class="big">${E.stop}</p></div>${fair()}<div class="sea"><h2>What didn\u2019t hold up</h2><div>${E.fell.map(([a,b,g])=>`<button class="sunk" data-go="${g}"><s>${a}</s><span>${b}</span></button>`).join('')}</div><div class="next"><button class="ln" data-go="who">Who made this?</button><button class="ln" data-go="more">Something else</button></div></div>`);
const t=T(k);seen.add(k);if(t.add&&!added.includes(t.add))added.push(t.add);const next=(t.back||[]).filter(x=>!seen.has(x));
show(`<div class="sea"><p class="soft">\u201c${t.said}\u201d</p><h2>${t.head}</h2>${t.pic||''}${t.list?`<ul class="lots">${t.list.map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`:''}${(t.body||[]).map(x=>`<p>${x}</p>`).join('')}${t.sun?`<p class="big sun">${t.sun}</p>`:''}${(t.links||[]).map(([a,u])=>`<a class="out" href="${u}">${a}</a>`).join('')}${small(t.small)}</div>${k==='who'?'':fair()}<div class="sea"><div class="next">${next.map(x=>btn(x)).join('')}<button class="ln" data-go="more">Something else</button>${k==='who'?'':'<button class="ln" data-go="end">Where could this be wrong?</button>'}</div></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
