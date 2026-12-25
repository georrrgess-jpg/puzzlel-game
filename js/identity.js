'use strict';
/* ====================== level identity (v10) ======================
   Every level reads as its own place: a generated name (levelName), a world skin on the play screen, a framed board
   (gold for a world finale, gold trim for a 2x bonus level), a named intro card with the level's twist, a "NEW TWIST"
   card the first time a twist shows up, and a map that shows twists, boss finales and coin bonus nodes.
   Hooks: ui.js startLevel -> idLevel, showIntro -> idIntro; screens.js mapNode -> idNode, pickLevel -> idPick,
   renderMap -> idChapter, renderHome -> idHome. Everything here only reads twistFor/levelName: it never builds a puzzle. */
const ID_ESC=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* the twist of level n as the map and intro see it (null in world 1, for jigsaw/crossword/daily) */
const idTwist=n=>{try{return typeof twistFor==='function'?twistFor(n):null}catch(e){return null}};
const idSeen=()=>(S.seenTw=S.seenTw||{});
/* every twist that debuts in world c, in level order */
function idDebuts(c){const out=[];for(let n=c*12+1;n<=c*12+12;n++){const t=idTwist(n);if(t&&t.debut&&!out.some(o=>o.t.id===t.id&&o.ty===typeFor(n)))out.push({n,t,ty:typeFor(n)})}return out}
const idChip=(t,cls='')=>`<span class="idtw ${cls}" style="--twc:${t.col||'#7b61ff'}"><i>${t.ic||'✨'}</i>${ID_ESC(t.name)}</span>`;

/* ---------------- world scenery for the play screen (static SVG silhouettes, built once per world) ---------------- */
const ID_ART=(()=>{
  const cache={};
  const R=s=>{const f=mulberry32(hashSeed(s,9311));return(a,b)=>a+f()*(b-a)};
  const W=1200,H=320;
  const band=(d,o)=>`<path d="${d}" fill="currentColor" fill-opacity="${o}"/>`;
  /* a ridge line of peaks (pointy) or hills (round) across the band */
  const ridge=(r,y0,amp,n,round)=>{let d=`M0 ${H}L0 ${y0}`;const st=W/n;for(let i=0;i<n;i++){const x=i*st,px=x+st/2,py=y0-r(amp*.4,amp);d+=round?`Q${px.toFixed(0)} ${(py-amp*.3).toFixed(0)} ${(x+st).toFixed(0)} ${(y0+r(-8,8)).toFixed(0)}`:`L${px.toFixed(0)} ${py.toFixed(0)}L${(x+st).toFixed(0)} ${(y0+r(-10,10)).toFixed(0)}`}return d+`L${W} ${H}Z`};
  const pines=(r,y0,n,h)=>{let d='';for(let i=0;i<n;i++){const x=r(0,W),hh=r(h*.6,h),w=hh*.42,y=y0+r(-6,10);d+=`M${(x-w).toFixed(0)} ${y.toFixed(0)}L${x.toFixed(0)} ${(y-hh).toFixed(0)}L${(x+w).toFixed(0)} ${y.toFixed(0)}Z`}return d+`M0 ${y0}H${W}V${H}H0Z`};
  const spikes=(r,y0,n,h,top)=>{let d='';for(let i=0;i<n;i++){const x=r(0,W),hh=r(h*.4,h),w=r(10,26),t=r(-.25,.25);
    d+=top?`M${(x-w).toFixed(0)} 0L${(x+hh*t).toFixed(0)} ${hh.toFixed(0)}L${(x+w).toFixed(0)} 0Z`:`M${(x-w).toFixed(0)} ${H}L${(x-w*.8).toFixed(0)} ${(y0-hh*.55).toFixed(0)}L${(x+hh*t).toFixed(0)} ${(y0-hh).toFixed(0)}L${(x+w*.8).toFixed(0)} ${(y0-hh*.5).toFixed(0)}L${(x+w).toFixed(0)} ${H}Z`}return d};
  const skyline=(r,y0,n)=>{let d='',x=0;while(x<W){const w=r(40,90),h=r(40,170);d+=`M${x.toFixed(0)} ${H}V${(y0-h).toFixed(0)}H${(x+w).toFixed(0)}V${H}Z`;if(r(0,1)<.3)d+=`M${(x+w/2-2).toFixed(0)} ${(y0-h).toFixed(0)}V${(y0-h-r(16,40)).toFixed(0)}H${(x+w/2+2).toFixed(0)}V${(y0-h).toFixed(0)}Z`;x+=w+r(2,10)}return d};
  const windows=(r,y0)=>{let d='';for(let i=0;i<70;i++){const x=r(0,W),y=r(y0-150,y0+40);d+=`M${x.toFixed(0)} ${y.toFixed(0)}h6v8h-6Z`}return d};
  const columns=(r,y0)=>{let d=`M0 ${y0+30}H${W}V${H}H0Z`;for(let i=0;i<9;i++){const x=60+i*135+r(-10,10),h=r(90,170),broken=r(0,1)<.35;d+=`M${x.toFixed(0)} ${y0+30}V${(y0+30-h*(broken?.6:1)).toFixed(0)}h34V${y0+30}Z`;if(!broken)d+=`M${(x-8).toFixed(0)} ${(y0+30-h).toFixed(0)}h50v-12h-50Z`}return d};
  const waves=(y0,a,n)=>{let d=`M0 ${H}L0 ${y0}`;const st=W/n;for(let i=0;i<n;i++)d+=`q${st/4} ${-a} ${st/2} 0t${st/2} 0`;return d+`L${W} ${H}Z`};
  const clouds=(r,y0,n)=>{let d='';for(let i=0;i<n;i++){const x=r(0,W),y=y0+r(-30,30),s=r(30,70);d+=`M${(x-s*2).toFixed(0)} ${y.toFixed(0)}a${s} ${s*.8} 0 0 1 ${s*1.2} -${(s*.6).toFixed(0)}a${s} ${s} 0 0 1 ${s*1.6} 0a${s*.8} ${s*.7} 0 0 1 ${s*1.2} ${(s*.6).toFixed(0)}Z`}return d+`M0 ${y0+20}H${W}V${H}H0Z`};
  const towers=(r,y0)=>{let d='';for(let i=0;i<5;i++){const x=r(80,W-80),h=r(110,200),w=r(28,46);d+=`M${(x-w/2).toFixed(0)} ${H}V${(y0-h).toFixed(0)}l${(w/2).toFixed(0)} -${(w*.9).toFixed(0)}l${(w/2).toFixed(0)} ${(w*.9).toFixed(0)}V${H}Z`}return d};
  const gear=(cx,cy,R0,t)=>{let d='';const n=t,ri=R0*.78;for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2,rr=i%2?ri:R0,a2=(i+1)/(n*2)*Math.PI*2;d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(0)+' '+(cy+Math.sin(a)*rr).toFixed(0)+'L'+(cx+Math.cos(a2)*rr).toFixed(0)+' '+(cy+Math.sin(a2)*rr).toFixed(0)}
    const h=R0*.32;return d+`ZM${cx+h} ${cy}A${h} ${h} 0 1 0 ${cx-h} ${cy}A${h} ${h} 0 1 0 ${cx+h} ${cy}Z`};
  const hedges=(r,y0)=>{let d=`M0 ${y0}H${W}V${H}H0Z`,x=0;while(x<W){const w=r(90,170),h=r(50,110);d+=`M${x.toFixed(0)} ${y0}V${(y0-h+16).toFixed(0)}q0 -16 16 -16H${(x+w-16).toFixed(0)}q16 0 16 16V${y0}Z`;x+=w+r(30,70)}return d};
  const dunes=(r,y0)=>{let d=`M0 ${H}L0 ${y0}`;for(let i=0;i<4;i++){const x=(i+1)*W/4;d+=`Q${(x-W/8).toFixed(0)} ${(y0-r(40,90)).toFixed(0)} ${x.toFixed(0)} ${(y0+r(-10,10)).toFixed(0)}`}return d+`L${W} ${H}Z`};
  const mesas=(r,y0)=>{let d='';for(let i=0;i<3;i++){const x=r(60,W-260),w=r(140,260),h=r(80,140);d+=`M${x.toFixed(0)} ${y0}l30 -${h.toFixed(0)}h${(w-60).toFixed(0)}l30 ${h.toFixed(0)}Z`}return d};
  const planets=r=>{let d='';for(let i=0;i<3;i++){const x=r(100,W-100),y=r(40,180),s=r(18,42);d+=`M${(x+s).toFixed(0)} ${y.toFixed(0)}A${s} ${s} 0 1 0 ${(x-s).toFixed(0)} ${y.toFixed(0)}A${s} ${s} 0 1 0 ${(x+s).toFixed(0)} ${y.toFixed(0)}Z`}return d};
  const vines=(r,y0)=>{let d='';for(let i=0;i<14;i++){const x=r(0,W),h=r(60,170);d+=`M${x.toFixed(0)} ${H}C${(x-30).toFixed(0)} ${(y0-h*.3).toFixed(0)} ${(x+30).toFixed(0)} ${(y0-h*.7).toFixed(0)} ${x.toFixed(0)} ${(y0-h).toFixed(0)}l8 6C${(x+40).toFixed(0)} ${(y0-h*.6).toFixed(0)} ${(x-20).toFixed(0)} ${(y0-h*.3).toFixed(0)} ${(x+10).toFixed(0)} ${H}Z`;
    d+=`M${(x+14).toFixed(0)} ${(y0-h).toFixed(0)}a12 12 0 1 0 1 0Z`}return d};
  const make=[
    r=>band(ridge(r,170,70,7,true),.35)+band(pines(r,250,30,120),.75),                                   // Twilight Grove: hills and pines
    r=>band(spikes(r,300,16,190),.4)+band(spikes(r,320,20,120),.8),      // Crystal Caves: stalactites and crystals
    r=>band(skyline(r,230),.42)+band(windows(r,220),.35)+band(waves(290,8,10),.85),                       // Neon Harbor: skyline over the water
    r=>band(waves(230,14,6),.3)+band(columns(r,240),.75),                                                // Sunken Temple: ruined columns
    r=>band(towers(r,250),.38)+band(clouds(r,262,9),.7),                                                 // Cloud Citadel: spires above clouds
    r=>band(ridge(r,190,150,4,false),.45)+band(ridge(r,250,80,7,false),.8),                              // Ember Peaks: volcanic ridges
    r=>band(waves(230,12,5),.35)+band(waves(266,10,8),.55)+band(waves(298,7,12),.85),                    // Starfall Bay: rolling waves
    r=>band(gear(180,240,120,12),.4)+band(gear(1010,200,150,14),.35)+band(gear(620,320,110,10),.7)+band(`M0 300H${W}V${H}H0Z`,.8),   // Clockwork City: gears
    r=>band(ridge(r,200,60,5,true),.35)+band(ridge(r,260,40,8,true),.75),                                // Aurora Fields: rolling tundra
    r=>band(hedges(r,250),.45)+band(hedges(r,300),.85),                                                  // Moonlit Maze: hedge walls
    r=>band(mesas(r,250),.4)+band(dunes(r,270),.8),                                                      // Prism Desert: mesas and dunes
    r=>band(planets(r),.35)+band(vines(r,320),.7)                                                        // Cosmic Garden: planets and vines
  ];
  return w=>cache[w]||(cache[w]=`<svg class="wsil" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${make[w](R(w))}</svg>`);
})();

/* ---------------- the play screen: name, world skin, board frame ---------------- */
let idRO=null,idRib=null;
function idFrame(){
  const b=$('#board'),p=[...b.children].find(e=>!e.classList.contains('lvintro'));
  if(!p||!p.offsetWidth){b.style.setProperty('--fo','0');return}
  /* offset* ignore transforms, so a board that is still popping in measures at its resting size */
  b.style.setProperty('--fx',p.offsetLeft+'px');b.style.setProperty('--fy',p.offsetTop+'px');
  b.style.setProperty('--fw',p.offsetWidth+'px');b.style.setProperty('--fh',p.offsetHeight+'px');b.style.setProperty('--fo','1');
}
/* steps a one-line label's font size down until its text really fits (a Range measures the text, not the clipped box) */
function idShrink(e,min){e.style.fontSize='';const w=e.clientWidth;if(!w)return;const r=document.createRange();r.selectNodeContents(e);
  /* the Range is measured on screen, so undo any transform the element sits under (the play screen scales in) */
  const k=e.getBoundingClientRect().width/(e.offsetWidth||1)||1;
  let fs=parseFloat(getComputedStyle(e).fontSize);while(r.getBoundingClientRect().width/k>w-1&&fs>min){fs-=1;e.style.fontSize=fs+'px'}}
/* long names on narrow phones: the title steps its size down, then the subtitle sheds the mode, the twist's name and
   the word Level (run once per level and on resize, never per frame) */
let idFitK='';
const ID_FS=['f1','f2','f3','f4','f5','f6'];
function idFit(force){
  const t=$('#ptitle'),s=$('#psub');if(!$('#play').classList.contains('idnamed')||!t.clientWidth)return;
  const key=t.clientWidth+'|'+s.parentNode.clientWidth+'|'+t.textContent;if(!force&&idFitK===key)return;idFitK=key;
  t.style.fontSize='';s.classList.remove(...ID_FS);const lv=$('.idlv',s),tg=$('.idtag',s);
  if(lv)lv.textContent='Level '+lv.dataset.n;if(tg)tg.textContent=tg.dataset.l;
  idShrink(t,13);
  /* f1 drops the mode, f2 shortens "Level" to "Lv", f3 shows the twist as its icon, f4 shortens the tag ("Finale", "2×"),
     f5 drops the tag, f6 the twist (every part carries its own leading " · ", so no separator is ever left dangling) */
  for(const k of ID_FS){if(s.scrollWidth<=s.clientWidth+1)break;s.classList.add(k);
    if(k==='f2'&&lv)lv.textContent='Lv '+lv.dataset.n;if(k==='f4'&&tg)tg.textContent=tg.dataset.s}
}
/* re-fit once the play screen has finished sliding in and once the web font is in (the first pass can run before either) */
function idRefit(){setTimeout(()=>idFit(true),480);setTimeout(()=>idFit(),1100);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>idFit(true))}
/* the frame plate needs a few px round the puzzle: the boards size from --bw0/--bh0 (js/ui.js), so take the frame off those */
const inTransNow=()=>!!window.JUICE_INTRANS;   // Next / Replay slide (js/juice.js): the slim chip replaces the card
function idRoom(){
  const b=$('#board'),p=$('#play'),w=b.clientWidth,h=b.clientHeight;if(!w)return;
  const th=p.dataset.world===undefined?0:p.classList.contains('idfin')||p.classList.contains('idbon')?2:1;
  b.style.setProperty('--bw0',(w-(th?16:0))+'px');b.style.setProperty('--bh0',(h-(th===2?44:th?14:0))+'px');
}
function idLevel(c){
  const p=$('#play'),b=$('#board');
  if(idRO){idRO.disconnect();idRO=null}
  p.classList.remove('idfin','idbon','idnamed');
  $('#ptitle').style.fontSize='';$('#psub').classList.remove(...ID_FS);
  if(idRib){idRib.cancel();idRib=null}
  if(c.jig||c.cw){delete p.dataset.world;b.style.setProperty('--fo','0');idRoom();return}
  const w=c.daily?today()%12:worldOf(c.level)%12;
  p.dataset.world=w;p.style.setProperty('--wc',WCOL[w]);
  p.classList.toggle('idfin',!!c.chal);p.classList.toggle('idbon',!!c.bonus&&!c.chal);
  let sc=$('#idScene');if(!sc){sc=el('div','wscene');sc.id='idScene';sc.setAttribute('aria-hidden','true');p.prepend(sc)}
  if(sc.dataset.w!==String(w)){sc.dataset.w=w;sc.innerHTML=ID_ART(w)}
  if(!c.daily){
    const i=INFO[c.type],t=c.twist,nm=c.name||levelName(c.level),tt=$('#ptitle');
    p.classList.add('idnamed');
    tt.textContent=nm;tt.dataset.len=nm.length>17?'xl':nm.length>13?'l':'';
    const o=t?' opt':'',sep='<span class="idsep"> · </span>',tag=c.chal?'<span class="idtag fin" data-l="World Finale" data-s="Finale">World Finale</span>':c.bonus?'<span class="idtag bon" data-l="2× Coins" data-s="2×">2× Coins</span>':'';
    $('#psub').innerHTML=`<span class="idlv" data-n="${c.level}">Level ${c.level}</span>${t?`<span class="idg idgt">${sep}${idChip(t,'mini')}</span>`:''}${tag?`<span class="idg idgtag${o}">${sep}${tag}</span>`:''}<span class="idg idmode${t||tag?' opt':''}">${sep}<span class="si">${i.icon} </span>${i.name}</span>`;
  }
  /* the frame plate follows the board's own box (built synchronously by the mode; re-measured when it resizes) */
  b.style.setProperty('--fo','0');idRoom();
  idFitK='';requestAnimationFrame(()=>{idFrame();idFit(true)});idRefit();
  /* the finale / bonus ribbon stamps onto the frame once the intro card has gone (a one-shot transform, never a sheen loop) */
  if((c.chal||c.bonus)&&!REDUCED&&Q.tier!=='low'&&b.animate)try{idRib=b.animate([{transform:'scale(2)',opacity:0},{transform:'scale(.9)',opacity:1,offset:.6},{transform:'scale(1)',opacity:1}],
    {duration:440,delay:c.replay||inTransNow()?1500:1400,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards',pseudoElement:'::after'})}catch(e){idRib=null}
  if(window.ResizeObserver){idRO=new ResizeObserver(()=>{idRoom();idFrame();idFit()});idRO.observe(b);const pz=[...b.children].find(e=>!e.classList.contains('lvintro'));if(pz)idRO.observe(pz)}
}

/* ---------------- intro card, replay chip and the NEW TWIST card ---------------- */
function idIntro(){
  const c=cur;if(!c||c.jig||c.cw)return false;
  const i=INFO[c.type],L=c.last,t=c.twist,best=c.daily?0:S.stars[c.level]||0;
  if(c.replay){idSlim(c);return true}
  if(t&&t.debut&&!idSeen()[c.type+':'+t.id]){idDebut(c);return true}
  idCard(c);return true;
}
/* a level played before (or one the NEW TWIST card just introduced): a slim chip over the coach line for 1.2 s, never over the board */
function idSlim(c){
  if(!c||cur!==c)return;$$('.lvintro').forEach(e=>e.remove());
  const i=INFO[c.type],L=c.last,t=c.twist;
  const gs=c.puz.goalShort?String(c.puz.goalShort).replace(/^\S+\s+(?=★)/,''):'';   // (the twist glyph already leads the chip)
  const b=el('div','lvintro slim idslim',`<div class="lvi-chip" style="--tc:${t?t.col:i.col}"><i>${t?t.ic:(typeof modeIcon==='function'?modeIcon(c.type):i.icon)}</i><b>${ID_ESC(c.daily?i.name:c.name)}</b>${gs?`<em>${gs}</em>`:L?`<em>★★★ ≤${L.s3}</em>`:''}</div>`);
  /* phones: over the coach line; when the coach sits in a side panel (desktop), in the gap above the board's frame */
  const p=$('#play'),co=$('#coach'),pz=[...$('#board').children].find(e=>!e.classList.contains('lvintro'));
  const yIn=e=>{let y=0;while(e&&e!==p){y+=e.offsetTop;e=e.offsetParent}return e===p?y:NaN};
  let y=NaN;
  if(co&&co.offsetHeight){const cr=co.getBoundingClientRect(),br=pz&&pz.getBoundingClientRect();
    if(br&&br.width&&cr.right<br.left){const top=yIn(pz);if(top>=70)y=top-34}else y=yIn(co)+co.offsetHeight/2}
  /* never on the HUD: at least 6 px under the top bar (the coach line hides while the chip is up, css/identity.css) */
  const tb=$('#play .topbar'),pr=p.getBoundingClientRect();
  if(tb&&tb.offsetHeight){const lim=tb.getBoundingClientRect().bottom-pr.top+6+22;if(!(y>=lim))y=Math.max(y===y?y:0,lim)}
  if(y===y)b.style.top=y+'px';
  $('#play').appendChild(b);setTimeout(()=>b.classList.add('out'),1200);setTimeout(()=>b.remove(),1700);
}
function idCard(c){
  if(!c||cur!==c)return;$$('.lvintro').forEach(e=>e.remove());
  const i=INFO[c.type],L=c.last,t=c.twist,best=c.daily?0:S.stars[c.level]||0;
  const goal=c.puz.goal||(L?`★★★ in ${L.s3} moves or fewer`:'');
  const kind=c.chal?'fin':c.bonus?'bon':c.daily?'day':'';
  const wn=c.daily?'':worldName(worldOf(c.level)).toUpperCase();
  const kick=c.daily?'DAILY CHALLENGE':`LEVEL ${c.level} · ${wn}`;
  const rib=c.chal?'<div class="idrib fin"><span>WORLD FINALE</span></div>':c.bonus?'<div class="idrib bon"><span>2× COINS</span></div>':'';
  const b=el('div','lvintro idx '+kind,`<div class="idcard ${kind}" style="--tc:${i.col};--twc:${t?t.col:i.col}">${rib}
    <div class="idmed"><span>${c.chal?'👑':(typeof modeIcon==='function'?modeIcon(c.type):i.icon)}</span></div>
    <small class="idk">${kick}</small>
    <b class="idnm">${ID_ESC(c.daily?i.name:c.name)}</b>
    <div class="idrow"><span class="idmd"><i>${(typeof modeIcon==='function'?modeIcon(c.type):i.icon)}</i>${i.name}</span>${t?idChip(t,'big'):''}</div>
    ${t&&t.desc?`<p class="iddesc">${ID_ESC(t.desc)}</p>`:''}
    ${goal?`<em class="idgoal">${goal}</em>`:''}${best?`<span class="lvi-best">Your best: ${'★'.repeat(best)}${'☆'.repeat(3-best)}</span>`:''}</div>`);
  $('#play').appendChild(b);
  const card=$('.idcard',b);
  if(!REDUCED&&card.animate&&Q.tier!=='low'){
    card.animate([{transform:'scale(1.35)',opacity:0},{transform:'scale(.96)',opacity:1,offset:.55},{transform:'scale(1)'}],{duration:480,easing:'cubic-bezier(.2,.9,.3,1)'});
    const tw=$('.idtw.big',card);if(tw)tw.animate([{transform:'scale(2.2) rotate(-10deg)',opacity:0},{transform:'scale(.9) rotate(2deg)',opacity:1,offset:.7},{transform:'none'}],{duration:420,delay:260,easing:'cubic-bezier(.3,1.5,.5,1)',fill:'backwards'});
    if(c.chal)setTimeout(()=>{if(b.isConnected)card.animate([{transform:'translateX(0)'},{transform:'translateX(-7px) rotate(-.6deg)'},{transform:'translateX(6px) rotate(.5deg)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:340})},300);
  }
  /* short hold; the first touch anywhere on the play screen dismisses it (and settles the board's entrance wave) */
  const hold=t||c.chal||c.bonus?1300:900,pl=$('#play');
  const off=()=>pl.removeEventListener('pointerdown',tap,true);
  const tap=()=>{off();if(!b.isConnected||b.classList.contains('out'))return;b.classList.add('out','tap');if(window.JUICE_UNHOLD)JUICE_UNHOLD();setTimeout(()=>b.remove(),250)};
  pl.addEventListener('pointerdown',tap,{capture:true,passive:true});
  setTimeout(()=>b.classList.add('out'),hold);setTimeout(()=>{off();b.remove()},hold+350);
}
function idDebut(c){
  const t=c.twist,i=INFO[c.type],key=c.type+':'+t.id;
  /* seen as soon as it opens: closing it any other way (Back, a test's closeModal) never brings it back on a restart */
  idSeen()[key]=true;save();
  const got=()=>{closeModal();setTimeout(()=>idSlim(c),220)};
  const demo=typeof t.demo==='function'?t.demo():'';
  openModal(`<div class="rays idrays"></div><div class="wglow idglow"></div><div class="idnew-k">NEW TWIST!</div><h2 style="--twc:${t.col||'#7b61ff'}">${ID_ESC(t.name)}</h2>
    <div class="idnew-m"><span class="idmd" style="--tc:${i.col}"><i>${(typeof modeIcon==='function'?modeIcon(c.type):i.icon)}</i>${i.name}</span><span class="idnew-lv">Level ${c.level} · ${ID_ESC(c.name)}</span></div>
    ${demo?`<div class="demo">${demo}</div>`:''}
    <p class="idnew-r">${ID_ESC(t.desc||'')}</p>
    <p class="idnew-s">You will meet this twist again in later ${i.name} levels.</p>`,
    [{label:'Got it! ▶',cls:'big',fn:got}],{icon:t.ic||'✨',cls:'iddebut',dismiss:got});
  const card=$('#modal .card.iddebut');if(card)card.style.setProperty('--twc',t.col||'#7b61ff');
  sfx.good&&sfx.good();
}

/* ---------------- map ---------------- */
const ID_LAUREL='<svg class="idlaurel" viewBox="0 0 120 120" aria-hidden="true">'+[0,1,2,3,4,5,6].map(k=>{const a=236-k*17;return[a,180-a].map((d,s)=>{const r=d*Math.PI/180,x=60+Math.cos(r)*52,y=60-Math.sin(r)*52;
  return`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="10.5" transform="rotate(${(-d+(s?-22:22)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}).join('')}).join('')+'</svg>';
function idNode(b,n,locked){
  const t=idTwist(n),chal=isChallenge(n),bon=isBonus(n)&&!chal;
  if(chal){b.classList.add('idboss');b.insertAdjacentHTML('afterbegin',ID_LAUREL);b.insertAdjacentHTML('beforeend','<span class="idcrown">👑</span><span class="idbtag">FINALE</span>')}
  else if(bon){b.classList.add('idcoin');b.insertAdjacentHTML('beforeend','<span class="idx2">2×</span>')}
  if(t){b.insertAdjacentHTML('beforeend',`<span class="idtwb" style="--twc:${t.col||'#7b61ff'}" title="${ID_ESC(t.name)}">${t.ic||'✨'}</span>`);
    if(t.debut&&!idSeen()[typeFor(n)+':'+t.id]&&!(S.stars[n]>0))b.insertAdjacentHTML('beforeend','<span class="idnewt">NEW</span>')}
}
function idPick(n){
  const ty=typeFor(n),i=INFO[ty],t=idTwist(n),chal=isChallenge(n),bon=isBonus(n);
  /* phones: the red / gold tag on the stars row already says finale or bonus, so the kicker keeps just "LV n · MODE" */
  const ph=innerWidth<430;
  $('#mpLv').textContent=`${ph?'':chal?'FINALE · ':bon?'BONUS · ':''}${ph?'LV':'LEVEL'} ${n} · ${i.name.toUpperCase()}`;
  $('#mpName').textContent=levelName(n);
  const tx=$('#mapPanel .mptx');let x=$('#idMpTw');
  if(!x){x=el('div','idmpt');x.id='idMpTw';tx.appendChild(x)}
  /* the twist chip (or finale / bonus tag) rides on the stars row; its rule is a line of its own where there is room */
  const chip=t?idChip(t,'mini'):chal?'<span class="idtag fin">World Finale</span>':bon?'<span class="idtag bon">2× Coins</span>':'';
  if(chip)$('#mpStars').insertAdjacentHTML('beforeend',`<span class="idmpc">${chip}</span>`);
  x.innerHTML=t?`<span>${ID_ESC(t.desc||'')}</span>`:chal?'<span>Bonus coins and a world reward</span>':bon?'<span>Every coin doubled</span>':'';
  x.hidden=!x.innerHTML;
  idShrink($('#mpName'),13);idShrink($('#mpLv'),8);
  $('#mapPanel').classList.toggle('idfin',chal);$('#mapPanel').classList.toggle('idbon',bon&&!chal);
}
function idChapter(ch,c){
  const d=idDebuts(c);if(!d.length)return;
  const s=el('div','idnewin',`<small>New in this world</small><div class="idnl">${d.map(o=>idChip(o.t)).join('')}</div>`);
  const ab=el('button','idatlasb','<i>📖</i>Twist Atlas');ab.onclick=e=>{e.stopPropagation();sfx.click();idAtlas()};s.appendChild(ab);
  const bn=$('.wbanner',ch);if(bn)bn.after(s);else ch.prepend(s);
}
function idHome(n){const t=idTwist(n),nn=$('#nextName');if(!nn)return;
  nn.innerHTML=`${ID_ESC(levelName(n))}<span class="idhl"> · Level ${n}</span>${isChallenge(n)?' <span class="idtag fin">Finale</span>':isBonus(n)?' <span class="idtag bon">2×</span>':''}${t?' '+idChip(t,'mini'):''}`}

/* ---------------- the Twist Atlas: every twist, greyed until its debut level is reached ---------------- */
function idAtlas(){
  const rows=[];
  for(const ty of TYPES){const L=TWISTS[ty]||[];if(!L.length)continue;const i=INFO[ty];
    const cards=L.map(t=>{let deb=0;for(let n=13;n<4000&&!deb;n++)if(typeFor(n)===ty){const x=idTwist(n);if(x&&x.debut&&x.id===t.id)deb=n}
      const open=deb&&deb<=S.unlocked;
      return`<div class="idat ${open?'':'lk'}" style="--twc:${t.col||'#7b61ff'}"><i>${t.ic||'✨'}</i><div><b>${ID_ESC(t.name)}${open?'':'<em>🔒</em>'}</b><small>${open?ID_ESC(t.desc||''):deb?`Reach level ${deb} to learn this twist`:'Coming later'}</small></div></div>`}).join('');
    rows.push(`<div class="idatm"><h4 style="--tc:${i.col}"><span>${i.icon}</span>${i.name}</h4>${cards}</div>`)}
  openModal(`<div class="kicker">Collection</div><h2>Twist Atlas</h2><p>Every world brings new rules. Reach a twist's level to learn it.</p><div class="idatl">${rows.join('')||'<p>New twists are on the way.</p>'}</div>`,
    [{label:'Close',cls:'big',fn:closeModal}],{icon:'📖',cls:'idatlas',back:closeModal,dismiss:closeModal});
}
