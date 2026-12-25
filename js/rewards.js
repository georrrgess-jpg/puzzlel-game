'use strict';
/* ====================== rewards: the win timeline, the chest reveal, the level-up moment, streaks, the fail card ======================
   onWin (ui.js) works out and credits the payout, then hands it to winCard(). Nothing here credits coins, hints or
   skips: it only shows what was already paid, so the economy (and tools/economy-sim.cjs) is unchanged.
   Win timeline: stars land -> verdict -> the hero coin counter ticks up -> multiplier chips stamp in one by one and the
   total jumps -> the coins fly into the card's balance pill -> XP fills -> the star-chest bar fills -> (chest reveal)
   -> (level-up) -> the buttons arrive (.ready). A tap on the card before that jumps to the end state. */
const RW={T:[],raf:[],watch:0};
const rwLight=()=>REDUCED||Q.tier==='low';
function rwAt(fn,ms){RW.T.push(setTimeout(fn,ms))}
function rwClear(){RW.T.forEach(clearTimeout);RW.T=[];RW.raf.forEach(cancelAnimationFrame);RW.raf=[]}
/* quests this clear completed are waiting in the banner queue: one row in the card shows them instead */
/* onWin / onJigWin / onCwWin call this as the win lands: only banners queued after it belong to this clear, and the HUD
   coin chip holds its old value until the card has counted the coins in */
function rwSnap(){RW.bq0=bannerQ.length;window.rwCoinHold=S.coins}
const rwNew=k=>bannerQ.slice(RW.bq0||0).filter(b=>b[1]===k);
function rwQuestRow(card){
  const qs=rwNew('QUEST COMPLETE');if(!qs.length)return[];
  const nm=qs.slice(0,2).map(b=>`<b>${b[2]}</b>`).join('')+(qs.length>2?`<b class="wq-more">+${qs.length-2} more</b>`:'');
  const r=el('div','wqst',`<i>${RWI.scroll}</i><span><small>${qs.length>1?qs.length+' QUESTS':'QUEST'} COMPLETE</small>${nm}</span><em>Claim in Quests</em>`);
  const after=$('.wtroph',card)||$('.wrows',card);if(after)after.after(r);return qs.map(b=>b[2]);
}
/* the banners this card already showed are dropped (only ones queued by this clear) */
function rwDrop(drop){const k0=RW.bq0||0;
  for(let i=bannerQ.length-1;i>=k0;i--){const b=bannerQ[i];if(drop.lv&&b[1]==='LEVEL UP!'||b[1]==='TROPHY UNLOCKED'&&drop.tr&&drop.tr.includes(b[2])||b[1]==='QUEST COMPLETE'&&drop.qs&&drop.qs.includes(b[2]))bannerQ.splice(i,1)}}
function rwCoinFree(){if(window.rwCoinHold==null)return;window.rwCoinHold=null;refreshCoins()}
/* banners (trophies, quests) wait while a win card plays; the ones the card already showed are dropped */
function rwRelease(drop){
  if(drop)rwDrop(drop);rwCoinFree();
  clearInterval(RW.watch);RW.watch=0;
  if(!bannerHold)return;bannerHold=false;pumpBanners();
}
/* a safety net: whatever closed the card (a test, another popup), held banners never stay stuck */
function rwWatch(){clearInterval(RW.watch);RW.watch=setInterval(()=>{if(!$('#modal.on .card.win')&&!$('.rwfx'))rwRelease()},1000)}
function rwReset(){rwClear();$$('.rwfx').forEach(e=>e.remove());document.body.classList.remove('rwfx-on');rwRelease();setTimeout(rwHudStreak,0)}   // startLevel / playExit call this
/* count a number up on an element (eased), ticking as it goes */
function rwCount(e,from,to,dur,tick=true){
  if(!e)return;if(rwLight()||dur<=0||from===to){e.textContent=to;return}
  const t0=performance.now();let lt=0;
  const f=t=>{const k=clamp((t-t0)/dur,0,1);e.textContent=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));
    if(tick&&k<1&&t-lt>65){lt=t;sfx.tick(1.3+k*.7)}if(k<1)RW.raf.push(requestAnimationFrame(f))};
  RW.raf.push(requestAnimationFrame(f));
}
/* footer buttons are disabled until the card is ready (a hidden button must not take an Enter); Enter/Space skips ahead */
function rwHoldButtons(card,skip){const bs=$$('.mbtns .btn',card);bs.forEach(b=>b.disabled=true);card.tabIndex=-1;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(card.isConnected&&!card.classList.contains('ready'))try{card.focus({preventScroll:true})}catch(_){}}));
  card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!card.classList.contains('ready')){e.preventDefault();skip()}});
  return()=>{bs.forEach(b=>b.disabled=false);const nb=$('.mbtns .btn.next',card)||bs[bs.length-1];if(nb)requestAnimationFrame(()=>{try{nb.focus({preventScroll:true})}catch(_){}})}}
/* one counter per balance pill: every source (level coins, trophies, the chest, level-up) raises one target, and a new
   count cancels the running one, so the number only ever goes up */
function rwBal(e,start){
  const b={v:start,to:start,raf:0};
  b.add=(n,dur=420)=>{if(!e||!n)return;b.to+=n;b.run(dur)};
  b.set=(v,dur=0)=>{if(!e)return;b.to=Math.max(b.to,v);b.run(dur)};
  b.run=dur=>{cancelAnimationFrame(b.raf);const from=b.v,to=b.to;if(rwLight()||dur<=0||from===to){b.v=to;e.textContent=to;return}
    const t0=performance.now(),f=t=>{const k=clamp((t-t0)/dur,0,1);b.v=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));e.textContent=b.v;if(k<1)b.raf=requestAnimationFrame(f)};b.raf=requestAnimationFrame(f)};
  b.stop=()=>cancelAnimationFrame(b.raf);
  return b;
}
const rwPop=(e,k=1.25,d=380)=>{if(e&&e.animate&&!REDUCED)e.animate([{transform:'scale(1)'},{transform:`scale(${k})`,offset:.35},{transform:'scale(1)'}],{duration:d,easing:'cubic-bezier(.3,1.6,.5,1)'})};

/* ---------- icons (inline SVG, they take the button's colour) ---------- */
const RWI={
  map:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.6l5.6-2.4 6.8 2.4L21 4.2v13.2l-5.6 2.4-6.8-2.4L3 19.8z" fill="currentColor" opacity=".22"/><path d="M8.6 4.2v13.2M15.4 6.6v13.2M3 6.6l5.6-2.4 6.8 2.4L21 4.2v13.2l-5.6 2.4-6.8-2.4L3 19.8z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>',
  replay:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5A7.2 7.2 0 1 0 7.3 7" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"/><path d="M5.2 3.4v4.8H10" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8a1.6 1.6 0 0 1 1 .36l8.3 6.9a1.3 1.3 0 0 1-1.7 2l-.6-.5V19.8A1.7 1.7 0 0 1 17.3 21.5h-3.4v-5.7h-3.8v5.7H6.7A1.7 1.7 0 0 1 5 19.8v-8.2l-.6.5a1.3 1.3 0 0 1-1.7-2L11 3.16A1.6 1.6 0 0 1 12 2.8z" fill="currentColor"/></svg>',
  flame:'<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fo" d="M12 1.6c.7 3.7 6.2 6 6.2 12.3a6.2 6.2 0 0 1-12.4 0c0-3 1.7-5.1 3.2-6.3.1 2 1 3.4 2.2 3.7-.4-3.7-.3-6.8.8-9.7z"/><path class="fi" d="M12 12.2c.4 1.8 2.8 2.8 2.8 5.3a2.8 2.8 0 0 1-5.6 0c0-1.4.8-2.4 1.5-2.9.1.9.5 1.4 1 1.6-.2-1.5 0-2.8.3-4z"/></svg>',
  bulb:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a7 7 0 0 0-4.2 12.6c.8.6 1.2 1.4 1.2 2.3V18h6v-.6c0-.9.4-1.7 1.2-2.3A7 7 0 0 0 12 2.5z" fill="#ffe066" stroke="#a86a00" stroke-width="1.4"/><path d="M9 19.5h6M9.8 21.5h4.4" stroke="#7a5a2a" stroke-width="2" stroke-linecap="round"/><path d="M9.5 7.5a3.4 3.4 0 0 1 2.5-1.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>',
  skip:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5l8.5 6.5L3 18.5zM11.5 5.5l8.5 6.5-8.5 6.5z" fill="#9fd0ff" stroke="#1e5aa8" stroke-width="1.4" stroke-linejoin="round"/><rect x="20" y="5" width="2.2" height="14" rx="1" fill="#1e5aa8"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5.5a5 5 0 0 1-10 0z" fill="#ffd166" stroke="#a86a00" stroke-width="1.4"/><path d="M7 5H3.5a3.5 3.5 0 0 0 3.8 4.5M17 5h3.5a3.5 3.5 0 0 1-3.8 4.5" fill="none" stroke="#a86a00" stroke-width="1.6"/><path d="M10.5 13.2h3l.6 4h-4.2z" fill="#e0a12a"/><rect x="7.5" y="17.2" width="9" height="3.4" rx="1.2" fill="#a86a00"/></svg>',
  /* a star cracked down the middle (dull and grey-red, a jagged crack, small shards), for the fail card */
  broken:'<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="rwBrk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb7c0"/><stop offset=".5" stop-color="#8f6b7c"/><stop offset="1" stop-color="#5a3a4a"/></linearGradient><clipPath id="rwBrkL"><path d="M0 0H33L29 13L34.5 21L28 30L33.5 39L29.5 50L32 64H0z"/></clipPath><clipPath id="rwBrkR"><path d="M64 0H33L29 13L34.5 21L28 30L33.5 39L29.5 50L32 64H64z"/></clipPath></defs><g class="bl"><g clip-path="url(#rwBrkL)"><path d="M32 6L39.3 24.9L59.6 26L43.9 38.9L49 58.5L32 47.5L15 58.5L20.1 38.9L4.4 26L24.7 24.9z" fill="url(#rwBrk)" stroke="#e9dbe1" stroke-width="2.2" stroke-linejoin="round"/></g></g><g class="br"><g clip-path="url(#rwBrkR)"><path d="M32 6L39.3 24.9L59.6 26L43.9 38.9L49 58.5L32 47.5L15 58.5L20.1 38.9L4.4 26L24.7 24.9z" fill="url(#rwBrk)" stroke="#e9dbe1" stroke-width="2.2" stroke-linejoin="round"/></g></g><path class="bk" d="M33 6L29 13L34.5 21L28 30L33.5 39L29.5 50L32 52" fill="none" stroke="#2a1420" stroke-width="2.4" stroke-linejoin="miter" stroke-linecap="round"/><g class="bsh" fill="#a8879a" stroke="#e9dbe1" stroke-width="1"><path d="M36 3l4 2-3 3z"/><path d="M25 50l-4 5 5-1z"/><path d="M38 52l5 3-4 1z"/></g></svg>',
  scroll:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h11.5a2.5 2.5 0 0 1 2.5 2.5v1.5h-3.2V18a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 18v-1.5h3z" fill="#fff3d0" stroke="#a86a00" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 8.5h5M9 11.5h5M9 14.5h3.5" stroke="#c98a2a" stroke-width="1.6" stroke-linecap="round"/><path d="M15.2 13.6l1.8 1.8 3.5-3.8" fill="none" stroke="#2aa860" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  crown:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4.5l4.5 7L21 8l-1.8 10H4.8z" fill="#ffd23f" stroke="#8a5200" stroke-width="1.5" stroke-linejoin="round"/><rect x="4.8" y="17.2" width="14.4" height="2.8" rx="1" fill="#e09a1a" stroke="#8a5200" stroke-width="1.2"/></svg>',
  globe:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#4dc3ff" stroke="#14507a" stroke-width="1.5"/><path d="M7 6.5c2 .5 3 2 2.5 3.5s-2.5 1.5-2.5 3 2 2 2 4M14.5 4c-.5 1.5.5 2.5 2 2.5s2.5 1.5 1.5 3-3 1-3.5 3 1 2.5 2.5 3.5" fill="none" stroke="#1e9a5a" stroke-width="2.6" stroke-linecap="round"/></svg>',
  cal:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="#fff" stroke="#1e5aa8" stroke-width="1.5"/><path d="M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2h-17z" fill="#ff5d73"/><path d="M8 3v4M16 3v4" stroke="#1e5aa8" stroke-width="2" stroke-linecap="round"/><path d="M8.5 15l2.4 2.2 4.6-4.6" fill="none" stroke="#2aa860" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
/* a big chunky chest for the reveal (its own gradient ids: the home screen's chest lives in a hidden screen) */
const RW_CHEST=`<svg class="rwc-svg" viewBox="0 0 160 140" aria-hidden="true"><defs>
  <linearGradient id="rwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8853f"/><stop offset=".55" stop-color="#a5541f"/><stop offset="1" stop-color="#6e3010"/></linearGradient>
  <linearGradient id="rwLidW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eb9a52"/><stop offset="1" stop-color="#a5541f"/></linearGradient>
  <linearGradient id="rwGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".45" stop-color="#ffcf3a"/><stop offset="1" stop-color="#c9820a"/></linearGradient>
  <radialGradient id="rwIn" cx=".5" cy=".75" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffe07a" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a1a" stop-opacity="0"/></radialGradient>
  <linearGradient id="rwUnder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4418"/><stop offset="1" stop-color="#3e1806"/></linearGradient></defs>
  <ellipse cx="80" cy="132" rx="62" ry="7" fill="#0006"/>
  <g class="rwc-lidopen"><path d="M22 64L15 20Q80 1 145 20L138 64z" fill="url(#rwUnder)" stroke="#4a1f08" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 60L25 27Q80 12 135 27L130 60z" fill="#ffffff10"/>
    <path d="M38 62.5L35 18.5h12l1.5 44zM111.5 62.5L113 18.5h12l-3 44z" fill="url(#rwGold)" opacity=".75" stroke="#8a5a00" stroke-width="1.6"/>
    <path d="M15 20Q80 1 145 20" fill="none" stroke="url(#rwGold)" stroke-width="9" stroke-linecap="round"/><path d="M15 20Q80 1 145 20" fill="none" stroke="#8a5a00" stroke-width="1.5" opacity=".6"/></g>
  <ellipse class="rwc-glowin" cx="80" cy="50" rx="76" ry="50" fill="url(#rwIn)"/>
  <g class="rwc-pile"><rect x="21" y="54" width="118" height="14" rx="5" fill="#2a1004"/>
    <path d="M24 66Q34 50 50 51Q64 40 80 43Q98 38 110 50Q126 49 136 66z" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2" stroke-linejoin="round"/>
    <g fill="#ffe27a"><circle cx="46" cy="55" r="6"/><circle cx="66" cy="48" r="6.5"/><circle cx="88" cy="46" r="6.5"/><circle cx="106" cy="54" r="6"/><circle cx="78" cy="56" r="5.5"/><circle cx="122" cy="61" r="5"/><circle cx="34" cy="62" r="5"/></g>
    <g fill="#fff" opacity=".85"><path d="M64 45.5h3M86 43.5h3M44 52.5h3M104 51.5h3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M96 34l1.4 3.6 3.6 1.4-3.6 1.4L96 44l-1.4-3.6L91 39l3.6-1.4zM58 36l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"/></g></g>
  <g class="rwc-base"><rect x="18" y="62" width="124" height="68" rx="10" fill="url(#rwWood)" stroke="#4a1f08" stroke-width="3"/>
    <path d="M18 80h124" stroke="#4a1f08" stroke-width="2" opacity=".5"/><path d="M24 70h112" stroke="#fff" stroke-width="2" opacity=".18"/>
    <rect x="34" y="62" width="14" height="68" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2"/><rect x="112" y="62" width="14" height="68" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2"/>
    <rect x="66" y="70" width="28" height="32" rx="6" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2.5"/><circle cx="80" cy="83" r="4.5" fill="#5a3200"/><rect x="78.2" y="84" width="3.6" height="9" rx="1.5" fill="#5a3200"/></g>
  <g class="rwc-lid"><path d="M16 64V46c0-19 20-30 64-30s64 11 64 30v18z" fill="url(#rwLidW)" stroke="#4a1f08" stroke-width="3" stroke-linejoin="round"/>
    <path d="M28 38c10-10 30-14 52-14s42 4 52 14" stroke="#fff" stroke-width="3" fill="none" opacity=".25" stroke-linecap="round"/>
    <path d="M34 22.5V64h14V19.5zM112 19.5V64h14V22.5z" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2"/>
    <rect x="12" y="58" width="136" height="10" rx="4" fill="url(#rwGold)" stroke="#8a5a00" stroke-width="2.5"/></g></svg>`;

/* ---------- loot cards (shared by the chest reveal and the level-up) ---------- */
function rwLootCards(loot){
  const L=[];if(loot.c)L.push({k:'c',n:loot.c,t:'COINS',ic:'<i class="coin"></i>'});if(loot.h)L.push({k:'h',n:loot.h,t:loot.h>1?'HINTS':'HINT',ic:RWI.bulb});
  if(loot.s)L.push({k:'s',n:loot.s,t:loot.s>1?'SKIPS':'SKIP',ic:RWI.skip});return L;
}
function rwDealCards(row,cards,t0){
  cards.forEach((c,i)=>{
    const e=el('div','rwcard rw-'+c.k,`<div class="rwcard-in"><span class="rwc-ic">${c.ic}</span><b>+<span class="rwn">${rwLight()?c.n:0}</span></b><small>${c.t}</small></div>`);
    row.appendChild(e);
    rwAt(()=>{e.classList.add('in');if(!rwLight()){const[x,y]=centerOf(e);burst(x,y,c.k==='c'?'#ffd166':c.k==='h'?'#ffe066':'#7cc4ff',10,.7)}
      c.k==='c'?sfx.coin():sfx.good();buzz(15);rwCount($('.rwn',e),0,c.n,c.n>5?480:200,false)},t0+i*340);
  });
  return t0+cards.length*340;
}
/* the cards leave for their counters: coins to the coin chip, hints and skips to their buttons (or just rise away) */
function rwCollect(row){
  $$('.rwcard',row).forEach((e,i)=>{
    if(e.classList.contains('rw-c')){flyCoins($('.coin',e),Math.min(10,4+(+$('.rwn',e).textContent)/6|0))}
    else{const tgt=$('#play.active')&&(e.classList.contains('rw-h')?$('#hintBtn'):$('#skipBtn'));
      if(tgt&&!rwLight()){const[x0,y0]=centerOf(e),[x1,y1]=centerOf(tgt),ic=el('div','rwfly',$('.rwc-ic',e).innerHTML);ic.style.left=x0-20+'px';ic.style.top=y0-20+'px';document.body.appendChild(ic);
        ic.animate([{transform:'translate(0,0) scale(1)'},{transform:`translate(${(x1-x0)/2}px,${(y1-y0)/2-60}px) scale(1.3)`,offset:.45},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.5)`,opacity:.6}],{duration:700,delay:i*90,easing:'cubic-bezier(.45,0,.6,1)',fill:'both'}).onfinish=()=>{ic.remove();rwPop(tgt,1.2);sfx.pop(1.3)}}}
    if(e.animate&&!REDUCED)e.animate([{transform:'none',opacity:1},{transform:'translateY(-30px) scale(.6)',opacity:0}],{duration:360,delay:i*70,easing:'ease-in',fill:'forwards'});
  });
}
/* the overlay shell: dim backdrop with turning light rays above everything (even the win card) */
function rwOverlay(cls,html){
  const o=el('div','rwfx '+cls,`<div class="rwc-dim"></div><div class="rwc-rays"></div>${html}`);document.body.appendChild(o);document.body.classList.add('rwfx-on');return o;
}
function rwCloseOverlay(o,done){
  if(o._closing)return;o._closing=true;o.classList.add('out');
  setTimeout(()=>{o.remove();if(!$('.rwfx'))document.body.classList.remove('rwfx-on');if(done)done()},rwLight()?0:320);
}

/* ====================== the shared chest reveal ======================
   openChest({title,sub,loot:{c,h,s},done}): a chest drops in, shakes twice with a rising pitch, bursts open with
   a fountain, and the loot cards flip out one by one; Collect sends them to their counters. A tap skips the wait. */
function openChest(o={}){
  const loot=o.loot||{},cards=rwLootCards(loot),light=rwLight();
  const ov=rwOverlay('rwchest '+(o.kind||''),`<div class="rwc-head"><small>${o.sub||'YOU EARNED A'}</small><b>${o.title||'CHEST'}</b></div>
    <div class="rwc-box"><div class="rwc-burst"></div>${RW_CHEST}</div><div class="rwc-loot"></div><div class="rwc-tap">Tap to open!</div>
    <button class="btn big rwc-go">Collect<span class="shine"></span></button>`);
  const box=$('.rwc-box',ov),lid=$('.rwc-lid',ov),row=$('.rwc-loot',ov),go=$('.rwc-go',ov);let opened=false,ready=false;
  sfx.whoosh();
  const open=()=>{
    if(opened)return;opened=true;ov.classList.add('open');RW.T.forEach(clearTimeout);
    sfx.chest();setTimeout(()=>sfx.sparkle(),120);buzz([30,40,60]);
    if(!light){const[x,y]=centerOf(box);ring(x,y,'#fff3b8',300,700);ring(x,y,'#ffd166',200,520);fountain(x,y-20,46);burst(x,y-10,'#ffd166',26,1.4)}
    const end=rwDealCards(row,cards,light?0:420);
    rwAt(()=>{ready=true;ov.classList.add('ready');try{go.focus({preventScroll:true})}catch(_){}},end+(light?0:150));
  };
  const finish=()=>{if(!ready)return;ready=false;sfx.click();rwCollect(row);rwCloseOverlay(ov,o.done)};
  ov.addEventListener('pointerdown',e=>{if(e.target===go)return;if(!opened)open();else if(ready&&!light)finish()});
  go.onclick=finish;
  if(light){open();return ov}
  /* drop, land, two shakes with a rising pitch, then the lid bursts */
  rwAt(()=>{sfx.bonk();buzz(25);const[x,y]=centerOf(box);ring(x,y+50,'#fff',220,480)},430);
  [0,1].forEach(k=>rwAt(()=>{box.classList.remove('sh0','sh1');void box.offsetWidth;box.classList.add('sh'+(k%2));sfx.pop(.8+k*.5);buzz(12+k*8)},700+k*300));
  rwAt(open,700+2*300+100);   // about 1.4 s to the burst (a tap opens it at once)
  return ov;
}

/* ====================== player level-up ====================== */
function showLevelUp(xr,done){
  const ups=xr.ups,u=ups[ups.length-1],from=xr.from.lv,to=u.lv,light=rwLight();
  const rank0=rankOf(from),rank1=rankOf(to),nextRank=(()=>{for(let l=to+1;l<to+40;l++)if(rankOf(l)!==rank1)return[l,rankOf(l)];return null})(),coins=ups.reduce((a,b)=>a+b.coins,0),skips=ups.filter(x=>x.skip).length;
  const ov=rwOverlay('rwlvl',`<div class="rwc-head"><small>PLAYER LEVEL UP</small></div>
    <div class="rwl-badge"><div class="rwl-flip"><span class="rwl-f">${from}</span><span class="rwl-b">${to}</span></div></div>
    <div class="rwl-t">LEVEL ${to}</div>
    ${rank1!==rank0?`<div class="rwl-rank"><span><small>NEW RANK</small>${rank1}</span></div>`:`<div class="rwl-sub"><span class="rwl-pill">${rank1}</span>${nextRank?`<small>${nextRank[1]} at Lv ${nextRank[0]}</small>`:''}</div>`}
    <div class="rwc-loot"></div><button class="btn big rwc-go">Awesome!<span class="shine"></span></button>`);
  const row=$('.rwc-loot',ov),go=$('.rwc-go',ov);let ready=false;
  const fin=()=>{if(!ready)return;ready=false;sfx.click();rwCollect(row);rwCloseOverlay(ov,done)};
  go.onclick=fin;ov.addEventListener('pointerdown',e=>{if(e.target!==go&&ready&&!light)fin()});
  if(light){ov.classList.add('flipped','slam','rank');rwDealCards(row,rwLootCards({c:coins,s:skips}),0);sfx.levelup();ready=true;ov.classList.add('ready');return}
  sfx.whoosh();
  rwAt(()=>{ov.classList.add('flipped');sfx.levelup();buzz([20,30,40]);const[x,y]=centerOf($('.rwl-badge',ov));ring(x,y,'#e2c6ff',260,700);fountain(x,y,50);burst(x,y,'#b26bff',30,1.4)},650);
  rwAt(()=>{ov.classList.add('slam');buzz(30);const t=$('.rwl-t',ov);const[x,y]=centerOf(t);burst(x,y,'#fff',14,1)},1050);
  rwAt(()=>{ov.classList.add('rank');if(rank1!==rank0){sfx.unlock();const r=$('.rwl-rank',ov);if(r){const[x,y]=centerOf(r);burst(x,y,'#ffd166',22,1.1)}}},1400);
  const end=rwDealCards(row,rwLootCards({c:coins,s:skips}),1700);
  rwAt(()=>{ready=true;ov.classList.add('ready')},end+120);
}

/* ====================== the main win card ====================== */
const RW_PART={bonus:['crown','#ffd166'],finale:['flame','#ff7a3d'],world:['globe','#4dd6a0'],streak:['flame','#ff9a1a'],day:['cal','#7cc4ff']};
function winCard(d){
  const{me,n,daily,stars,prev,coins,base,parts,chest,m0,ts0,xr,xpGain,world,dstreak,near,troph,streak0,replay3,wallet0}=d;
  const light=rwLight(),ts1=totalStars(),m1=S.milestone,ups=xr.ups,lvFrom=xr.from,needFrom=xpNeed(lvFrom.lv);
  const pt0=m0?msThreshold(m0-1):0,t0=msThreshold(m0),pt1=m1?msThreshold(m1-1):0,t1=msThreshold(m1);
  const fill0=clamp((ts0-pt0)/(t0-pt0),0,1),fillTo=m1>m0?1:clamp((ts1-pt0)/(t0-pt0),0,1),fill1=clamp((ts1-pt1)/(t1-pt1),0,1);
  /* the 3-star streak meter: lit pips for the run (5 = the bonus cap), or the moment a run breaks */
  const lost=!daily&&!replay3&&stars<3&&streak0>=2,showStreak=!daily&&!replay3&&(stars===3||lost),sk=lost?streak0:S.streak;
  const pips=[0,1,2,3,4].map(i=>`<i class="wpip ${i<Math.min(5,sk)-(lost?0:1)?'on':''} ${!lost&&i===Math.min(5,sk)-1?'nx':''}">${RWI.flame}</i>`).join('');
  const title=daily?'Daily Complete':me.name||levelName(n);
  const sub=daily?`🔥 ${dstreak}-DAY STREAK`:me.bonus?`BONUS LEVEL ${n} · CLEARED`:me.chal?`WORLD FINALE · LEVEL ${n}`:`LEVEL ${n} COMPLETE`;
  const nt=typeFor(n+1),ni=INFO[nt];
  openModal(`<svg class="sdefs" width="0" height="0" aria-hidden="true"><defs><linearGradient id="hudSG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--acc) 30%,#fff)"/><stop offset=".5" style="stop-color:var(--acc)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--acc) 65%,#e05a00)"/></linearGradient></defs></svg><div class="rays"></div><div class="rays r2"></div><div class="wglow"></div>
    <div class="ribbon ${daily||me.bonus?'gold':''}"><span>${title}</span></div>
    <div class="wsub">${sub}</div>
    <div class="bigstars">${[0,1,2].map(i=>`<div class="sock ${i<stars?'on':''}" style="--d:${i*.26+.06}s">${STAR}</div>`).join('')}</div>
    <div class="verdict" style="--d:${Math.max(1,stars)*.26+.12}s">${stars===3?'PERFECT!':stars===2?'GREAT JOB!':'CLEARED!'}</div>
    ${world?`<div class="wdone"><span class="wd-g">🌍</span><span class="wd-x"><small>WORLD COMPLETE</small><b>${world.name}</b></span><span class="wd-r">${world.coins?`<span class="rc"><i class="coin"></i>+${world.coins}</span>`:''}<span class="rc">💡+${world.hints}</span></span></div>`:''}
    <div class="whero ${coins?'':'none'}">
      ${coins?`<div class="wh-main"><i class="coin wh-coin"></i><b class="wh-n">+<span id="cntUp">0</span></b></div>
      <div class="wmults">${parts.map(p=>`<span class="wmult" style="--mc:${RW_PART[p.k][1]}"><i>${RWI[RW_PART[p.k][0]]}</i>${p.t}<em>+${p.add}</em></span>`).join('')}</div>`
      :`<div class="wh-none"><i class="coin"></i><span>Coins already collected</span></div>`}
      <div class="wbal"><small>BALANCE</small><i class="coin"></i><b class="wbal-n">${wallet0}</b></div>
    </div>
    ${showStreak?`<div class="wstreak ${lost?'lost':''}"><span class="wsk-l"><small>${lost?'STREAK LOST':'3-STAR STREAK'}</small><b>${lost?`Your ×${streak0} run ended`:Math.min(ECON.clear.streakCap,(sk+1)*ECON.clear.streakStep)>Math.min(ECON.clear.streakCap,sk*ECON.clear.streakStep)?`Next ★★★: +${Math.min(ECON.clear.streakCap,(sk+1)*ECON.clear.streakStep)} coins`:'Max bonus! Keep it going'}</b></span><span class="wsk-p">${pips}</span><b class="wsk-x">×${sk}</b></div>`:''}
    <div class="wrows">
      <div class="wrow xpline"><span class="lvb" id="xpLv">Lv ${lvFrom.lv}</span><div class="xpw"><small id="xpTxt">${lvFrom.xp} / ${needFrom} XP</small><div class="bar"><div id="xpFill" style="width:${lvFrom.xp/needFrom*100}%"></div></div></div><b class="wxpg">+${xpGain} XP</b></div>
      <div class="wrow chrow ${m1>m0?'pop':''}"><span class="wchest">${chestSvg()}</span><div class="xpw"><small class="chtx">${Math.max(0,t0-ts0)} star${t0-ts0===1?'':'s'} to next chest</small><div class="bar"><div class="chfill" style="width:${Math.max(3,fill0*100)}%"></div></div></div><b class="chn">${Math.min(ts0,t0)}/${t0} ⭐</b></div>
    </div>
    ${troph.length?`<div class="wtroph"><small>${troph.length>1?'NEW TROPHIES':'NEW TROPHY'}</small><div class="wtr-row">${troph.slice(0,3).map(a=>`<span class="wtr"><i>${a.ic}</i><b>${a.name}</b><em><i class="coin"></i>${a.r}</em></span>`).join('')}</div></div>`:''}
    ${stars>prev&&prev>0?`<div class="extra newbest">🏅 New best!</div>`:prev===3&&!daily?`<div class="extra newbest">Already perfect!</div>`:prev>0&&!daily&&stars<=prev?`<div class="extra">Your best stays ${'★'.repeat(prev)}${'☆'.repeat(3-prev)}</div>`:''}
    ${stars===3?'':near>0?`<p class="nearmiss">So close! Just ${near} move${near>1?'s':''} from ${stars===2?'★★★':'★★'}. Replay?</p>`:'<p class="nearmiss">Replay to chase 3 stars!</p>'}`,
    daily?[{label:RWI.home,cls:'sec rnd rhome',fn:b=>playExit('home',b)},{label:`<span class="nxm">▶</span><span class="nxt"><small><span class="nx-k">KEEP PLAYING · </span>LEVEL ${S.unlocked}</small><b>${levelName(S.unlocked)}</b></span>`,cls:'big next',fn:b=>playLevel(S.unlocked,{},b)}]
    :[{label:RWI.map,cls:'sec rnd rmap',fn:b=>playExit('map',b)},{label:RWI.replay,cls:'sec rnd rrep',fn:b=>playLevel(n,{},b)},
      {label:`<span class="nxm" style="--tc:${ni.col}">${modeIcon(nt)}</span><span class="nxt"><small><span class="nx-k">NEXT · </span>LEVEL ${n+1}</small><b>${levelName(n+1)}</b></span>`,cls:'big next',fn:b=>playLevel(n+1,{},b)}],
    {cls:'win rwin',back:()=>playExit(daily?'home':'map')});
  const card=$('#modal .card');if(!card)return;
  const q=s=>$(s,card),qa=s=>$$(s,card);
  [['.rmap','Levels'],['.rrep','Replay'],['.rhome','Home']].forEach(([s,l])=>{const b=q(s);if(b){b.setAttribute('aria-label',l);b.title=l}});
  rwWatch();const qn=rwQuestRow(card);
  let ended=false,sub_=base;const cnt=q('#cntUp'),wal=q('.wbal-n'),bal=rwBal(wal,wallet0),trSum=troph.slice(0,3).reduce((a,b)=>a+(b.r||0),0);
  let trDone=0;
  const starHit=i=>{sfx.star(i);buzz(20);const s=qa('.bigstars .sock')[i];if(!s)return;s.classList.add('hit');if(light)return;const[x,y]=centerOf(s);burst(x,y,'#ffd166',22+i*8,1.05+i*.15);ring(x,y,'#ffd166',150+i*30);ring(x,y,'#fff',90,420);
    if(card.animate)card.animate([{transform:'none'},{transform:`translateY(${5+i*2}px) scale(.985)`},{transform:'none'}],{duration:220,easing:'ease-out'})};
  const chipIn=(k,quiet)=>{const c=qa('.wmult')[k];if(!c||c.classList.contains('on'))return;c.classList.add('on');if(quiet)return;
    sfx.star(Math.min(2,k));buzz(15);const[x,y]=centerOf(c);burst(x,y,parts[k]?RW_PART[parts[k].k][1]:'#ffd166',12,.8);rwPop(q('.whero .wh-main'),1.12,300)};
  const pipIn=quiet=>{const p=q('.wpip.nx');if(!p||p.classList.contains('on'))return;p.classList.add('on');if(quiet)return;
    sfx.pop(1.4);const[x,y]=centerOf(p);burst(x,y,'#ff9a1a',14,.8);ring(x,y,'#ffd166',70,420);rwPop(q('.wsk-x'),1.35)};
  const breakStreak=quiet=>{const w=q('.wstreak.lost');if(!w||w.classList.contains('broke'))return;w.classList.add('broke');if(quiet)return;sfx.bad();setTimeout(()=>sfx.bonk(),120);buzz([40,30,40]);
    if(w.animate&&!REDUCED)w.animate([{transform:'none'},{transform:'translateX(-7px) rotate(-1deg)'},{transform:'translateX(6px) rotate(1deg)'},{transform:'translateX(-4px)'},{transform:'translateX(2px)'},{transform:'none'}],{duration:420,easing:'ease-out'});
    const[x,y]=centerOf(q('.wsk-p')||w);burst(x,y,'#8e7ba6',12,.8)};
  const xpFill=()=>{const f=q('#xpFill');if(!f)return;if(ups.length){f.style.width='100%';q('#xpTxt').textContent='LEVEL UP!';q('.xpline').classList.add('lvl')}else{f.style.width=S.xp/xpNeed(S.plv)*100+'%';q('#xpTxt').textContent=`${S.xp} / ${xpNeed(S.plv)} XP`}};
  const chestFill=()=>{const f=q('.chfill');if(f)f.style.width=Math.max(3,fillTo*100)+'%';q('.chn').textContent=m1>m0?`${t0}/${t0} ⭐`:`${ts1}/${t0} ⭐`;q('.chtx').textContent=m1>m0?'Star chest unlocked!':`${t0-ts1} star${t0-ts1===1?'':'s'} to next chest`};
  const toBottom=()=>{const b=q('.mbody');if(b&&b.scrollHeight>b.clientHeight+4)b.scrollTo({top:b.scrollHeight,behavior:light?'auto':'smooth'})};
  const trophIn=(k,quiet)=>{const t=qa('.wtr')[k];if(!t||t.classList.contains('on'))return;if(k===0)toBottom();t.classList.add('on');q('.wtroph').classList.add('on');if(!quiet&&troph[k]){trDone+=troph[k].r||0;bal.add(troph[k].r||0,300)}if(quiet)return;sfx.unlock();const[x,y]=centerOf(t);ring(x,y,'#ffd166',120,520);burst(x,y,'#ffd166',14,.9)};
  const qstIn=quiet=>{const r=q('.wqst');if(!r||r.classList.contains('on'))return;r.classList.add('on');toBottom();if(!quiet)sfx.good()};
  const flyWallet=()=>{
    const from=q('.wh-coin'),to=q('.wbal .coin');if(!from||!to||!coins)return;
    const[x0,y0]=centerOf(from),[x1,y1]=centerOf(to),N=Math.min(8,3+coins/6|0);let landed=0;
    for(let i=0;i<N;i++){const c=el('i','coin flycoin');c.style.left=x0-12+'px';c.style.top=y0-12+'px';document.body.appendChild(c);
      const dx=(Math.random()-.5)*90,a=c.animate([{transform:'translate(0,0) scale(.6)'},{transform:`translate(${(x1-x0)/2+dx}px,${(y1-y0)/2-50-Math.random()*30}px) scale(1.15)`,offset:.45},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.7)`}],{duration:560,delay:i*55,easing:'cubic-bezier(.45,0,.6,1)',fill:'both'});
      a.onfinish=()=>{c.remove();landed++;if(landed===1||landed===N)sfx.coin();rwPop(to,1.35,220);if(landed===N&&!ended)rwPop(q('.wbal'),1.12,300)}}
    bal.add(coins,560+N*55);
  };
  /* the end state, reached by the timeline or by a tap that skips it */
  const end=()=>{
    if(ended)return;ended=true;rwClear();card.classList.add('settled');
    qa('.bigstars .sock.on').forEach(s=>s.classList.add('hit'));
    if(cnt)cnt.textContent=coins;qa('.wmult').forEach((_,k)=>chipIn(k,true));if(q('.whero'))q('.whero').classList.add('done');
    pipIn(true);breakStreak(true);xpFill();chestFill();qa('.wtr').forEach((_,k)=>trophIn(k,true));qstIn(true);
    bal.set(wallet0+coins+trSum);
    post();
  };
  /* after the timeline: the star chest opens, then the level-up, then the buttons */
  const post=()=>{
    const steps=[];
    if(chest)steps.push(nx=>{
      const w=q('.wchest');if(w&&!light){w.classList.add('shake');const[x,y]=centerOf(w);burst(x,y,'#ffd166',16,.9)}
      setTimeout(()=>{if(cur!==me)return;openChest({kind:'star',sub:'STAR MILESTONE',title:'STAR CHEST',loot:{c:chest},done:()=>{
        if(cur!==me)return;const f=q('.chfill');if(f){f.style.transition='none';f.style.width='3%';void f.offsetWidth;f.style.transition='';f.style.width=Math.max(3,fill1*100)+'%'}
        q('.chn').textContent=`${ts1}/${t1} ⭐`;q('.chtx').textContent=`${t1-ts1} star${t1-ts1===1?'':'s'} to next chest`;bal.add(chest,500);if(window.rwCoinHold!=null){window.rwCoinHold+=chest}nx()}})},light?0:520)});
    if(ups.length)steps.push(nx=>setTimeout(()=>{if(cur!==me)return;showLevelUp(xr,()=>{if(cur!==me)return;const f=q('#xpFill');
      if(f){f.style.transition='none';f.style.width='0';void f.offsetWidth;f.style.transition='';f.style.width=S.xp/xpNeed(S.plv)*100+'%'}q('#xpLv').textContent='Lv '+S.plv;q('#xpTxt').textContent=`${S.xp} / ${xpNeed(S.plv)} XP`;rwPop(q('#xpLv'),1.4);
      const lc=ups.reduce((a,b)=>a+(b.coins||0),0);bal.add(lc,500);if(window.rwCoinHold!=null)window.rwCoinHold+=lc;nx()})},light?0:300));
    const run=()=>{if(cur!==me)return;const s=steps.shift();if(s)s(run);else ready()};run();
  };
  const ready=()=>{if(cur!==me)return;card.classList.add('ready');bal.set(S.coins,400);rwCoinFree();rwDrop({lv:ups.length>0,tr:troph.map(a=>a.name),qs:qn});unhold()};
  card.addEventListener('pointerdown',e=>{if(!ended&&!e.target.closest('.btn'))end()});
  const unhold=rwHoldButtons(card,()=>end());
  if(light){for(let i=0;i<stars;i++)starHit(i);end();return}
  /* the timeline */
  for(let i=0;i<stars;i++)rwAt(()=>starHit(i),i*260+390);
  let t=390+Math.max(0,stars-1)*260+260;
  rwAt(()=>{card.classList.add('st-hero');sfx.swish()},t-160);
  if(lost)rwAt(()=>breakStreak(),t+60);
  if(coins){rwAt(()=>rwCount(cnt,0,base,380),t);t+=420;
    parts.forEach((p,k)=>{rwAt(()=>{const from=sub_;sub_+=p.add;chipIn(k);rwCount(cnt,from,sub_,220,false);if(p.k==='streak')pipIn()},t);t+=300});
    rwAt(()=>q('.whero').classList.add('done'),t);}
  if(showStreak&&!lost&&!parts.some(p=>p.k==='streak'))rwAt(()=>pipIn(),t-200);
  rwAt(()=>card.classList.add('st-rows'),t-120);
  rwAt(()=>{flyWallet();xpFill()},t+40);t+=360;
  rwAt(chestFill,t);t+=240;
  troph.slice(0,3).forEach((_,k)=>{rwAt(()=>trophIn(k),t);t+=260});
  if(qn.length){rwAt(()=>qstIn(),t);t+=260}
  rwAt(end,t+60);
}

/* ====================== the fail card ====================== */
function failCard(me,title,msg,o={}){
  const n=me.level,free=S.hints>0,p=o&&o.p!=null?clamp(o.p,0,1):me.puz&&me.puz.progress?clamp(+me.puz.progress()||0,0,1):null;
  const retry=b=>playLevel(n,{daily:me.daily},b);
  openModal(`<div class="ribbon fribbon"><span>${title}</span></div>
    <div class="wsub">${me.daily?'DAILY CHALLENGE':`${me.name||levelName(n)} · LEVEL ${n}`}</div>
    <div class="fmedal">${RWI.broken}</div>
    <p class="fmsg">${msg}</p>
    ${p!=null&&p>0?`<div class="fclose"><div class="fc-t"><small>SO CLOSE!</small><b>${Math.round(p*100)}% done</b></div><div class="bar"><div style="width:${p*100}%"></div></div></div>`:''}
    <button class="foffer"><span class="fo-ic">${RWI.bulb}</span><span class="fo-t"><b>Try again with a hint</b><small>It shows the best first move</small></span><span class="fo-c">${free?`<i>💡</i>${S.hints} free`:`<i class="coin"></i>${HINT_COST}`}</span></button>`,
    [me.daily?{label:RWI.home,cls:'sec rnd rhome',fn:b=>playExit('home',b)}:{label:RWI.map,cls:'sec rnd rmap',fn:b=>playExit('map',b)},
     {label:`<span class="fr-ic">${RWI.replay}</span>Try again`,cls:'big fretry',fn:retry}],{cls:'fail rfail',back:()=>playExit(me.daily?'home':'map')});
  const card=$('#modal .card');if(!card)return;
  const rb=$('.rmap,.rhome',card);if(rb){rb.setAttribute('aria-label',me.daily?'Home':'Levels');rb.title=rb.getAttribute('aria-label')}
  $('.foffer',card).onclick=e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;sfx.click();
    if(!free&&S.coins<HINT_COST){toast('Not enough coins for a hint');sfx.bad();b.disabled=false;return}
    playLevel(n,{daily:me.daily},b);
    /* the hint waits until the new level is really in play: no popup, intro or twist card up, and no move made yet */
    let tries=0,nc=null;const go=()=>{if(!nc)nc=cur;if(cur!==nc||!cur||cur.over||cur.level!==n||++tries>60)return;
      const busy=$('#modal.on')||$('.lvintro')||$('.rwfx')||cur.locked||$('#play .twistcard,#play .twcard,#play [class*="twist"].on');
      if(busy||!$('#play.active')){setTimeout(go,250);return}
      if((cur.history&&cur.history.length>1)||(cur.last&&cur.last.m>0))return;useHint()};
    setTimeout(()=>{nc=cur;go()},700)};
  if(!rwLight()){const m=$('.fmedal',card);setTimeout(()=>{if(!m.isConnected)return;m.classList.add('crack');sfx.bonk();const[x,y]=centerOf(m);burst(x,y,'#ff5d73',16,.9)},650)}
  else $('.fmedal',card).classList.add('crack');
}

/* ====================== the 3-star streak chip in the play HUD ====================== */
function rwHudStreak(){
  const hud=$('#play .hud');if(!hud)return;let c=$('.rwstreak',hud);
  const on=cur&&!cur.daily&&!cur.jig&&!cur.cw&&S.streak>=2;
  if(!on){if(c)c.remove();return}
  if(!c){c=el('div','rwstreak');hud.appendChild(c)}
  c.className='rwstreak'+(S.streak>=5?' hot':'');c.innerHTML=`${RWI.flame}<b>×${S.streak}</b>`;c.title=`3-star streak ×${S.streak}: keep ★★★ for bonus coins`;
}

/* ====================== the Jigsaw and Word Search win cards ======================
   Their hubs build the card (the picture or the solved grid flies in first); this upgrades it to the same timeline:
   the hero coin count with the card's balance pill, the round buttons and a NEXT that names the next puzzle, buttons
   held until the count is done, the album page / theme bonus as a chest reveal, and the level-up overlay. */
RWI.grid='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="3" y="3" width="8.2" height="8.2" rx="2.2"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="2.2"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="2.2"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="2.2"/></g></svg>';
RWI.book='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6.2C9 4.6 6 4.1 2.8 4.5a.9.9 0 0 0-.8.9v12.9c0 .5.5.9 1 .8 3-.4 5.8 0 8 1.5zM13 6.2c2-1.6 5-2.1 8.2-1.7a.9.9 0 0 1 .8.9v12.9c0 .5-.5.9-1 .8-3-.4-5.8 0-8 1.5z" fill="currentColor"/></svg>';
function rwSideWin(o){
  const{me,coins,bonus,xr,wallet0,stars,next,back,chest}=o,card=$('#modal .card'),light=rwLight();if(!card||cur!==me)return;
  const q=s=>$(s,card),base=coins-(bonus||0);
  card.classList.add('rwin','rside');rwWatch();
  const w=q('.wrow.wrw'),xp=q('.wxp b');
  if(w){const h=el('div','whero '+(coins?'':'none'),`${base?`<div class="wh-main"><i class="coin wh-coin"></i><b class="wh-n">+<span class="rwcnt">0</span></b></div>`:`<div class="wh-none"><i class="coin"></i><span>Coins already collected</span></div>`}
      <div class="wmults">${xp?`<span class="wmult" style="--mc:#9fe8ff"><i>⭐</i>${xp.textContent}</span>`:''}</div><div class="wbal"><small>BALANCE</small><i class="coin"></i><b class="wbal-n">${wallet0}</b></div>`);
    w.parentNode.parentNode.insertBefore(h,w.parentNode);w.remove()}
  /* trophies this clear unlocked are waiting in the banner queue: they show in the card instead */
  const tq=rwNew('TROPHY UNLOCKED').slice(0,3).map(b=>({ic:b[0],name:b[2],r:+((/\+(\d+) coins/.exec(b[3]||'')||[])[1]||0)}));
  if(tq.length){const rows=q('.wrows'),tr=el('div','wtroph',`<small>${tq.length>1?'NEW TROPHIES':'NEW TROPHY'}</small><div class="wtr-row">${tq.map(a=>`<span class="wtr"><i>${a.ic}</i><b>${a.name}</b><em><i class="coin"></i>${a.r}</em></span>`).join('')}</div>`);
    if(rows)rows.after(tr)}
  const qn=rwQuestRow(card);
  const trIn=quiet=>{const qr=q('.wqst');if(qr)qr.classList.add('on');const t=q('.wtroph');if(!t||t.classList.contains('on'))return;t.classList.add('on');$$('.wtr',t).forEach(x=>x.classList.add('on'));if(quiet)return;sfx.unlock();const[x,y]=centerOf(t);ring(x,y,'#ffd166',140,520);
    const b=q('.mbody');if(b&&b.scrollHeight>b.clientHeight+4)b.scrollTo({top:b.scrollHeight,behavior:'smooth'})};
  /* footer: round back + replay, NEXT names the next puzzle */
  const bs=$$('.mbtns .btn',card);
  if(bs.length===3){[[bs[0],back.ic,back.label,'rmap'],[bs[1],RWI.replay,'Replay','rrep']].forEach(([b,ic,l,c])=>{b.className='btn sec rnd '+c;b.innerHTML=ic;b.setAttribute('aria-label',l);b.title=l});
    bs[2].innerHTML=`<span class="nxm" style="--tc:${next.col||'#ffb03a'}">${next.ic}</span><span class="nxt"><small>${next.small.replace(/^NEXT · /,'<span class="nx-k">NEXT · </span>')}</small><b>${next.name}</b></span><span class="shine"></span>`}
  const cnt=q('.rwcnt'),wal=q('.wbal-n'),bal=rwBal(wal,wallet0);let ended=false;
  const toBottom=()=>{const b=q('.mbody');if(b&&b.scrollHeight>b.clientHeight+4)b.scrollTo({top:b.scrollHeight,behavior:light?'auto':'smooth'})};
  const ready=()=>{if(cur!==me)return;card.classList.add('ready');bal.set(S.coins,400);rwCoinFree();rwDrop({lv:xr.ups.length>0,tr:tq.map(a=>a.name),qs:qn});unhold();
    if(tq.length||qn.length)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(card.isConnected)toBottom()}));setTimeout(()=>{if(card.isConnected)toBottom()},500)};
  const unhold=rwHoldButtons(card,()=>end());
  const post=()=>{const steps=[];
    if(chest)steps.push(nx=>setTimeout(()=>{if(cur===me)openChest({kind:'page',sub:chest.sub,title:chest.title,loot:chest.loot,done:()=>{bal.add(chest.loot.c||0,500);if(window.rwCoinHold!=null)window.rwCoinHold+=chest.loot.c||0;nx()}})},light?0:400));
    if(xr.ups.length)steps.push(nx=>setTimeout(()=>{if(cur===me)showLevelUp(xr,()=>{const lc=xr.ups.reduce((a,b)=>a+(b.coins||0),0);bal.add(lc,500);if(window.rwCoinHold!=null)window.rwCoinHold+=lc;nx()})},light?0:300));
    const run=()=>{if(cur!==me)return;const s=steps.shift();if(s)s(run);else ready()};run()};
  const end=()=>{if(ended)return;ended=true;rwClear();card.classList.add('settled','st-hero','st-rows');if(cnt)cnt.textContent=base;$$('.wmult',card).forEach(c=>c.classList.add('on'));
    const h=q('.whero');if(h)h.classList.add('done');bal.set(wallet0+base);trIn(true);post()};
  card.addEventListener('pointerdown',e=>{if(!ended&&!e.target.closest('.btn'))end()});
  if(light){end();return}
  let t=1350+Math.max(0,stars-2)*200;   // the count starts as the last stars land
  rwAt(()=>card.classList.add('st-hero','st-rows'),t-250);
  if(base){rwAt(()=>rwCount(cnt,0,base,450),t);t+=520}
  rwAt(()=>{const c=q('.wmult');if(c){c.classList.add('on');sfx.star(1)}},t);t+=200;
  rwAt(()=>{const from=q('.wh-coin'),to=q('.wbal .coin');if(base&&from&&to){const[x0,y0]=centerOf(from),[x1,y1]=centerOf(to);for(let i=0;i<5;i++){const c=el('i','coin flycoin');c.style.left=x0-12+'px';c.style.top=y0-12+'px';document.body.appendChild(c);
    c.animate([{transform:'translate(0,0) scale(.6)'},{transform:`translate(${(x1-x0)/2}px,${(y1-y0)/2-50}px) scale(1.15)`,offset:.45},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.7)`}],{duration:520,delay:i*60,easing:'cubic-bezier(.45,0,.6,1)',fill:'both'}).onfinish=()=>{c.remove();if(i===4){sfx.coin();rwPop(to,1.35)}}}
    bal.add(base,800)}},t);
  if(tq.length||qn.length){rwAt(()=>trIn(),t+700);t+=400}
  rwAt(end,t+650);
}

/* ====================== home: the star chest preview ======================
   The starbar opens a look at the next star chest: what it holds, how far there is to go, and an ALMOST! tag when close. */
function showChestPreview(){
  const stars=totalStars(),m=S.milestone,pt=m?msThreshold(m-1):0,t=msThreshold(m),pct=clamp((stars-pt)/(t-pt),0,1),left=t-stars;
  openModal(`<div class="cprev">${RW_CHEST}</div><div class="kicker">Star chest</div><h2>${left} star${left===1?'':'s'} to go</h2>
    <div class="cp-bar"><div class="bar"><div style="width:${Math.max(4,pct*100)}%"></div></div><b>${stars} / ${t} ⭐</b></div>
    <div class="cp-in"><small>INSIDE</small><div class="cp-row"><div class="rwcard in rw-c"><div class="rwcard-in"><span class="rwc-ic"><i class="coin"></i></span><b>+${chestReward(m)}</b><small>COINS</small></div></div></div></div>
    <p class="cp-tip">Every star you earn fills it. A ★★★ clear moves it fastest, and replays count for new stars.</p>`,
    [{label:'Close',cls:'sec',fn:closeModal},{label:`Play level ${S.unlocked} ▶`,cls:'big',fn:b=>{closeModal();playLevel(S.unlocked,{},b)}}],{cls:'cpreview',dismiss:closeModal});
  if(!rwLight()){const c=$('#modal .cprev');if(c)setTimeout(()=>{if(c.isConnected){c.classList.add('wig');sfx.pop(1.1)}},500)}
}
function rwHomeChest(){
  const sb=$('#home .starbar'),ci=$('#chestIco');if(!sb||!ci)return;
  if(!sb._rw){sb._rw=1;sb.setAttribute('role','button');sb.tabIndex=0;sb.setAttribute('aria-label','Star chest: see what is inside');sb.classList.add('rwtap');
    sb.addEventListener('click',()=>{sfx.click();showChestPreview()});sb.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sfx.click();showChestPreview()}})}
  const stars=totalStars(),m=S.milestone,pt=m?msThreshold(m-1):0,t=msThreshold(m),near=t-stars<=6||(stars-pt)/(t-pt)>=.85;
  let tag=$('.rw-almost',ci);if(near&&!tag){tag=el('span','rw-almost','ALMOST!');ci.appendChild(tag)}else if(!near&&tag)tag.remove();
}
(()=>{const f=window.renderHome;if(typeof f!=='function')return;window.renderHome=function(){const r=f.apply(this,arguments);try{rwHomeChest()}catch(_){}return r};try{rwHomeChest()}catch(_){}})();
