'use strict';
/* ---------- Arrow Escape: tap a tile and it zips off the board the way its arrow points ----------
   A tile can only leave if nothing stands in its way; a blocked tile bumps into the one in front and slides back (that
   costs a move). Clear the board.
   Levels are built by placing tiles one at a time, each with a direction that is clear at the moment it is placed.
   Taking them off in reverse order always works, and taking a tile off never blocks another, so any position that is
   still on the board can be finished: the solver simply removes any free tile. */
const AR_D=[[0,-1],[1,0],[0,1],[-1,0]];                       // up, right, down, left
const AR_COL=['#ff4f8b','#ff9f1c','#1fb8ff','#8c5bff'];        // one colour per direction: the board reads at a glance
const AR_ARROW='<svg viewBox="0 0 24 24" class="aa"><path d="M12 3.5l7.5 7.5h-4.6v9.5h-5.8v-9.5H4.5z"/></svg>';
sfx.zip=k=>{if(!ok())return;const b=Math.min(6,k||0);voice({f:pent(b+4,60),dur:.16,type:'triangle',vol:.13,slide:2.4,slideT:.14});
  noise({dur:.18,vol:.06,type:'bandpass',f:1600,f2:5200,q:.9});if(b>=2)bell(pent(b+9,60),.06,.5,.08)};

registerMode('arrows',{name:'Arrow Escape',icon:'🏹',col:'#ff6a3d',tip:'Tap a tile and it slides off the board the way its arrow points. Tiles in the way block it, so pick the free ones first.'},{
  goal:'Clear every tile off the board.',
  steps:['Tap a tile: it slides off the way its arrow points.','A tile with another tile in front of it is blocked. It bumps and comes back.','Free the way first, then tap the tiles behind. Fewer bumps, more stars!'],
  demo:()=>{const t=(d,c='')=>`<span class="ard ${c}" style="--ac:${AR_COL[d]}"><span style="rotate:${d*90}deg">${AR_ARROW}</span></span>`;
    return htStage(`<div class="ardr">${t(1)}${t(1,'tap')}${HT_F}</div>`,`<div class="ardr">${t(1,'go2')}<span class="ard gone go1" style="--ac:${AR_COL[1]}"><span style="rotate:90deg">${AR_ARROW}</span></span></div>`,
      'Tap the front tile','It slides away; now the one behind can go')}
});

/* board shapes (true = a cell that can hold a tile) */
const AR_SHAPES={
  rect:(w,h)=>(x,y)=>true,
  diamond:(w,h)=>(x,y)=>Math.abs(x-(w-1)/2)/(w/2)+Math.abs(y-(h-1)/2)/(h/2)<=1.05,
  circle:(w,h)=>(x,y)=>((x-(w-1)/2)/(w/2))**2+((y-(h-1)/2)/(h/2))**2<=1.08,
  heart:(w,h)=>(x,y)=>{const u=(x-(w-1)/2)/(w/2)*1.25,v=-((y-(h-1)/2)/(h/2))*1.25+.25;return (u*u+v*v-1)**3-u*u*v*v*v<=0.05},
  plus:(w,h)=>(x,y)=>Math.abs(x-(w-1)/2)<=w/4.2||Math.abs(y-(h-1)/2)<=h/4.2
};
/* ---------- twists: new pieces that change how a board is read (debut order) ----------
   Boulder Pass: stone boulders sit in the lanes. A tile that bumps into one cracks it (1 or 2 hits), and a broken boulder
     opens its lane. Tiles are placed as if the boulders were not there, so the classic proof still holds: the last-placed
     tile still on the board has no tile in its lane, only boulders, and bumping it into them breaks them.
   Lock & Key: a padlocked tile cannot leave until the tile carrying its key has escaped. Every key is placed after its
     lock, so the last-placed tile on the board is never locked (its key, placed later, is already gone).
   Swirls: a swirl tile that is blocked turns a quarter clockwise instead of bumping. Swirls start turned away from the
     way they were placed; the last-placed tile can always be turned back to its clear lane within three taps.
   Locks are worked out from the board (a lock is shut while its key tile is on the board), swirl turns live in g, and
   boulders keep their hit points in rk, so a snapshot is {g,moves} plus rk on boulder levels. */
registerTwist('arrows',{id:'rocks',name:'Boulder Pass',ic:'🪨',col:'#b0a18f',desc:'Boulders block the lanes: bump a tile into one to crack it open.',noun:'Boulders'});
registerTwist('arrows',{id:'locks',name:'Lock & Key',ic:'🔑',col:'#ffc83d',desc:'A padlocked tile cannot leave until the tile with its key escapes.',noun:'Locks'});
registerTwist('arrows',{id:'swirl',name:'Swirl Tiles',ic:'🌀',col:'#3ee0c8',desc:'A blocked swirl tile turns a quarter clockwise instead of bumping.',noun:'Swirls'});
const AR_KC=['#ffc83d','#5ee8ff','#ff86d0'];   // lock/key pair colours
const AR_LOCK='<svg viewBox="0 0 24 24"><path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><rect x="4" y="10" width="16" height="11.5" rx="3.2" fill="currentColor"/><circle cx="12" cy="15" r="1.9" fill="#0007"/><path d="M12 15.5v3" stroke="#0007" stroke-width="1.8" stroke-linecap="round"/></svg>';
const AR_KEY='<svg viewBox="0 0 24 24"><circle cx="7.5" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M11.6 12H22M18.5 12v4.2M21.5 12v3.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const AR_SWIRL='<svg viewBox="0 0 24 24" class="arsv"><path d="M12 2.6a9.4 9.4 0 1 1-8.6 5.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="4.2 2.2"/><path d="M1.6 4.6l1.9 4.1 4-1.9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
sfx.crack=()=>{if(!ok())return;noise({dur:.08,vol:.13,type:'bandpass',f:2600,q:1.1});voice({f:120,dur:.13,type:'triangle',vol:.15,slide:.55,lp:800})};
sfx.crumble=()=>{if(!ok())return;const t=now();noise({dur:.45,vol:.15,type:'lowpass',f:1100,f2:160,t});voice({f:84,dur:.32,vol:.17,slide:.5,t});
  [0,.05,.11,.18].forEach((d,k)=>noise({t:t+d,dur:.04,vol:.05,type:'bandpass',f:3400-k*500,q:2}))};
sfx.rattle=()=>{if(!ok())return;const t=now();[0,.07,.14].forEach((d,k)=>noise({t:t+d,dur:.035,vol:.07,type:'bandpass',f:4600-k*500,q:7}));voice({f:kf(52),dur:.12,type:'triangle',vol:.09,lp:900})};
sfx.turn=()=>{if(!ok())return;voice({f:pent(6,60),dur:.13,type:'triangle',vol:.1,slide:1.6,slideT:.1});noise({dur:.14,vol:.05,type:'bandpass',f:900,f2:3800,q:1.5,pan:-.3,pan2:.3})};

MAKERS.arrows=function({R,tier,board,api,twist,TR}){
  const SZ=[[4,4],[5,5],[5,6],[6,6],[6,7],[7,7],[7,8],[8,8]][Math.min(tier,7)],W=SZ[0],H=SZ[1];
  const tw=new Set(String(twist||'').split(/[+,]/).filter(Boolean)),ROCKS=tw.has('rocks'),LOCKS=tw.has('locks'),SWIRL=tw.has('swirl');
  TR=TR||R;
  const shape=tier<2?'rect':R.pick(['rect','diamond','circle','heart','plus','rect']);
  const inShape=AR_SHAPES[shape](W,H);
  /* ---- build: place tiles one by one, each pointing somewhere that is clear right now ---- */
  let g=Array(W*H).fill(-1),rk=Array(W*H).fill(0);
  const clear=(gr,x,y,d)=>{for(let X=x+AR_D[d][0],Y=y+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1])if(gr[Y*W+X]>=0)return false;return true};
  let cells=shuffle([...Array(W*H).keys()].filter(i=>inShape(i%W,(i/W)|0)),R);
  if(ROCKS){
    /* boulders go in first, inside the board and mostly in mirrored pairs so a layout looks designed; tiles are then placed
       around them (lanes may run through a boulder: that is the boulder the tile has to crack) */
    const want=Math.min(2+(tier>>1)+(tier>=8?1:0),Math.floor(cells.length/6));
    const inner=shuffle(cells.filter(i=>{const x=i%W,y=(i/W)|0;return x>0&&y>0&&x<W-1&&y<H-1}),TR);
    const near=i=>{const x=i%W,y=(i/W)|0;return [[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;return X>=0&&Y>=0&&X<W&&Y<H&&rk[Y*W+X]})};
    let n=0;
    for(const i of inner){if(n>=want)break;if(rk[i]||near(i))continue;
      const hp=()=>tier>=6&&TR()<.2+tier*.04?2:1;rk[i]=hp();n++;
      const m=W*H-1-i;if(n<want&&m!==i&&!rk[m]&&inShape(m%W,(m/W)|0)&&!near(m)){rk[m]=rk[i];n++}}
    cells=cells.filter(i=>!rk[i]);
  }
  const fill=tier<1?.75:tier<3?.85:.95;
  const ord=Array(W*H).fill(-1);let on=0;
  for(const i of cells.slice(0,Math.round(cells.length*fill))){
    const x=i%W,y=(i/W)|0,ds=shuffle([0,1,2,3],R).filter(d=>clear(g,x,y,d));
    /* from tier 1 on, tiles lean towards pointing across the board: a long path is more likely to be crossed by a later
       tile, so more tiles start out blocked and the order matters */
    const len=d=>AR_D[d][0]>0?W-1-x:AR_D[d][0]<0?x:AR_D[d][1]>0?H-1-y:y;
    if(tier>=1)ds.sort((a,b)=>len(b)-len(a)+(R()-.5)*3);
    if(ds.length){g[i]=ds[0];ord[i]=on++}
  }
  const d0=g.slice();
  /* the first thing in a tile's lane: -1 when the lane is open to the edge, else the cell of the tile or boulder in the way */
  const hit=(gs,rs,i,d)=>{for(let X=i%W+AR_D[d][0],Y=((i/W)|0)+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1]){const j=Y*W+X;if(gs[j]>=0||rs[j]>0)return j}return -1};
  const laneRocks=(i,d)=>{const o=[];for(let X=i%W+AR_D[d][0],Y=((i/W)|0)+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1])if(rk[Y*W+X])o.push(Y*W+X);return o};
  if(ROCKS){   // a boulder no lane runs through would only be scenery: take it away
    const used=new Set();g.forEach((d,i)=>{if(d>=0)laneRocks(i,d).forEach(j=>used.add(j))});
    rk=rk.map((h,j)=>used.has(j)?h:0);
  }
  const tilesAt=()=>g.map((d,i)=>d>=0?i:-1).filter(i=>i>=0);
  /* swirls: turned away from their clear lane to one that starts blocked */
  const sw=new Set();
  if(SWIRL){
    const want=Math.min(3+(tier>>1),8,Math.ceil(on/4)),last=ord.indexOf(on-1);
    for(const i of shuffle(tilesAt(),TR)){
      if(sw.size>=want)break;if(i===last||laneRocks(i,d0[i]).length)continue;
      const r=[1,2,3].find(r=>hit(g,rk,i,(d0[i]+4-r)%4)>=0);   // r clockwise turns bring it back
      if(r){g[i]=(d0[i]+4-r)%4;sw.add(i)}
    }
  }
  /* locks: a lock on an early tile (one that is free at the start, if possible: it looks like the obvious move) and its key
     on a later tile, ideally one that is boxed in and a few cells away */
  const lockOf=Array(W*H).fill(-1),keyOf=Array(W*H).fill(-1),kcol={};
  if(LOCKS){
    const np=Math.min(1+(tier>=4?1:0)+(tier>=9?1:0),Math.floor(tilesAt().length/5));
    const used=new Set(),fr=i=>hit(g,rk,i,g[i])<0;
    for(let p=0;p<np;p++){
      const Ls=shuffle(tilesAt().filter(i=>!used.has(i)&&!sw.has(i)),TR).sort((a,b)=>(fr(b)-fr(a))*3+(ord[a]-ord[b])/on);
      let done=false;
      for(const L of Ls){
        const dist=k=>Math.abs(k%W-L%W)+Math.abs(((k/W)|0)-((L/W)|0));
        const Ks=tilesAt().filter(k=>ord[k]>ord[L]&&!used.has(k)&&!sw.has(k));
        if(!Ks.length)continue;
        const sc=k=>(fr(k)?0:2)+(dist(k)>=2?1:0)+TR()*.9;
        const K=Ks.map(k=>[k,sc(k)]).sort((a,b)=>b[1]-a[1])[0][0];
        lockOf[L]=K;keyOf[K]=L;kcol[L]=kcol[K]=AR_KC[p%AR_KC.length];used.add(L);used.add(K);done=true;break;
      }
      if(!done)break;
    }
  }
  const locked=(gs,i)=>lockOf[i]>=0&&gs[lockOf[i]]>=0;
  /* the opening position always has at least one free tile: if not, the last-placed tile gets its clear lane back */
  if(!g.some((d,i)=>d>=0&&hit(g,rk,i,d)<0&&!locked(g,i))){
    const T=ord.indexOf(on-1);if(T>=0){if(sw.has(T)){g[T]=d0[T];sw.delete(T)}laneRocks(T,d0[T]).forEach(j=>rk[j]=0)}
  }
  const rk0=rk.slice();
  /* the solver (bot, hint and par): any free tile; else crack a boulder in some tile's lane (every such boulder has to go
     anyway, since that tile can leave no other way); else turn the swirl closest to an open lane */
  function pick(gs,rs){
    for(let i=0;i<gs.length;i++)if(gs[i]>=0&&hit(gs,rs,i,gs[i])<0&&!locked(gs,i))return{i,k:'go'};
    if(ROCKS)for(let i=0;i<gs.length;i++)if(gs[i]>=0&&!sw.has(i)){const j=hit(gs,rs,i,gs[i]);if(j>=0&&rs[j]>0)return{i,k:'crack',j}}
    if(SWIRL){let b=null,bk=9;for(const i of sw)if(gs[i]>=0){for(let r=1;r<4;r++)if(hit(gs,rs,i,(gs[i]+r)%4)<0){if(r<bk){bk=r;b=i}break}}if(b!=null)return{i:b,k:'turn'}}
    return null;
  }
  let par=0;{const gs=g.slice(),rs=rk.slice();for(let m;par<3000&&(m=pick(gs,rs));par++){if(m.k==='go')gs[m.i]=-1;else if(m.k==='crack')rs[m.j]--;else gs[m.i]=(gs[m.i]+1)%4}}
  const N=g.filter(d=>d>=0).length,extra=par-N+(LOCKS?1:0);
  const s3=N+extra+(tier<2?2:1),s2=N+extra+3+Math.ceil(N*.15);
  /* ---- play state ---- */
  let moves=0,combo=0,lastClear=0;
  const free=i=>g[i]>=0&&hit(g,rk,i,g[i])<0&&!locked(g,i);
  /* ---- DOM ---- */
  const wrap=el('div','arw');wrap.style.setProperty('--W',W);wrap.style.setProperty('--H',H);
  tw.forEach(t=>wrap.classList.add('artw-'+t));
  const bd=el('div','arb');wrap.appendChild(bd);board.appendChild(wrap);
  const dots={};
  for(let i=0;i<W*H;i++)if(inShape(i%W,(i/W)|0)){const d=el('i','ardot');dots[i]=d;d.style.setProperty('--x',i%W);d.style.setProperty('--y',(i/W)|0);bd.appendChild(d)}
  const tiles=new Map(),rocks=new Map();
  const pos=(e,i)=>{e.style.setProperty('--x',i%W);e.style.setProperty('--y',(i/W)|0)};
  function tileEl(i){
    const d=g[i],e=el('div','art',(sw.has(i)?AR_SWIRL:'')+`<span class="arf" style="rotate:${d*90}deg">${AR_ARROW}</span>`);
    pos(e,i);e.style.setProperty('--ac',AR_COL[d]);e.dataset.i=i;e._rot=d*90;
    e.setAttribute('role','button');e.setAttribute('aria-label',['Up','Right','Down','Left'][d]+' arrow'+(sw.has(i)?', swirl':''));
    if(sw.has(i))e.classList.add('arsw');
    if(keyOf[i]>=0){e.classList.add('arky');e.style.setProperty('--kc',kcol[i]);e.insertAdjacentHTML('beforeend',`<span class="arkey">${AR_KEY}</span>`);e.setAttribute('aria-label',e.getAttribute('aria-label')+', carries a key')}
    if(locked(g,i)){e.classList.add('arlkd');e.style.setProperty('--kc',kcol[i]);e.insertAdjacentHTML('beforeend',`<span class="arlock">${AR_LOCK}</span>`);e.setAttribute('aria-label',e.getAttribute('aria-label')+', locked')}
    bd.appendChild(e);tiles.set(i,e);return e;
  }
  function rockEl(i){const e=el('i','arrock'+(rk[i]>1?' hp2':''));pos(e,i);e.style.setProperty('--rr',((i*47)%40-20)+'deg');e.style.setProperty('--rs',.9+((i*13)%7)/60);bd.appendChild(e);rocks.set(i,e);return e}
  function build(){
    tiles.forEach(e=>e.remove());tiles.clear();rocks.forEach(e=>e.remove());rocks.clear();
    rk.forEach((h,i)=>{if(h>0)rockEl(i)});g.forEach((d,i)=>{if(d>=0)tileEl(i)});
  }
  build();
  /* the tiles pop in as a wave from the middle of the board */
  if(!FL_RM){tiles.forEach((e,i)=>{const dx=i%W-(W-1)/2,dy=((i/W)|0)-(H-1)/2;e.style.animationDelay=(140+Math.hypot(dx,dy)*55)+'ms';e.classList.add('arin')});
    rocks.forEach(e=>{e.style.animationDelay='60ms';e.classList.add('arin')})}
  const ONCE={arin:'arin',arno:'arno',arhit:'arhit',arrkhit:'arrkhit',arshk:'arshk',arkh:'arkh',arfree:'arfree',arspin:'arspin',arrat:'arrat'};
  bd.addEventListener('animationend',ev=>{const t=ev.target;if(ev.animationName==='arpop'){t.remove();return}const c=ONCE[ev.animationName];if(c){t.classList.remove(c);if(c==='arin')t.style.animationDelay=''}});
  const left=()=>g.filter(d=>d>=0).length;
  const locksLeft=()=>{let n=0;for(let i=0;i<g.length;i++)if(g[i]>=0&&locked(g,i))n++;return n};
  const rocksLeft=()=>rk.filter(h=>h>0).length;
  function hud(){
    api.moves(moves,s3,s2);
    if(!moves)api.coach(ROCKS?'🪨 Bump a tile into a boulder to crack it':LOCKS?'🔒 Free the 🔑 key tile to open its lock':SWIRL?'🌀 A blocked swirl turns instead of bumping':'👆 Tap a tile with a clear path');
    else api.coach(`🏹 ${left()} tiles left`+(LOCKS&&locksLeft()?` · 🔒 ${locksLeft()}`:'')+(ROCKS&&rocksLeft()?` · 🪨 ${rocksLeft()}`:''));
  }
  api.setTip(ROCKS?'Boulders block lanes. Bump a tile into one to crack it; a broken boulder opens the way.':LOCKS?'A padlocked tile stays put until the tile with the matching key has escaped.':SWIRL?'Swirl tiles turn a quarter clockwise when they are blocked. Turn them towards an open lane.':'Tap a tile and it slides off the way its arrow points. Blocked tiles bump and come back.');
  hud();

  /* ---- a tap ---- */
  function tap(i,quiet){
    if(api.over()||g[i]<0)return false;
    clearHint();
    const d=g[i],x=i%W,y=(i/W)|0,e=tiles.get(i),ob=hit(g,rk,i,d);
    if(ob<0&&!locked(g,i)){
      moves++;g[i]=-1;tiles.delete(i);
      const now=performance.now();combo=now-lastClear<1400?combo+1:0;lastClear=now;
      api.commit();hud();
      if(!quiet){sfx.zip(combo);buzz(6)}
      api.good(e,{silent:true});
      fly(e,d,x,y);
      if(keyOf[i]>=0&&g[keyOf[i]]>=0)keyFly(i,keyOf[i],e);
      if(!left()){api.lock();setTimeout(finish,FL_RM?0:520)}
      return true;
    }
    moves++;api.commit();
    if(ob<0){   /* locked: the padlock rattles and its key tile lights up */
      api.meh();combo=0;hud();api.coach('🔒 Locked! Its 🔑 key tile must escape first');
      if(!quiet){sfx.rattle();buzz([10,30,10])}
      if(e){gfx.pulse(e,'arshk');const lk=e.querySelector('.arlock');if(lk)gfx.pulse(lk,'arrat');const k=tiles.get(lockOf[i]);if(k)gfx.pulse(k,'arkh')}
      return true;
    }
    if(sw.has(i)){   /* a blocked swirl turns a quarter clockwise */
      g[i]=(d+1)%4;hud();
      if(!quiet){sfx.turn();buzz(8)}
      if(e){e._rot+=90;e.style.setProperty('--ac',AR_COL[g[i]]);const f=e.querySelector('.arf');if(f)f.style.rotate=e._rot+'deg';
        e.setAttribute('aria-label',['Up','Right','Down','Left'][g[i]]+' arrow, swirl');gfx.pulse(e,'arspin');
        const s=e.querySelector('.arsv');if(s)wa(s,[{transform:'rotate(0deg)'},{transform:'rotate(90deg)'}],{duration:380,easing:'cubic-bezier(.3,1.5,.5,1)'})}
      return true;
    }
    /* blocked: slide up to the tile (or boulder) in the way, bump it, come back */
    const isRock=rk[ob]>0;
    const k=Math.max(Math.abs(ob%W-x),Math.abs(((ob/W)|0)-y));
    if(isRock)rk[ob]--;
    hud();
    if(!isRock){api.meh();combo=0}
    if(!quiet){if(!isRock)sfx.bonk();buzz([8,20,8])}
    if(!FL_RM&&e){
      const c=cellStride(e),dist=(k-1)*c+c*.28,[dx,dy]=AR_D[d],T=(280+k*55)*.42;
      wa(e,[{translate:'0 0'},{translate:`${dx*dist}px ${dy*dist}px`,offset:.42,easing:'cubic-bezier(.5,0,.9,.5)'},{translate:`${dx*(dist-6)}px ${dy*(dist-6)}px`,offset:.55},{translate:'0 0'}],{duration:280+k*55,easing:'cubic-bezier(.2,.8,.3,1.2)'});
      if(!isRock)gfx.pulse(e,'arno');
      if(isRock){const re=rocks.get(ob);setTimeout(()=>crackFx(ob,re,dx,dy,quiet),T)}
      else{const be=tiles.get(ob);if(be)setTimeout(()=>{if(!be.isConnected)return;gfx.pulse(be,'arhit');be.style.setProperty('--hx',dx*5+'px');be.style.setProperty('--hy',dy*5+'px')},T)}
    }else if(isRock)crackFx(ob,rocks.get(ob),0,0,quiet);
    return true;
  }
  /* a boulder takes a hit: it shudders and cracks, or bursts into rubble and the lane opens */
  function crackFx(j,re,dx,dy,quiet){
    if(!re||!re.isConnected||rocks.get(j)!==re)return;
    if(rk[j]>0){if(!quiet)api.coach('🪨 Cracked! One more bump breaks it');re.classList.remove('hp2');re.style.setProperty('--hx',dx*4+'px');re.style.setProperty('--hy',dy*4+'px');gfx.pulse(re,'arrkhit');if(!quiet)sfx.crack();
      if(!FL_RM){const[cx,cy]=centerOf(re);flBurst(cx,cy,'#b9ab98',Q.tier==='low'?3:6,.45)}return}
    rocks.delete(j);if(!quiet){sfx.crumble();buzz([14,20,24])}
    if(FL_RM){re.remove();return}
    const[cx,cy]=centerOf(re);flBurst(cx,cy,'#a89886',Q.tier==='low'?6:14,.9);flBurst(cx,cy,'#e4d6c2',Q.tier==='low'?3:6,.6);
    const a=re.animate([{scale:1,opacity:1},{scale:1.18,opacity:1,offset:.25},{scale:.3,opacity:0,rotate:(dx||dy?dx*40+dy*25:30)+'deg'}],{duration:360,easing:'cubic-bezier(.4,0,.8,.6)',fill:'forwards'});
    a.onfinish=()=>re.remove();
    if(!quiet)api.coach('💥 Boulder smashed! The lane is open');
  }
  /* the key of an escaped tile flies over to its lock, which bursts open */
  function keyFly(K,L,eK0){
    const kc=kcol[K],eL=tiles.get(L);
    const open=()=>{if(!eL||!eL.isConnected||tiles.get(L)!==eL)return;
      eL.classList.remove('arlkd');eL.setAttribute('aria-label',eL.getAttribute('aria-label').replace(', locked',''));
      const lk=eL.querySelector('.arlock');if(lk){if(FL_RM)lk.remove();else lk.classList.add('arpop')}
      gfx.pulse(eL,'arfree');sfx.unlock();buzz([10,24,10]);
      if(!FL_RM){const[cx,cy]=centerOf(eL);flBurst(cx,cy,kc,Q.tier==='low'?6:12,.8);flRing(cx,cy,kc,90,500)}
      if(!api.over())api.coach('🔓 Unlocked! That tile can go now')};
    if(FL_RM||!eK0){open();return}
    const c=cellStride(eK0),kx=(L%W-K%W)*c,ky=(((L/W)|0)-((K/W)|0))*c;
    const f=el('i','arkfly',AR_KEY);pos(f,K);f.style.setProperty('--kc',kc);bd.appendChild(f);
    const lift=-Math.min(60,24+Math.hypot(kx,ky)*.25);
    const a=f.animate([{translate:'0 0',scale:.6,opacity:0,rotate:'0deg'},{translate:`${kx*.15}px ${ky*.15+lift*.6}px`,scale:1.25,opacity:1,offset:.22},
      {translate:`${kx*.6}px ${ky*.6+lift}px`,scale:1.1,offset:.6,rotate:'200deg'},{translate:`${kx}px ${ky}px`,scale:.7,opacity:1,rotate:'360deg'}],{duration:560,easing:'cubic-bezier(.4,0,.4,1)',fill:'forwards'});
    a.onfinish=()=>{f.remove();open()};
  }
  const gap=()=>parseFloat(getComputedStyle(wrap).getPropertyValue('--gap'))||4;
  /* one cell's stride in px, measured once and again only when the board changes size (a tile flying off then never
     makes the browser lay the page out first) */
  let stride=0;const cellStride=e=>stride||(stride=e.offsetWidth+gap());
  const sro=window.ResizeObserver?new ResizeObserver(()=>{stride=0}):null;if(sro)sro.observe(bd);
  /* the escape: a little squash, then the tile shoots off with a streak behind it and pops in a puff of its colour */
  function fly(e,d,x,y){
    if(!e)return;
    if(FL_RM){e.remove();return}
    const c=cellStride(e),[dx,dy]=AR_D[d];
    const steps=dx>0?W-x:dx<0?x+1:dy>0?H-y:y+1,dist=(steps+1.4)*c;
    const tr=el('i','artrail');tr.style.setProperty('--ac',AR_COL[d]);tr.style.setProperty('--x',x);tr.style.setProperty('--y',y);tr.style.rotate=(d*90)+'deg';bd.appendChild(tr);
    e.classList.add('argo');
    const sq=dx?`${1.18} ${.86}`:`${.86} ${1.18}`;
    const a=e.animate([{translate:'0 0',scale:1,opacity:1},{translate:`${-dx*4}px ${-dy*4}px`,scale:dx?'.86 1.1':'1.1 .86',offset:.14},
      {translate:`${dx*dist*.55}px ${dy*dist*.55}px`,scale:sq,opacity:1,offset:.7},{translate:`${dx*dist}px ${dy*dist}px`,scale:'.5',opacity:0}],{duration:420,easing:'cubic-bezier(.55,0,.75,.4)',fill:'forwards'});
    tr.animate([{opacity:0,transform:'scaleY(.2)'},{opacity:.9,transform:'scaleY(1)',offset:.35},{opacity:0,transform:`scaleY(${(steps+1)*1.1})`}],{duration:460,easing:'ease-out',fill:'forwards'}).onfinish=()=>tr.remove();
    a.onfinish=()=>e.remove();
    setTimeout(()=>{if(!bd.isConnected)return;const r=bd.getBoundingClientRect(),cs=r.width/W;
      const ex=clamp(r.left+(x+.5+dx*(steps-.2))*cs,r.left,r.right),ey=clamp(r.top+(y+.5+dy*(steps-.2))*cs*(r.height/H/cs),r.top,r.bottom);
      flBurst(ex,ey,AR_COL[d],Q.tier==='low'?5:10,.7)},300);
  }
  function finish(){
    if(!bd.isConnected)return;
    wrap.classList.add('won');const r=bd.getBoundingClientRect();
    if(!FL_RM){fountain(r.left+r.width/2,r.top+r.height/2,Q.tier==='low'?14:30);flRing(r.left+r.width/2,r.top+r.height/2,'#ffd166',r.width,700)}
    sfx.sparkle();api.win(starsFor(moves,s3,s2));
  }
  /* press preview: while a finger is on a tile, the lane it would travel lights up (green to the edge, or red up to the tile
     or boulder in the way, which shakes a little). Only a handful of cells change class, so it costs nothing. */
  let lane=[];
  const unlane=()=>{lane.forEach(e=>e.classList.remove('arl','arlx','arlr','arbk'));lane=[]};
  bd.addEventListener('pointerdown',ev=>{
    unlane();
    if(ev.target.closest('.arrock')&&!api.over()){api.coach('🪨 Bump a tile into a boulder to crack it');return}
    const t=ev.target.closest('.art');if(!t||t.classList.contains('argo')||api.over())return;
    const i=+t.dataset.i,d=g[i];if(d<0)return;
    const ob=hit(g,rk,i,d),ok=free(i),cls=ok?'arl':ob>=0&&rk[ob]>0&&!sw.has(i)?'arlr':'arlx';   // amber: a lane that ends on a boulder this tile can crack
    for(let X=i%W+AR_D[d][0],Y=((i/W)|0)+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1]){const j=Y*W+X;
      if(g[j]>=0||rk[j]>0){const b=tiles.get(j)||rocks.get(j);if(b){b.classList.add('arbk');lane.push(b)}break}
      if(dots[j]){dots[j].classList.add(cls);lane.push(dots[j])}}
  });
  ['pointerup','pointercancel','pointerleave'].forEach(n=>bd.addEventListener(n,unlane));
  bd.addEventListener('click',ev=>{const t=ev.target.closest('.art');if(!t||t.classList.contains('argo'))return;tap(+t.dataset.i)});
  function clearHint(){bd.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'))}

  return{
    destroy(){if(sro)sro.disconnect()},
    snap:()=>JSON.stringify(ROCKS?{g,moves,rk}:{g,moves}),
    restore(s){const o=JSON.parse(s);g=o.g;moves=o.moves;rk=Array.isArray(o.rk)&&o.rk.length===W*H?o.rk.slice():rk0.slice();g.forEach((d,i)=>{if(d>=0)rk[i]=0});
      combo=0;wrap.classList.remove('won');bd.querySelectorAll('.art,.artrail,.arrock,.arkfly').forEach(e=>e.remove());tiles.clear();rocks.clear();build();hud()},
    hint(){const m=pick(g,rk);if(!m)return false;clearHint();api.flash(tiles.get(m.i),3200);
      api.coach(m.k==='crack'?'💡 Bump the glowing tile into the boulder':m.k==='turn'?'💡 Tap the glowing swirl to turn it':'💡 Tap the glowing tile');return true},
    _bot(){const m=pick(g,rk);if(!m)return false;return tap(m.i,true)},
    _tap:i=>tap(i)
  };
};
