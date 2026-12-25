'use strict';
/* ====================== JUICE: game feel ======================
   Press feedback, screen and level-to-level transitions, per-level board entrances, the combo meter, HUD reactions,
   a shared board impact, home idle cues and two latency fixes. Everything animates transform / opacity (WAAPI or a
   class), skips itself for reduced motion, and the heavier extras step down on the low tier (js/perf.js).
   This file loads last: it wraps a few harness functions (playLevel, startLevel, show, renderMap) and api.* methods
   instead of editing them, so each hook is one place. */
const JU=(()=>{
  const cheap=()=>REDUCED||Q.tier==='low';
  const A=(e,k,o)=>{if(!e||!e.animate||REDUCED)return null;try{return e.animate(k,o)}catch(_){return null}};
  const play=$('#play'),hud=$('.hud');

  /* ---------- 1. instant press feedback with a spring release ----------
     pointerdown squashes at once (before the click handler swaps the screen or closes the popup), pointerup springs
     back. It uses the independent `scale` property, so it composes with every existing :active transform. */
  const PRESS='.btn,.playbtn,.bn,.tool,.node,button.chip,.chip[onclick],.coinbtn,.mtile,.iconbtn,.wtab,.stab,.nextcard,.profile,.jgarr,.jslot,.cwtc,.trt,.iedit';
  let pressed=null;
  function release(spring){
    const b=pressed;pressed=null;if(!b)return;b.classList.remove('jprs');
    if(spring&&b.isConnected&&!REDUCED){const big=b.classList.contains('playbtn');
      A(b,[{scale:big?.95:.92},{scale:big?1.04:1.07,offset:.42},{scale:.985,offset:.72},{scale:1}],{duration:big?380:320,easing:'ease-out'})}
  }
  document.addEventListener('pointerdown',e=>{
    if(e.button>0||!e.target.closest)return;const b=e.target.closest(PRESS);
    if(!b||b.disabled||b.closest('#board'))return;release(false);pressed=b;b.classList.add('jprs');
  },{passive:true,capture:true});
  document.addEventListener('pointerup',()=>release(true),{passive:true,capture:true});
  document.addEventListener('pointercancel',()=>release(false),{passive:true,capture:true});

  /* ---------- 2. screen transitions: content rises in with a stagger; the nav pill slides between tabs ---------- */
  /* listed in landing order: on home the PLAY card lands first, then the chest bar, then the rest */
  const RISE={home:['#home .hero','#home .starbar','#home .logo','#home .tiles4>*','#home .hometop','#home .island','#home .homemain>*'],
    map:['#map>.topbar,#map>.wtabs,#map>.mappanel'],shop:['#shop>*'],jig:['#jig>*,#jig .jghub>*'],cw:['#cw>*']};
  function rise(id){
    if(cheap()||!RISE[id])return;
    const els=[...new Set(RISE[id].flatMap(q=>$$(q)))].filter(e=>e.firstChild&&!e.matches('.tiles4')).slice(0,11);   // (.tiles4 is display:contents on desktop: its tiles rise one by one)
    /* no layout reads: this runs in the frame that builds the screen */
    els.forEach((e,i)=>A(e,[{translate:'0 22px',opacity:0},{translate:'0 -3px',opacity:1,offset:.7},{translate:'0 0',opacity:1}],
      {duration:440,delay:40+i*48,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'}));
  }
  const nav=$('#nav'),ind=el('i','jind');
  let indK='';
  function navInit(){
    const on=$('#nav .bn.on');if(!on||nav.classList.contains('jnav'))return;
    /* the pill copies the active tab's own look (whatever the nav is styled as), then the tabs drop theirs */
    const cs=getComputedStyle(on);ind.style.backgroundImage=cs.backgroundImage;ind.style.backgroundColor=cs.backgroundColor;
    ind.style.boxShadow=cs.boxShadow;ind.style.borderRadius=cs.borderRadius;
    nav.prepend(ind);nav.classList.add('jnav');indK='';navPlace(false);
  }
  /* the tabs' boxes are measured once (and after a resize), never while a screen is being built */
  let tabs=null;
  function navMeasure(){tabs={};$$('#nav .bn').forEach(b=>{if(b.offsetWidth)tabs[b.dataset.nav]=[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]});if(!Object.keys(tabs).length)tabs=null}
  function navPlace(anim){
    if(!nav.classList.contains('jnav'))return;const b=$('#nav .bn.on');if(!b)return;
    if(!tabs)navMeasure();const t=tabs&&tabs[b.dataset.nav];if(!t)return;
    const k=t.join('|');if(k===indK)return;
    ind.classList.toggle('jnow',!anim||!indK);indK=k;
    ind.style.width=t[2]+'px';ind.style.height=t[3]+'px';ind.style.transform=`translate(${t[0]}px,${t[1]}px)`;
  }
  addEventListener('resize',()=>requestAnimationFrame(()=>{tabs=null;indK='';navPlace(false)}));
  function navPop(id){
    const i=$(`#nav .bn[data-nav="${id}"] i`);
    if(i&&!cheap())A(i,[{scale:.55,rotate:'-16deg'},{scale:1.32,rotate:'7deg',offset:.5},{scale:.94,rotate:'-2deg',offset:.78},{scale:1,rotate:'0deg'}],{duration:460,easing:'ease-out'});
  }
  const _show=show;
  show=function(id,o){
    if(id!=='play')cancelNext();
    const prev=$('.screen.active');_show(id,o);
    if(prev&&prev.id!==id&&id!=='play'){rise(id);if(prev.id!=='play')navPop(id)}
    navPlace(true);
  };

  /* ---------- 7. a shared board impact (modes may call api.impact(power)) ---------- */
  let impA=null;
  function impact(power=1){
    if(REDUCED||!board.animate)return;
    power=clamp(+power||0,0,2);if(Q.tier==='low')power=Math.min(power,.5);if(!power)return;
    if(impA)try{impA.cancel()}catch(_){}
    const d=6*power,r=()=>(Math.random()*2-1),s=1+.02*power,k=[];
    for(let i=0;i<5;i++){const f=1-i/5;k.push({transform:`translate(${(r()*d*f).toFixed(1)}px,${(r()*d*f).toFixed(1)}px) scale(${(1+(s-1)*f).toFixed(4)})`})}
    k.push({transform:'none'});
    impA=board.animate(k,{duration:240,easing:'ease-out'});
    if(power>=1)buzz(10+power*15|0);
  }
  api.impact=impact;
  /* the old shake forced a layout to restart its class; this one is a WAAPI wobble */
  api.shake=()=>{if(REDUCED)return;if(impA)try{impA.cancel()}catch(_){}
    impA=A(board,[{transform:'none'},{transform:'translateX(-10px) rotate(-1deg)',offset:.2},{transform:'translateX(9px) rotate(1deg)',offset:.4},{transform:'translateX(-6px)',offset:.6},{transform:'translateX(4px)',offset:.8},{transform:'none'}],{duration:400})};

  /* ---------- 4. board entrance patterns, seeded from the level number ---------- */
  const PATS=['cascade','spiral','diagonal','sides','bloom'];
  const _stagger=api.stagger;
  function where(els){
    const p=els[0].parentElement,m=p&&/repeat\((\d+)/.exec(p.style.gridTemplateColumns||''),n=els.length;
    if(m){const c=+m[1],rows=Math.ceil(n/c);return els.map((e,i)=>({x:(i%c+.5)/c,y:((i/c|0)+.5)/rows,row:i/c|0,svg:0}))}
    /* Arrow Escape tiles carry --x/--y, Picture Pop tiles --c/--r (inline custom properties: still no layout read) */
    const cv=(e,a,b)=>{const v=e.style.getPropertyValue(a)||e.style.getPropertyValue(b);return v===''?NaN:+v};
    if(!isNaN(cv(els[0],'--x','--c'))){
      const X=els.map(e=>cv(e,'--x','--c')||0),Y=els.map(e=>cv(e,'--y','--r')||0),W=Math.max(...X)+1,H=Math.max(...Y)+1;
      return els.map((e,i)=>({x:(X[i]+.5)/W,y:(Y[i]+.5)/H,row:Y[i],svg:0}));
    }
    if(els[0] instanceof SVGElement){
      return els.map(e=>{const t=/translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(e.getAttribute('transform')||'');const X=t?+t[1]:50,Y=t?+t[2]:50;return{x:X/100,y:Y/100,row:Y/34|0,svg:1,X,Y}})}
    return els.map((e,i)=>({x:(i+.5)/n,y:.5,row:0,svg:0,line:1}));
  }
  api.stagger=function(els,step=18){
    if(!els||!els.length)return;
    if(REDUCED)return _stagger(els,step);
    const lvl=cur?cur.level+(cur.daily?7:0):1,pat=PATS[hashSeed(lvl,4241)%PATS.length],P=where(els);
    const D=clamp(step*els.length*.75,260,Q.tier==='low'?420:680);
    cur&&(cur.entrance=pat);
    /* the wave waits (paused, cells hidden) until the board can be seen: after the build frame has painted, after the
       level card has gone, after a how-to popup closes; startLevel / playLevel below release it */
    hold();
    els.forEach((e,i)=>{
      const p=P[i],dx=p.x-.5,dy=p.y-.5,dist=Math.hypot(dx,dy)/.7071;
      let t,ex=0,ey=0,es=.3,er=0;
      if(pat==='cascade'){t=p.line?p.x:p.y*.8+p.x*.2;ey=-54;es=.7}
      else if(pat==='spiral'){const a=Math.atan2(dy,dx),f=(a+Math.PI)/(2*Math.PI);t=p.line?p.x:clamp(dist*.65+f*.35,0,1);ex=-Math.sin(a)*34;ey=Math.cos(a)*34;er=-50;es=.25}
      else if(pat==='diagonal'){t=p.line?p.x:(p.x+p.y)/2;ex=-34;ey=-34;er=-22;es=.4}
      else if(pat==='sides'){const left=p.line||p.svg?dx<0:p.row%2===0;t=p.line?Math.abs(dx)*2:p.y*.6+(left?p.x:1-p.x)*.4;ex=(left?-1:1)*86;es=.75;er=left?8:-8}
      else{t=p.line?Math.abs(dx)*2:dist;ex=-dx*90;ey=-dy*90;es=0}
      const k=p.svg?.3:1,s=e.style;
      s.setProperty('--ex',(p.svg?p.X+ex*k:ex).toFixed(1)+'px');s.setProperty('--ey',(p.svg?p.Y+ey*k:ey).toFixed(1)+'px');
      s.setProperty('--es',es);s.setProperty('--er',er+'deg');s.animationDelay=Math.round(clamp(t,0,1)*D)+'ms';
      /* an attribute, not a class: some modes rewrite className on their first render */
      e.setAttribute('data-jin','');
      const end=ev=>{if(ev.target!==e||ev.animationName!=='jin')return;e.removeAttribute('data-jin');s.animationDelay='';e.removeEventListener('animationend',end);e.removeEventListener('animationcancel',end)};
      e.addEventListener('animationend',end);e.addEventListener('animationcancel',end);
    });
  };

  let holdS=0,holdT=0,holdModal=false;
  function hold(){
    board.classList.add('jhold');clearTimeout(holdS);
    const me=cur,safe=()=>{holdS=setTimeout(()=>{if(cur!==me)return;if($('#modal').classList.contains('on'))return safe();unhold()},2600)};safe();
  }
  function unhold(){clearTimeout(holdS);clearTimeout(holdT);holdModal=false;board.classList.remove('jhold')}
  /* the first touch on the board settles every cell at once (a fast replayer is never kept waiting) */
  const settle=()=>{
    if(!board.classList.contains('jhold')&&!board.querySelector('[data-jin]'))return;
    unhold();$$('#board [data-jin]').forEach(e=>{e.removeAttribute('data-jin');e.style.animationDelay=''});
  };
  board.addEventListener('pointerdown',settle,{capture:true,passive:true});
  window.JUICE_UNHOLD=settle;   // a tap that dismisses the level card (js/identity.js) settles the board too
  window.JUICE_COMBO=true;      // the combo badge owns combo feedback: ui.js api.good skips its old xk float
  const afterPaint=f=>requestAnimationFrame(()=>requestAnimationFrame(f));
  const _cm=closeModal;
  closeModal=function(){const r=_cm.apply(this,arguments);if(holdModal){holdModal=false;const me=cur;holdT=setTimeout(()=>{if(cur===me)unhold()},200)}return r};

  /* ---------- 5. the combo meter ---------- */
  const cb=el('div','jcombo','<div class="jcb-in"><b><small>×</small><i>2</i></b><em>NICE</em><span class="jcbar"><u></u></span></div>');
  play.appendChild(cb);
  let stampUntil=0,cbOn=false,cbTier=-1,cbHide=null,cbPos='',cbRaf=0,cbDesk=false,cbC=[innerWidth-50,140],tierP=[innerWidth/2,innerHeight*.3],lastF=null;
  const tierOf=k=>k>=8?3:k>=5?2:k>=2?1:0,TIERW=['','NICE','GREAT','AMAZING'],TIERC=['#fff','#ffd23f','#ff8a2a','#ff4fd8'];
  /* The badge's spot (and the tier word's) is measured once per level, after the board has landed, on resize and when
     the coach pill changes while the badge shows: always in a frame callback, never inside good() right after a
     mode's DOM writes (that forced a layout per combo step). Absolute inside #play, so it never takes a grid slot. */
  function cbPlace(){
    const p=play.getBoundingClientRect();if(!p.width)return;
    let h=hud.getBoundingClientRect();if(!h.width)h=$('#play .topbar').getBoundingClientRect();if(!h.width)return;
    const desk=getComputedStyle(play).display==='grid',wrap=board.firstElementChild,c=(wrap||board).getBoundingClientRect();
    const W=desk?100:80,H=desk?96:70;let left,top;
    if(desk){
      /* desktop: beside the board's top-right corner, where the player is looking; else centred above the board */
      const tb=$('#play .toolbar').getBoundingClientRect(),lim=tb.width&&tb.left>c.right?tb.left-14:p.right-14;
      const tbar=$('#play .topbar').getBoundingClientRect().bottom;
      left=c.right+16;top=c.top+4;
      if(left+W>lim){
        /* no room beside the board: in the empty right column, just above the tools */
        if(tb.width&&tb.left>c.right-40&&tb.top-H-18>tbar+8){left=tb.left+tb.width/2-W/2;top=tb.top-H-18}
        else{left=c.left+c.width/2-W/2;top=Math.max(c.top-H-10,tbar+4)}
      }
    }else{
      /* phone: docked on the HUD's right end (over the stars-goal chip while a combo runs), never on the board's goal strips */
      left=h.right-W+2;top=h.top+h.height/2-H*.4;
    }
    cbDesk=desk;cb.classList.toggle('desk',desk);cb.classList.toggle('dock',!desk);cb.style.left=Math.round(left-p.left)+'px';cb.style.top=Math.round(Math.max(p.top,top)-p.top)+'px';cb.style.right='auto';
    cbC=[left+W/2,top+H/2];tierP=[c.left+c.width/2,c.top+Math.min(c.height*.18,140)];cbPos='ok';
  }
  const cbSched=()=>{if(!cbRaf)cbRaf=requestAnimationFrame(()=>{cbRaf=0;cbPlace()})};
  addEventListener('resize',()=>{cbPos='';if(play.classList.contains('active'))cbSched()});
  const _coach=api.coach;
  api.coach=function(t){_coach.call(api,t);if(!cbDesk&&play.classList.contains('active'))cbSched()};   // (one rect read in the next frame)
  /* the tier word: a big gradient stamp with a dark outline, at a fixed spot over the board */
  function stamp(w,t){
    const fs=innerWidth<500?44:52,hw=w.length*fs*.34+12,x=clamp(tierP[0],hw,innerWidth-hw),y=clamp(tierP[1],80,innerHeight-80);
    const d=el('div','ftxt jtier t'+t,`<i>${w}</i><b>${w}</b>`);d.style.left=x+'px';d.style.top=y+'px';d.style.fontSize=fs+'px';
    document.body.appendChild(d);setTimeout(()=>d.remove(),1200);
    stampUntil=performance.now()+1150;const em=$('em',cb);em.textContent='';clearTimeout(stamp.t);stamp.t=setTimeout(()=>{if(cbOn&&cbTier>0)em.textContent=TIERW[cbTier]},1200);
  }
  function cbShow(k){
    const t=tierOf(k);if(!t)return cbOut(true);
    if(!cbPos)cbSched();
    if(cbHide){try{cbHide.cancel()}catch(_){}cbHide=null}
    cb.dataset.t=t;$('i',cb).textContent=k;$('em',cb).textContent=performance.now()<stampUntil?'':TIERW[t];   // one combo word on screen at a time
    const lo=[0,2,5,8][t],hi=[0,5,8,12][t];$('.jcbar u',cb).style.transform=`scaleX(${clamp((k-lo+1)/(hi-lo+1),.08,1).toFixed(3)})`;
    const up=t>cbTier;cbTier=t;
    if(!cbOn){cbOn=true;cb.classList.add('on');A(cb,[{scale:.3,rotate:'-20deg',opacity:0},{scale:1.18,rotate:'6deg',opacity:1,offset:.6},{scale:1,rotate:'0deg',opacity:1}],{duration:420,easing:'ease-out'})}
    else if(up){A(cb,[{scale:1},{scale:1.25,rotate:'6deg',offset:.4},{scale:.94,rotate:'-2deg',offset:.7},{scale:1,rotate:'0deg'}],{duration:520,easing:'ease-out'})}
    else A($('b',cb),[{scale:1.45},{scale:1}],{duration:260,easing:'cubic-bezier(.3,1.7,.5,1)'});
    if(up&&t>=2){
      stamp(TIERW[t]+'!',t);impact(t>=3?.6:.35);sfx.star(t-1);
      /* the particles wait a frame: this runs inside the mode's move, right after its DOM writes */
      if(!cheap()){const[x,y]=cbC,med=Q.tier==='med';requestAnimationFrame(()=>{burst(x,y,TIERC[t],(t>=3?20:12)*(med?.5:1)|0,t>=3?1.1:.8);if(!med)ring(x,y,'#fff',110,480)})}
    }
  }
  function cbOut(now){
    if(!cbOn)return;cbOn=false;cbTier=-1;
    if(now||REDUCED){cb.classList.remove('on');return}
    cbHide=A(cb,[{translate:'0 0',opacity:1},{translate:'0 14px',opacity:0}],{duration:280,easing:'ease-in',fill:'forwards'});
    const h=cbHide;if(h)h.onfinish=()=>{if(!cbOn){cb.classList.remove('on');try{h.cancel()}catch(_){}}};else cb.classList.remove('on');
  }
  const _good=api.good,_meh=api.meh;
  api.good=function(e,o){
    const before=document.body.lastElementChild,k0=cur&&!cur.over?cur.combo||0:0,tn=tierOf(k0+1),stamps=tn>=2&&tn>cbTier;
    _good.call(api,e,o);if(!cur||cur.over){cbOut(true);return}
    const k=cur.combo;cur.bestCombo=Math.max(cur.bestCombo||0,k);
    /* the floating combo text grows with the combo; white fill, dark outline, the tier colour as its glow.
       The move that fires a tier word skips it (the two used to land on each other); a new one replaces the last. */
    const f=document.body.lastElementChild;
    if(f&&f!==before&&f.classList.contains('ftxt')){
      if(stamps)f.remove();
      else{if(lastF&&lastF!==f&&lastF.isConnected)lastF.remove();lastF=f;
        const fs=20+Math.min(k,10)*1.6,hw=f.textContent.length*fs*.3+10;
        f.classList.add('jcf');f.style.setProperty('--tc',TIERC[tierOf(k)]);f.style.fontSize=fs+'px';f.style.left=clamp(parseFloat(f.style.left)||0,hw,innerWidth-hw)+'px'}
    }
    cbShow(k);
  };
  api.meh=function(){_meh.call(api);cbOut()};
  const _win=api.win,_fail=api.fail;
  api.win=function(st){cbOut();$$('#hudStars svg.jwarn').forEach(s=>s.classList.remove('jwarn'));return _win.call(api,st)};
  api.fail=function(t,m){cbOut();return _fail.call(api,t,m)};
  /* undo resets the combo without telling the api; refreshUndo runs right after it */
  const _ru=refreshUndo;
  refreshUndo=function(){_ru();if(cbOn&&(!cur||cur.over||cur.combo<2))cbOut()};

  /* ---------- 6. HUD reactions: move bump, star warning, a lost star falls off ---------- */
  let lastM=-1;
  const _moves=api.moves;
  api.moves=function(m,s3,s2,limit,label){
    _moves.call(api,m,s3,s2,limit,label);
    const info=$('#hudInfo'),mv=$('.mv',info),n=m<=s3?3:m<=s2?2:1;
    if(m!==lastM&&lastM>=0&&m>0&&mv&&!REDUCED)A(mv,[{scale:1.55,color:'#ffe066'},{scale:.92,offset:.6},{scale:1}],{duration:300,easing:'ease-out'});
    lastM=m;
    const left=n===3?s3-m:n===2?s2-m:limit?limit-m:99,tight=left>=0&&left<=1&&!(cur&&cur.over);
    const meter=$('.meter',info);if(meter)meter.classList.toggle('jtight',tight);
    $$('#hudStars svg').forEach((s,i)=>s.classList.toggle('jwarn',tight&&i===n-1));
    if(tight&&!REDUCED){const mk=$('.mk',info),nx=$('.nx',info);if(mk)A(mk,[{scale:'1.35 .75'},{scale:'.85 1.2',offset:.45},{scale:1}],{duration:320,easing:'ease-out'});
      if(nx)A(nx,[{translate:'0 0'},{translate:'-4px 0',offset:.2},{translate:'4px 0',offset:.45},{translate:'-2px 0',offset:.7},{translate:'0 0'}],{duration:360,easing:'ease-out'})}
  };
  const _setStars=api.setStars;
  api.setStars=function(n){
    if(!REDUCED&&cur&&!cur.over)$$('#hudStars svg').forEach((s,i)=>{if(i>=n&&s.classList.contains('on'))dropStar(s)});
    _setStars.call(api,n);
  };
  function dropStar(s){
    const r=s.getBoundingClientRect();if(!r.width)return;
    const d=el('div','jdrop',STAR);d.style.left=r.left+'px';d.style.top=r.top+'px';d.style.width=r.width+'px';d.style.height=r.height+'px';
    document.body.appendChild(d);
    const a=A(d,[{transform:'translate(0,0) rotate(0) scale(1.15)',opacity:1},{transform:'translate(6px,-14px) rotate(-18deg) scale(1.2)',opacity:1,offset:.2},{transform:'translate(26px,110px) rotate(70deg) scale(.8)',opacity:0}],{duration:760,easing:'cubic-bezier(.45,0,.9,.55)'});
    if(a)a.onfinish=()=>d.remove();else d.remove();
    if(!cheap())burst(r.left+r.width/2,r.top+r.height/2,'#9a93b8',8,.55);
  }

  /* ---------- 3. level to level: the old board leaves, the new one lands; the title rolls ---------- */
  let pend=0,outA=[];
  const _playLevel=playLevel;
  const ttl=$('#ptitle'),psub=$('#psub'),ptl=$('#play .ptitle'),coach=$('#coach');
  const stopOut=()=>{outA.forEach(a=>{try{a.cancel()}catch(_){}});outA=[]};
  playLevel=function(n,opts={},from){
    const tk=++pend,inPlay=play.classList.contains('active')&&!!cur;
    if(REDUCED){_playLevel(n,opts,from);return}
    if(!inPlay){
      /* 9. latency: let the press frame paint before the level builds */
      requestAnimationFrame(()=>setTimeout(()=>{if(tk===pend)_playLevel(n,opts,from)},0));return;
    }
    const replay=cur.level===n&&!opts.daily===!cur.daily,dur=replay?190:260;
    closeModal();board.classList.add('jbusy');stopOut();
    /* the old board, the title block and the coach pill leave (the title block too, so a board that is already empty
       at the win, as in Arrow Escape, still shows something going) */
    const ez='cubic-bezier(.5,0,.9,.5)',fo={duration:dur,easing:ez,fill:'forwards'};
    outA=[A(board,replay?[{transform:'none',opacity:1},{transform:'scale(.86)',opacity:0}]:[{transform:'none',opacity:1},{transform:'translateX(-34%) scale(.88) rotate(-3deg)',opacity:0}],fo),
      A(ptl,[{translate:'0 0',opacity:1},{translate:'0 -.9em',opacity:0}],{...fo,duration:dur-30}),
      A(coach,[{opacity:1},{opacity:0,scale:.85}],{...fo,duration:dur-40})].filter(Boolean);
    let done=false,sft=0;
    const go=()=>{
      if(done)return;done=true;clearTimeout(sft);
      if(tk!==pend)return;board.classList.remove('jbusy');
      inTrans=window.JUICE_INTRANS=true;try{_playLevel(n,opts,from)}finally{inTrans=window.JUICE_INTRANS=false}
      if(!cur||cur.level!==n){stopOut();unhold();return}
      /* the old animations keep everything hidden (fill forwards) through the heavy build frame; the new board's
         animation starts two frames later, so its clock does not run while that frame is being made */
      afterPaint(()=>{
        if(tk!==pend)return;stopOut();
        if(board.classList.contains('jhold')&&$('#modal').classList.contains('on'))holdModal=true;else unhold();   // a how-to popup on a new mode: the wave waits for it
        A(board,replay?[{transform:'scale(.84)',opacity:0},{transform:'scale(1.04)',opacity:1,offset:.62},{transform:'none',opacity:1}]
          :[{transform:'translateX(36%) scale(.9) rotate(3deg)',opacity:0},{transform:'translateX(-3%) scale(1.015) rotate(-.4deg)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:replay?340:480,easing:'cubic-bezier(.2,.8,.3,1)'});
        rollTitle();A(coach,[{opacity:0,scale:.85},{opacity:1,scale:1}],{duration:300,delay:220,easing:'ease-out',fill:'backwards'});
      });
    };
    /* swap once the slide-out has really played (on a slow phone its first frames come late), with a safety net */
    sft=setTimeout(go,dur+160);
    if(outA[0]&&outA[0].finished)outA[0].finished.then(go,()=>{});
  };
  /* leaving the level (Back, Levels, Home) while the old board is still sliding out cancels the pending level */
  function cancelNext(){pend++;stopOut();board.classList.remove('jbusy')}
  const _playExit=playExit;
  playExit=function(to,from){cancelNext();return _playExit(to,from)};
  function rollTitle(){
    A(ttl,[{translate:'0 .8em',opacity:0},{translate:'0 -.12em',opacity:1,offset:.65},{translate:'0 0',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.8,.3,1)'});
    A(psub,[{translate:'0 .6em',opacity:0},{translate:'0 0',opacity:1}],{duration:340,delay:90,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'});
  }
  /* after Next / Replay the level card waits until the new board has landed */
  const _showIntro=showIntro;
  showIntro=function(){
    if(!inTrans||REDUCED)return _showIntro.apply(this,arguments);
    const me=cur;
    /* the new board is already landing: a slim chip names it (over the coach line, never over the board) instead of a card
       that would cover the board a second time; a NEW TWIST card still waits for the landing */
    const t=me&&me.twist,debut=t&&t.debut&&typeof idSeen==='function'&&!idSeen()[me.type+':'+t.id];
    if(me&&!me.jig&&!me.cw&&!debut&&typeof idSlim==='function'){setTimeout(()=>{if(cur===me&&!me.over)idSlim(me)},260);return}
    setTimeout(()=>{if(cur===me&&!me.over)_showIntro()},me&&me.replay?420:820);
  };
  const _startLevel=startLevel;
  let inTrans=false;
  startLevel=function(n,opts){
    cbOut(true);cbPos='';lastM=-1;unhold();
    $$('.ftxt.jtier,.ftxt.jcf').forEach(e=>e.remove());lastF=null;   // last level's combo words do not linger over the new board
    /* a restart on the play screen (not through playLevel's slide): the fresh board zooms back in */
    const restart=!inTrans&&!REDUCED&&play.classList.contains('active')&&!!cur&&cur.level===n;
    const r=_startLevel(n,opts),me=cur;
    if(!me||me.level!==n)return r;
    me.bestCombo=0;
    /* Arrow Escape and Picture Pop build their tiles without api.stagger: give them the seeded entrance too */
    if(!REDUCED&&(me.type==='arrows'||me.type==='pics')){
      const els=$$(me.type==='arrows'?'#board .art':'#board .ppb .pt').filter(e=>!e.hasAttribute('data-jin'));
      if(els.length){els.forEach(e=>{e.classList.remove('arin');e.style.animationDelay=''});api.stagger(els,me.type==='arrows'?16:24)}
    }
    if(board.classList.contains('jhold')&&!inTrans){
      if($('#modal').classList.contains('on'))holdModal=true;                       // a how-to popup: the wave starts as it closes
      else if(!me.replay&&!me.jig)holdT=setTimeout(()=>{if(cur===me)unhold()},500);   // the level card: the wave runs as it leaves
      else afterPaint(()=>{if(cur===me)unhold()});
    }
    if(restart){board.style.opacity='0';afterPaint(()=>{board.style.opacity='';if(cur===me)A(board,[{transform:'scale(.9)',opacity:.2},{transform:'scale(1.025)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'})})}
    /* the combo badge's spot, once the board has landed */
    setTimeout(()=>{if(cur===me)cbSched()},inTrans?1000:700);
    return r;
  };

  /* ---------- 9b. the map: entrance pops only for nodes near the current level ---------- */
  const _renderMap=renderMap;
  renderMap=function(more){
    const r=_renderMap(more),g=$('#mapgrid');g.classList.add('jmap');
    const c=$('#mapgrid .node.cur'),lim=c?+c.dataset.n:S.unlocked;
    $$('#mapgrid .node').forEach(nd=>nd.classList.toggle('vin',Math.abs(+nd.dataset.n-lim)<=6));
    /* the YOU ARE HERE tag drops in */
    const h=$('#mapgrid .node.cur .here');if(h&&!cheap()&&!more)A(h,[{transform:'translateY(-40px)',opacity:0},{transform:'translateY(4px)',opacity:1,offset:.6},{transform:'translateY(-2px)',offset:.8},{transform:'none',opacity:1}],{duration:560,delay:260,easing:'ease-out',fill:'backwards'});
    return r;
  };

  /* ---------- 8. home idle life: the chest near-full glow is CSS; the logo gets a rare sparkle ---------- */
  setInterval(()=>{
    if(cheap()||document.hidden||Q.modal||!$('#home').classList.contains('active'))return;
    const ls=$$('#logoWord span');if(!ls.length)return;const L=ls[Math.random()*ls.length|0];
    const s=el('i','jspark');L.appendChild(s);setTimeout(()=>s.remove(),700);
  },6500);

  requestAnimationFrame(navInit);
  return{impact,rise,cbShow,cbOut};
})();
