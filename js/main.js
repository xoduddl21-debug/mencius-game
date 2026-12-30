// 시작, 메뉴, 진행, 마무리 문제
import * as W from './world.js';
import * as U from './ui.js';
import {CH, parts, game, titleScene, notes} from './chapters.js';
const {$, save, wait, esc} = U;

// 확인 문제: [헷갈림 번호, 문장, 답, 해설, 다시 볼 장]
const QUIZ = [[1, '맹자는 측은지심이 이해를 따진 뒤에 생긴다고 보았다', 0, '따지기 전에 저절로 일어난다.', 0], [2, '맹자에 따르면 본성이 선해도 악을 행할 수 있다', 1, '돌보지 않으면 본래 마음을 잃는다.', 2], [3, '맹자는 사덕이 밖에서 주어진다고 보았다', 0, '본래 내게 있으며, 사단을 넓혀 실현한다.', 1], [4, '불의를 부끄러워하고 미워하는 마음은 지(智)의 단서다', 0, '수오지심은 의(義)의 단서다.', 1], [5, '호연지기는 의로운 일을 쌓아서 길러진다', 1, '집의(集義)로 생기며 억지로 조장하면 해친다.', 1], [6, '고자는 인간의 본성이 악하다고 보았다', 0, '선악의 구분이 없다고 보았다.', 2], [7, '맹자는 백성에게 항산이 없으면 항심을 지니기 어렵다고 보았다', 1, '항산 없이 항심을 지니는 것은 선비만 가능하다.', 3], [8, '맹자는 인의를 해친 폭군을 몰아내는 것이 정당하다고 보았다', 1, '군주의 자격을 잃은 한 사내로 보았다.', 3], [9, '순자의 ‘위(僞)’는 거짓으로 꾸민다는 뜻이다', 0, '의식적인 노력, 인위를 뜻한다.', 4], [10, '맹자와 순자는 모두 누구나 성인이 될 수 있다고 보았다', 1, '수양의 방향이 다를 뿐이다.', 4]];

let run = 0;
async function guard(f) { const id = ++run; U.abortAll(); game.free = false; try { await f(id); } catch (e) { if (!(e instanceof U.Abort)) { console.error(e); if (id === run) { U.openOver(`<h2>장면을 불러오지 못했습니다</h2><p>이 장을 처음부터 다시 열어 보세요.</p><button class="btn" id="re">다시 열기</button>`).querySelector('#re').onclick = () => play(save.ch); } } } }
const play = i => guard(async id => {
  for (; i < CH.length; i++) {
    save.ch = i; U.store(); $('#top').hidden = false; $('#where b').textContent = i < 5 ? `${i + 1}장 ${CH[i].t}` : CH[i].t; $('#where span').textContent = CH[i].k;
    await CH[i].run(); if (id !== run) return; if (!save.done.includes(i)) save.done.push(i); U.store();
    if (i < 5) { const el = U.openOver(`<h2>${i + 1}장을 마쳤습니다</h2><p>여기까지 저장했습니다. 이어서 해도 되고, 나중에 다시 와도 됩니다.</p><button class="btn" id="go">${i < 4 ? `${i + 2}장 ${CH[i + 1].t}` : '오늘의 교실로'}</button><button class="btn alt" id="hm">처음 화면으로</button>`, 'dim'); save.ch = i + 1; U.store(); const r = await wait(ok => { el.querySelector('#go').onclick = () => ok(1); el.querySelector('#hm').onclick = () => ok(0); }); U.closeOver(); if (!r) return title(); }
  }
  await quiz();
});
async function quiz() {
  const mixed = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]); const miss = mixed(QUIZ.filter(q => save.wrong[q[0]])), rest = mixed(QUIZ.filter(q => !save.wrong[q[0]])), set = [...miss, ...rest].slice(0, 6), res = [];
  for (const [n, q] of set.entries()) {
    const el = U.openOver(`<h2>마무리 확인</h2><progress max="6" value="${n}"></progress><p class="st">${esc(q[1])}.</p>${save.wrong[q[0]] ? '<p class="note">앞에서 한 번 헷갈렸던 개념입니다.</p>' : ''}<div class="ox"><button class="o" aria-label="맞다">O</button><button class="x" aria-label="틀리다">X</button></div><div id="ex"></div>`);
    const a = await wait(ok => { el.querySelector('.o').onclick = () => ok(1); el.querySelector('.x').onclick = () => ok(0); }), good = a === q[2]; res.push([q, good]); if (good) U.chime(); el.querySelectorAll('.ox button').forEach((b, i) => { b.disabled = true; b.classList.add((i === 0) === !!q[2] ? 'yes' : i === (a ? 0 : 1) ? 'no' : 'n'); });
    el.querySelector('#ex').innerHTML = `<div class="sample"><span class="tag ${good ? 'ok' : ''}">${good ? '맞았습니다' : `답은 ${q[2] ? 'O' : 'X'}`}</span><p>${esc(q[3])}</p></div><button class="btn" id="nx">${n < 5 ? '다음 문제' : '결과 보기'}</button>`; el.querySelector('#nx').focus({preventScroll: true}); await wait(ok => { el.querySelector('#nx').onclick = ok; });
  }
  const bad = res.filter(r => !r[1]); save.quiz = 6 - bad.length; for (const [q, g] of res) if (g) delete save.wrong[q[0]]; else save.wrong[q[0]] = (save.wrong[q[0]] || 0) + 1; U.store(); U.closeOver(); end(bad.map(r => r[0]));
}
function end(bad) {
  titleScene(); $('#top').hidden = false; const el = U.openOver(`<h2>맹자 편을 마쳤습니다</h2><p class="st">6문제 중 ${6 - bad.length}문제를 맞혔습니다.</p>${bad.length ? `<p>다시 볼 장면</p><div class="list">${bad.map(q => `<button data-c="${q[4]}"><span>${esc(q[3])}</span><b>${q[4] + 1}장</b></button>`).join('')}</div>` : '<p>헷갈리기 쉬운 개념을 모두 구분했습니다.</p>'}${cards()}<button class="btn" id="qz">확인 문제 다시 풀기</button><button class="btn alt" id="nt">사유 노트 보기</button><button class="btn alt" id="hm">처음 화면으로</button>`);
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => play(+b.dataset.c)); el.querySelector('#qz').onclick = () => guard(quiz); el.querySelector('#nt').onclick = () => guard(async () => { await notes('돌아가기'); title(); }); el.querySelector('#hm').onclick = title;
}
const cards = () => save.cards.length ? `<h3 style="margin-top:18px">모은 개념 카드 ${save.cards.length}/9</h3><div class="cards">${save.cards.map(c => `<div><b>${esc(c[0])}</b>${esc(c[2])}</div>`).join('')}</div>` : '';
const chapterList = () => `<div class="list">${CH.map((c, i) => `<button data-c="${i}" ${i && !save.done.includes(i - 1) && !save.done.includes(i) ? 'disabled' : ''}><span>${i < 5 ? `${i + 1}장 ` : ''}${c.t}</span><b>${save.done.includes(i) ? '마침' : ''}</b></button>`).join('')}</div>`;
function title() {
  ++run; U.abortAll(); game.free = false; $('#top').hidden = true; titleScene(); const has = save.done.length || save.ch || save.cards.length || Object.keys(save.wrong).length || save.notes.some(Boolean);
  const el = U.openOver(`<div class="title"><div><h1>마음의 싹</h1><p>윤리와 사상 체험 게임, 맹자 편</p></div><div><p>맹자가 되어 다섯 장면을 지나며 그 생각을 겪어 봅니다.</p><div class="row"><button class="btn" id="s1">소리 켜고 ${has ? '이어 하기' : '시작'}</button><button class="btn alt" id="s0">소리 없이 ${has ? '이어 하기' : '시작'}</button></div>${has ? '<button class="btn alt" id="ls">장 고르기, 설정</button><button class="btn alt" id="nw">처음부터 새로 하기</button>' : ''}<p class="note">한 장에 약 5분, 장마다 이 기기에 자동 저장됩니다. 문헌 기록과 게임 각색은 화면 위에 표시합니다.</p></div></div>`, 'clear');
  el.firstElementChild.style.height = '100%'; innerWidth < innerHeight ? W.setPad(0, 230) : W.setPad(-innerWidth * .42, 0); const go = s => () => { U.sound(s); play(Math.min(save.ch, CH.length - 1)); }; el.querySelector('#s1').onclick = go(true); el.querySelector('#s0').onclick = go(false); const l = el.querySelector('#ls'); if (l) l.onclick = () => menu(true); const w = el.querySelector('#nw'); if (w) w.onclick = askWipe;
}
function askWipe() {
  const el = U.openOver('<h2>처음부터 새로 할까요?</h2><p>이 기기에 저장된 진행, 개념 카드, 틀린 문제, 사유 노트, 설정을 모두 지웁니다. 지우면 되돌릴 수 없습니다.</p><button class="btn" id="no">그대로 두기</button><button class="btn alt" id="yes">모두 지우고 새로 하기</button>', 'dim');
  el.querySelector('#no').onclick = title; el.querySelector('#no').focus({preventScroll: true}); el.querySelector('#yes').onclick = () => { U.wipe(); U.sound(false); prefs(); title(); };
}
// 메뉴는 진행 중인 장면 위에 뜬다. 겹침 화면이 이미 있으면 그대로 둔다.
let back = null;
function menu(fromTitle) {
  if (back) return; const m = document.createElement('div'); m.id = 'menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', '메뉴'); m.style.cssText = 'position:fixed;inset:0;overflow-y:auto;background:#141b38;padding:calc(18px + env(safe-area-inset-top)) 18px 28px;z-index:8';
  m.innerHTML = `<div style="max-width:620px;margin:auto"><button class="btn" id="cl">${fromTitle ? '닫기' : '계속하기'}</button><h2 style="margin-top:20px">장 고르기</h2>${chapterList()}<h2>설정</h2><label class="chk"><input type="checkbox" id="bg" ${save.big ? 'checked' : ''}><span>글자 크게</span></label><label class="chk"><input type="checkbox" id="cm" ${save.calm ? 'checked' : ''}><span>움직임 줄이기</span></label>${cards()}<details class="sample"><summary>출처와 만든 방법</summary><p style="margin-top:8px">『맹자』 공손추 상, 고자 상, 양혜왕 상·하, 진심 하의 구절을 바탕으로 했습니다. 우리말 대사는 뜻을 살려 짧게 옮긴 것이라 교과서 번역과 다를 수 있습니다. 순자의 말은 『순자』 성악편의 내용이며, 두 사람의 만남은 각색입니다. 인물과 건물의 3D 모델, 음악과 효과음은 AI로 만들었습니다. 3D 화면은 Three.js를 씁니다.</p></details><button class="btn alt" id="hm">처음 화면으로</button></div>`;
  document.body.append(m); back = m; const close = () => { m.remove(); back = null; $('#menuBtn').focus({preventScroll: true}); }; m.querySelector('#cl').onclick = close; m.querySelector('#cl').focus(); m.onkeydown = e => { if (e.key === 'Escape') close(); };
  m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { close(); play(+b.dataset.c); }); m.querySelector('#hm').onclick = () => { close(); title(); }; m.querySelector('#bg').onchange = e => { save.big = e.target.checked; prefs(); }; m.querySelector('#cm').onchange = e => { save.calm = e.target.checked; prefs(); };
}
function prefs() { U.store(); document.documentElement.classList.toggle('big', save.big); W.opts.calm = save.calm || W.reduce.matches; document.documentElement.classList.toggle('calm', W.opts.calm); }
$('#menuBtn').onclick = () => menu(false); $('#sndBtn').onclick = () => U.sound(!save.sound);

// 땅을 누르면 걷고, 끌면 둘러본다
{ const v = $('#view'); let p = null;
  v.onpointerdown = e => { p = {x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: false}; v.setPointerCapture(e.pointerId); };
  v.onpointermove = e => { if (!p) return; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) p.far = true; if (p.far) { const c = W.cam, lim = c.mode === 'follow' ? 1.25 : .45; c.drag = W.clamp(c.drag - (e.clientX - p.lx) * .006, -lim, lim); c.dragP = W.clamp(c.dragP + (e.clientY - p.ly) * .003, -.12, .5); } p.lx = e.clientX; p.ly = e.clientY; };
  v.onpointerup = e => { if (p && !p.far && game.free) { const g = W.pickGround(e.clientX + 0, e.clientY); if (g) { const b = W.world.bounds; game.me.go(W.clamp(g.x, -b, b), W.clamp(g.z, -b, b), 2.2); } } p = null; }; v.onpointercancel = () => { p = null; };
  const keys = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}; addEventListener('keydown', e => { const k = keys[e.key]; if (k && game.free && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { const q = game.me.root.position, b = W.world.bounds; e.preventDefault(); game.me.go(W.clamp(q.x + k[0] * 1.2, -b, b), W.clamp(q.z + k[1] * 1.2, -b, b), 2.2); } }); }

async function start(data) {
  U.load(data); prefs(); try { await W.loadAll(k => { $('#bootBar').value = k; }); } catch (e) { console.error(e); $('#bootMsg').textContent = '그림 파일을 받지 못했습니다. 인터넷 연결을 확인하고 새로 고쳐 주세요.'; return; }
  $('#boot').remove(); title();
}
if (new URLSearchParams(location.search).has('test')) window.__g = {W, U, game, play, save, part: n => guard(async () => { $('#top').hidden = false; await parts[n](); U.openOver('<b id="go">끝</b>'); }), quiz};
window.claude?.hot?.snapshot?.(() => save);
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
