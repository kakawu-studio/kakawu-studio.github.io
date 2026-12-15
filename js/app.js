(async () => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T = (z, e) => `<span class="zh">${z}</span><span class="en">${e}</span>`;
const TL = o => o ? T(esc(o.zh), esc(o.en)) : '';
const isEN = () => document.documentElement.classList.contains('en');
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;

const [D, YL] = await Promise.all([
  fetch('data/site.json').then(r => r.json()),
  fetch('data/yanlisa.json').then(r => r.json())
]);
const EMAIL = D.contact.email;
const KC = {red:'#c7231f', yellow:'#f2b632', green:'#7f9a3a', blue:'#1f4aa8'};
const DIS = TL(D.brandNote);

/* ---------- sound ---------- */
let AC = null, sound = false, humG = null;
const SFX = {}, ONS = [2.58,2.86,3.16,3.44,3.72,4.02,4.3,4.6,4.88,5.18,5.88,6.36,6.68,6.84,7.0,7.16,7.32,7.48];
function audio(){ if (AC) return; try { AC = new (window.AudioContext||window.webkitAudioContext)(); humG = AC.createGain(); humG.gain.value = 0; const o = AC.createOscillator(); o.type='sawtooth'; o.frequency.value = 48; const f = AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value = 180; o.connect(f).connect(humG).connect(AC.destination); o.start(); } catch(_) { AC = null; } }
function loadSfx(){ if (!AC || SFX._l) return; SFX._l = 1; ['drumroll','shutter','wow','scream','clap','aww','sparkle','fanfare'].forEach(n => fetch('sfx/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).then(buf=>{SFX[n]=buf}).catch(()=>{})); }
function play(n, vol=.8, off=0, dur){ if (!sound||!AC||!SFX[n]) return false; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = SFX[n]; g.gain.value = vol; s.connect(g).connect(AC.destination); dur ? s.start(0,off,dur) : s.start(0,off); return true; }
function shutter(v=.5){ if (!sound||!AC||!SFX.shutter) return; play('shutter', Math.min(1,v*1.4), ONS[Math.floor(Math.random()*ONS.length)]-.01, .24); }
function setSound(on){ sound = on; $('#snd').setAttribute('aria-pressed', on); $('#snd').innerHTML = on ? T('聲音 開','SOUND ON') : T('聲音 關','SOUND OFF'); if (on){ audio(); loadSfx(); } if (AC && AC.state==='suspended') AC.resume(); if (humG) humG.gain.value = 0; }
$('#snd').onclick = () => setSound(!sound);

/* ---------- opening ticket ---------- */
const tk = $('#tk');
if (FINE && !RM) $('#ticket').addEventListener('pointermove', e => { const r = $('#ticket').getBoundingClientRect(); tk.style.setProperty('--ry', ((e.clientX-r.left)/r.width-.5)*18+'deg'); tk.style.setProperty('--rx', (.5-(e.clientY-r.top)/r.height)*12+'deg'); });
let entering = false, boost = 0;
function enter(withSound){ if (entering) return; entering = true; setSound(withSound);
  const go = () => { tk.classList.add('punched'); shutter(.8); const f = $('#flash'); f.classList.remove('go-f'); f.offsetWidth; f.classList.add('go-f'); if (sound) play('shutter',.9,2.5,2.8); play('wow',.75);
    setTimeout(() => { $('#show').scrollIntoView({behavior: RM?'auto':'smooth'}); boost = 600; entering = false; }, 950); };
  if (withSound){ const wait = () => { if (play('drumroll',.9)) setTimeout(go,1560); else if ((wait.n=(wait.n||0)+1) < 15) setTimeout(wait,100); else go(); }; wait(); } else go(); }
$('#enter').onclick = () => enter(true); $('#enter-m').onclick = () => enter(false);
$('.tk-big b').textContent = String(Object.keys(D.characters).length).padStart(2,'0');
$$('.tk-row b')[1].textContent = String(Object.keys(D.characters).length).padStart(2,'0');

/* ---------- runway ---------- */
const CH = D.characters, LOOKS = D.looks, N = LOOKS.length;
{ let s=''; for (let row=0; row<2; row++){ const y=row?200:150, r=row?34:26, gap=row?88:70; for (let x=-20+row*30; x<1260; x+=gap+Math.random()*16){ const hy=y-r*2.6-Math.random()*10, c=row?'#030203':'#0a0809'; s+=`<ellipse cx="${x}" cy="${hy}" rx="${r*.62}" ry="${r*.75}" fill="${c}"/><path d="M${x-r*1.4} ${y+20} Q${x-r*1.3} ${hy+r*.9} ${x} ${hy+r*.8} Q${x+r*1.3} ${hy+r*.9} ${x+r*1.4} ${y+20}Z" fill="${c}"/>`; } } $('#crowd').innerHTML = s; }
const models = $('#models');
models.innerHTML = LOOKS.map((L,i) => `<button class="look ${L.para?'para':''}" data-i="${i}" aria-label="${esc(CH[L.c].name)} ${esc(L.t.en)}"><img src="img/${esc(L.img)}.webp" alt="" draggable="false">${L.para?'':`<img class="refl" src="img/${esc(L.img)}.webp" alt="" aria-hidden="true" draggable="false">`}<span class="shadow"></span><span class="tag">LOOK ${String(i+1).padStart(2,'0')} · ${esc(CH[L.c].name)}</span></button>`).join('');
const els = [...models.children];
$('#pdots').innerHTML = LOOKS.map(()=>'<i></i>').join('');
let H=320, GAP=420, TOTAL=N*GAP, W=innerWidth, off0=0, off=0, v=40, mv=0, lx=null, ly=null, lt=0, stop=false, focus=-1, running=false, target=null, last=performance.now();
function size(){ W = innerWidth; const vh = $('#show').clientHeight; H = Math.max(170, Math.min(430, vh*.47, W*.42)); GAP = Math.max(H*1.05, Math.min(W*.34, H*1.35)); TOTAL = N*GAP; els.forEach((el,i)=>el.style.setProperty('--h',(H*LOOKS[i].h)+'px')); }
function align(){ const w = els[0].offsetWidth || H*.8; off0 = -(W/2+GAP-w/2); off = off0; }
size(); align(); addEventListener('resize', () => { size(); align(); psize(); });
addEventListener('load', align);
const show = $('#show');
show.addEventListener('pointermove', e => { const t = performance.now(); if (lx!=null){ const d = Math.hypot(e.clientX-lx, e.clientY-ly), dt = Math.max(8,t-lt); mv = Math.min(2600, mv*.6+(d/dt*1000)*.4); } lx=e.clientX; ly=e.clientY; lt=t; }, {passive:true});
show.addEventListener('pointerleave', () => { lx = null; });
const step = n => { target = off0 + (Math.round((off-off0)/GAP)+n)*GAP; };
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
addEventListener('keydown', e => { if ($('#lift').open || $('#viewer').open || $('#home').hidden) return; const r = show.getBoundingClientRect(); if (r.top>innerHeight/2 || r.bottom<innerHeight/2) return; if (e.key==='ArrowRight') step(1); if (e.key==='ArrowLeft') step(-1); });
new IntersectionObserver(es => { running = es[0].isIntersecting; if (running){ last = performance.now(); requestAnimationFrame(loop); } }, {threshold:.15}).observe(show);
let flashT=0, scrT=0, clapped=0; const seen = new Set();
function loop(t){ if (!running) return; const dt = Math.min(.05,(t-last)/1000); last = t;
  mv *= Math.pow(.08,dt); boost *= Math.pow(.2,dt);
  let tv = RM ? 0 : (stop ? 0 : 28+mv*.5+boost);
  if (target!=null){ const d = target-off; tv = Math.sign(d)*Math.min(Math.abs(d)*4,1400); if (Math.abs(d)<1){ off = target; target = null; tv = 0; } }
  v += (tv-v)*Math.min(1, dt*(stop?8:3)); off += v*dt;
  $('#belt').style.setProperty('--a', ((((-off*.004)%2)+2)%2)+'deg');
  const cx = W/2; let best=-1, bd=1e9;
  els.forEach((el,i) => { const x = ((i*GAP-off)%TOTAL+TOTAL)%TOTAL, w = el.offsetWidth, px = x-GAP, c = px+w/2, dd = Math.abs(c-cx); if (dd<bd){ bd=dd; best=i; } const k = Math.max(0,1-dd/(W*.6)); el.style.transform = `translateX(${px}px) scale(${.86+.14*k})`; el.style.zIndex = Math.round(k*10); });
  els.forEach((el,i) => el.classList.toggle('lit', i===best && bd<GAP*.6));
  if (best!==focus){ focus = best; nowShow(best); if (sound){ seen.add(best); if (seen.size===N && !clapped){ clapped=1; play('clap',.6); } } }
  if (sound && Math.abs(v)>1100 && t-scrT>9000){ scrT=t; play('scream',.45); }
  $('#kmh').textContent = (Math.abs(v)/300).toFixed(1)+' km/h'; $('#gauge').style.width = Math.min(100,Math.abs(v)/9)+'%';
  if (humG && sound) humG.gain.value = Math.min(.05, Math.abs(v)/16000);
  flashT -= dt; if (flashT<=0 && !RM){ flashT = Math.max(.12,1.4-Math.abs(v)/700)*(.4+Math.random()); camera(); }
  requestAnimationFrame(loop); }
function camera(){ const f = document.createElement('i'); f.className='fx'; f.style.left=(Math.random()*100)+'%'; f.style.top=(72+Math.random()*24)+'%'; show.appendChild(f); setTimeout(()=>f.remove(),340); shutter(.12); }
function nowShow(i){ const L = LOOKS[i], n = $('#now'); [...$('#pdots').children].forEach((d,j)=>d.classList.toggle('on',j===i));
  $('#now-k').textContent = `LOOK ${String(i+1).padStart(2,'0')} / ${N} — ${isEN()?L.t.en.toUpperCase():L.t.zh}`;
  $('#now-n').textContent = CH[L.c].name; $('#now-q').innerHTML = T('「'+esc(L.q.zh)+'」','“'+esc(L.q.en)+'”');
  n.classList.remove('swap'); n.offsetWidth; n.classList.add('swap'); }
const lift = $('#lift');
models.addEventListener('click', e => { const b = e.target.closest('.look'); if (!b) return; const i = +b.dataset.i, L = LOOKS[i], C = CH[L.c]; stop = true; shutter(.6); setTimeout(()=>shutter(.4),120); play('wow',.6);
  $('#card').innerHTML = `<div class="pic"><img src="img/${esc(L.img)}.webp" alt="${esc(C.name)}"></div>
  <div class="info"><span class="mono" style="color:var(--mute)">LOOK ${String(i+1).padStart(2,'0')} / ${N} · ${TL(L.t)}</span>
  <h3>${esc(C.name)}</h3><div class="sub">${TL(C.sub)}</div><div class="q">${T('「'+esc(L.q.zh)+'」','“'+esc(L.q.en)+'”')}</div>
  <dl><dt>${T('造型','LOOK')}</dt><dd>${TL(L.o)}</dd><dt>${T('特徵','TRAITS')}</dt><dd><div class="chips">${C.traits.map(x=>`<span>${TL(x)}</span>`).join('')}</div></dd></dl>
  <div class="acts"><a class="btn fill" href="#ip-${L.c}" id="to-back">${T('進後台看所有造型 →','Backstage: every look →')}</a><button class="btn" id="back" type="button">${T('放回輸送帶','Put her back')}</button></div>
  <span class="mail">${T('角色授權與合作：','Licensing & collaborations: ')}${esc(EMAIL)}</span></div>`;
  lift.showModal(); $('#back').onclick = () => lift.close(); $('#to-back').onclick = () => lift.close(); });
lift.addEventListener('close', () => { stop = false; boost = 200; });
lift.addEventListener('click', e => { if (e.target===lift) lift.close(); });

/* ---------- sushi bar ---------- */
const DISH = (()=>{ const g={}; D.dishes.forEach(d=>(g[d.k]=g[d.k]||[]).push(d)); const o=[], ks=['red','blue','green','red','yellow','blue']; let n=0; while(o.length<D.dishes.length){ const k=ks[n++%ks.length]; if(g[k]&&g[k].length) o.push(g[k].shift()); } return o; })(), byId = Object.fromEntries(DISH.map(d=>[d.id,d]));
const KINDS = ['red','yellow','green','blue'];
const ROOM = {red:{who:'img/yy-office.webp'},yellow:{who:'img/xs-float.webp'},green:{who:'img/yl-knit.webp'},blue:{who:'img/yy-flight.webp'}};
const hasImg = d => d.img && d.t!=='note';
const short = d => (isEN()?d.en:d.zh);
const RING = KINDS.flatMap(k => D.dishes.filter(d=>d.k===k));
const RN = RING.length, STEP = 360/RN;
const t_stage = $('#stage'), t_ringEl = $('#wall'), t_star = $('#star'), t_discW = $('#discwrap'), t_discB = $('#discbase'), t_disc = $('#disc');
let t_rot = 0, t_vel = 0, t_target = 0, t_dragging = false, t_dx0 = 0, t_rot0 = 0, t_lastX = 0, t_lastT = 0, t_moved = 0, t_cur = -1, t_curK = '', t_anim = false;
let t_SW = 0, t_SH = 0, t_CX = 0, t_CY = 0, t_RX = 0, t_RY = 0, t_CW = 0, t_cEls = [];
function say(){}
function renderDishes(){
  $('#cats').innerHTML = KINDS.map(k => `<button type="button" data-k="${k}" style="--rc:${KC[k]}" aria-pressed="false"><i></i>${TL(D.kinds[k].name)}</button>`).join('');
  t_ringEl.innerHTML = RING.map((d,i) => `<button class="pc" type="button" data-i="${i}" style="--rc:${KC[d.k]}" aria-label="${esc(short(d))}"><span class="im">${hasImg(d)?`<img src="${esc(d.img)}" alt="" loading="lazy" draggable="false" class="${d.t==='obj'?'':'flat'}">`:cover(d)}${d.b?`<span class="cpb">${T('概念','CONCEPT')}</span>`:''}</span><span class="lb2"><i></i><span>${esc(short(d))}</span></span></button>`).join('');
  t_cEls = [...t_ringEl.children];
  // t_disc colour arcs (reversed, clockwise)
  let p = 0; const stops = [];
  [...KINDS].reverse().forEach(k => { const n = RING.filter(d=>d.k===k).length; stops.push(`${KC[k]} ${p*STEP}deg ${(p+n)*STEP}deg`); p += n; });
  t_disc.style.setProperty('--cg', `conic-gradient(from ${180+STEP/2}deg, ${stops.join(',')})`);
  t_disc.querySelector('.disc-in').style.setProperty('--tk', STEP+'deg'); t_disc.querySelector('.disc-in').style.setProperty('--tk0', (180+STEP/2)+'deg');
  t_cur = -1; psize(); t_draw(); }
function psize(){ t_SW = t_stage.clientWidth; t_SH = t_stage.clientHeight; if (!t_SW) return;
  const m = t_SW < 700;
  t_RX = Math.min(t_SW*(m?.42:.38), 600); t_RY = t_RX*(m?.32:.26); t_CX = t_SW/2; t_CY = t_SH*(m?.72:.6);
  t_CW = Math.round(m ? Math.max(110, t_SW*.36) : Math.min(210, Math.max(150, t_SW*.14)));
  const D2 = t_RX*2.16; [t_discW, t_discB].forEach(el => { el.style.width = D2+'px'; el.style.height = D2+'px'; });
  t_discW.style.transform = `translate(${t_CX}px,${t_CY}px) scaleY(${t_RY/t_RX})`; t_discB.style.transform = `translate(${t_CX}px,${t_CY+(m?10:16)}px) scaleY(${t_RY/t_RX})`;
  t_discW.style.translate = t_discB.style.translate = '-50% -50%'; t_discW.style.left = t_discB.style.left = '0'; 
  t_ringEl.style.setProperty('--cw', t_CW+'px'); t_star.style.height = (t_SH*(m?.3:.46))+'px'; t_draw(); }
function t_norm(a){ return ((a%360)+540)%360-180; }
function t_draw(){ if (!t_SW) return;
  t_disc.style.transform = `rotate(${t_rot}deg)`;
  let best = 0, bz = -2;
  t_cEls.forEach((el,i) => { const th = t_norm(i*STEP - t_rot), r = th*Math.PI/180, z = Math.cos(r), x = Math.sin(r)*t_RX, y = z*t_RY;
    const s = .34 + .84*((z+1)/2)**3.2;
    if (z > bz){ bz = z; best = i; }
    el.style.transform = `translate(${t_CX + x - t_CW/2}px, ${t_CY + y}px) translateY(-100%) scale(${s})`;
    el.style.zIndex = 100 + Math.round(z*100);
    el.style.opacity = z < 0 ? Math.max(.12, .2 + .8*(z+1)) : 1;
    el.style.filter = `brightness(${.45 + .55*((z+1)/2)})`;
    el.tabIndex = -1; });
  t_star.style.transform = ''; t_star.style.left = t_CX+'px'; t_star.style.top = (t_CY - t_RY*.35 - (t_SW<700 ? t_CW*1.05 : 0))+'px';
  if (best !== t_cur) t_setCur(best); }
function t_setCur(i){ const prev = t_cur; t_cur = i; const d = RING[i];
  t_cEls.forEach((el,j) => el.classList.toggle('on', j===i));
  if (d.k !== t_curK){ t_curK = d.k; const src = ROOM[d.k].who;
    if (t_star.getAttribute('src')){ t_star.classList.add('swap'); setTimeout(()=>{ t_star.src = src; t_star.classList.remove('swap'); }, 220); } else t_star.src = src;
    [...$('#cats').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k===d.k)); }
  t_info(d); }
function t_info(d){ const K = D.kinds[d.k], n = RING.filter(x=>x.k===d.k).indexOf(d)+1, tot = RING.filter(x=>x.k===d.k).length;
  const pi = $('#pinfo'); pi.style.setProperty('--rc', KC[d.k]);
  pi.innerHTML = `<div><span class="meta"><i></i>${esc((isEN()?K.name.en:K.name.zh))} · ${String(n).padStart(2,'0')} / ${String(tot).padStart(2,'0')}${d.b?` · ${T('概念提案','CONCEPT')}`:''}</span><h3>${esc(short(d))}</h3><p>${TL(d.lead)}</p></div>
   <div class="side"><span class="pr">${TL(d.menu||{zh:'洽詢',en:'Ask'})}</span><div class="acts"><a class="btn fill" href="#d-${esc(d.id)}">${T('看完整作品','View the work')}</a><button class="btn" type="button" data-add="${esc(d.id)}">${order.includes(d.id)?T('已在清單 ✓','On your list ✓'):T('加進清單 +','Add to list +')}</button></div><a class="all" href="#room-${d.k}">${T('看'+K.name.zh+'全部作品 →','All '+K.name.en+' work →')}</a></div>`; }
function t_flash(){ const f = $('#pflash'); f.classList.remove('go'); f.offsetWidth; f.classList.add('go'); shutter(.18); }
function t_goTo(i){ const base = Math.round(t_rot/STEP); let best = base, bd = 1e9;
  for (let k = base-RN; k <= base+RN; k++){ if (((k%RN)+RN)%RN === i && Math.abs(k-base) < bd){ bd = Math.abs(k-base); best = k; } }
  t_target = best*STEP; t_vel = 0; t_kick(); }
function t_kick(){ if (!t_anim){ t_anim = true; t_lastT = performance.now(); requestAnimationFrame(t_tick); } }
function t_tick(t){ const dt = Math.min(.05,(t-t_lastT)/1000); t_lastT = t;
  if (!t_dragging){ if (t_target == null){ t_rot += t_vel*dt; t_vel *= Math.pow(.06,dt); if (Math.abs(t_vel) < 25) t_target = Math.round(t_rot/STEP)*STEP; }
    if (t_target != null){ const d = t_target-t_rot; t_rot += d*Math.min(1,dt*9); if (Math.abs(d) < .05){ t_rot = t_target; t_target = null; t_draw(); t_anim = false; t_flash(); return; } } }
  t_draw(); requestAnimationFrame(t_tick); }
t_stage.addEventListener('pointerdown', e => { if (e.target.closest('.spin')) return; t_dragging = true; t_moved = 0; t_dx0 = t_lastX = e.clientX; t_rot0 = t_rot; t_target = null; t_vel = 0; t_lastT = performance.now(); t_stage.setPointerCapture?.(e.pointerId); t_kick(); });
t_stage.addEventListener('pointermove', e => { if (!t_dragging) return; const t = performance.now(), k = 180/(t_RX*Math.PI)*1.1;
  t_moved = Math.max(t_moved, Math.abs(e.clientX-t_dx0)); t_rot = t_rot0 - (e.clientX-t_dx0)*k;
  const dtt = Math.max(8, t-t_lastT); t_vel = t_vel*.5 + (-(e.clientX-t_lastX)*k/dtt*1000)*.5; t_lastX = e.clientX; t_lastT = t; });
const t_endDrag = e => { if (!t_dragging) return; t_dragging = false; t_target = null; t_vel = Math.max(-900, Math.min(900, t_vel));
  if (t_moved < 6){ t_vel = 0; const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest('.pc');
    if (c){ const i = +c.dataset.i; if (i === t_cur){ location.hash = 'd-'+RING[i].id; return; } t_goTo(i); return; } t_target = Math.round(t_rot/STEP)*STEP; }
  t_kick(); };
t_stage.addEventListener('pointerup', t_endDrag); t_stage.addEventListener('pointercancel', t_endDrag);
t_stage.addEventListener('keydown', e => { if (e.key==='ArrowRight'){ t_goTo((t_cur+1)%RN); e.preventDefault(); } else if (e.key==='ArrowLeft'){ t_goTo((t_cur-1+RN)%RN); e.preventDefault(); } else if (e.key==='Enter'){ location.hash = 'd-'+RING[t_cur].id; } });
$('#snext').onclick = () => t_goTo((t_cur+1)%RN); $('#sprev').onclick = () => t_goTo((t_cur-1+RN)%RN);
$('#cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; t_goTo(RING.findIndex(d=>d.k===b.dataset.k)); });
$('#pinfo').addEventListener('click', e => { const ad = e.target.closest('[data-add]'); if (ad){ addOrder(ad.dataset.add); ad.innerHTML = T('已在清單 ✓','On your list ✓'); } });
if ('ResizeObserver' in window) new ResizeObserver(psize).observe(t_stage);
function cover(d){ const nm = short(d), zh = /[一-鿿]/.test(nm), K = D.kinds[d.k];
  return `<div class="cover"><span class="k">KAKA WU · ${esc((isEN()?K.name.en:K.name.zh).toUpperCase())}</span><b class="${zh?'zh':''}">${esc(nm)}</b><i></i>${d.label?`<span class="k">${esc(d.label)}</span>`:''}</div>`; }
function roomPage(k){ const K = D.kinds[k], ds = D.dishes.filter(d=>d.k===k), i = KINDS.indexOf(k);
  let h = `<section class="pg-hero" style="--rc:${KC[k]};background:radial-gradient(60% 80% at 80% 20%,${KC[k]}55,#0000 70%),#0f0d0e"><div class="pg-in"><a class="back" href="#bar">← ${T('回拍照區','Back to the photo call')}</a><div class="pg-grid"><div>
   <span class="kind"><i></i>No.0${i+1} · ${String(ds.length).padStart(2,'0')} ${T('件作品','LOOKS')}</span>
   <h1 class="zhh">${TL(K.name)}</h1><p class="lead" style="color:#c9b292;font-family:'Noto Serif TC',serif;font-weight:700">${TL(K.motto)}</p><p class="lead">${TL(K.desc)}</p></div>
   <div class="pg-fig"><img src="${ROOM[k].who}" alt=""></div></div></div></section>
  <section class="pg-sec" style="--rc:${KC[k]}"><div class="lb-grid">${ds.map((d,n)=>`<a class="lb" href="#d-${esc(d.id)}" style="--rc:${KC[k]}"><div class="lb-img">${hasImg(d)?`<img src="${esc(d.img)}" alt="" loading="lazy" class="${d.t==='obj'?'':'flat'}">`:cover(d)}${d.b?`<span class="lb-cp">${T('概念提案','CONCEPT')}</span>`:''}</div>
    <div class="lb-meta"><span class="no">No.${String(n+1).padStart(2,'0')}</span><h3>${esc(short(d))}</h3><p>${TL(d.lead)}</p><div class="lb-foot"><b>${TL(d.menu||{zh:'洽詢',en:'Ask'})}</b><span>${T('看作品 →','VIEW →')}</span></div></div></a>`).join('')}</div></section>
  <section class="pg-sec"><h2 style="max-width:1240px;margin:0 auto 18px">${T('其他身份','Other roles')}</h2><div class="rnav">${KINDS.filter(x=>x!==k).map(x=>`<a href="#room-${x}" style="--rc:${KC[x]}"><img src="${ROOM[x].who}" alt=""><span><small>No.0${KINDS.indexOf(x)+1}</small><b>${TL(D.kinds[x].name)}</b></span></a>`).join('')}</div></section>`;
  return h; }

/* ---------- order tray ---------- */
const order = [];
function ding(){ if (!sound||!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(1320,t); o.frequency.exponentialRampToValueAtTime(880,t+.25); g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.4); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+.4); }
function addOrder(id){ if (!order.includes(id)){ order.push(id); if (!play('sparkle',.8)) ding(); } renderTray(); }
function renderTray(){ const st = $('#stack'); st.innerHTML = order.length ? order.map(id=>`<i style="--rc:${KC[byId[id].k]}" title="${esc(isEN()?byId[id].en:byId[id].zh)}"></i>`).join('') : `<span class="empty">${T('清單上還是空的。','Your list is empty.')}</span>`;
  const c = {red:0,yellow:0,green:0,blue:0}; order.forEach(id=>c[byId[id].k]++);
  $('#sum').innerHTML = order.length ? KINDS.filter(k=>c[k]).map(k=>`${TL(D.kinds[k].name)} ${c[k]}`).join('・') : '';
 }
$('#clear').onclick = () => { if (order.length) play('aww',.5); order.length = 0; renderTray(); $('#receipt').classList.remove('show'); };
$('#pay').onclick = () => { const r = $('#receipt'); if (!order.length){ say(T('先挑一件再送出。','Pick something first.')); return; }
  const en = isEN(), lines = order.map((id,n)=>`${n+1}. [${en?D.kinds[byId[id].k].name.en:D.kinds[byId[id].k].name.zh}] ${en?byId[id].en:byId[id].zh}`);
  const subj = en ? `My list (${order.length} items)` : `kaka 作品洽詢清單（${order.length} 件）`;
  const body = (en?'Hi kaka, I\'d like to talk about:\n\n':'kaka 你好，我想洽詢以下項目：\n\n')+lines.join('\n')+(en?'\n\nCompany / brand:\nUse / category:\nTerritory & timing:\n':'\n\n公司／品牌：\n用途／品類：\n地區與時程：\n');
  r.textContent = (en?`To: ${EMAIL}\nSubject: `:`寄給：${EMAIL}\n主旨：`)+subj+'\n\n'+body+(en?'\n(If your mail app didn\'t open, copy this into an email.)':'\n（如果郵件程式沒有開啟，請複製以上內容寄出。）'); r.classList.add('show');
  say(T('送出中……','Sending…')); if (!play('fanfare',.7)) ding();
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`; };

/* ---------- curtain call ---------- */
const A = D.about;
$('#ab-tag').innerHTML = TL(A.tagline); $('#ab-text').innerHTML = TL(A.text); $('#ab-dna').innerHTML = TL(A.dna);
$('#ab-alias').innerHTML = A.studios.map(s=>`<span>${esc(s)}</span>`).join('') + `<span style="border-color:var(--red);color:var(--red)">= kaka Wu</span>`;
$('#ab-shops').innerHTML = A.shops.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])} ↗</a>`).join('') + `<span style="color:#b9a58c">${TL(A.shopsText)}</span>`;
$('#roles').innerHTML = KINDS.map((k,i) => { const K = D.kinds[k]; return `<a class="role" href="#room-${k}" data-k="${k}" style="--rc:${KC[k]}"><div class="dot"></div><span class="mono" style="color:var(--mute)">0${i+1}</span><b>${TL(K.name)}</b><i>${TL(K.motto)}</i></a>`; }).join('');

$('#ft-mail').href = 'mailto:'+EMAIL; $('#ft-mail').textContent = EMAIL;

/* ---------- viewer ---------- */
const VW = $('#viewer'); let VP = [], vi = 0;
function deckPages(key){ const d = D.decks[key]; const src = (isEN() && d.en) ? d.en : d.zh; return Array.from({length:src[1]}, (_,i)=>`pages/${src[0]}/${String(i+1).padStart(2,'0')}.webp`); }
function openDeck(key){ const d = D.decks[key]; VP = deckPages(key); vi = 0; $('#v-t').innerHTML = TL(d.t) + (d.b ? ` <span class="vdis">${DIS}</span>` : '');
  $('#v-th').innerHTML = VP.map((p,i)=>`<button data-v="${i}" aria-label="Page ${i+1}"><img src="${p}" alt="" loading="lazy"></button>`).join(''); vshow(); VW.showModal(); }
function vshow(){ const im = $('#v-img'); im.src = VP[vi]; im.classList.remove('turn'); im.offsetWidth; im.classList.add('turn'); $('#v-n').textContent = `${vi+1} / ${VP.length}`;
  [...$('#v-th').children].forEach((b,i)=>b.classList.toggle('on',i===vi)); $('#v-th').children[vi]?.scrollIntoView({block:'nearest',inline:'center'}); if (VP[vi+1]) { const p = new Image(); p.src = VP[vi+1]; } }
const vgo = n => { vi = (vi+n+VP.length)%VP.length; vshow(); shutter(.15); };
$('#v-p').onclick = () => vgo(-1); $('#v-nx').onclick = () => vgo(1); $('#v-x').onclick = () => VW.close();
$('#v-th').onclick = e => { const b = e.target.closest('[data-v]'); if (b){ vi = +b.dataset.v; vshow(); } };
VW.addEventListener('click', e => { if (e.target===VW) VW.close(); });
let tx = null; $('.vpg').addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, {passive:true});
$('.vpg').addEventListener('touchend', e => { if (tx==null) return; const d = e.changedTouches[0].clientX-tx; if (Math.abs(d)>40) vgo(d<0?1:-1); tx = null; });
$('.vpg').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); vgo(e.clientX > r.left+r.width/2 ? 1 : -1); });
addEventListener('keydown', e => { if (VW.open){ if (e.key==='ArrowRight') vgo(1); if (e.key==='ArrowLeft') vgo(-1); } });
const CD = $('#catdlg');
function openCat(key){ const c = D.catalogs[key]; $('#c-t').innerHTML = TL(c.t); $('#c-if').src = c.file; $('#c-open').href = c.file; CD.showModal(); }
$('#c-x').onclick = () => CD.close(); CD.addEventListener('close', () => { $('#c-if').src = 'about:blank'; });
const ID = $('#imgdlg');
function openImg(src, cap){ $('#i-img').src = src; $('#i-cap').innerHTML = cap || ''; ID.showModal(); }
ID.addEventListener('click', () => ID.close());

/* ---------- inner pages ---------- */
const deckCard = key => { const d = D.decks[key], src = (isEN()&&d.en)?d.en:d.zh; const land = key==='musk';
  return `<button class="dk ${land?'land':''}" data-deck="${key}"><div class="cv"><img src="pages/${src[0]}/01.webp" alt="" loading="lazy">${d.b?`<span class="bd2">${DIS}</span>`:''}<span class="n">${src[1]} ${T('頁','pp')}</span></div><h3>${TL(d.t)}</h3><p>${T('點開一頁一頁翻','Tap to page through')}</p></button>`; };
const catCard = key => { const c = D.catalogs[key]; return `<button class="dk land" data-cat="${key}"><div class="cv"><img src="${esc(c.img)}" alt="" loading="lazy"><span class="n">${T('互動型錄','INTERACTIVE')}</span></div><h3>${TL(c.t)}</h3><p>${T('可搜尋、篩選、加入選品單、匯出 CSV','Search, filter, shortlist, export CSV')}</p></button>`; };
const priceTable = rows => `<div class="price">${rows.map(r=>`<div>${TL(r[0])}</div><div>${TL(r[1])}</div>`).join('')}</div>`;
const linkRow = ls => `<div class="links">${ls.map(l=>`<a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])} ↗</a>`).join('')}</div>`;
const mailto = (zh, en) => `mailto:${EMAIL}?subject=${encodeURIComponent(isEN()?en:zh)}`;

function dishPage(d){ const K = D.kinds[d.k], rc = KC[d.k];
  const figure = d.t==='cssbook' ? `<div class="food cssbook" style="--cv:${esc(d.cover)};--d:320px;position:relative;left:auto;bottom:auto;translate:none">${esc(isEN()?d.en:d.zh)}</div>`
    : d.t==='note' ? `<div class="food note" style="--d:320px;position:relative;left:auto;bottom:auto;translate:none">${esc(d.label)}</div>`
    : `<img class="${d.t==='obj'?'':'flat'}" src="${esc(d.img)}" alt="">`;
  let h = `<section class="pg-hero" style="background:radial-gradient(60% 80% at 80% 20%,${rc}55,#0000 70%),#0f0d0e"><div class="pg-in"><a class="back" href="#room-${d.k}">← ${T('回'+K.name.zh+'作品集','Back to '+K.name.en)}</a><div class="pg-grid"><div>
   <span class="kind" style="--rc:${rc}"><i></i>${TL(K.plate)} · ${TL(K.name)}</span>
   <h1 class="zhh">${T(esc(d.zh),esc(d.en))}</h1><p class="lead">${TL(d.lead)}</p>
   ${d.status?`<div class="chips2"><span>${TL(d.status)}</span></div>`:''}${d.b?`<p><span class="dis2">${DIS}</span></p>`:''}
   <div class="pg-acts"><button class="btn fill" data-add="${d.id}" type="button">${order.includes(d.id)?T('已在清單 ✓','On your list ✓'):T('加進清單 +','Add to list +')}</button><a class="btn" href="${mailto('洽詢：'+d.zh,'Inquiry: '+d.en)}">${T('直接寫信詢問','Email me')}</a></div>
  </div><div class="pg-fig">${figure}</div></div></div></section>`;
  if (d.stats) h += `<section class="pg-sec" style="padding-top:0"><div class="pg-in"><div class="stats" style="--rc:${rc}">${d.stats.map(s=>`<div><b>${esc(s[0])}</b><span>${TL(s[1])}</span></div>`).join('')}</div></div></section>`;
  if (d.chars) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('角色後台','Backstage')}</h2><div class="cards">${d.chars.map(c=>{ const C = CH[c]; return `<a class="dk" href="#ip-${c}" style="text-decoration:none"><div class="cv" style="background:${C.bg};display:grid;place-items:center"><img src="${esc(C.hero)}" alt="" style="object-fit:contain;padding:14px"></div><h3>${esc(C.name)}</h3><p>${TL(C.sub)}</p></a>`; }).join('')}</div></div></section>`;
  if (d.prices || d.links || d.where) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('價格與購買','Prices & where to buy')}</h2>${d.prices?priceTable(d.prices):''}${d.where?`<p class="where">${TL(d.where)}</p>`:''}${d.links?`<div style="margin-top:16px">${linkRow(d.links)}</div>`:''}</div></section>`;
  if (d.items) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('品項','What’s on the plate')}</h2>${priceTable(d.items)}</div></section>`;
  if (d.note) h += `<section class="pg-sec" style="padding-top:0"><div class="pg-in"><p class="note2">${TL(d.note)}</p></div></section>`;
  if (d.catalogs) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('互動型錄','Interactive catalogs')}</h2><p class="where" style="margin:-10px 0 18px">${T('型錄本身就是作品：買家可以直接搜尋、篩選、加入選品單並匯出 CSV。','The catalog is the work: buyers can search, filter, shortlist and export CSV.')}</p><div class="cards">${d.catalogs.map(catCard).join('')}</div></div></section>`;
  if (d.decks) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('作品集與簡報','Portfolios & decks')}</h2><div class="cards">${d.decks.map(deckCard).join('')}</div></div></section>`;
  if (d.images) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('作品圖','Work')}</h2><div class="looks">${d.images.map(s=>`<button class="lk flat" data-img="${esc(s)}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div></div></section>`;
  const more = DISH.filter(x=>x.k===d.k && x.id!==d.id);
  if (more.length) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('同一種盤子的其他菜','More on this plate')}</h2><div class="related">${more.map(x=>`<a href="#d-${x.id}">${T(esc(x.zh),esc(x.en))}</a>`).join('')}</div></div></section>`;
  return h; }

function charPage(key){ const C = CH[key], dk = C.dark;
  let h = `<section class="pg-hero" style="background:${C.bg};color:${dk?'#fff':'#1b1517'}"><div class="pg-in"><a class="back" href="#show" style="color:inherit;border-color:currentColor">← ${T('回伸展台','Back to the runway')}</a><div class="pg-grid"><div>
   <span class="mono">${T('後台・BACKSTAGE','BACKSTAGE')}</span><h1>${esc(C.name)}</h1><div style="font:700 20px 'Noto Serif TC',serif;margin-bottom:12px">${TL(C.sub)}</div>
   <p class="lead" style="color:inherit">${TL(C.lead)}</p><div class="chips2">${C.traits.map(t=>`<span style="border-color:currentColor">${TL(t)}</span>`).join('')}</div>
   ${C.stats?`<div class="stats">${C.stats.map(s=>`<div><b style="color:inherit">${esc(s[0])}</b><span style="color:inherit">${TL(s[1])}</span></div>`).join('')}</div>`:''}
   <div class="pg-acts"><a class="btn fill" href="${mailto(C.name+' 角色授權／合作洽詢',C.name+' licensing / collaboration inquiry')}" style="background:#1b1517;border-color:#1b1517;color:#fff">${T('角色授權／合作洽詢','Licensing & collaborations')}</a>${C.links?C.links.map(l=>`<a class="btn" href="${esc(l[1])}" target="_blank" rel="noopener" style="color:inherit;border-color:currentColor">${esc(l[0])} ↗</a>`).join(''):''}</div>
  </div><div class="pg-fig"><img src="${esc(C.hero)}" alt="${esc(C.name)}"></div></div></div></section>`;
  h += `<section class="pg-sec"><div class="pg-in"><h2>${T('所有造型','Every look')}</h2><div class="looks">${C.looks.map(l=>{ const flat = !/\/(yy|xs|yl)-/.test(l[0]); return `<button class="lk ${flat?'flat':''}" data-img="${esc(l[0])}" data-cap="${esc(isEN()?l[1].en:l[1].zh)}"><img src="${esc(l[0])}" alt="" loading="lazy"><span>${TL(l[1])}</span></button>`; }).join('')}</div></div></section>`;
  if (C.series) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('70 個系列','All 70 series')}</h2><div class="srch"><input id="sq" type="search" placeholder="${isEN()?'Search a series or character…':'搜尋系列或角色名稱…'}" aria-label="Search series"></div><div class="series" id="srl"></div><p class="where" style="margin-top:14px">${T('每系列 4 個角色＋1 張大合照。點系列看 4 個角色名稱。','Each series has 4 characters and a group shot. Tap a series for the character names.')}</p></div></section>`;
  if (C.deck) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('角色 IP 作品集','Character IP portfolio')}</h2><div class="cards">${deckCard(C.deck)}</div></div></section>`;
  if (C.related.length) h += `<section class="pg-sec"><div class="pg-in"><h2>${T('她出現在這些作品裡','Where she shows up')}</h2><div class="related">${C.related.map(id=>`<a href="#d-${id}">${T(esc(byId[id].zh),esc(byId[id].en))}</a>`).join('')}</div></div></section>`;
  h += `<section class="pg-sec"><div class="pg-in"><h2>${T('其他角色','Other characters')}</h2><div class="related">${Object.keys(CH).filter(k=>k!==key).map(k=>`<a href="#ip-${k}">${esc(CH[k].name)}</a>`).join('')}</div></div></section>`;
  return h; }
function renderSeries(q=''){ const el = $('#srl'); if (!el) return; q = q.trim().toLowerCase();
  const list = YL.filter(s => !q || (s.zh+' '+s.en+' '+s.solos.join(' ')).toLowerCase().includes(q));
  el.innerHTML = list.map(s=>`<button class="sr" data-sr="${s.n}"><img src="${esc(s.img)}" alt="" loading="lazy"><div><span>${String(s.n).padStart(2,'0')} · ${esc(s.en)}</span><b>${esc(s.zh)}</b></div></button>`).join('') || `<p class="where">${T('找不到符合的系列。','No series found.')}</p>`; }

const page = $('#page'), home = $('#home');
page.addEventListener('click', e => {
  const dk = e.target.closest('[data-deck]'); if (dk){ openDeck(dk.dataset.deck); return; }
  const ct = e.target.closest('[data-cat]'); if (ct){ openCat(ct.dataset.cat); return; }
  const im = e.target.closest('[data-img]'); if (im){ openImg(im.dataset.img, esc(im.dataset.cap||'')); return; }
  const sr = e.target.closest('[data-sr]'); if (sr){ const s = YL.find(x=>x.n==sr.dataset.sr); openImg(s.img, `<b>${String(s.n).padStart(2,'0')} ${esc(s.zh)} · ${esc(s.en)}</b><br>${s.solos.map(esc).join('<br>')}`); return; }
  const ad = e.target.closest('[data-add]'); if (ad){ addOrder(ad.dataset.add); ad.innerHTML = T('已在清單 ✓','On your list ✓'); }
});
page.addEventListener('input', e => { if (e.target.id==='sq') renderSeries(e.target.value); });

let lastHomeY = 0, view = 'home';
function route(){ const h = location.hash.slice(1);
  let html = null;
  if (h.startsWith('ip-') && CH[h.slice(3)]) html = charPage(h.slice(3));
  else if (h.startsWith('d-') && byId[h.slice(2)]) html = dishPage(byId[h.slice(2)]);
  else if (h.startsWith('room-') && D.kinds[h.slice(5)]) html = roomPage(h.slice(5));
  if (html){ if (view==='home') lastHomeY = scrollY; page.innerHTML = html; renderSeries(); home.hidden = true; page.hidden = false; view = h; scrollTo(0,0);
    document.title = (h.startsWith('ip-') ? CH[h.slice(3)].name : h.startsWith('room-') ? TL(D.kinds[h.slice(5)].name) : (isEN()?byId[h.slice(2)].en:byId[h.slice(2)].zh)) + ' — kaka Wu'; return; }
  const wasPage = view!=='home'; page.hidden = true; home.hidden = false; view = 'home'; document.title = 'kaka Wu — The Conveyor Show';
  requestAnimationFrame(() => { size(); align(); psize(); const el = h && document.getElementById(h); if (el) el.scrollIntoView(); else if (wasPage) scrollTo(0,lastHomeY); }); }
addEventListener('hashchange', route);

/* ---------- language ---------- */
function lang(l){ document.documentElement.classList.toggle('en', l==='en'); document.documentElement.lang = l==='en'?'en':'zh-Hant';
  $('#l-zh').setAttribute('aria-pressed', l!=='en'); $('#l-en').setAttribute('aria-pressed', l==='en');
  if (focus>=0) nowShow(focus); renderDishes(); renderTray(); if (view!=='home') route(); try { localStorage.setItem('kk-lang', l); } catch(_) {} }
$('#l-zh').onclick = () => lang('zh'); $('#l-en').onclick = () => lang('en');
let Lg = 'zh'; try { Lg = localStorage.getItem('kk-lang') || 'zh'; } catch(_) {}
lang(Lg); nowShow(0); route();
})();
