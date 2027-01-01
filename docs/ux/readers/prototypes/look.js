// Shared by the prototypes: the picture of 100 people, and where every number came from.
const $=s=>document.querySelector(s);
// 100 stones. n of them have sunk. part draws one that is only partly sunk, for "fewer than 1".
function hundred(n,part){let o='';for(let i=0;i<100;i++){const x=17+(i%10)*34,y=14+Math.floor(i/10)*25,j=(i*37+13)%100,hit=j<n;
 o+=hit?`<ellipse cx="${x}" cy="${y}" rx="14" ry="9.500" fill="#0a2c36" stroke="#ffb37a" stroke-width="2.500"/>`:`<ellipse cx="${x}" cy="${y}" rx="14" ry="9.500" fill="#f3ecdf"${part&&j===44?' fill-opacity=".45" stroke="#ffb37a" stroke-width="2" stroke-dasharray="3 3"':''}/>`}
 return`<svg viewBox="0 0 340 255" role="img" aria-label="100 stones, ${part?'fewer than one':n} sunk">${o}</svg>`}
const SRC=[
 ['The count of 100: British hospital study, 2000','https://pmc.ncbi.nlm.nih.gov/articles/PMC27446/'],
 ['Identical twins in four countries, 2017','https://core.ac.uk/download/287760251.pdf'],
 ['British doctors, 50 years','https://www.doi.org/10.1136/BMJ.38142.554479.AE'],
 ['One American town, nearly 30 years','https://pmc.ncbi.nlm.nih.gov/articles/PMC6235683'],
 ['The American study where quitting didn\u2019t seem to help','https://pmc.ncbi.nlm.nih.gov/articles/PMC1404774'],
 ['The man who said it could be genes, 1958','https://www.york.ac.uk/depts/maths/histstat/fisher275.htm'],
 ['What the cigarette companies admitted','https://pmc.ncbi.nlm.nih.gov/articles/PMC2563590'],
 ['How one of them still fought it in court','https://pmc.ncbi.nlm.nih.gov/articles/PMC2807206']];
const sources=()=>`<div class="src">${SRC.map(([t,u])=>`<a href="${u}">${t}</a>`).join('')}</div>`;
const UNKNOWN=`<p>Nobody can be made to smoke for 30 years to see what happens. So the fairest test of all has never been done.</p><p>One big American study found men who quit looked no safer ten years on. Others found they were. We don\u2019t know why it came out different.</p>`;
function show(h){const m=$('#m');m.innerHTML=h;m.classList.remove('in');void m.offsetWidth;m.classList.add('in');scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
