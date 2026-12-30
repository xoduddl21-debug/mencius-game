// 다섯 장과 귀환. 대사는 '맹자 편 대본'을 따른다.
import * as W from './world.js';
import * as U from './ui.js';
const {T, V, lerp, Char, box, cyl, mesh, M, rnd} = W, {say, ask, card, sleep, tween, mark, goal, fade, wait} = U;
export const game = {me: null, free: false};
const later = p => p.catch(e => { if (!(e instanceof U.Abort)) throw e; });

// ── 공통 동작 ──
const me = (x, z, ry = Math.PI) => game.me = new Char('mencius', null, '나(맹자)', x, z, {ry});
const roam = (dist = 7.5) => { game.free = true; W.follow(game.me, dist); };
const near = (c, d = 1.5) => { const a = game.me.root.position, b = c.root.position, L = Math.hypot(a.x - b.x, a.z - b.z) || 1; return [b.x + (a.x - b.x) / L * d, b.z + (a.z - b.z) / L * d]; };
const face = (a, b) => { a.turn(b); b.turn(a); };
async function walkTo(x, z, text) { roam(); goal(text); const r = W.ring(x, z), m = mark(V(x, W.world.height(x, z) + .5, z), '여기로', {onTap: () => game.me.go(x, z, 2.2)}); await wait(ok => { const off = W.onTick(() => { const p = game.me.root.position; if (Math.hypot(p.x - x, p.z - z) < .9) { off(); ok(); } }); }); r.kill(); m.kill(); goal(); game.free = false; }
async function meet(c, label, frameOpt) {
  const m = mark(c, label, {onTap: () => { const [x, z] = frameOpt?.at ?? near(c); game.me.go(x, z, 2.2).then(ok => ok && arrive?.()); }}); let arrive;
  await wait(ok => { arrive = ok; }); m.kill(); game.free = false; game.me.stop(); face(game.me, c); W.frame(game.me, c, frameOpt);
}
const tapMark = (target, label, o = {}) => wait(ok => { const m = mark(target, label, {...o, onTap: () => { m.kill(); ok(); }}); });
const narr = (t, b) => say(null, t, b);
const shake = async () => { if (W.opts.calm) return; const b = W.cam.sp?.clone(); if (!b) return; await tween(.5, k => { W.cam.sp.x = b.x + Math.sin(k * 40) * .12 * (1 - k); }); };
const DUSK = {top: '#2b4273', mid: '#e58a5a', low: '#ffcf96', sunPos: [-7, 3.4, -9], light: '#ffc48d', power: 3, amb: 1.9, ambSky: '#c3c6f2', ambGround: '#a07b58'};
const DAY = {top: '#3d83c4', mid: '#a9d3e6', low: '#f6ecd2', sunPos: [6, 7, 5], light: '#fff0d0', power: 3, amb: 1.7, ambSky: '#dcecff', ambGround: '#a08d62', disc: false, fog: [28, 110]};

// ── 마을 (제목 화면·1장) ──
function village(sky = DUSK) {
  const path = (x, z) => Math.abs(x - Math.sin(z * .22) * 1.6);
  const h = (x, z) => { const r = Math.hypot(x, z); return Math.max(0, r - 13) * .11 + (path(x, z) > 2.2 ? Math.sin(x * .5) * Math.cos(z * .45) * .1 : 0); };
  W.reset({sky, height: h, bounds: 11});
  W.ground((x, z) => { const p = path(x, z); return p < 1.25 || Math.hypot(x - 2.6, z + 3) < 2 ? '#c99a64' : p < 1.8 ? '#b0954f' : Math.hypot(x, z) > 24 ? '#6f7d3b' : '#8d9444'; });
  W.hills('#8a6f86', {r: 72, h: 20, n: 16}); W.hills('#7a7650', {r: 48, h: 9, n: 12, from: 1.2, to: 5.1});
  W.world.solids.push({x: 2.6, z: -3, r: 1.05}); W.prop('well', 2.6, -3, 2.1, .5);
  for (const [x, z, s, r] of [[-5.6, -5.5, 5, .55], [6.6, -7.8, 5.2, -.5], [-7.6, 1.6, 4.8, 1.2], [.2, -12.5, 5.2, .1], [8.4, .4, 4.8, -1.25]]) { W.prop('house', x, z, s, r); W.world.solids.push({x, z, r: s * .52}); }
  W.trees([[-9, -8, 1.7], [9.8, -5, 1.6], [-3, -10.5, 1.5], [4.4, -12.5, 1.9], [-11, -3, 1.8], [11.5, -10, 2], [-10.5, 6, 1.6], [11, 5.5, 1.7], [-14, -12, 2.2], [15, -15, 2.4], [-5, -17, 2], [8, -18, 2.2]], {leaf: ['#b3722f', '#c98f36', '#8b7a34']});
  W.fence(-9.5, 5.2, -4, 6.8); W.fence(4.6, 6.6, 9.6, 4.4); W.fence(3.4, -8.6, 5, -11);
  W.rocks([[4.4, -4.5, .5], [-3.4, -2.2, .4], [-3.8, 4.4, .6], [5.6, 3, .45], [1, -6.4, .3], [-9, -1, .7]]);
  W.grass(4420, 15, (x, z) => path(x, z) > 1.5 && Math.hypot(x - 2.6, z + 3) > 1.8 && !W.world.solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r));
  W.lantern(-3.9, 2, -3.6); W.lantern(4.9, 2, -6); W.motes(70, 11, '#ffd98a', {size: .1});
}
export function titleScene() { village(); me(-.55, 3, .3); new Char('child', null, '아이', .5, 3.5, {ry: -.2}); W.shot([1.2, 1.9, 9.4], [0, 1.25, 2.6], {w: 2.7}); if (!W.opts.calm) W.onTick(() => { W.cam.sp.x = 1.2 + Math.sin(W.clock.t * .12) * 1.4; }); }

// ── 1장 ──
async function ch1() {
  await fade(() => { village(); me(-.6, 8.5); W.follow(game.me); });
  await narr('기원전 4세기 전국시대. 나라마다 땅과 힘을 다툰다.'); await narr('당신은 맹자다. 사람에게 아직 희망이 있는지 묻는 시대에, 당신은 답을 찾아 걷고 있다.', '걷기');
  const kid = new Char('child', null, '아이', .4, -4.2, {ry: 1.2}), farmer = new Char('elder', null, '농부', 6.4, -1.4, {hat: 'straw', ry: -1.6});
  await walkTo(.5, 3.4, '땅을 눌러 마을 어귀까지 걸어가세요. 화면을 끌면 둘러볼 수 있습니다.');
  const peril = () => { kid.snapTo(.4, -4.2, 1.2); later(kid.go(1.35, -3.5, .16)); };
  peril(); W.shot([3.9, 2.1, 2.2], [1.4, .75, -3.3], {w: 3}); U.beat(true); goal('어린아이가 우물 쪽으로 가고 있다! 부모는 보이지 않는다.');
  let saved = await wait(ok => { const m = mark(kid, '붙잡기!', {cls: 'hot', onTap: () => { m.kill(); ok(true); }}); later(sleep(11).then(() => { m.kill(); ok(false); })); });
  goal();
  if (saved) { W.follow(game.me, 6); await game.me.go(.35, -2.9, 5.2); } else { await farmer.go(2.1, -1.6, 3.4); await farmer.go(1.1, -2.6, 3.4); }
  kid.stop(); U.beat(false); const saver = saved ? game.me : farmer; face(kid, saver); W.frame(kid, saver, {h: .8, zoom: .9}); await sleep(.9);
  await narr(saved ? '당신은 아이를 붙잡았다. 아이는 무사하다.' : '지나던 농부가 아이를 붙잡았다. 아이는 무사하다.');
  if (saved) await farmer.go(1.75, -1.1, 2.6); else { await game.me.go(.1, -1.3, 3); }
  face(game.me, farmer); kid.snapTo(-1.2, -3.6, .6); W.frame(game.me, farmer, {});
  await say(farmer, '휴, 큰일 날 뻔했습니다. 선생, 방금 얼굴이 하얘지셨습니다.');
  await say(game.me, '아이를 본 순간, 가슴이 철렁했습니다.');
  await say(farmer, '저 집이 이 마을에서 제일 부자입니다. 사례를 받으시겠군요.');
  const rewind = async () => { document.getElementById('view').classList.add('rewind'); const o = {...W.cam}; peril(); W.shot([.2, 1.9, 1.2], [1.3, .7, -3.4], {w: 2.6}); U.beat(true); await sleep(2.2); U.beat(false); document.getElementById('view').classList.remove('rewind'); kid.snapTo(-1.2, -3.6, .6); W.frame(game.me, farmer, {}); };
  await ask('가슴이 철렁한 그 순간, 마음에 있던 것은 무엇인가?', [
    {t: '아이 부모와 가까워질 기회라는 생각', id: 1, fx: rewind, fb: '다시 보라. 부잣집 아이인 줄 알기도 전에 이미 가슴이 철렁했다.'},
    {t: '구하면 마을에서 칭찬받겠다는 생각', id: 1, fx: rewind, fb: '칭찬은 나중에 떠올랐다. 마음이 먼저 움직였다.'},
    {t: '그저 차마 두고 볼 수 없는 마음', ok: 1, fb: '그렇다. 이것이 남의 고통을 차마 보지 못하는 마음, 불인인지심(不忍人之心)이다.'}]);
  later(farmer.go(5.6, -.6, 1.4));
  const young = new Char('mencius', 'robe_green', '청년', -4.2, .6, {ry: 1.5}); goal('청년이 다가온다'); await young.go(-1.6, -.4, 1.8); goal();
  face(game.me, young); W.frame(young, game.me, {});
  await say(young, '저는 아이를 보고도 가만히 있었습니다. 그럼 제 본성은 악한 겁니까?');
  await ask('청년에게 무엇이라 답할까?', [
    {t: '“그렇소. 선한 사람은 반드시 움직이오.”', id: 2, fx: async () => { young.face += 2.2; await sleep(.8); }, undo: async () => young.turn(game.me), fb: '청년이 등을 돌린다.\n성선은 모두가 늘 선하게 행동한다는 말이 아니다.'},
    {t: '“아이를 보았을 때 가슴이 철렁하지 않았소?”', ok: 1}]);
  await say(young, '…철렁했습니다. 다만 발이 안 떨어졌습니다.');
  const s = W.sprout(young.root.position.x, 1.95, young.root.position.z, .01); W.glow(0, .3, 0, '#c8ff8a', 1.6, s); await tween(1, k => s.scale.setScalar(.05 + k * .6));
  await say(game.me, '그 철렁함이 싹이오. 없는 것이 아니라 아직 자라지 않았을 뿐이오.');
  await card('측은지심', '惻隱之心', '불쌍히 여기는 마음은 인(仁)의 단서다.', '『맹자』 공손추 상');
}

// ── 2장 ──
const HEARTS = {
  a: {n: '측은지심', d: '불쌍히 여기는 마음', v: '인(仁)'}, b: {n: '수오지심', d: '불의를 부끄러워하고 미워하는 마음', v: '의(義)'},
  c: {n: '사양지심', d: '공경하고 양보하는 마음', v: '예(禮)'}, d: {n: '시비지심', d: '옳고 그름을 가리는 마음', v: '지(智)'}};
async function ch2() {
  let ppl, gong, pot;
  await fade(() => {
    W.reset({sky: {...DAY, low: '#ffe6bd', mid: '#b5d6e0', sunPos: [7, 5.5, 4]}, bounds: 9.5, height: (x, z) => Math.max(0, Math.hypot(x, z) - 13) * .12});
    W.ground((x, z) => Math.abs(x) < 7.5 && Math.abs(z) < 7.5 ? ((Math.floor(x / 1.6) + Math.floor(z / 1.6)) % 2 ? '#c9a878' : '#bf9c6c') : '#8c9c4b'); W.hills('#7fa08a', {r: 66, h: 18});
    W.stall(-4.6, -3.6, .25, '#b8452f', ['#c7452c', '#d97b2a', '#8aa53a']); W.stall(4.6, -3.8, -.25, '#2f5f8a', ['#d8b65a', '#c98f4a', '#efe3c2']); W.stall(0, -6, 0, '#5c7a34', ['#7a4b8a', '#c7452c', '#e0c05a']); W.stall(6.4, 1.6, -1.35, '#c98a2c', ['#e8dcc0', '#a9774a']); W.stall(-6.6, 1.4, 1.35, '#7a3f6e', ['#6d8f3a', '#b9562f']);
    for (const [x, z, s, r] of [[-9.8, -7.5, 5.4, .7], [9.8, -7.8, 5.4, -.7], [-3.8, -11, 5, .1], [4, -11.4, 5.2, -.1]]) { W.prop('house', x, z, s, r); W.world.solids.push({x, z, r: s * .5}); }
    W.trees([[-11, 0, 1.7], [11, -1, 1.8], [-8, -13, 2], [9, -14, 2.1], [0, -15, 2.2], [-12, 6, 1.7], [12, 6, 1.7]]); W.grass(1530, 16, (x, z) => Math.abs(x) > 7.8 || Math.abs(z) > 7.8);
    for (const x of [-3, -1, 1, 3]) W.lantern(x, 2.9 - Math.abs(x) * .08, -3.6, '#ff8a4a'); const rope = cyl(.012, .012, 8.2, '#3a2417', 0, 3.1, -3.6); rope.rotation.z = Math.PI / 2; for (const x of [-4.1, 4.1]) cyl(.06, .07, 3.1, '#6b4629', x, 1.55, -3.6);
    me(0, 5.5); ppl = [
      {k: 'a', c: new Char('elder', 'hemp_slate', '노인', -3.1, -.6, {ry: .9}), t: '저 굶주린 아이를 보니 밥이 안 넘어가네.'},
      {k: 'b', c: new Char('elder', 'hemp_ochre', '상인', 3.2, -2.1, {ry: -.4, hat: 'scarf'}), t: '저울을 속여 번 돈이라니, 내가 부끄럽고 그런 짓이 밉소.'},
      {k: 'c', c: new Char('mencius', 'robe_green', '젊은이', -1.4, -3.2, {ry: .2}), t: '어르신 먼저 앉으십시오. 저는 서도 됩니다.'},
      {k: 'd', c: new Char('mencius', 'robe_plum', '서기', 3.4, 1.6, {ry: -1, hat: 'clerk'}), t: '두 사람 말을 견주어 보니, 이쪽이 옳고 저쪽이 그릅니다.'}];
    new Char('child', null, '아이', -4.4, .5, {ry: 1.5}); W.follow(game.me, 8.5);
    for (const p of ppl) { p.s = W.sprout(0, 0, 0, .42); W.glow(0, .3, 0, '#c8ff8a', 1.5, p.s); W.onTick(() => { const q = p.c.root.position; p.s.position.set(q.x + Math.sin(p.c.root.rotation.y) * .34, q.y + p.c.h * .72, q.z + Math.cos(p.c.root.rotation.y) * .34); }); }
  });
  await narr('아침 장터. 사람들의 가슴께에 작은 싹이 희미하게 빛난다. 맹자의 눈에만 보인다.');
  const left = new Set(ppl), names = new Set('abcd');
  while (left.size) {
    roam(8.5); goal(`싹이 빛나는 사람을 찾아 말을 거세요 (${4 - left.size}/4)`);
    const p = await wait(ok => { for (const q of left) { q.m = mark(q.c, q.c.name, {onTap: () => { const [x, z] = near(q.c); game.me.go(x, z, 2.6).then(r => r && ok(q)); }}); } });
    left.forEach(q => q.m.kill()); goal(); game.free = false; face(game.me, p.c); W.frame(game.me, p.c, {});
    await say(p.c, p.t);
    for (;;) {
      const el = U.show(`<p class="q">${U.esc(p.c.name)}의 말: “${U.esc(p.t)}”</p><div class="drop">이 마음의 이름을 여기로 끌어다 놓으세요</div><div class="chips two">${[...names].map(k => `<button class="chip" data-k="${k}">${HEARTS[k].n}<small>${HEARTS[k].d}</small></button>`).join('')}</div>`);
      const k = await wait(ok => U.dragDrop(el, c => ok(c.dataset.k), true)); U.hidePanel();
      if (k === p.k) { names.delete(k); U.chime(); later(tween(.8, q => p.s.set({grow: .3 + q * .5}))); mark(p.c, `${HEARTS[k].n} → ${HEARTS[k].v}`, {cls: 'good'}); await U.feedback(true, '맞습니다', `${HEARTS[k].n}은 ${HEARTS[k].v}의 단서다.`, '다음'); break; }
      const swap = 'bd'.includes(k) && 'bd'.includes(p.k); if (swap) U.miss(4);
      await U.feedback(false, swap ? '헷갈리기 쉬운 곳' : '다시 살펴보기', swap ? '상인은 불의를 부끄러워하고 미워한다. 서기는 옳고 그름을 가려낸다.\n감정이 앞서면 수오, 판단이 앞서면 시비다.' : `${HEARTS[k].n}은 ${HEARTS[k].d}이다. 이 사람의 말에서 어떤 마음이 움직였는지 다시 들어 보자.`, '다시 고르기');
    }
    left.delete(p);
  }
  await fade(() => { U.clearMarks(); game.me.snapTo(-.9, 1.2, Math.PI / 2); gong = new Char('mencius', 'robe_rust', '공손추', .9, 1.2, {ry: -Math.PI / 2}); cyl(.26, .18, .34, '#a8552f', 0, .17, 1.5); cyl(.22, .22, .04, '#4a3322', 0, .33, 1.5); pot = W.sprout(0, .35, 1.5, .8); W.glow(0, .4, 0, '#c8ff8a', 1.6, pot); W.frame(game.me, gong, {h: 1}); });
  await say(gong, '스승님, 그러면 사람은 싹만 갖고 태어나고, 인의예지는 밖에서 얻어 오는 것입니까?');
  await ask('공손추에게 무엇이라 답할까?', [
    {t: '“그렇다. 사덕은 배움으로 밖에서 들여온다.”', id: 3, fx: () => tween(1.4, k => pot.set({pull: Math.min(1, k * 2), wilt: Math.max(0, k * 2 - 1)})), undo: async () => pot.set({pull: 0, wilt: 0}), fb: '싹이 뿌리째 뽑혀 시든다.\n인의예지는 밖에서 녹여 부은 것이 아니라 내가 본래 지닌 것이다.'},
    {t: '“이미 다 지녔으니 아무것도 하지 않아도 된다.”', id: 3, fx: () => tween(1, k => pot.set({wilt: k * .25})), undo: async () => pot.set({wilt: 0}), fb: '싹이 그대로 멈춘다.\n지녔다고 저절로 실현되지는 않는다. 넓혀 채워야 한다.'},
    {t: '“본래 내게 있다. 다만 단서를 알아차리고 넓혀 채워야 한다.”', ok: 1, fx: () => tween(1.6, k => pot.set({grow: .3 + k * .7})), fb: '불이 처음 타오르고 샘이 처음 솟는 것과 같다. 이것이 확충(擴充)이다.'}]);
  await field();
}
async function field() {
  let s, farmer;
  await fade(() => {
    W.reset({sky: DAY, bounds: 8, height: (x, z) => Math.abs(x) < 7 && Math.abs(z) < 5 ? Math.max(0, Math.sin(z * 4.2)) * .13 : Math.max(0, Math.hypot(x, z) - 13) * .12});
    W.ground((x, z) => Math.abs(x) < 7 && Math.abs(z) < 5 ? (Math.sin(z * 4.2) > 0 ? '#8d6440' : '#6f4c30') : '#8fa24c', {size: 80, seg: 120}); W.hills('#7fa08a', {r: 62, h: 17});
    W.prop('house', -8.6, -8.5, 5.4, .6); W.trees([[8, -8, 1.9], [11, -5, 1.6], [-13, -6, 1.8], [4, -12, 2], [-3, -13, 1.9], [12, 3, 1.6]]); W.grass(2210, 14, (x, z) => Math.abs(x) > 7.2 || Math.abs(z) > 5.2); W.fence(-7.4, -5.6, 7.4, -5.6);
    for (let x = -6; x <= 6; x += 1.5) for (const z of [-3.4, -1.9, 1.9]) if (Math.abs(x) > 1.6 || z < -3) W.sprout(x, W.world.height(x, z), z, rnd(.35, .5));
    s = W.sprout(0, .05, 0, 1.1); s.set({grow: .1}); W.glow(0, .45, 0, '#c8ff8a', 2, s); me(-1.3, .3, 1.4); farmer = new Char('elder', null, '농부', 2.6, -1.2, {hat: 'straw', ry: -1.2}); W.shot([1.6, 2, 5], [0, .85, 0], {w: 3.4});
  });
  await narr('밭 한가운데 당신의 싹이 있다. 의로운 일을 할 때마다 싹이 자란다.');
  const deeds = [['거스름돈 돌려주기', '더 받은 돈을 돌려주었다. 아무도 보지 않았지만 마음이 떳떳하다.'], ['약속 지키기', '비가 오는데도 약속한 시간에 나갔다.'], ['이웃 돕기', '앓는 이웃의 밭을 함께 갈았다.']], done = new Set(); let pulled = false;
  while (done.size < 3) {
    U.show(`<p class="q">무엇을 할까? 의로운 일 ${done.size}/3</p><div class="opts">${deeds.map((d, i) => `<button data-i="${i}" ${done.has(i) ? 'disabled' : ''}>${d[0]}</button>`).join('')}</div><button class="btn" data-i="9">빨리 키우기</button>`);
    const i = await wait(ok => document.querySelectorAll('#panel [data-i]').forEach(b => b.onclick = () => ok(+b.dataset.i))); U.hidePanel();
    if (i === 9) {
      U.miss(5); pulled = true; const g = s.state.grow; await tween(.7, k => s.set({grow: lerp(g, 1, k), pull: k})); await tween(1.4, k => s.set({wilt: k})); await U.feedback(false, '헷갈리기 쉬운 곳', '싹이 쑥 올라왔지만 뿌리가 뽑혀 시들었다. 억지로 자라게 하는 것이 조장(助長)이다.', '다음'); await song(); done.clear(); s.set({grow: .1, pull: 0, wilt: 0}); await narr('새 싹을 심었다. 이번에는 의로운 일을 하나씩 쌓아 보자.');
    } else { done.add(i); const g = s.state.grow; U.chime(); await tween(1.2, k => s.set({grow: lerp(g, done.size / 3, k)})); await narr(deeds[i][1]); }
  }
  async function song() { W.frame(game.me, farmer, {}); game.me.turn(farmer); farmer.turn(game.me); await say(farmer, '송나라에 싹이 더디 자란다고 하나하나 뽑아 올린 사람이 있었지요. 집에 와서 자랑했는데, 아들이 달려가 보니 다 말라 있었답니다.'); W.shot([1.6, 2, 5], [0, .85, 0], {w: 3.4}); }
  if (!pulled) await song();
  await say(game.me, '호연지기도 그렇습니다. 의로운 일이 쌓여서 생기지, 하루아침에 얻어지지 않습니다. 잊지도 말고, 조장하지도 말아야 합니다.');
  await card('확충', '擴充', '본래 지닌 단서를 알아차리고 넓혀 채워 사덕을 온전히 실현하는 일.', '『맹자』 공손추 상'); await card('호연지기', '浩然之氣', '의로운 일을 꾸준히 쌓아 기르는 크고 굳센 기운. 억지로 조장하면 해친다.', '『맹자』 공손추 상');
}

// ── 3장 ──
async function ch3() {
  const mt = (x, z) => { const d = Math.hypot(x, (z + 17) * 1.1); return 8.5 * Math.exp(-d * d / 62) + Math.max(0, Math.hypot(x, z) - 26) * .1; }; let gao, forest, shoots, stumps, cows, axes, stream, crack;
  const st = {f: 0, sh: 0};
  await fade(() => {
    W.reset({sky: {top: '#5d7fa8', mid: '#cfd3cb', low: '#f0dfc0', sunPos: [6, 6, 6], light: '#fff0d8', power: 2.9, amb: 1.6, ambSky: '#e4e8f4', ambGround: '#a98b66', disc: false, fog: [30, 100]}, height: mt, bounds: 7});
    const gm = W.ground((x, z) => mt(x, z) > .35 ? (mt(x, z) > 5 ? '#b99d78' : '#b08a5d') : '#b9a06a', {size: 90, seg: 100}); const gc = gm.geometry.attributes.color, base = gc.array.slice(), gp = gm.geometry.attributes.position; const green = new T.Color('#6f8f3e');
    const spots = []; for (let i = 0, g = 0; i < 62 && g < 900; g++) { const x = rnd(-13, 13), z = rnd(-27, -7.5); if (mt(x, z) > .5 && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 1.35)) { spots.push([x, z, rnd(.75, 1.15), 0]); i++; } }
    forest = W.trees(spots, {leaf: ['#4f7a35', '#6b9440', '#3f6a31']}); stumps = spots.map(([x, z]) => cyl(.16, .2, .3, '#8a6743', x, mt(x, z) + .12, z, {seg: 7})); shoots = spots.slice(0, 34).map(([x, z]) => W.sprout(x + .4, mt(x + .4, z + .5), z + .5, .9));
    st.apply = () => { forest.list.forEach((s, i) => { s[3] = Math.max(0, Math.min(1, st.f * 1.6 - (i % 7) * .1)); }); forest.place(); stumps.forEach(m => { m.visible = st.f < .5; }); shoots.forEach((s, i) => { s.visible = st.sh > .02; s.scale.setScalar(.9 * Math.max(.02, Math.min(1, st.sh * 1.5 - (i % 5) * .1))); }); for (let i = 0; i < gp.count; i++) { const k = gp.getY(i) > .3 ? Math.max(st.f * .85, st.sh * .4) : st.f * .4; gc.array[i * 3] = lerp(base[i * 3], green.r, k); gc.array[i * 3 + 1] = lerp(base[i * 3 + 1], green.g, k); gc.array[i * 3 + 2] = lerp(base[i * 3 + 2], green.b, k); } gc.needsUpdate = true; };
    st.to = async (f, sh, sec = 1.6) => { const a = st.f, b = st.sh; await tween(sec, k => { st.f = lerp(a, f, k); st.sh = lerp(b, sh, k); st.apply(); }); }; st.apply();
    cows = [[-3.2, -10.5, .6, '#8a5a35'], [-1, -9.6, .5, '#efe8da'], [1.4, -10.8, .6, '#7a4d2c'], [3.2, -9.8, .45, '#f3ecdf']].map(([x, z, s, c]) => { const g = W.group(x, mt(x, z), z); g.scale.setScalar(s * 1.6); g.rotation.y = rnd(-1, 1); box(1.3, .7, .6, c, 0, .85, 0, {to: g}); g.h = box(.42, .4, .38, c, .82, .8, 0, {to: g}); for (const [a, b] of [[-.5, -.2], [.5, -.2], [-.5, .2], [.5, .2]]) box(.14, .55, .14, c, a, .27, b, {to: g}); if (s > .55) for (const b of [-.17, .17]) cyl(.01, .04, .22, '#f0e6cf', .85, 1.08, b, {to: g, seg: 5}); g.visible = false; return g; }); W.onTick(() => cows.forEach((c, i) => { c.h.position.y = .62 + Math.sin(W.clock.t * 2 + i) * .16; }));
    axes = [[-2.6, -9.4], [.2, -9], [2.8, -9.6]].map(([x, z], i) => { const g = W.group(x, mt(x, z) + .3, z); cyl(.035, .045, 1.1, '#7a5130', 0, .55, 0, {to: g, seg: 6}); box(.36, .24, .07, '#8d949c', .16, 1.02, 0, {to: g}); g.visible = false; W.onTick(() => { if (g.visible) g.rotation.z = -.2 - Math.abs(Math.sin(W.clock.t * 4 + i)) * 1; }); return g; });
    W.rocks([[-5, -2, .9], [5.8, -3, 1.1], [-6.5, 2, .6], [7, 2.5, .8], [-3, -7, .7], [4, -7.4, .8]], '#a39a8c');
    // 물 웅덩이와 물길
    const p = W.group(4, 0, -.1); mesh(new T.CylinderGeometry(.95, 1.15, .95, 9), '#8f8578', 0, .47, 0, {to: p}); mesh(new T.CylinderGeometry(.72, .72, .06, 18), new T.MeshStandardMaterial({color: '#4aa3c7', roughness: .15, metalness: .1}), 0, .96, 0, {to: p, cast: false}); W.world.solids.push({x: 4, z: -.1, r: 1.1});
    const wm = new T.MeshStandardMaterial({color: '#5bb7dc', roughness: .12, transparent: true, opacity: .9, emissive: '#1f6f95', emissiveIntensity: .35}); stream = mesh(new T.BufferGeometry(), wm, 0, 0, 0, {to: p, cast: false}); const drops = []; for (let i = 0; i < 14; i++) drops.push(mesh(new T.IcosahedronGeometry(.055, 0), wm, 0, 0, 0, {to: p, cast: false}));
    stream.v = 0; stream.curve = null; stream.shape = v => { stream.v = v; const a = Math.abs(v), c = new T.CatmullRomCurve3([V(v * .3, .98, .55), V(v * .8, .97, .85), V(v * 1.45, .9 - .1 * a, 1.02 + .1 * (1 - a)), V(v * 1.75, .45, 1.15 + .12 * (1 - a)), V(v * 1.85, .03, 1.3 + .1 * (1 - a))]); stream.curve = c; stream.geometry.dispose(); stream.geometry = new T.TubeGeometry(c, 18, .11, 6); }; stream.shape(0); W.onTick(() => drops.forEach((d, i) => { const q = (W.clock.t * .55 + i / 14) % 1; d.position.copy(stream.curve.getPoint(q)); d.position.x += Math.sin(i * 9) * .07; d.position.y += .07; }));
    me(-1.5, 5.5); gao = new Char('elder', 'hemp_ochre', '고자', 1.2, -.9, {ry: -.2}); W.follow(game.me);
  });
  await narr('제나라 도성 근처의 우산(牛山). 풀 한 포기 없는 민둥산이다.');
  await (roam(), goal('산 아래에 서 있는 고자에게 가 보세요'), meet(gao, '고자', {at: [-.5, -.8]})); goal();
  await say(gao, '보시오, 원래 민둥산이오. 사람의 본성도 이 물 같소. 동쪽을 트면 동쪽으로, 서쪽을 트면 서쪽으로 흐르오.');
  await ask('고자의 주장은 무엇인가?', [
    {t: '사람의 본성은 악하다', id: 6, fb: '그것은 순자에 가깝다. 고자는 물에 동서의 구분이 없듯, 본성에 선악의 구분이 없다고 했다.'},
    {t: '사람의 본성에는 선악의 구분이 없다', ok: 1},
    {t: '어떤 사람은 선하고 어떤 사람은 악하게 태어난다', id: 6, fb: '그것은 고자와 또 다른 주장이다. 고자는 사람마다 다르다고 한 것이 아니다.'}]);
  await say(gao, '바로 그렇소. 어디 물길을 직접 터 보시오.');
  W.shot([4, 2.4, 5.3], [4, .65, .6], {w: 4.6});
  { const el = U.show('<p class="q">물길을 끌어 서쪽과 동쪽으로 모두 틔워 보세요.</p><input id="flow" type="range" min="-100" max="100" value="0" aria-label="물길 방향"><div class="ends"><span id="fw">서쪽</span><span id="fe">동쪽</span></div>'), inp = el.querySelector('input'); let w = false, e = false;
    await wait(ok => { const upd = () => { const v = inp.value / 100; stream.shape(v); if (v < -.7) { w = true; el.querySelector('#fw').textContent = '서쪽으로 흘렀다'; } if (v > .7) { e = true; el.querySelector('#fe').textContent = '동쪽으로 흘렀다'; } }; inp.oninput = upd; inp.onchange = () => { upd(); if (w && e) ok(); }; }); U.hidePanel(); const v0 = stream.v; await tween(.8, k => stream.shape(lerp(v0, 0, k))); }
  await narr('동쪽도 서쪽도 된다. 그러나 손을 떼면 물은 언제나 아래로 흐른다.'); face(game.me, gao); W.frame(game.me, gao, {});
  await say(game.me, '물에 동서의 구분은 없어도 위아래의 구분도 없겠습니까? 사람의 본성이 선한 것은 물이 아래로 흐르는 것과 같습니다.');
  await say(gao, '그렇다면 악한 사람은 왜 있소?');
  W.shot([0, 3.2, 6], [0, 3.6, -14], {w: 15}); goal('산을 눌러 시간을 되감아 보세요'); await tapMark(V(0, 8.8, -17), '시간 되감기'); goal();
  document.getElementById('view').classList.add('rewind'); await st.to(1, 0, 2.4); document.getElementById('view').classList.remove('rewind'); await narr('먼 옛날, 우산의 나무는 울창하고 아름다웠다.');
  axes.forEach(a => { a.visible = true; }); await st.to(.0, 0, 2.6); await narr('큰 도성 가까이에 있어 사람들이 날마다 도끼로 베어 갔다.'); axes.forEach(a => { a.visible = false; });
  await st.to(0, 1, 1.8); await narr('밤사이 쉬고 비와 이슬이 적시면 새싹이 돋았다.'); cows.forEach(c => { c.visible = true; }); await st.to(0, 0, 2.4); await narr('그러나 소와 양이 와서 그 싹마저 뜯었다. 그래서 저렇게 민둥산이 되었다.'); cows.forEach(c => { c.visible = false; });
  await ask('고자에게 무엇이라 답할까? “악한 사람은 왜 있소?”', [
    {t: '“본성에 악이 조금 섞여 있기 때문이오.”', id: 2, fx: async () => { await st.to(.6, 0, .8); later(st.to(0, 0, 1)); await shake(); }, fb: '숲이 다시 사라진다.\n민둥산이 산의 본래 모습이 아니듯, 악은 본성 탓이 아니다.'},
    {t: '“날마다 베이고 뜯겨 본래 마음을 잃었기 때문이오.”', ok: 1, fx: () => st.to(0, 1, 2), fb: '산에 새싹이 돋는다.\n잃은 마음을 되찾는 것, 구방심(求放心)이 학문의 길이다.'},
    {t: '“실은 악한 사람이란 없소.”', id: 2, fx: async () => { const th = new Char('mencius', 'robe_rust', '도둑', -7, 1.4, {hat: 'scarf'}); const sack = mesh(new T.IcosahedronGeometry(.3, 1), '#c9b48a', 0, 0, 0); W.onTick(() => sack.position.set(th.root.position.x - .1, 1.25, th.root.position.z - .3)); W.shot([0, 1.9, 8.5], [0, 1, 1.4], {w: 5}); game.me.snapTo(-1.2, -1, 0); await th.go(7, 1.4, 4.8); scene_remove(th, sack); W.shot([0, 3.2, 6], [0, 3.6, -14], {w: 15}); }, fb: '도둑이 지나간다. 악행은 실제로 있다.\n맹자는 그 원인이 타고난 본성에 있지 않다고 본다.'}]);
  await card('성선', '性善', '누구나 선한 마음을 타고난다. 모두가 늘 선하게 행동한다는 뜻은 아니다.', '『맹자』 고자 상'); await card('구방심', '求放心', '잃어버린 본래의 마음을 되찾는 일. 맹자는 학문의 길이 여기에 있다고 했다.', '『맹자』 고자 상');
  face(game.me, gao); W.frame(game.me, gao, {}); await narr('더 생각하기 (채점 없음)\n고자의 물과 맹자의 물 가운데 어느 비유가 더 설득력 있는가? 비유가 증명이 될 수 있을까?', '생각해 봤어요');
}
const scene_remove = (c, ...o) => { W.chars.delete(c); W.scene.remove(c.root, ...o); };

// ── 4장 ──
const STEP = z => z > -1 ? 0 : z < -6 ? 1.5 : Math.ceil((-1 - z) / .5) * .15;
async function ch4() {
  let king, lamps, chain; const roles = ['왕', '대부', '선비', '백성'];
  await fade(() => {
    W.reset({sky: {top: '#1a1420', mid: '#2c1a22', low: '#3a2020', sunPos: [3, 6, 5], light: '#ffdcae', power: 2.4, amb: 1.5, ambSky: '#ffd9b8', ambGround: '#7a4636', disc: false, fog: [18, 60]}, height: (x, z) => STEP(z), bounds: 6});
    box(26, .1, 30, '#59372f', 0, -.05, 6); for (let i = 1; i <= 10; i++) box(9, .15 * i, .5, i % 2 ? '#a59a8c' : '#978c7f', 0, .075 * i, -.75 - .5 * i); box(16, 1.5, 6, '#a59a8c', 0, .75, -9); box(2.2, .02, 13, '#a32a22', 0, .02, 5.5); for (let i = 1; i <= 10; i++) box(2.2, .16 * 1, .52, '#a32a22', 0, .15 * i - .06, -.75 - .5 * i + .005);
    box(26, 9, .4, '#6b2a24', 0, 4.5, -11.5); for (const x of [-7.4, -4.8, 4.8, 7.4]) for (const z of [-8.2, 0, 5]) { const b = z < -5 ? 1.5 : 0; cyl(.3, .32, 8, '#9d2f24', x, 4, z, {seg: 14}); cyl(.42, .46, .35, '#cfc3ad', x, b + .17, z, {seg: 14}); cyl(.34, .34, .18, '#d6a53c', x, 6.2, z, {seg: 14}); } for (const z of [-8.2, 0, 5]) box(19, .5, .5, '#3f6b62', 0, 6.7, z);
    for (let i = 0; i < 5; i++) { const s = mesh(new T.TorusGeometry(.55, .07, 5, 6), '#d6a53c', -3.6 + i * 1.8, 5.4, -11.25); s.rotation.z = .52; }
    box(2.4, .3, 1.7, '#3a2417', 0, 1.65, -9.4); box(1.7, 1.9, .2, '#7a231d', 0, 2.7, -10); box(1.9, .16, .3, '#d6a53c', 0, 3.7, -10); for (const x of [-.85, .85]) box(.18, .7, 1, '#d6a53c', x, 2.05, -9.6);
    for (const x of [-3, 3]) { W.lantern(x, 3.8, -8, '#ff9a3c'); W.lantern(x * 1.4, 3.4, -2, '#ff9a3c'); }
    king = new Char('king', null, '혜왕', 0, -7.6, {ry: 0}); me(0, 5.5); W.follow(game.me, 7);
    lamps = [[1.5, -7], [1.9, -4.6], [1.9, -2.3], [1.9, .3]].map(([x, z], i) => { const y = STEP(z); cyl(.05, .14, 1, '#3a2417', x, y + .5, z); const l = W.lantern(x, y + 1.25, z, '#6b6358'); l.lampMat.emissiveIntensity = .1; l.halo.material.opacity = 0; l.base = l.position.clone(); return l; });
  });
  await narr('양나라 궁궐. 긴 계단 위에 혜왕이 서 있다.');
  roam(7); goal('계단을 올라 왕 앞으로 가세요'); await meet(king, '혜왕', {h: 1.15}); goal();
  await say(king, '노인께서 천 리를 멀다 않고 오셨으니, 내 나라를 이롭게 할 방법이 있겠지요?'); await say(game.me, '왕께서는 하필 이익을 말씀하십니까. 인의가 있을 뿐입니다.');
  game.me.snapTo(-2.2, -6.4, 1.2); king.turn(game.me); W.shot([-3.4, 3.8, 7.2], [.7, 1.8, -3.6], {w: 6.4}); const seen = new Set();
  const light = async (kind) => {
    U.clearMarks(); const col = kind === '이익' ? '#e0321c' : '#ffb84a', words = kind === '이익' ? ['어떻게 내 나라를 이롭게 할까', '어떻게 내 집안을 이롭게 할까', '어떻게 내 몸을 이롭게 할까', '어떻게 내 몸을 이롭게 할까'] : ['인의', '인의', '인의', '인의'];
    for (let i = 0; i < 4; i++) { const l = lamps[i]; l.lampMat.emissive.set(col); l.halo.material.color.set(col); await tween(.5, k => { l.lampMat.emissiveIntensity = k * 2; l.halo.material.opacity = k * .85; }); mark(() => l.position.clone().setY(l.position.y + (i ? .35 : .95)), `${roles[i]}: ${words[i]}`, {cls: kind === '이익' ? 'bad' : 'good'}); await sleep(.55); }
    await tween(1.6, k => lamps.forEach((l, i) => { if (kind === '이익') { const s = 1 + Math.sin(k * 14 + i * 2) * .35 * k; l.scale.setScalar(s); l.position.x = l.base.x + Math.sin(k * 22 + i) * .12 * k; } else l.halo.scale.setScalar(1.6 + k * 1.4); }));
    await narr(kind === '이익' ? '위아래가 서로 이익을 다투니, 등불이 서로의 불을 빼앗으며 나라가 위태로워진다.' : '인의의 등불은 옆 사람까지 비춘다. 어진 사람이 어버이를 버리거나, 의로운 사람이 임금을 저버리는 일은 없다.');
    U.clearMarks(); lamps.forEach(l => { l.scale.setScalar(1); l.position.copy(l.base); l.halo.scale.setScalar(1.6); l.halo.material.opacity = 0; l.lampMat.emissiveIntensity = .1; });
  };
  while (seen.size < 2) { const i = await U.pick('왕의 등불에 무엇을 켤까? 두 가지를 모두 켜 보세요.', ['이익', '인의'].filter(k => !seen.has(k)).map(k => `‘${k}’ 등불 켜기`)); const k = ['이익', '인의'].filter(k => !seen.has(k))[i]; await light(k); seen.add(k); }
  await qi();
}
async function qi() {
  let king, ppl, thief, cage, plots, teacher; const row = [-3.3, -2.2, -1.1, 0];
  await fade(() => {
    W.reset({sky: {top: '#46678f', mid: '#d8b98f', low: '#f3d9ad', sunPos: [6, 5, 6], light: '#ffe6c0', power: 2.8, amb: 1.7, ambSky: '#e0e4f2', ambGround: '#a58259', disc: false}, bounds: 7});
    W.ground((x, z) => z < -3.5 && Math.abs(x) < 9 ? '#bdb09c' : '#bf9f6e'); W.hills('#a09078', {r: 64, h: 15});
    box(20, 4.6, 1, '#b8a68c', 0, 2.3, -9); box(20.4, .4, 1.4, '#6b5a4a', 0, 4.7, -9); box(3.6, 3.7, 1.1, '#7a231d', 0, 1.85, -8.95); for (const x of [-.9, .9]) box(1.6, 3.3, .1, '#94302a', x, 1.7, -8.35); for (let i = 0; i < 18; i++) mesh(new T.IcosahedronGeometry(.07, 0), '#d6a53c', -1.5 + (i % 6) * .6, .8 + Math.floor(i / 6) * .9, -8.27); box(7, .5, 2.8, '#3e5f5a', 0, 5.1, -9); box(5.6, 1.5, 1.6, '#8f2c25', 0, 6, -9); const roof = mesh(new T.ConeGeometry(5.6, 1.9, 4), '#46524f', 0, 7.7, -9); roof.rotation.y = Math.PI / 4; roof.scale.z = .5; for (const x of [-3, 3]) W.lantern(x, 3.4, -8.2);
    for (const [x, y] of [[3.6, .3], [4.3, .3], [3.95, .75]]) mesh(new T.IcosahedronGeometry(.4, 1), '#cdb384', x, y, -5.2);
    plots = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = -2.75 + i * 1.1, z = .75 + j * 1.35; box(.95, .1, 1.3, '#7c5a3c', x, .04, z); const s = W.sprout(x, .08, z, .85); s.set({grow: .05, wilt: .8}); plots.push(s); }
    king = new Char('king', 'king', '선왕', 1.9, -5.6, {ry: -.3}); me(.3, -4.3, .7); ppl = [['elder', null], ['mencius', 'robe_rust'], ['elder', 'hemp_slate'], ['child', null]].map(([m, t], i) => new Char(m, t, '백성', row[i], -1.4 + (i % 2) * .5, {ry: 2.6}));
    thief = new Char('mencius', 'robe_rust', '백성', 4.4, -3.4, {ry: 0, hat: 'scarf'}); teacher = new Char('mencius', 'robe_plum', '선생', -8, -6.5, {hat: 'clerk'});
    cage = W.group(0, 7, 0); for (let i = 0; i < 9; i++) for (const z of [-.8, .9]) cyl(.035, .035, 2.3, '#3b3f47', -4 + i * .56, 1.15, z, {to: cage, seg: 6}); for (const z of [-.8, .9]) for (const y of [.1, 2.25]) box(4.7, .08, .08, '#3b3f47', -1.75, y, z, {to: cage}); cage.position.z = -1.2; cage.visible = false;
    W.shot([-1.6, 3, 7.6], [0, 1.2, -2.6], {w: 7});
  });
  await narr('제나라. 선왕의 궁 앞에 굶주린 백성이 줄지어 있다.'); mark(thief, '곡식을 훔치다 붙잡혔다', {cls: 'bad'}); await narr('한 사람이 곡식을 훔치다 붙잡힌다. 백성에게는 밭이 있어도 농사지을 틈이 없다.'); U.clearMarks();
  const hungry = () => [ppl[0], ppl[2]].map(p => mark(p, '배고프다…', {cls: 'bad'}));
  await ask('세 가지 정책 가운데 무엇을 먼저 펼까?', [
    {t: '엄한 형벌로 도둑질을 막는다', id: 7, fx: async () => { cage.visible = true; await tween(.9, k => { cage.position.y = lerp(7, 0, k * k); }); hungry(); await sleep(1.3); }, undo: async () => { U.clearMarks(); cage.visible = false; cage.position.y = 7; }, fb: '감옥만 찬다.\n죄에 빠지게 해 놓고 처벌하는 것은 백성을 그물로 잡는 일이다.'},
    {t: '도덕 교육을 한다', id: 7, fx: async () => { await teacher.go(-2, -3.6, 4.5); teacher.face = 0; teacher.say(true); hungry(); await sleep(1.8); teacher.say(false); }, undo: async () => { U.clearMarks(); later(teacher.go(-8, -6.5, 3)); }, fb: '백성은 배가 고파 듣지 못한다.\n일정한 생업(항산) 없이도 한결같은 마음(항심)을 지니는 것은 오직 선비만 할 수 있다.'},
    {t: '일정한 생업을 보장한다', ok: 1, fx: async () => { W.shot([-1.6, 3.8, 8.6], [0, .6, .4], {w: 6.4}); await tween(2, k => plots.forEach((p, i) => p.set({grow: .05 + k * .9, wilt: Math.max(0, .8 - k * 1.6)}))); }, fb: '밭이 살아난다. 항산(恒産)이 있어야 항심(恒心)이 있다.'}]);
  await U.pick('이제 백성이 먹고살 수 있다. 다음으로 무엇을 할까?', ['도덕 교육을 한다']); W.shot([-1.6, 3, 7.6], [-.6, 1.2, -2.4], {w: 7}); await teacher.go(-2, -3.6, 4.5); teacher.face = 0; teacher.say(true); ppl.forEach(p => p.turn(teacher)); mark(ppl[1], '이제 귀에 들어옵니다', {cls: 'good'}); await sleep(1.5); await narr('같은 가르침이지만 이번에는 효과가 난다. 순서가 중요하다. 백성에게는 항산이 먼저다.'); U.clearMarks(); teacher.say(false);
  game.me.go(.4, -5.2, 2); await sleep(.8); face(game.me, king); W.frame(game.me, king, {}); await say(king, '탕왕은 걸을 내쫓고 무왕은 주를 쳤다고 하오. 신하가 임금을 죽여도 되오?');
  await ask('선왕에게 무엇이라 답할까?', [
    {t: '“어떤 경우에도 임금을 거역할 수 없습니다.”', id: 8, tag: '맹자와 다른 생각', fb: '맹자는 백성이 가장 귀하고 임금은 가볍다고 했다.'},
    {t: '“백성의 마음에 들지 않으면 언제든 바꾸면 됩니다.”', id: 8, fb: '단순한 불만이 기준이 아니다. 인의를 해쳤는지가 기준이다.'},
    {t: '“인의를 해친 자는 임금이 아니라 한 사내일 뿐입니다.”', ok: 1, fb: '한 사내인 주를 처벌했다는 말은 들었어도, 임금을 죽였다는 말은 듣지 못했습니다.'}]);
  await narr('힘으로 인을 가장하면 패도(霸道), 덕으로 인을 행하면 왕도(王道)다. 패도는 사람을 굴복시키고, 왕도는 마음으로 따르게 한다.');
  await card('왕도', '王道', '힘이 아니라 덕으로 인을 행하는 정치. 백성이 마음으로 따른다.', '『맹자』 공손추 상'); await card('항산과 항심', '恒産 恒心', '백성은 일정한 생업이 있어야 한결같은 마음을 지닌다. 생업 없이도 가능한 것은 선비뿐이다.', '『맹자』 양혜왕 상'); await card('역성혁명', '易姓革命', '인의를 해친 폭군은 이미 군주의 자격을 잃었다. 단순한 불만은 이유가 되지 않는다.', '『맹자』 양혜왕 하');
}

// ── 5장 ──
const CARDS5 = [['선한 마음을 타고난다', 0], ['예로 타고난 본성을 변화시켜야 한다', 1], ['누구나 성인이 될 수 있다', 2], ['끊임없는 수양이 필요하다', 2], ['수양은 본래의 마음을 지키고 넓히는 일이다', 0], ['도덕은 성인이 만든 예를 배워서 이룬다', 1]];
async function ch5() {
  let xun, wood, beam; const pk = (x, z) => 13 * Math.exp(-(x * x + (z + 24) ** 2) / 55) + Math.max(0, Math.hypot(x, z + 6) - 30) * .1; const pl = (x, z) => { const t = Math.min(1, Math.max(0, (-z - 1) / 19)), c = Math.sin(t * Math.PI) * 5.2; return [Math.abs(x + c), Math.abs(x - c), z < 0 && z > -22]; };
  await fade(() => {
    W.reset({sky: {top: '#6d86a0', mid: '#c4cfd2', low: '#dfe3dd', sunPos: [-5, 6, 6], light: '#fff3df', power: 2.4, amb: 2, ambSky: '#eef3f6', ambGround: '#8f8d72', disc: false, fog: [12, 46]}, height: pk, bounds: 7});
    W.ground((x, z) => { const [a, b, on] = pl(x, z); return z >= 0 && Math.abs(x) < 1.2 ? '#b89d72' : on && a < .9 ? '#9a7d50' : on && b < .9 ? '#b9b6ad' : pk(x, z) > 6 ? '#8f978a' : '#74895a'; }, {size: 90, seg: 110}); W.hills('#a9b8b6', {r: 60, h: 20});
    const ts = []; for (let g = 0; ts.length < 34 && g < 800; g++) { const x = rnd(-14, -1.5), z = rnd(-20, 3); const [a, b, on] = pl(x, z); if ((!on || (a > 1.6 && b > 1.6)) && !ts.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.7) && (x < -3.5 || z < -5)) ts.push([x, z, rnd(.9, 1.6)]); } W.trees(ts, {leaf: ['#4f7a4a', '#6b9450', '#3f6a45']});
    for (let i = 0; i < 26; i++) { const z = -1.2 - i * .75, t = (-z - 1) / 19, x = Math.sin(t * Math.PI) * 5.2; box(1.5, .14, .6, i % 2 ? '#c9c6bd' : '#b5b2a8', x, pk(x, z) + .04, z, {ry: rnd(-.05, .05)}); } for (const [x, z] of [[4.2, -2.4], [6.6, -5], [6.9, -9]]) { cyl(.2, .26, 1.1, '#bdb9ae', x, pk(x, z) + .5, z, {seg: 6}); box(.6, .16, .6, '#a5a197', x, pk(x, z) + 1.1, z); }
    W.grass(2550, 14, (x, z) => { const [a, b, on] = pl(x, z); return !(on && (a < 1 || b < 1)) && !(z >= 0 && Math.abs(x) < 1.3); }, {colors: ['#6d8a4a', '#8a9a58', '#557a45']});
    const g = W.group(4.1, 0, .3); for (const x of [-1, 1]) { box(.12, .8, .5, '#6b4629', x, .4, 0, {to: g}); box(.16, .5, .12, '#4e3320', x, 1, .16, {to: g}); box(.16, .5, .12, '#4e3320', x, 1, -.16, {to: g}); } box(2.4, .1, .3, '#7a5130', 0, .75, 0, {to: g}); W.world.solids.push({x: 4.1, z: .3, r: 1.2});
    wood = mesh(new T.BufferGeometry(), '#c08a4e', 0, 0, 0, {to: g}); wood.bend = k => { wood.geometry.dispose(); wood.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([V(-1.35, .95, 0), V(-.6, .95 + .5 * k, .1 * k), V(.1, .95 - .12 * k, -.1 * k), V(.75, .95 + .42 * k, 0), V(1.35, .95 + .1 * k, 0)]), 24, .085, 7); }; wood.bend(1);
    me(0, 6); xun = new Char('elder', 'hemp_white', '순자', 1.75, -.5, {ry: .2}); W.follow(game.me);
    beam = W.glow(0, 14.4, -24, '#fff0b0', .01); W.motes(40, 9, '#ffffff', {size: .09, rise: .05});
  });
  await narr('게임 각색\n두 사람이 실제로 만나 토론했다는 뜻이 아니다. 여기서는 두 생각을 한자리에 놓아 본다.'); roam(); goal('굽은 나무를 다듬는 순자에게 가세요'); await meet(xun, '순자', {at: [.1, -.3]}); goal();
  await say(xun, '사람은 날 때부터 이익을 좋아하고 남을 시샘하오. 그대로 두면 다툼이 일어나오. 선은 위(僞)에서 나오는 것이오.');
  await ask('순자가 말한 ‘위(僞)’는 무엇인가?', [
    {t: '거짓으로 꾸민 선', id: 9, fb: '순자: “겉치레를 말한 것이 아니오. 사람의 노력으로 이룬다는 뜻이오.”'},
    {t: '의식적으로 하는 노력', ok: 1, fx: async () => { W.shot([3.6, 2, 5.4], [3.5, .95, .2], {w: 3.8}); await sleep(.5); await tween(1.8, k => wood.bend(1 - k)); }, fb: '굽은 나무가 틀에 대어져 곧게 펴진다.\n본성을 변화시켜 인위를 일으킨다. 화성기위(化性起僞)다.'}]);
  W.frame(game.me, xun, {});
  await ask('순자에게 사람은 선해질 수 있는가?', [
    {t: '본성이 악하므로 불가능하다', id: 10, fb: '순자: “그렇다면 내가 왜 예를 가르치겠소? 길 가는 사람도 우임금처럼 될 수 있소.”'},
    {t: '예를 배우고 익히면 누구나 가능하다', ok: 1, fx: async () => { W.shot([0, 5.5, 9], [0, 5.5, -16], {w: 13}); W.scene.fog.far = 90; await tween(2, k => beam.scale.setScalar(.01 + k * 9)); }, fb: '숲길과 돌길, 두 길이 산꼭대기에서 만난다. 방법은 달라도 누구나 성인이 될 수 있다는 점은 맹자와 같다.'}]);
  W.frame(game.me, xun, {});
  { let rest = [...CARDS5.keys()].sort(() => Math.random() - .5); const put = [[], [], []], bins = ['맹자만', '순자만', '둘 다'];
    while (rest.length) {
      const el = U.show(`<p class="q">누구의 생각일까? 문장을 알맞은 칸에 놓으세요. (${6 - rest.length}/6)</p><div class="chips"><button class="chip sel">${U.esc(CARDS5[rest[0]][0])}</button></div><div class="bins">${bins.map((b, i) => `<button class="drop" data-b="${i}"><b>${b}</b>${put[i].map(k => `<span>${U.esc(CARDS5[k][0])}</span>`).join('')}</button>`).join('')}</div>`);
      const b = await wait(ok => { U.dragDrop(el, (c, z) => ok(+z.dataset.b)); el.querySelectorAll('.drop').forEach(z => z.onclick = () => ok(+z.dataset.b)); }); const k = rest[0], a = CARDS5[k][1];
      if (b === a) { put[a].push(k); rest.shift(); U.chime(); } else { U.miss(k === 0 || k === 4 ? 3 : 10); await U.feedback(false, '다시 살펴보기', ['맹자는 선한 마음을 타고나며, 그 마음을 지키고 넓혀야 한다고 보았다.', '순자는 타고난 본성을 성인이 만든 예로 변화시켜야 한다고 보았다.', '출발점은 달라도, 수양이 필요하고 누구나 성인이 될 수 있다는 점은 두 사람이 같다.'][a], '다시 놓기'); if (rest.length > 1) rest.push(rest.shift()); }
    } U.hidePanel(); }
  await say(xun, '배우지 않아도 선하다면, 스승과 예는 왜 필요하오?'); await say(game.me, '씨앗이 있다고 밭을 버려둡니까? 돌보지 않으면 산도 민둥산이 됩니다.'); await say(xun, '나는 그것이 씨앗이 아니라 깎아야 할 나무라고 보오.');
  W.shot([0, 5.5, 9], [0, 5.5, -16], {w: 13}); const i = await U.pick('두 사람의 답은 여기서 갈린다. 당신은 어느 쪽에 더 가까운가? (정답 없음)', ['맹자: 씨앗을 돌보듯', '순자: 나무를 다듬듯', '아직 정하지 못했다']); U.save.side = ['맹자', '순자', ''][i]; U.store();
  await narr(['당신은 숲길로 들어선다. 순자의 반론에 어떻게 답할지 생각하며 걷는다.', '당신은 돌길로 들어선다. 맹자의 반론에 어떻게 답할지 생각하며 걷는다.', '당신은 갈림길에 잠시 더 머문다. 묻는 동안에도 생각은 자란다.'][i]);
}

// ── 귀환 ──
async function home() {
  await fade(() => { W.reset({sky: {top: '#8fb8dd', mid: '#dbe9f0', low: '#f5f0e2', sunPos: [-6, 5, 5], light: '#fff1d8', power: 2.4, amb: 2, ambSky: '#ffffff', ambGround: '#b39b7a', disc: false}, bounds: 4}); box(14, .1, 14, '#c9a97c', 0, -.05, 0); box(14, 5, .2, '#efe9da', 0, 2.5, -5); box(6, 1.9, .1, '#2f5a4a', 0, 2.3, -4.85); box(6.3, .1, .16, '#8a6a45', 0, 1.3, -4.8); for (const x of [-3, -1, 1, 3]) for (const z of [-2.4, -.4]) { box(1.1, .06, .7, '#dcb988', x, .8, z); for (const a of [-.45, .45]) box(.06, .8, .6, '#7d8792', x + a, .4, z); box(.6, .06, .5, '#c79a62', x, .5, z + .75); box(.6, .6, .06, '#c79a62', x, .85, z + 1); } W.shot([2.4, 2.4, 5.4], [0, 1.3, -1.5], {w: 5}); });
  await narr('오늘의 교실. 휴대폰에 알림이 뜬다.');
  const S = U.SPROUT, msgs = [['#c98a5a', '민재', '<svg class="photo" viewBox="0 0 170 112" role="img" aria-label="한 친구를 놀리려고 올린, 흐리게 가린 사진"><defs><filter id="bl"><feGaussianBlur stdDeviation="5"/></filter></defs><rect width="170" height="112" fill="#b9c3d2"/><g filter="url(#bl)"><rect y="70" width="170" height="42" fill="#8d9bb1"/><circle cx="85" cy="46" r="21" fill="#e3b591"/><path d="M62 44c0-34 46-34 46 0-8-12-38-12-46 0z" fill="#2d2a33"/><path d="M45 112c0-46 80-46 80 0z" fill="#4d6fa8"/></g></svg>'], ['#6d8fc4', '하린', 'ㅋㅋㅋㅋ 표정 봐'], ['#8fae5f', '도윤', 'ㅋㅋㅋㅋㅋㅋ'], ['#b879a8', '서아', '저장했다 ㅋㅋ']];
  const el = U.openOver(`<div class="phone"><header>3반 단체 채팅방</header>${msgs.map(([c, n, t]) => `<div class="msg"><div class="av" style="background:${c}">${S}</div><div><small>${n}</small><p>${t}</p></div></div>`).join('')}</div><p id="ht">단체 채팅방에 한 친구를 놀리는 사진이 올라왔고, 웃음이 이어진다. 당신은 화면을 보고 순간 멈칫한다.</p><button class="btn" id="eye">맹자의 눈 켜기</button>`);
  await wait(ok => { el.querySelector('#eye').onclick = ok; }); el.querySelector('.phone').classList.add('eye'); U.chime(); el.querySelector('#ht').textContent = '웃고 있는 사람들에게도 희미한 싹이 보인다. 싹이 없는 사람은 없다.'; el.querySelector('#eye').textContent = '사유 노트 쓰기'; await sleep(.2); await wait(ok => { el.querySelector('#eye').onclick = ok; });
  await notes();
}
export const QS = ['멈칫한 마음은 사단 중 무엇이며, 왜 그렇게 생각하는가?', '웃고 있는 친구들을 맹자는 어떻게 설명할까? 순자는?', '맹자라면 무엇을 하라고 할까? 나는 동의하는가?'], CHK = ['측은, 수오, 사양, 시비 중 고른 마음의 뜻이 맞는가?', '맹자의 설명에 ‘본성이 악해서’라는 말이 들어가지 않았는가?', '마음을 느낀 데서 그치지 않고 넓히는 행동(확충)까지 썼는가?'];
export async function notes(btn = '확인 문제로') {
  const el = U.openOver(`<h2>사유 노트</h2><p class="note">의견은 채점하지 않습니다. 쓴 글은 이 기기에만 저장됩니다.</p><br>${QS.map((q, i) => `<label for="n${i}">${i + 1}. ${q}</label><textarea id="n${i}"></textarea>`).join('')}<h3>스스로 점검</h3>${CHK.map((c, i) => `<label class="chk"><input type="checkbox" id="k${i}"><span>${c}</span></label>`).join('')}<details class="sample"><summary>예시 답 보기 (먼저 써 본 뒤에)</summary><p style="margin-top:8px">친구의 고통에 마음이 아팠다면 측은지심, 놀리는 행동이 부끄럽고 미웠다면 수오지심이다. 맹자는 웃는 친구들도 그 마음이 없는 것이 아니라 분위기에 휩쓸려 잃었다고 볼 것이다. 순자는 욕구를 그대로 둔 결과이니 규범을 세우고 익혀야 한다고 볼 것이다.</p></details><button class="btn alt" id="cp">노트 복사하기</button><button class="btn" id="nx">${btn}</button>`);
  QS.forEach((_, i) => { const t = el.querySelector('#n' + i); t.value = U.save.notes[i] || ''; t.oninput = () => { U.save.notes[i] = t.value; U.store(); }; }); CHK.forEach((_, i) => { const c = el.querySelector('#k' + i); c.checked = !!U.save.checks[i]; c.onchange = () => { U.save.checks[i] = c.checked; U.store(); }; });
  el.querySelector('#cp').onclick = async e => { const txt = QS.map((q, i) => `${i + 1}. ${q}\n${U.save.notes[i] || ''}`).join('\n\n'); try { await navigator.clipboard.writeText(txt); e.target.textContent = '복사했습니다'; } catch { e.target.textContent = '복사가 막혔습니다. 글을 길게 눌러 복사하세요'; } };
  await wait(ok => { el.querySelector('#nx').onclick = ok; }); U.closeOver();
}

export const CH = [
  {t: '우물 앞에서', k: '문헌의 비유를 재현한 각색', run: ch1}, {t: '네 개의 싹', k: '게임 각색 · 사단과 조장은 문헌 기록', run: ch2}, {t: '벌거숭이 산', k: '문헌 기록 · 장소는 각색', run: ch3},
  {t: '왕의 물음', k: '문헌 기록 바탕 · 정책은 각색', run: ch4}, {t: '갈림길', k: '게임 각색 · 가상의 만남', run: ch5}, {t: '귀환', k: '오늘의 교실', run: home}];

export const parts = {field, qi, notes};
