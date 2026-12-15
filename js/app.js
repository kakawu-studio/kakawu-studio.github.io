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
$('#tags').innerHTML = KINDS.map(k => { const K = D.kinds[k]; return `<button class="ftag" data-k="${k}" aria-pressed="true"><span class="chip" style="background:${KC[k]};border-radius:50%"></span><b>${TL(K.plate)}</b><small>${TL(K.name)}</small><em>${TL(K.motto)}</em></button>`; }).join('');
const food = d => {
  if (d.t==='obj') return `<span class="food obj"><img src="${esc(d.img)}" alt="" draggable="false"></span>`;
  if (d.t==='cloche') return `<span class="food cloche"><span>${T('主廚推薦','Chef’s pick')}</span></span>`;
  if (d.t==='cssbook') return `<span class="food cssbook" style="--cv:${esc(d.cover||'#c0392b')}">${esc(isEN()?d.en:d.zh)}</span>`;
  if (d.t==='note') return `<span class="food note">${esc(d.label||'')}</span>`;
  return `<span class="food ${d.t}"><img src="${esc(d.img)}" alt="" draggable="false" loading="lazy"></span>`; };
const platesEl = $('#plates');
function renderDishes(){ platesEl.innerHTML = DISH.map((d,i) => `<button class="dish ${d.k}" data-i="${i}" aria-label="${esc(d.en)}"><span class="sh"></span><span class="pl"></span>${food(d)}${d.b?`<span class="bd">${T('概念提案','CONCEPT')}</span>`:''}</button>`).join(''); pEls = [...platesEl.children]; psize(); applyDim(); }
let pEls = [];
const active = {red:true,yellow:true,green:true,blue:true};
const LINES = [['要吃什麼自己拿。','Help yourself.'],['紅皿是設計，越怪越好吃。','Red plates are design. The weirder, the tastier.'],['玉子皿是繪本，很適合配睡前。','Egg plates are picture books. Best before bed.'],['抹茶皿是遊戲，玩完記得回來結帳。','Matcha plates are games. Come back to pay.'],['青花皿是 AI 服務，苦工都給 AI。','Blue plates are AI services. AI does the chores.'],['點進去才看得到全部，不要只看盤子。','Tap in to see everything, not just the plate.']];
let li2 = 0; function say(txt){ const b = $('#bubble'); b.innerHTML = txt || T(...LINES[li2%LINES.length]); b.classList.remove('swap'); b.offsetWidth; b.classList.add('swap'); }
say(); if (!RM) setInterval(()=>{ li2++; if (!$('#home').hidden) say(); }, 4200);
function applyDim(){ pEls.forEach((el,i)=>el.classList.toggle('dim', !active[DISH[i].k])); [...$('#tags').children].forEach(p=>p.setAttribute('aria-pressed', active[p.dataset.k])); }
$('#tags').onclick = e => { const b = e.target.closest('.ftag'); if (!b) return; const k = b.dataset.k, allOn = Object.values(active).every(Boolean);
  if (allOn){ for (const x in active) active[x] = x===k; } else { active[k] = !active[k]; if (!Object.values(active).some(Boolean)) for (const x in active) active[x] = true; }
  applyDim(); const K = D.kinds[k]; say(T(esc(K.plate.zh)+'：'+esc(K.motto.zh)+'。', esc(K.plate.en)+': '+esc(K.motto.en)+'.')); };
let PD=200, PG=260, PT=1, BW=innerWidth, poff=0, pv=30, pmv=0, plx=null, ply=null, plt=0, ptarget=null, prun=false, plast=performance.now();
function psize(){ BW = innerWidth; const th = $('#track').clientHeight; PD = Math.round(Math.max(120, Math.min(230, th*.7, BW*.34))); PG = Math.round(PD*1.32); PT = DISH.length*PG; pEls.forEach(el=>el.style.setProperty('--d',PD+'px')); }
const bar = $('#bar');
bar.addEventListener('pointermove', e => { const t = performance.now(); if (plx!=null){ const d = Math.abs(e.clientX-plx)+Math.abs(e.clientY-ply)*.5, dt = Math.max(8,t-plt); pmv = Math.min(2400, pmv*.6+(d/dt*1000)*.4); } plx=e.clientX; ply=e.clientY; plt=t; }, {passive:true});
bar.addEventListener('pointerleave', () => { plx = null; });
$('#bprev').onclick = () => { ptarget = poff-PG*2; }; $('#bnext').onclick = () => { ptarget = poff+PG*2; };
new IntersectionObserver(es => { prun = es[0].isIntersecting; if (prun){ plast = performance.now(); requestAnimationFrame(ploop); } }, {threshold:.1}).observe($('#track'));
function ploop(t){ if (!prun) return; const dt = Math.min(.05,(t-plast)/1000); plast = t; pmv *= Math.pow(.08,dt);
  let tv = RM ? 0 : 30+pmv*.45;
  if (ptarget!=null){ const d = ptarget-poff; tv = Math.sign(d)*Math.min(Math.abs(d)*4,1600); if (Math.abs(d)<1){ poff = ptarget; ptarget = null; tv = 0; } }
  pv += (tv-pv)*Math.min(1,dt*3); poff += pv*dt; $('#chain').style.backgroundPositionX = (-poff)+'px';
  const cx = BW/2;
  pEls.forEach((el,i) => { const x = ((i*PG-poff)%PT+PT)%PT-PG; if (x>BW+PG){ el.style.visibility='hidden'; return; } el.style.visibility=''; const c = x+PD/2, k = Math.max(0,1-Math.abs(c-cx)/(BW*.55)); el.style.transform = `translateX(${x}px)`; el.style.filter = el.classList.contains('dim') ? '' : `brightness(${.62+.42*k})`; });
  requestAnimationFrame(ploop); }
platesEl.addEventListener('click', e => { const b = e.target.closest('.dish'); if (!b) return; shutter(.2); location.hash = 'd-'+DISH[+b.dataset.i].id; });

/* ---------- order tray ---------- */
const order = [];
function ding(){ if (!sound||!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(1320,t); o.frequency.exponentialRampToValueAtTime(880,t+.25); g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.4); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+.4); }
function addOrder(id){ if (!order.includes(id)){ order.push(id); if (!play('sparkle',.8)) ding(); } renderTray(); }
function renderTray(){ const st = $('#stack'); st.innerHTML = order.length ? order.map(id=>`<i class="${byId[id].k}" title="${esc(byId[id].en)}"></i>`).join('') : `<span class="empty">${T('托盤上還是空的。','Nothing on your tray yet.')}</span>`;
  const c = {red:0,yellow:0,green:0,blue:0}; order.forEach(id=>c[byId[id].k]++);
  $('#sum').innerHTML = order.length ? KINDS.map(k=>`${TL(D.kinds[k].plate)} ${c[k]}`).join('・') : '';
  pEls.forEach((el,i)=>el.classList.toggle('taken', order.includes(DISH[i].id))); }
$('#clear').onclick = () => { if (order.length) play('aww',.5); order.length = 0; renderTray(); $('#receipt').classList.remove('show'); };
$('#pay').onclick = () => { const r = $('#receipt'); if (!order.length){ say(T('先拿一道再結帳。','Take a dish first.')); return; }
  const en = isEN(), lines = order.map((id,n)=>`${n+1}. [${en?D.kinds[byId[id].k].plate.en:D.kinds[byId[id].k].plate.zh}] ${en?byId[id].en:byId[id].zh}`);
  const subj = en ? `Order from the sushi bar (${order.length} dishes)` : `壽司吧點餐單（${order.length} 道）`;
  const body = (en?'Hi kaka, I\'d like to talk about:\n\n':'kaka 你好，我想洽詢以下項目：\n\n')+lines.join('\n')+(en?'\n\nCompany / brand:\nUse / category:\nTerritory & timing:\n':'\n\n公司／品牌：\n用途／品類：\n地區與時程：\n');
  r.textContent = (en?`To: ${EMAIL}\nSubject: `:`寄給：${EMAIL}\n主旨：`)+subj+'\n\n'+body+(en?'\n(If your mail app didn\'t open, copy this into an email.)':'\n（如果郵件程式沒有開啟，請複製以上內容寄出。）'); r.classList.add('show');
  say(T('出餐中……','Your order is coming…')); if (!play('fanfare',.7)) ding();
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`; };

/* ---------- curtain call ---------- */
const A = D.about;
$('#ab-tag').innerHTML = TL(A.tagline); $('#ab-text').innerHTML = TL(A.text); $('#ab-dna').innerHTML = TL(A.dna);
$('#ab-alias').innerHTML = A.studios.map(s=>`<span>${esc(s)}</span>`).join('') + `<span style="border-color:var(--red);color:var(--red)">= kaka Wu</span>`;
$('#ab-shops').innerHTML = A.shops.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])} ↗</a>`).join('') + `<span style="color:#b9a58c">${TL(A.shopsText)}</span>`;
$('#roles').innerHTML = KINDS.map((k,i) => { const K = D.kinds[k]; return `<a class="role" href="#bar" data-k="${k}" style="--rc:${KC[k]}"><div class="dot"></div><span class="mono" style="color:var(--mute)">0${i+1}</span><b>${TL(K.name)}</b><i>${TL(K.motto)}</i></a>`; }).join('');
$('#roles').addEventListener('click', e => { const a = e.target.closest('.role'); if (!a) return; for (const x in active) active[x] = x===a.dataset.k; applyDim(); });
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
  let h = `<section class="pg-hero" style="background:radial-gradient(60% 80% at 80% 20%,${rc}55,#0000 70%),#0f0d0e"><div class="pg-in"><a class="back" href="#bar">← ${T('回壽司吧','Back to the bar')}</a><div class="pg-grid"><div>
   <span class="kind" style="--rc:${rc}"><i></i>${TL(K.plate)} · ${TL(K.name)}</span>
   <h1 class="zhh">${T(esc(d.zh),esc(d.en))}</h1><p class="lead">${TL(d.lead)}</p>
   ${d.status?`<div class="chips2"><span>${TL(d.status)}</span></div>`:''}${d.b?`<p><span class="dis2">${DIS}</span></p>`:''}
   <div class="pg-acts"><button class="btn fill" data-add="${d.id}" type="button">${order.includes(d.id)?T('已在點餐單 ✓','In your order ✓'):T('加進點餐單 +','Add to order +')}</button><a class="btn" href="${mailto('洽詢：'+d.zh,'Inquiry: '+d.en)}">${T('直接寫信詢問','Email me')}</a></div>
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
  const ad = e.target.closest('[data-add]'); if (ad){ addOrder(ad.dataset.add); ad.innerHTML = T('已在點餐單 ✓','In your order ✓'); }
});
page.addEventListener('input', e => { if (e.target.id==='sq') renderSeries(e.target.value); });

let lastHomeY = 0, view = 'home';
function route(){ const h = location.hash.slice(1);
  let html = null;
  if (h.startsWith('ip-') && CH[h.slice(3)]) html = charPage(h.slice(3));
  else if (h.startsWith('d-') && byId[h.slice(2)]) html = dishPage(byId[h.slice(2)]);
  if (html){ if (view==='home') lastHomeY = scrollY; page.innerHTML = html; renderSeries(); home.hidden = true; page.hidden = false; view = h; scrollTo(0,0);
    document.title = (h.startsWith('ip-') ? CH[h.slice(3)].name : (isEN()?byId[h.slice(2)].en:byId[h.slice(2)].zh)) + ' — kaka Wu'; return; }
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
