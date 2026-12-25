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
  /* the steps follow the level being played: a twist level swaps the last step for its own rule */
  get steps(){const c=['Tap a tile: it slides off the way its arrow points.','A tile with another tile in front of it is blocked. It bumps and comes back.','Free the way first, then tap the tiles behind. Fewer bumps, more stars!'];
    const t=typeof cur!=='undefined'&&cur&&cur.type==='arrows'&&cur.twist&&cur.twist.id;
    const x={rocks:'🪨 Bump a boulder and it rolls on until it hits something, or off the edge. A wedged boulder cracks instead (banded ones take two hits). Clear its run-out first!',
      locks:'🔒 A padlocked tile stays put until the tile with the matching 🔑 key (same colour and shape) has escaped. Hold a tile to see its partner.',
      swirl:'🌀 A blocked swirl tile turns a quarter clockwise instead of bumping. Hold it to preview the turn.'}[t];
    return x?[c[0],c[1],x]:c},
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
   Rolling Boulders: stone boulders sit in the lanes. A tile that bumps a boulder shoves it: it rolls on the same way until
     the next tile or boulder, or off the edge of the board. A boulder that is wedged (something right behind it) cracks
     instead: one hit smashes a plain boulder, a banded one takes two. So the order matters: clear the run-out first and
     one shove sends a boulder off the board; shove it too early and it stops in some other tile's lane. Tiles are placed as
     if the boulders were not there, so the classic proof still holds: the last-placed tile on the board has only boulders
     in its lane, and shoving them along that lane always ends with them off the board or smashed.
   Lock & Key: a padlocked tile cannot leave until the tile carrying its key has escaped (from tier 6 a key tile can itself
     be locked: a chain). Every key is placed after its lock, so the last-placed tile on the board is never locked.
   Swirls: a swirl tile that is blocked turns a quarter clockwise instead of bumping. Swirls start turned away from the
     way they were placed; the last-placed tile can always be turned back to its clear lane within three taps.
   Locks are worked out from the board (a lock is shut while its key tile is on the board), swirl turns live in g, and
   boulders live in rk (0 none, 1 stone, 2 banded, 3 banded and cracked), so a snapshot is {g,moves} plus rk on boulder
   levels. */
registerTwist('arrows',{id:'rocks',name:'Rolling Boulders',ic:'🪨',col:'#b0a18f',desc:'Bump a boulder and it rolls until it hits something or falls off. A stuck one cracks.',noun:'Boulders'});
registerTwist('arrows',{id:'locks',name:'Lock & Key',ic:'🔑',col:'#ffd84a',desc:'A padlocked tile cannot leave until the tile with its matching key escapes.',noun:'Locks'});
registerTwist('arrows',{id:'swirl',name:'Swirl Tiles',ic:'🌀',col:'#3ee0c8',desc:'A blocked swirl tile turns a quarter clockwise instead of bumping.',noun:'Swirls'});
/* lock/key pairs: a colour that is no tile colour, plus a glyph cut into both the padlock and the key bow */
const AR_KC=['#ffd84a','#eef3fb','#a8ff3e'];
const AR_GLY=[(x,y,r)=>`<path d="M${[...Array(10)].map((_,k)=>{const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.45:r;return (x+q*Math.cos(a)).toFixed(2)+' '+(y+q*Math.sin(a)).toFixed(2)}).join('L')}Z"/>`,
  (x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r*.72}"/>`,(x,y,r)=>`<path d="M${x} ${y-r}L${x+r*.95} ${y+r*.72}H${x-r*.95}Z"/>`];
const AR_LOCK=p=>`<svg viewBox="0 0 24 24"><path d="M7.5 10.5V8a4.5 4.5 0 019 0v2.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><rect x="3.6" y="10" width="16.8" height="12" rx="3.2" fill="currentColor"/><g style="fill:var(--kc)">${AR_GLY[p](12,16,3.9)}</g></svg>`;
const AR_KEY=p=>`<svg viewBox="0 0 24 24"><path d="M12.5 12H22.5M19 12v4.4M22 12v3.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="7.4" cy="12" r="6.2" fill="currentColor"/><g style="fill:var(--kc)">${AR_GLY[p](7.4,12.2,3.6)}</g></svg>`;
const AR_SWIRL='<svg viewBox="0 0 24 24" class="arsv"><path d="M19.6 6.4A9.6 9.6 0 1 1 9 2.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M15.6 4.6l4.4 1.6-.6 4.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* sounds of this mode's twists (prefixed: other modes add their own crack and turn sounds to the shared sfx object) */
sfx.arCrack=()=>{if(!ok())return;noise({dur:.08,vol:.13,type:'bandpass',f:2600,q:1.1});voice({f:120,dur:.13,type:'triangle',vol:.15,slide:.55,lp:800})};
sfx.arCrumble=()=>{if(!ok())return;const t=now();noise({dur:.45,vol:.15,type:'lowpass',f:1100,f2:160,t});voice({f:84,dur:.32,vol:.17,slide:.5,t});
  [0,.05,.11,.18].forEach((d,k)=>noise({t:t+d,dur:.04,vol:.05,type:'bandpass',f:3400-k*500,q:2}))};
sfx.arRoll=(n,off)=>{if(!ok())return;const t=now(),T=.12+n*.07;noise({dur:T+.1,vol:.12,type:'lowpass',f:520,f2:off?1400:260,t});voice({f:62,dur:T,type:'triangle',vol:.12,slide:off?.6:1.3,lp:400,t});
  if(!off)noise({t:t+T,dur:.06,vol:.09,type:'bandpass',f:900,q:1.4});else bell(pent(2,60),.05,.4,.07)};
sfx.arRattle=()=>{if(!ok())return;const t=now();[0,.07,.14].forEach((d,k)=>noise({t:t+d,dur:.035,vol:.07,type:'bandpass',f:4600-k*500,q:7}));voice({f:kf(52),dur:.12,type:'triangle',vol:.09,lp:900})};
sfx.arTurn=open=>{if(!ok())return;voice({f:pent(6,60),dur:.13,type:'triangle',vol:.1,slide:1.6,slideT:.1});noise({dur:.14,vol:.05,type:'bandpass',f:900,f2:3800,q:1.5,pan:-.3,pan2:.3});if(open)bell(pent(11,60),.07,.5,.06)};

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
    const want=Math.min(3+(tier>>1)+(tier>=4?1:0),8,Math.ceil(on/4)),last=ord.indexOf(on-1);
    for(const i of shuffle(tilesAt(),TR)){
      if(sw.size>=want)break;if(i===last||laneRocks(i,d0[i]).length)continue;
      const r=[1,2,3].find(r=>hit(g,rk,i,(d0[i]+4-r)%4)>=0);   // r clockwise turns bring it back
      if(r){g[i]=(d0[i]+4-r)%4;sw.add(i)}
    }
  }
  /* locks: the padlock goes on a plug (the tile that blocks the most lanes), its key on a tile that needs many others
     out of the way first (a big "must clear first" set). Keys always come later in the placement order than their lock,
     which keeps every board solvable; from tier 6 one key tile is itself locked (a chain). */
  const lockOf=Array(W*H).fill(-1),keyOf=Array(W*H).fill(-1),keyP={};   // keyP[K]: the pair (colour and glyph) of the key on tile K
  if(LOCKS){
    const ts=tilesAt(),np=Math.min(tier<3?1:2,Math.floor(ts.length/5)),chain=tier>=6&&ts.length>=14;
    const used=new Set();
    const blocks=L=>{let n=0;for(const t of ts)if(t!==L&&hit(g,rk,t,g[t])===L)n++;return n};
    const lane=i=>{const o=[];for(let X=i%W+AR_D[g[i]][0],Y=((i/W)|0)+AR_D[g[i]][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[g[i]][0],Y+=AR_D[g[i]][1])if(g[Y*W+X]>=0)o.push(Y*W+X);return o};
    const need=i=>{const seen=new Set(),st=[i];while(st.length){const c=st.pop();for(const t of lane(c))if(!seen.has(t)){seen.add(t);st.push(t)}if(lockOf[c]>=0&&!seen.has(lockOf[c])){seen.add(lockOf[c]);st.push(lockOf[c])}}return seen.size};
    const pair=(L,K,p)=>{lockOf[L]=K;keyOf[K]=L;keyP[K]=p;used.add(L);used.add(K)};
    const keyFor=L=>{const dist=k=>Math.abs(k%W-L%W)+Math.abs(((k/W)|0)-((L/W)|0));
      const Ks=ts.filter(k=>ord[k]>ord[L]&&!used.has(k)&&!sw.has(k));if(!Ks.length)return -1;
      return Ks.map(k=>[k,need(k)+(dist(k)>=2?1.5:0)+TR()*1.5]).sort((a,b)=>b[1]-a[1])[0][0]};
    let p=0,lim=np;
    for(;p<lim&&p<AR_KC.length;p++){
      const Ls=ts.filter(i=>!used.has(i)&&!sw.has(i)&&ord[i]<on-2).map(i=>[i,blocks(i)*2+(hit(g,rk,i,g[i])<0?1:0)+TR()*1.6]).sort((a,b)=>b[1]-a[1]);
      let done=false;
      for(const[L]of Ls){const K=keyFor(L);if(K<0)continue;pair(L,K,p);done=true;
        if(chain&&p===0&&p+1<AR_KC.length){const K2=keyFor(K);if(K2>=0){p++;lim++;pair(K,K2,p)}}
        break}
      if(!done)break;
    }
  }
  const locked=(gs,i)=>lockOf[i]>=0&&gs[lockOf[i]]>=0;
  /* the opening position always has at least one free tile: if not, the last-placed tile gets its clear lane back */
  if(!g.some((d,i)=>d>=0&&hit(g,rk,i,d)<0&&!locked(g,i))){
    const T=ord.indexOf(on-1);if(T>=0){if(sw.has(T)){g[T]=d0[T];sw.delete(T)}laneRocks(T,d0[T]).forEach(j=>rk[j]=0)}
  }
  const rk0=rk.slice();
  /* ---- boulders roll: where a boulder at j ends up when shoved in direction d (-1: off the board, j: wedged) ---- */
  const rollTo=(gs,rs,j,d)=>{let X=j%W,Y=(j/W)|0,c=j;for(;;){const nx=X+AR_D[d][0],ny=Y+AR_D[d][1];if(nx<0||ny<0||nx>=W||ny>=H)return -1;const n=ny*W+nx;if(gs[n]>=0||rs[n]>0)return c;X=nx;Y=ny;c=n}};
  const shove=(gs,rs,j,d)=>{const t=rollTo(gs,rs,j,d);
    if(t===j){if(rs[j]===2){rs[j]=3;return{k:'crack',t:j}}rs[j]=0;return{k:'smash',t:j}}
    const v=rs[j];rs[j]=0;if(t<0)return{k:'off',t};rs[t]=v;return{k:'roll',t}};
  /* tiles freed by emptying cell j (at a shove no tile is free, so only the ones that pointed at j can be) */
  const freedAt=(gs,rs,j)=>{let n=0;for(let e=0;e<4;e++)for(let X=j%W+AR_D[e][0],Y=((j/W)|0)+AR_D[e][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[e][0],Y+=AR_D[e][1]){const q=Y*W+X;if(rs[q]>0)break;if(gs[q]>=0){if(gs[q]===(e+2)%4&&hit(gs,rs,q,gs[q])<0&&!locked(gs,q))n++;break}}return n};
  /* how many tiles have cell t as the first thing in their lane */
  const blockedAt=(gs,rs,t)=>{let n=0;for(let e=0;e<4;e++)for(let X=t%W+AR_D[e][0],Y=((t/W)|0)+AR_D[e][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[e][0],Y+=AR_D[e][1]){const j=Y*W+X;if(rs[j]>0)break;if(gs[j]>=0){if(gs[j]===(e+2)%4)n++;break}}return n};
  /* the solver (bot, hint and par): any free tile; else the best boulder shove (one that frees tiles, sends the boulder
     off the board or smashes it, and does not park it in another tile's lane); else turn the swirl closest to an open lane.
     safe: shove only in the lane of the last-placed tile still on the board, which always finishes */
  function pick(gs,rs,rand,safe){
    for(let i=0;i<gs.length;i++)if(gs[i]>=0&&hit(gs,rs,i,gs[i])<0&&!locked(gs,i))return{i,k:'go'};
    if(ROCKS){
      if(safe){let T=-1;for(let i=0;i<gs.length;i++)if(gs[i]>=0&&(T<0||ord[i]>ord[T]))T=i;
        if(T>=0){const j=hit(gs,rs,T,gs[T]);if(j>=0&&rs[j]>0&&!locked(gs,T))return{i:T,k:'push',j}}}
      let best=null,bs=-1e9;
      for(let i=0;i<gs.length;i++)if(gs[i]>=0&&!locked(gs,i)){const j=hit(gs,rs,i,gs[i]);if(j<0||!(rs[j]>0))continue;
        const r2=rs.slice(),m=shove(gs,r2,j,gs[i]);
        const s=10*(r2[j]>0?0:freedAt(gs,r2,j))+(m.k==='off'?6:m.k==='smash'?5:m.k==='roll'?2:1)-(m.k==='roll'?4*blockedAt(gs,r2,m.t):0)+(rand?rand()*3:0);
        if(s>bs){bs=s;best={i,k:'push',j}}}
      if(best)return best;
    }
    if(SWIRL){let b=null,bk=9;for(const i of sw)if(gs[i]>=0){for(let r=1;r<4;r++)if(hit(gs,rs,i,(gs[i]+r)%4)<0){if(r<bk){bk=r;b=i}break}}if(b!=null)return{i:b,k:'turn'}}
    return null;
  }
  const N=g.filter(d=>d>=0).length;
  const sim=(rand,safeAt)=>{const gs=g.slice(),rs=rk.slice();let n=0;
    for(let m;n<3000&&(m=pick(gs,rs,rand,n>=safeAt));n++){if(m.k==='go')gs[m.i]=-1;else if(m.k==='push')shove(gs,rs,m.j,gs[m.i]);else gs[m.i]=(gs[m.i]+1)%4}
    return gs.some(d=>d>=0)?1e9:n};
  let par;
  if(ROCKS){par=Math.min(sim(null,4*N+40),sim(null,0));for(let k=0;k<4;k++)par=Math.min(par,sim(TR,4*N+40))}
  else par=sim(null,1e9);
  const guard=par*2+24;   // past this many moves the bot and the hint switch to the shove that always finishes
  /* stars: the solver's move count, plus room for the twist (a human turns swirls to look, and is new to it on debut) */
  const extra=par-N+(LOCKS?1:0)+(SWIRL?Math.ceil(sw.size/2):0)+(ROCKS?1+(rocksN0()>5?1:0):0)+(tw.size&&tier<=3?1:0);
  function rocksN0(){return rk0.filter(h=>h>0).length}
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
  const LBL=['Up','Right','Down','Left'];
  function tileEl(i){
    const d=g[i],e=el('div','art',(sw.has(i)?AR_SWIRL:'')+`<span class="arf" style="rotate:${d*90}deg">${AR_ARROW}</span>`);
    pos(e,i);e.style.setProperty('--ac',AR_COL[d]);e.dataset.i=i;e._rot=d*90;
    e.setAttribute('role','button');e.setAttribute('aria-label',LBL[d]+' arrow'+(sw.has(i)?', swirl':''));
    if(sw.has(i)){e.classList.add('arsw');e.insertAdjacentHTML('beforeend',`<span class="argh">${AR_ARROW}</span>`)}
    if(keyOf[i]>=0||lockOf[i]>=0)e.insertAdjacentHTML('beforeend','<i class="arhl"></i>');
    if(keyOf[i]>=0){e.classList.add('arky');e.style.setProperty('--kk',AR_KC[keyP[i]]);e.insertAdjacentHTML('beforeend',`<span class="arkey" style="--kc:${AR_KC[keyP[i]]}">${AR_KEY(keyP[i])}</span>`);e.setAttribute('aria-label',e.getAttribute('aria-label')+', carries a key')}
    if(locked(g,i)){e.classList.add('arlkd');e.style.setProperty('--kc',AR_KC[keyP[lockOf[i]]]);e.insertAdjacentHTML('beforeend',`<span class="arlock">${AR_LOCK(keyP[lockOf[i]])}</span>`);e.setAttribute('aria-label',e.getAttribute('aria-label')+', locked')}
    bd.appendChild(e);tiles.set(i,e);return e;
  }
  function rockEl(i){const v=rk[i],e=el('i','arrock'+(v===2?' hp2':v===3?' crk':''),v===2?'<i class="arband"></i>':'');pos(e,i);
    e.style.setProperty('--rr',((i*47)%40-20)+'deg');e.style.setProperty('--rs',.9+((i*13)%7)/60);bd.appendChild(e);rocks.set(i,e);return e}
  function build(){
    tiles.forEach(e=>e.remove());tiles.clear();rocks.forEach(e=>e.remove());rocks.clear();
    rk.forEach((h,i)=>{if(h>0)rockEl(i)});g.forEach((d,i)=>{if(d>=0)tileEl(i)});
  }
  build();
  /* the lock-to-key link shown while a lock or key tile is held */
  const link=LOCKS?el('i','arlink'):null;if(link)bd.appendChild(link);
  function showLink(a,b,cls){if(!link)return;const dx=b%W-a%W,dy=((b/W)|0)-((a/W)|0);pos(link,a);link.style.setProperty('--len',Math.hypot(dx,dy));
    link.style.rotate=Math.atan2(dy,dx)*180/Math.PI+'deg';link.style.setProperty('--kc',AR_KC[keyP[b]]);if(cls==='on')link.classList.add('on');else gfx.pulse(link,'arlkf')}
  /* the tiles pop in as a wave from the middle of the board */
  if(!FL_RM){tiles.forEach((e,i)=>{const dx=i%W-(W-1)/2,dy=((i/W)|0)-(H-1)/2;e.style.animationDelay=(140+Math.hypot(dx,dy)*55)+'ms';e.classList.add('arin')});
    rocks.forEach(e=>{e.style.animationDelay='60ms';e.classList.add('arin')})}
  const ONCE={arin:'arin',arno:'arno',arhit:'arhit',arrkhit:'arrkhit',arshk:'arshk',arkh:'arkh',arfree:'arfree',arspin:'arspin',arrat:'arrat',arglow:'arglow',arlkf:'arlkf'};
  bd.addEventListener('animationend',ev=>{const t=ev.target;if(ev.animationName==='arpop'){t.remove();return}const c=ONCE[ev.animationName];if(c){t.classList.remove(c);if(c==='arin')t.style.animationDelay=''}});
  const left=()=>g.filter(d=>d>=0).length;
  const locksLeft=()=>{let n=0;for(let i=0;i<g.length;i++)if(g[i]>=0&&locked(g,i))n++;return n};
  const rocksLeft=()=>rk.filter(h=>h>0).length;
  function hud(){
    api.moves(moves,s3,s2);
    if(!moves)api.coach(ROCKS?'🪨 Bump a boulder: it rolls until it hits something':LOCKS?'🔒 Free the 🔑 key tile to open its lock':SWIRL?'🌀 A blocked swirl turns instead of bumping':'👆 Tap a tile with a clear path');
    else api.coach(`🏹 ${left()} tiles left`+(LOCKS&&locksLeft()?` · 🔒 ${locksLeft()}`:'')+(ROCKS&&rocksLeft()?` · 🪨 ${rocksLeft()}`:''));
  }
  api.setTip(ROCKS?'Bump a boulder and it rolls on until the next tile, or off the edge. A wedged boulder cracks instead. Clear its run-out first!':LOCKS?'A padlocked tile stays put until the tile with the matching key (same colour and shape) has escaped.':SWIRL?'Swirl tiles turn a quarter clockwise when they are blocked. Hold one to preview the turn.':'Tap a tile and it slides off the way its arrow points. Blocked tiles bump and come back.');
  hud();

  /* ---- a tap ---- (every move changes the state first and commits after, so undo and resume see the move whole) */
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
    if(locked(g,i)){   /* locked: free to try. The padlock rattles and its key tile lights up */
      hud();api.coach('🔒 Locked! Its 🔑 key tile must escape first');
      if(!quiet){sfx.arRattle();buzz([10,30,10])}
      if(e){gfx.pulse(e,'arshk');const lk=e.querySelector('.arlock');if(lk)gfx.pulse(lk,'arrat');const k=tiles.get(lockOf[i]);if(k){gfx.pulse(k,'arkh');const h=k.querySelector('.arhl');if(h)gfx.pulse(h,'arglow')}showLink(i,lockOf[i])}
      return true;
    }
    const isRock=rk[ob]>0;
    if(sw.has(i)&&!isRock){   /* a blocked swirl turns a quarter clockwise */
      moves++;g[i]=(d+1)%4;api.commit();hud();
      const open=hit(g,rk,i,g[i])<0;
      if(!quiet){sfx.arTurn(open);buzz(8);api.coach(open?'🌀 Turned! Its lane is open now':'🌀 Turned! Still blocked: tap again, or clear the way')}
      if(e){e._rot+=90;e.style.setProperty('--ac',AR_COL[g[i]]);const f=e.querySelector('.arf');if(f)f.style.rotate=e._rot+'deg';
        e.setAttribute('aria-label',LBL[g[i]]+' arrow, swirl');gfx.pulse(e,'arspin');
        const s=e.querySelector('.arsv');if(s)wa(s,[{transform:'rotate(0deg)'},{transform:'rotate(90deg)'}],{duration:420,easing:'cubic-bezier(.3,1.5,.5,1)'});
        if(!FL_RM&&!quiet){const[cx,cy]=centerOf(e);flRing(cx,cy,open?'#7dffb0':'#3ee0c8',70,420);if(open)flBurst(cx,cy,'#3ee0c8',Q.tier==='low'?4:8,.5)}}
      return true;
    }
    /* blocked: slide up to the tile (or boulder) in the way and bump it. A boulder is shoved along */
    moves++;
    const sv=isRock?shove(g,rk,ob,d):null;
    if(!isRock)combo=0;
    api.commit();hud();
    if(!isRock)api.meh();
    const k=Math.max(Math.abs(ob%W-x),Math.abs(((ob/W)|0)-y)),[dx,dy]=AR_D[d];
    if(!quiet){if(!isRock)sfx.bonk();buzz([8,20,8])}
    const re=isRock?rocks.get(ob):null;
    if(re){rocks.delete(ob);if(sv.k==='roll'){rocks.set(sv.t,re);pos(re,sv.t)}else if(sv.k!=='crack')re.classList.add('argone');else rocks.set(ob,re)}
    let T=0;
    if(!FL_RM&&e){
      const c=cellStride(e),dist=(k-1)*c+c*.28;T=(280+k*55)*.42;
      wa(e,[{translate:'0 0'},{translate:`${dx*dist}px ${dy*dist}px`,offset:.42,easing:'cubic-bezier(.5,0,.9,.5)'},{translate:`${dx*(dist-6)}px ${dy*(dist-6)}px`,offset:.55},{translate:'0 0'}],{duration:280+k*55,easing:'cubic-bezier(.2,.8,.3,1.2)'});
      if(!isRock){gfx.pulse(e,'arno');const be=tiles.get(ob);if(be)setTimeout(()=>{if(!be.isConnected)return;gfx.pulse(be,'arhit');be.style.setProperty('--hx',dx*5+'px');be.style.setProperty('--hy',dy*5+'px')},T)}
    }
    if(re)rockFx(re,ob,sv,dx,dy,T,quiet,e);
    return true;
  }
  /* a shoved boulder: it rolls (and stops with a thud or drops off the board), or it is wedged and cracks or smashes */
  function rockFx(re,j,sv,dx,dy,T,quiet,te){
    const c=te?cellStride(te):40;
    if(sv.k==='roll'||sv.k==='off'){
      const n=sv.k==='roll'?Math.abs(sv.t%W-j%W)+Math.abs(((sv.t/W)|0)-((j/W)|0)):(dx>0?W-1-j%W:dx<0?j%W:dy>0?H-1-((j/W)|0):(j/W)|0)+1;
      const spin=(dx+dy)*n*85;
      if(!quiet){setTimeout(()=>sfx.arRoll(n,sv.k==='off'),T);api.coach(sv.k==='off'?'🪨 Rolled right off the board!':`🪨 Rolled ${n} cell${n>1?'s':''}. It stops at the next tile`)}
      if(FL_RM){if(sv.k==='off')re.remove();return}
      if(sv.k==='roll'){
        wa(re,[{transform:`translate(${-dx*n*c}px,${-dy*n*c}px) rotate(${-spin}deg)`},{transform:`translate(${dx*3}px,${dy*3}px) rotate(${spin>0?6:-6}deg)`,offset:.82},{transform:'none'}],{duration:180+n*70,delay:T,easing:'cubic-bezier(.35,.6,.4,1)',fill:'backwards'});
        setTimeout(()=>{if(re.isConnected&&!quiet){const[cx,cy]=centerOf(re);flBurst(cx,cy,'#9c8c7a',Q.tier==='low'?3:6,.4)}},T+180+n*70);
      }else{
        const a=gfx.anim(re,[{transform:'none',opacity:1},{transform:`translate(${dx*(n-.3)*c}px,${dy*(n-.3)*c}px) rotate(${spin}deg)`,opacity:1,offset:.7},{transform:`translate(${dx*(n+.4)*c}px,${dy*(n+.4)*c+c*.3}px) rotate(${spin*1.2}deg) scale(.45)`,opacity:0}],{duration:240+n*70,delay:T,easing:'cubic-bezier(.4,0,.7,.6)',fill:'both'});
        if(a)a.onfinish=()=>re.remove();else re.remove();
      }
      return;
    }
    setTimeout(()=>{
      if(!re.isConnected)return;
      if(sv.k==='crack'){   // a banded boulder: the iron band snaps off and a crack runs through it
        if(!quiet){api.coach('🪨 Wedged! It cracked: one more bump smashes it');sfx.arCrack()}
        re.classList.remove('hp2');re.classList.add('crk');re.style.setProperty('--hx',dx*4+'px');re.style.setProperty('--hy',dy*4+'px');gfx.pulse(re,'arrkhit');
        const b=re.querySelector('.arband');
        if(b){if(FL_RM)b.remove();else{const a=gfx.anim(b,[{transform:'none',opacity:1},{transform:`translate(${dx*10+8}px,-14px) rotate(${dx>=0?28:-28}deg)`,opacity:1,offset:.4},{transform:`translate(${dx*16+14}px,22px) rotate(${dx>=0?70:-70}deg)`,opacity:0}],{duration:520,easing:'cubic-bezier(.3,.2,.6,1)',fill:'forwards'});if(a)a.onfinish=()=>b.remove();else b.remove()}}
        if(!FL_RM&&!quiet){const[cx,cy]=centerOf(re);flBurst(cx,cy,'#a3978a',Q.tier==='low'?3:5,.4)}
        return;
      }
      /* smashed: the boulder bursts into chunks that tumble away */
      if(!quiet){sfx.arCrumble();buzz([14,20,24]);api.coach('💥 Wedged boulder smashed!')}
      if(FL_RM){re.remove();return}
      const[cx,cy]=centerOf(re);flBurst(cx,cy,'#8e7f6f',Q.tier==='low'?4:9,.7);
      const nC=Q.tier==='low'?3:4;
      for(let q=0;q<nC;q++){const ch=el('i','archunk');pos(ch,j);ch.style.setProperty('--q',q);bd.appendChild(ch);
        const ang=(q/nC)*Math.PI*2+.6+dx*.4,r=c*(.45+.15*(q%2));
        const a=gfx.anim(ch,[{transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1},{transform:`translate(${Math.cos(ang)*r}px,${Math.sin(ang)*r-c*.25}px) rotate(${90+q*70}deg) scale(.9)`,opacity:1,offset:.45},
          {transform:`translate(${Math.cos(ang)*r*1.3}px,${Math.sin(ang)*r+c*.55}px) rotate(${180+q*90}deg) scale(.6)`,opacity:0}],{duration:560+q*40,easing:'cubic-bezier(.3,.5,.6,1)',fill:'forwards'});
        if(a)a.onfinish=()=>ch.remove();else ch.remove()}
      const a=gfx.anim(re,[{transform:'scale(1)',opacity:1},{transform:'scale(1.15)',opacity:1,offset:.3},{transform:'scale(.4)',opacity:0}],{duration:260,easing:'ease-in',fill:'forwards'});
      if(a)a.onfinish=()=>re.remove();else re.remove();
    },T);
  }
  /* the key of an escaped tile flies over to its lock in a high arc (a faint trail behind it), and the padlock bursts open */
  function keyFly(K,L,eK0){
    const kc=AR_KC[keyP[K]],eL=tiles.get(L);
    const open=()=>{if(!eL||!eL.isConnected||tiles.get(L)!==eL)return;
      eL.classList.remove('arlkd');eL.setAttribute('aria-label',eL.getAttribute('aria-label').replace(', locked',''));
      const lk=eL.querySelector('.arlock');if(lk){if(FL_RM)lk.remove();else lk.classList.add('arpop')}
      gfx.pulse(eL,'arfree');const h=eL.querySelector('.arhl');if(h)gfx.pulse(h,'arglow');sfx.unlock();buzz([10,24,10]);
      if(!FL_RM){const[cx,cy]=centerOf(eL);flBurst(cx,cy,kc,Q.tier==='low'?6:12,.8);flRing(cx,cy,kc,90,500)}
      if(!api.over())api.coach(locked(g,L)?'🔓 One lock open, but this tile has another':'🔓 Unlocked! That tile can go now')};
    if(FL_RM||!eK0){open();return}
    const c=cellStride(eK0),kx=(L%W-K%W)*c,ky=(((L/W)|0)-((K/W)|0))*c;
    const lift=-Math.max(c*.85,Math.min(c*1.6,24+Math.hypot(kx,ky)*.3));
    const kf=[{translate:'0 0',scale:.6,opacity:0,rotate:'0deg'},{translate:`${kx*.15}px ${ky*.15+lift*.6}px`,scale:1.3,opacity:1,offset:.22},
      {translate:`${kx*.6}px ${ky*.6+lift}px`,scale:1.15,offset:.6,rotate:'200deg'},{translate:`${kx}px ${ky-c*.22}px`,scale:.75,opacity:1,rotate:'360deg'}];
    const trail=Q.tier==='low'?0:2;
    for(let q=trail;q>=0;q--){const f=el('i','arkfly'+(q?' artrl':''),AR_KEY(keyP[K]));pos(f,K);f.style.setProperty('--kc',kc);bd.appendChild(f);
      const a=f.animate(q?kf.map(o=>({...o,opacity:o.opacity===undefined?undefined:o.opacity*(.45/q)})).map(o=>{if(o.opacity===undefined)delete o.opacity;return o}):kf,{duration:600,delay:q*55,easing:'cubic-bezier(.4,0,.4,1)',fill:'both'});
      a.onfinish=()=>{f.remove();if(!q)open()}}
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
  const unlane=()=>{lane.forEach(e=>e.classList.remove('arl','arlx','arlr','arlrr','arlt','arbk','arpv'));lane=[];if(link)link.classList.remove('on')};
  /* light the lane from cell i in direction d with class cls, up to the first tile or boulder (returned) */
  const light=(i,d,cls)=>{for(let X=i%W+AR_D[d][0],Y=((i/W)|0)+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1]){const j=Y*W+X;
      if(g[j]>=0||rk[j]>0)return j;if(dots[j]){dots[j].classList.add(cls);lane.push(dots[j])}}return -1};
  const mark=j=>{const b=tiles.get(j)||rocks.get(j);if(b){b.classList.add('arbk');lane.push(b)}};
  bd.addEventListener('pointerdown',ev=>{
    unlane();
    if(ev.target.closest('.arrock')&&!api.over()){api.coach('🪨 Bump a tile into a boulder to shove it');return}
    const t=ev.target.closest('.art');if(!t||t.classList.contains('argo')||api.over())return;
    const i=+t.dataset.i,d=g[i];if(d<0)return;
    const ob=hit(g,rk,i,d),isRock=ob>=0&&rk[ob]>0;
    if(link&&(locked(g,i)||(keyOf[i]>=0&&g[keyOf[i]]>=0))){showLink(locked(g,i)?i:keyOf[i],locked(g,i)?lockOf[i]:i,'on')}
    if(sw.has(i)&&ob>=0&&!isRock&&!locked(g,i)){   // a swirl that will turn: a ghost arrow at its next direction and that lane
      const nd=(d+1)%4,gh=t.querySelector('.argh');if(gh)gh.style.rotate=(t._rot+90)+'deg';t.classList.add('arpv');lane.push(t);
      const j=light(i,nd,hit(g,rk,i,nd)<0?'arlt':'arlx');if(j>=0)mark(j);return}
    const j=light(i,d,free(i)?'arl':isRock&&!locked(g,i)?'arlr':'arlx');   // amber: a lane that ends on a boulder this tile will shove
    if(j<0)return;mark(j);
    if(isRock&&!locked(g,i)){const to=rollTo(g,rk,j,d);if(to!==j){for(let X=j%W+AR_D[d][0],Y=((j/W)|0)+AR_D[d][1];X>=0&&Y>=0&&X<W&&Y<H;X+=AR_D[d][0],Y+=AR_D[d][1]){const q=Y*W+X;if(dots[q]){dots[q].classList.add('arlrr');lane.push(dots[q])}if(q===to)break}}}
  });
  ['pointerup','pointercancel','pointerleave'].forEach(n=>bd.addEventListener(n,unlane));
  bd.addEventListener('click',ev=>{const t=ev.target.closest('.art');if(!t||t.classList.contains('argo'))return;tap(+t.dataset.i)});
  function clearHint(){bd.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'))}

  return{
    destroy(){if(sro)sro.disconnect()},
    snap:()=>JSON.stringify(ROCKS?{g,moves,rk}:{g,moves}),
    restore(s){const o=JSON.parse(s);g=o.g;moves=o.moves;rk=Array.isArray(o.rk)&&o.rk.length===W*H?o.rk.slice():rk0.slice();g.forEach((d,i)=>{if(d>=0)rk[i]=0});
      combo=0;wrap.classList.remove('won');unlane();bd.querySelectorAll('.art,.artrail,.arrock,.arkfly,.archunk').forEach(e=>e.remove());tiles.clear();rocks.clear();build();hud()},
    hint(){const m=pick(g,rk,null,moves>guard);if(!m)return false;clearHint();api.flash(tiles.get(m.i),3200);
      let tx='💡 Tap the glowing tile';
      if(m.k==='turn')tx='💡 Tap the glowing swirl to turn it';
      else if(m.k==='push'){const to=rollTo(g,rk,m.j,g[m.i]);tx=to<0?'💡 Bump the glowing tile: its boulder rolls off the board':to===m.j?'💡 Bump the glowing tile to crack the wedged boulder':'💡 Bump the glowing tile to shove its boulder along'}
      api.coach(tx);return true},
    _bot(){const m=pick(g,rk,null,moves>guard);if(!m)return false;return tap(m.i,true)},
    _tap:i=>tap(i)
  };
};
