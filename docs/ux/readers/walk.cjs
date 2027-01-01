// Opens a prototype at phone size, taps what it is told to, and says what is on the screen.
//   node docs/ux/readers/walk.cjs <prototype> ["button words" ...]     prints the words and saves a photo
//   node docs/ux/readers/walk.cjs --gates <prototype>                  taps everything, checks the phone gates
// Needs Playwright on this machine (npm i -g playwright). It is not a project dependency.
const fs=require('fs'),path=require('path'),os=require('os'),{execSync}=require('child_process');
let pw;for(const p of['playwright',path.join(execSync('npm root -g').toString().trim(),'playwright')])try{pw=require(p);break}catch{}
if(!pw)throw new Error('Playwright not found: npm i -g playwright');
const gates=process.argv[2]==='--gates',[name,...taps]=process.argv.slice(gates?3:2);
const url='file://'+(fs.existsSync(name)?path.resolve(name):path.join(__dirname,'prototypes',name.replace(/\.html$/,'')+'.html'));
const scan=()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'},bad=[];
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const p=w.currentNode.parentElement,t=w.currentNode.textContent.trim();if(!t||/SCRIPT|STYLE/.test(p.tagName)||!vis(p))continue;
  const k=p.closest('svg')&&p.getScreenCTM?p.getScreenCTM().a:1;if(parseFloat(getComputedStyle(p).fontSize)*k<12.95)bad.push('small text: '+t.slice(0,30))}
 document.querySelectorAll('a,button,summary,label').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if(r.width<43.5||r.height<43.5)bad.push('small target: '+e.textContent.trim().slice(0,30)+' '+(r.height|0))});
 if(document.documentElement.scrollWidth>innerWidth)bad.push('sideways scroll');
 const said=(document.body.innerText.match(/\b(always|proven|myth|misinformation|sub-?claims?|claims?|definitions?|evidence base)\b/gi)||[]);if(said.length)bad.push('banned word: '+[...new Set(said)].join(', '));return bad};
(async()=>{const b=await pw.chromium.launch();
if(gates){const found=new Set();let n=0;for(const width of[390,320]){const q=[[]],seen=new Set();while(q.length&&n<900){const steps=q.shift(),p=await b.newPage({viewport:{width,height:800},reducedMotion:'reduce'});p.on('pageerror',e=>found.add('error: '+e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))found.add('outside request: '+r.url())});
   await p.goto(url);for(const i of steps)await p.locator('button:visible,summary:visible').nth(i).click();const key=await p.evaluate(()=>document.body.innerText);n++;
   if(!seen.has(key)){seen.add(key);(await p.evaluate(scan)).forEach(x=>found.add(width+' '+x));if(steps.length<5&&seen.size<70)for(let i=0,c=await p.locator('button:visible,summary:visible').count();i<c;i++)q.push([...steps,i])}await p.close()}
   console.log(name,width,seen.size,'screens')}console.log([...found].join('\n')||'all gates pass')}
else{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,reducedMotion:'reduce'});await p.goto(url);
 for(const t of taps){const l=p.locator('button:visible,summary:visible,a:visible').filter({hasText:t}).first();if(!await l.count()){console.log('No button says "'+t+'" here.');break}await l.click()}
 const shot=path.join(os.tmpdir(),'walk-'+process.pid+'.png');await p.screenshot({path:shot});
 console.log('--- FIRST SCREENFUL ENDS AT THE FOLD; the page is',(await p.evaluate(()=>document.documentElement.scrollHeight/innerHeight)).toFixed(1),'screens long\n');console.log(await p.evaluate(()=>document.body.innerText));
 console.log('\n--- YOU CAN TAP:',(await p.locator('button:visible,summary:visible,a:visible').allInnerTexts()).map(t=>'['+t.replace(/\s+/g,' ')+']').join(' '));console.log('--- PHOTO:',shot)}
await b.close()})();
