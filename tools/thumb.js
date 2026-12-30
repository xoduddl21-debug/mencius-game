// 링크 미리보기 그림(1200×630)을 게임 첫 장면에서 찍는다. 사용: node tools/thumb.js <저장 경로> (로컬 서버 8123 필요)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1200,height:630}});
await p.goto('http://localhost:8123/index.html?test');await p.waitForSelector('#s0',{timeout:30000});
await p.evaluate(async()=>{const W=__g.W;W.opts.calm=true;const o=document.querySelector('#over');o.className='';o.style.cssText='background:linear-gradient(90deg,#141b38f0 0,#141b38b0 34%,#141b3800 62%);padding:0;overflow:hidden';
o.innerHTML='<div style="max-width:none;height:100%;display:flex;flex-direction:column;justify-content:center;padding-left:64px;text-shadow:0 3px 18px #000a"><h1 style="font-size:122px;line-height:1.1">마음의 싹</h1><p style="font-size:40px;font-weight:700;margin-top:18px">맹자가 되어 보는 3D 체험 게임</p><p style="font-size:32px;margin-top:8px;color:#ffc861;font-weight:700">고등학교 윤리와 사상</p></div>';
W.setPad(-470,0);W.shot([1.2,1.75,8.2],[0,1.02,2.6],{w:2.7});W.cut();await document.fonts.ready});
await p.waitForTimeout(2500);await p.screenshot({path:process.argv[2],type:'jpeg',quality:86});await b.close()})()
