// 사용: node play.js <장> <출력폴더> [w h] : 오답을 포함해 끝까지 진행
const {chromium}=require('playwright');const [,,ch,out,w=390,h=780]=process.argv;const fs=require('fs');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const c=await b.newContext({viewport:{width:+w,height:+h},hasTouch:true});const p=await c.newPage();const errs=[];
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|fonts\.g|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});p.on('pageerror',e=>errs.push('PAGE '+e.stack.slice(0,400)));
if(!process.env.FONTS)await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto('http://localhost:8123/index.html?test');await p.waitForSelector('#s0',{timeout:40000});await p.evaluate(()=>{__g.W.stat.max=.25});if(process.env.CALM)await p.evaluate(()=>{__g.W.opts.calm=true});
await p.evaluate(()=>{window.__seen=[];new MutationObserver(()=>{const t=document.querySelector('#panel').innerText.slice(0,60).replace(/\n+/g,' / ');if(t&&__seen.at(-1)!==t)__seen.push(t)}).observe(document.querySelector('#panel'),{childList:true})});
if(process.env.NOSAVE)await p.evaluate(()=>{window.__nosave=1});let n=0;const shot=async t=>{await p.screenshot({path:`${out}/${String(n++).padStart(2,'0')}-${t}.png`})};
if(ch==='t'){await p.waitForTimeout(1500);await shot('title');console.log(errs);return b.close()}
await p.evaluate(c=>{if(isNaN(c))return void __g.part(c);__g.save.done=[0,1,2,3,4,5].slice(0,c);__g.play(+c)},ch);
const t0=Date.now();let last='',log=[],same=0;
while(Date.now()-t0<(+process.env.T||105)*1000){
 const s=await p.evaluate(()=>{const v=s=>{const e=document.querySelector(s);return e&&e.offsetParent!==null||(e&&getComputedStyle(e).position==='fixed'&&!e.hidden)?e:null};const f=document.querySelector('#fade').classList.contains('on');if(f)return{k:'fade'};
  const o=document.querySelector('#over');if(!o.hidden){if(o.querySelector('#go'))return{k:'end',t:o.innerText.slice(0,40)};const x=['#nx','.o:not(:disabled)','.got .btn','#eye','#qz'].find(q=>o.querySelector(q));return{k:'over',q:x,t:o.innerText.slice(0,60)}}
  const P=document.querySelector('#panel');if(!P.hidden){const t=P.innerText.slice(0,70);if(P.querySelector('.bins'))return{k:'bins',t};if(P.querySelector('.chip'))return{k:'chip',t};if(P.querySelector('#flow'))return{k:'flow',t};if(P.querySelector('.next'))return{k:'next',t};if(P.querySelector('[data-i]'))return{k:'opt',t}}
  const m=document.querySelector('#marks button');if(m&&!(window.__nosave&&m.className==='hot'))return{k:'mark',t:m.textContent};return{k:'wait'}});
 if(s.k!=='fade'){const v=await p.evaluate(()=>{const W=__g.W,c=W.cam;return c.mode!=='shot'&&document.querySelector('#over').hidden&&W.blocked(c.want,c.wantLook)?c.mode+' '+(document.querySelector('#panel').innerText||document.querySelector('#goal').textContent).slice(0,40).replace(/\n/g,' '):''});if(v)(globalThis.cv??=new Set()).add(v)}
 const key=s.k+(s.t||'');if(key!==last&&s.k!=='fade'&&s.k!=='wait'){log.push(key.replace(/\n/g,' / '));await p.waitForTimeout(s.k==='next'||s.k==='opt'?350:150);if(!process.env.NOSHOT)await shot(s.k);last=key;same=0}else same++;
 try{
 if(s.k==='end'){console.log('DONE');break}
 if(s.k==='over'){if(s.q==='#qz'){console.log('DONE-ALL');break}await p.click('#over '+s.q,{timeout:1500})}
 else if(s.k==='next')await p.click('#panel .next',{timeout:1500});
 else if(s.k==='opt'){const l=await p.$$('#panel [data-i]:not(:disabled)');if(process.env.PREF){for(const b of l)if(new RegExp(process.env.PREF).test(await b.textContent())){l.unshift(b);if(/없소/.test(await b.textContent()))setTimeout(()=>shot('thief'),2600);break}}
  await (s.t.includes('무엇을 할까? 의로운')&&!globalThis.pl?(globalThis.pl=1,l.at(-1)):l[0]).click({timeout:1500})}
 else if(s.k==='mark')await p.evaluate(()=>document.querySelector('#marks button')?.click()),await p.waitForTimeout(500);
 else if(s.k==='flow'){const r=await (await p.$('#flow')).boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+4,r.y+r.height/2,{steps:4});await p.waitForTimeout(300);await shot('west');await p.mouse.move(r.x+r.width-4,r.y+r.height/2,{steps:4});await p.waitForTimeout(200);await p.mouse.up()}
 else if(s.k==='chip'){const c=await p.$$('#panel .chip');const i=same%c.length;const a=await c[globalThis.ci=((globalThis.ci??-1)+1)%c.length].boundingBox(),d=await (await p.$('.drop')).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:5});if(n<9)await shot('drag');await p.mouse.up()}
 else if(s.k==='bins'){const x=await p.textContent('#panel .chip');const k=/^선한|지키고/.test(x)?0:/^예로|성인이 만든/.test(x)?1:2;const l=await p.$$('.drop');await l[k].click()}
 else await p.waitForTimeout(250);
 }catch(e){log.push('! '+e.message.slice(0,90))}
}
console.log('ch',ch,Math.round((Date.now()-t0)/1000)+'s','steps',log.length,'fps',await p.evaluate(()=>__g.W.stat.fps.toFixed(1)));console.log(log.join('\n'));if(process.env.SEEN)console.log('SEEN\n'+(await p.evaluate(()=>__seen.join('\n'))));console.log('CAM',[...(globalThis.cv||[])]);console.log('ERR',errs);await b.close()})()
