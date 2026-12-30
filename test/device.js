// 기기(브라우저 저장 공간)가 다르면 기록이 이어지지 않는지 검사
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async c=>{const p=await c.newPage();await p.route(/fonts\.googleapis/,r=>r.abort());await p.goto('http://localhost:8123/index.html?test');await p.waitForSelector('#s0',{timeout:25000});return p};
const show=async(n,p)=>console.log(n,'|',await p.textContent('#s0'),'|',await p.evaluate(()=>JSON.stringify({ch:__g.save.ch,done:__g.save.done,cards:__g.save.cards.length,notes:__g.save.notes})));
const A=await b.newContext({viewport:{width:300,height:600}}),B=await b.newContext({viewport:{width:300,height:600}});
let p=await open(A);await p.evaluate(()=>{Object.assign(__g.save,{ch:2,done:[0,1],cards:[['측은지심','','','']],notes:['내 글','','']});__g.U.store()});await p.close();
p=await open(A);await show('기기 A 다시 열기',p);await p.close();p=await open(B);await show('기기 B 처음 열기',p);await b.close()})()
