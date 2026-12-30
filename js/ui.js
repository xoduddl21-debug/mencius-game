// 화면과 조작: 대화, 선택지, 카드 놓기, 표식, 저장
import * as W from './world.js';
export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let kbd = false; addEventListener('keydown', () => { kbd = true; }, true); addEventListener('pointerdown', () => { kbd = false; }, true);
const panel = $('#panel'), goalEl = $('#goal'), marks = $('#marks'), over = $('#over'), fadeEl = $('#fade');

// ── 저장 ──
const KEY = 'saui-mencius-1';
const blank = () => ({ch: 0, done: [], cards: [], wrong: {}, notes: ['', '', ''], checks: [], side: '', quiz: null, sound: false, big: false, calm: false});
export const save = blank();
export const wipe = () => { Object.assign(save, blank()); try { localStorage.removeItem(KEY); } catch {} };
export function load(extra) { try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} if (extra && extra.cards) Object.assign(save, extra); }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ── 장 이동 시 진행 중인 기다림을 모두 끊는다 ──
const pend = new Set(); export class Abort extends Error {}
export const wait = fn => new Promise((ok, no) => { const end = () => { pend.delete(no); }; pend.add(no); fn(v => { end(); ok(v); }); });
export function abortAll() { const l = [...pend]; pend.clear(); l.forEach(f => f(new Abort())); clearMarks(); hidePanel(); goal(); closeOver(); beat(false); $('#view').classList.remove('rewind'); }
export const sleep = s => wait(r => setTimeout(r, s * 1000));
export const tween = (s, f) => wait(r => { if (W.opts.calm) { f(1); return r(); } let t = 0; const off = W.onTick(dt => { t = Math.min(1, t + dt / s); f(t * t * (3 - 2 * t)); if (t === 1) { off(); r(); } }); });

// ── 소리 ──
const aud = n => { const a = new Audio(`assets/${n}.mp3`); a.preload = 'auto'; return a; };
const S = {music: aud('music'), heart: aud('heart'), chime: aud('chime')}; S.music.loop = S.heart.loop = true; S.music.volume = .35; S.heart.volume = .9; S.chime.volume = .5;
let beating = false;
export function sound(on) { save.sound = on; store(); $('#sndBtn').setAttribute('aria-pressed', on); $('#sndBtn').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); if (on) { S.music.play().catch(() => {}); if (beating) S.heart.play().catch(() => {}); } else for (const a of Object.values(S)) a.pause(); }
export const chime = () => { if (save.sound) { S.chime.currentTime = 0; S.chime.play().catch(() => {}); } };
export function beat(on) { beating = on; $('#vig').classList.toggle('beat', on); if (on && save.sound) { S.heart.currentTime = 0; S.heart.play().catch(() => {}); } else S.heart.pause(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const a of Object.values(S)) a.pause(); else if (save.sound) { S.music.play().catch(() => {}); if (beating) S.heart.play().catch(() => {}); } });

// ── 대화창 ──
const side = matchMedia('(min-width:760px) and (orientation:landscape),(max-height:480px)');
const measure = () => { if (panel.hidden) return W.setPad(0, 0); side.matches ? W.setPad(panel.offsetWidth + 16, 0) : W.setPad(0, panel.offsetHeight - 40); };
new ResizeObserver(measure).observe(panel); addEventListener('resize', measure);
export function show(html) { const was = panel.hidden; panel.hidden = false; panel.innerHTML = html; panel.scrollTop = 0; if (was) { panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); } measure(); return panel; }
export function hidePanel() { panel.hidden = true; panel.innerHTML = ''; measure(); }
const speakers = () => W.chars;
export const say = (who, text, btn = '다음') => {
  const name = who?.name ?? who; for (const c of speakers()) c.say(c === who);
  show(`${name ? `<b class="who">${esc(name)}</b>` : ''}<p class="line ${name ? '' : 'narr'}">${esc(text)}</p><button class="next">${esc(btn)}</button>`);
  return wait(r => { const go = () => { panel.onclick = null; for (const c of speakers()) c.say(false); hidePanel(); r(); }; panel.onclick = go; panel.querySelector('.next')[kbd ? 'focus' : 'valueOf']({preventScroll: true}); });
};
export const miss = id => { if (id) { save.wrong[id] = (save.wrong[id] || 0) + 1; store(); } };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export async function feedback(ok, tag, text, btn) { show(`<span class="tag ${ok ? 'ok' : ''}">${esc(tag)}</span><p class="line">${esc(text)}</p><button class="next">${esc(btn)}</button>`); await wait(r => { const b = panel.querySelector('.next'); b[kbd ? 'focus' : 'valueOf']({preventScroll: true}); b.onclick = () => { hidePanel(); r(); }; }); }
// 선택지: {t 문구, ok, id 헷갈림 번호, fb 반응, fx 장면 변화, tag}
export async function ask(q, options, who) {
  const list = shuffle(options), tried = new Set(); if (who) for (const c of speakers()) c.say(false);
  for (;;) {
    show(`<p class="q" tabindex="-1">${esc(q)}</p><div class="opts">${list.map((o, i) => `<button data-i="${i}" ${tried.has(i) ? 'disabled' : ''}>${esc(o.t)}</button>`).join('')}</div>`);
    const i = await wait(r => panel.querySelectorAll('.opts button').forEach(b => b.onclick = () => r(+b.dataset.i))); const o = list[i]; hidePanel();
    if (!o.ok) miss(o.id);
    if (o.fx) await o.fx();
    if (o.ok) { chime(); if (o.fb) await feedback(true, '맞습니다', o.fb, '다음'); return o; }
    tried.add(i); await feedback(false, o.tag ?? '헷갈리기 쉬운 곳', o.fb, '다시 고르기'); if (o.undo) await o.undo();
  }
}
// 채점하지 않는 고르기
export const pick = (q, list) => { show(`<p class="q">${esc(q)}</p><div class="opts">${list.map((t, i) => `<button data-i="${i}">${esc(t)}</button>`).join('')}</div>`); return wait(r => panel.querySelectorAll('.opts button').forEach(b => b.onclick = () => { hidePanel(); r(+b.dataset.i); })); };

// ── 끌어다 놓기(누르기로도 가능) ── 놓은 칸 번호를 돌려준다. canvas에 놓아도 0번 칸으로 친다.
export function dragDrop(root, onDrop, sceneDrop = false) {
  let sel = null; const zones = () => [...root.querySelectorAll('.drop')], zoneAt = (x, y) => zones().find(z => { const r = z.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || (sceneDrop && y < root.getBoundingClientRect().top - 10 ? zones()[0] : null);
  const choose = c => { sel?.classList.remove('sel'); sel = c === sel ? null : c; sel?.classList.add('sel'); zones().forEach(z => z.classList.toggle('hover', !!sel)); };
  root.querySelectorAll('.chip').forEach(c => {
    c.onpointerdown = e => {
      const sx = e.clientX, sy = e.clientY; let fly = null; c.setPointerCapture(e.pointerId);
      c.onpointermove = m => { if (!fly && Math.hypot(m.clientX - sx, m.clientY - sy) > 8) { fly = c.cloneNode(true); fly.classList.add('fly'); document.body.append(fly); c.style.opacity = .3; } if (fly) { fly.style.left = m.clientX + 'px'; fly.style.top = m.clientY + 'px'; const z = zoneAt(m.clientX, m.clientY); zones().forEach(q => q.classList.toggle('hover', q === z)); } };
      const end = m => { c.onpointermove = c.onpointerup = c.onpointercancel = null; c.style.opacity = ''; zones().forEach(q => q.classList.remove('hover')); if (fly) { fly.remove(); c.dragged = true; const z = m.type === 'pointerup' && zoneAt(m.clientX, m.clientY); if (z) onDrop(c, z); } };
      c.onpointerup = c.onpointercancel = end;
    };
    c.onclick = () => { if (c.dragged) { c.dragged = false; return; } const only = zones().length === 1; if (only) onDrop(c, zones()[0]); else choose(c); };
  });
  zones().forEach(z => z.onclick = () => { if (sel) { const c = sel; choose(c); onDrop(c, z); } });
}

// ── 목표, 표식 ──
export const goal = t => { goalEl.hidden = !t; goalEl.textContent = t || ''; };
const live = new Set();
export function mark(target, label, o = {}) {        // target: Char | Vector3 | ()=>Vector3
  const el = document.createElement(o.onTap ? 'button' : 'i'); el.textContent = label; if (o.cls) el.className = o.cls; marks.append(el); if (o.onTap) el.onclick = o.onTap;
  const m = {el, pos: () => typeof target === 'function' ? target() : target.root ? W.V(target.root.position.x, target.root.position.y + target.h + .28, target.root.position.z) : target, kill() { el.remove(); live.delete(m); }}; live.add(m); place(m); return m;
}
const place = m => { const p = W.project(m.pos()); const w = m.el.offsetWidth, h = m.el.offsetHeight, x = Math.max(6, Math.min(innerWidth - w - 6, p.x - w / 2)), y = Math.max(60, p.y - h - 6); m.el.style.transform = `translate(${x}px,${y}px)`; m.el.style.visibility = p.vis || m.el.className === 'hot' ? '' : 'hidden'; };
W.hooks.frame = () => live.forEach(place);
export const clearMarks = () => [...live].forEach(m => m.kill());

// ── 화면 전환, 겹침 화면 ──
export async function fade(fn) { fadeEl.classList.add('on'); await sleep(W.opts.calm ? .05 : .48); await fn?.(); W.cut(); await sleep(.12); fadeEl.classList.remove('on'); }
export function openOver(html, cls = '') { over.className = cls; over.hidden = false; over.innerHTML = `<div>${html}</div>`; over.scrollTop = 0; $('#view').inert = marks.inert = true; return over; }
export function closeOver() { over.hidden = true; over.innerHTML = ''; $('#view').inert = marks.inert = false; }
export const SPROUT = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44V22" stroke="#4d8a24" stroke-width="4" stroke-linecap="round"/><path d="M24 25C24 13 15 9 5 10c0 11 8 16 19 15z" fill="#7fc241"/><path d="M24 21C24 9 33 4 43 6c0 11-8 16-19 15z" fill="#a9dc62"/></svg>';
export const card = (name, han, text, src) => {
  if (!save.cards.some(c => c[0] === name)) save.cards.push([name, han, text, src]); store(); chime();
  openOver(`<div class="got">${SPROUT}<h2>${esc(name)}</h2><p class="han">${esc(han)}</p><p style="margin-top:12px">${esc(text)}</p><p class="src">${esc(src)}</p><button class="btn">카드 받기</button></div>`, 'dim');
  return wait(r => { const b = over.querySelector('.btn'); b[kbd ? 'focus' : 'valueOf']({preventScroll: true}); b.onclick = () => { closeOver(); r(); }; });
};
