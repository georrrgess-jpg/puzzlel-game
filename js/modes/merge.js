'use strict';
/* ---------- Merge Bloom: drag two matching plants together to grow the next stage ----------
   After every merge one new seed appears (position chosen deterministically from the move count), so a level always
   plays the same and the greedy "merge the highest pair" bot gives an exact par. */
const MB_MAX=7,MB_NAMES=['','Seed','Sprout','Sapling','Bud','Flower','Blossom','Golden tree'];
/* seven growth stages drawn as inline SVG (64×64). Gradients live once in a hidden <svg> so every icon can share them. */
(function(){
  if(document.getElementById('mbDefs'))return;
  const d=document.createElement('div');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML=`<svg id="mbDefs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="mbSeed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0c98c"/><stop offset="1" stop-color="#8a5a2b"/></linearGradient>
    <linearGradient id="mbLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8f58a"/><stop offset="1" stop-color="#2fa84f"/></linearGradient>
    <linearGradient id="mbStem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fd35a"/><stop offset="1" stop-color="#2c8a3a"/></linearGradient>
    <radialGradient id="mbPink" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffe3ee"/><stop offset=".55" stop-color="#ff8fba"/><stop offset="1" stop-color="#e0407e"/></radialGradient>
    <radialGradient id="mbLilac" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#f1e6ff"/><stop offset=".55" stop-color="#b99bff"/><stop offset="1" stop-color="#7a4fe0"/></radialGradient>
    <radialGradient id="mbYel" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fffbd0"/><stop offset=".6" stop-color="#ffd23d"/><stop offset="1" stop-color="#e09a00"/></radialGradient>
    <radialGradient id="mbGold" cx=".4" cy=".25" r=".95"><stop offset="0" stop-color="#fff8c8"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#c47a00"/></radialGradient>
    <linearGradient id="mbRock" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#d4cabd"/><stop offset=".5" stop-color="#9a8f84"/><stop offset="1" stop-color="#5e544c"/></linearGradient>
    <linearGradient id="mbSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a46"/><stop offset="1" stop-color="#5a3820"/></linearGradient>
  </defs></svg>`;
  document.body.appendChild(d);
})();
const mbPetals=(n,rx,ry,cy,fill,r0=0,cx0=32,cy0=32)=>[...Array(n)].map((_,i)=>`<ellipse cx="${cx0}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${r0+i*360/n} ${cx0} ${cy0})"/>`).join('');
const MB_SVG=[null,
  /*1*/`<path d="M32 9c11 9 16 21 13 32-2 8-8 14-13 14S21 49 19 41C16 30 21 18 32 9z" fill="url(#mbSeed)"/><path d="M32 19c4 7 5 14 2 22" fill="none" stroke="#ffffff55" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="26.5" cy="27" rx="3" ry="6.4" fill="#ffffff55" transform="rotate(14 26.5 27)"/>`,
  /*2*/`<ellipse cx="32" cy="53" rx="17" ry="5.5" fill="url(#mbSoil)"/><path d="M32 53C32 46 32 41 32 35" fill="none" stroke="url(#mbStem)" stroke-width="3.6" stroke-linecap="round"/><path d="M32 38c-10-1-15-8-15-16 9 0 15 6 15 16z" fill="url(#mbLeaf)"/><path d="M32 42c10-1 14-7 14-14-9 0-14 5-14 14z" fill="url(#mbLeaf)"/><path d="M32 38c-4-5-8-9-14-16" fill="none" stroke="#ffffff50" stroke-width="1.4"/>`,
  /*3*/`<ellipse cx="32" cy="55" rx="17" ry="5" fill="url(#mbSoil)"/><path d="M32 55C32 44 32 30 32 14" fill="none" stroke="url(#mbStem)" stroke-width="3.8" stroke-linecap="round"/><path d="M32 46c-11 0-16-7-16-14 9 0 16 5 16 14z" fill="url(#mbLeaf)"/><path d="M32 38c11 0 16-7 16-14-9 0-16 5-16 14z" fill="url(#mbLeaf)"/><path d="M32 28c-9 0-13-6-13-12 8 0 13 4 13 12z" fill="url(#mbLeaf)"/><path d="M32 22c6-3 9-7 9-13-6 1-9 5-9 13z" fill="url(#mbLeaf)"/>`,
  /*4*/`<ellipse cx="32" cy="55" rx="16" ry="5" fill="url(#mbSoil)"/><path d="M32 55V34" fill="none" stroke="url(#mbStem)" stroke-width="3.8" stroke-linecap="round"/><path d="M32 49c-10 0-14-6-14-12 8 0 14 4 14 12z" fill="url(#mbLeaf)"/><path d="M32 45c10 0 14-6 14-12-8 0-14 4-14 12z" fill="url(#mbLeaf)"/><path d="M32 8c9 6 11 15 9 22-1 5-5 7-9 7s-8-2-9-7c-2-7 0-16 9-22z" fill="url(#mbPink)"/><path d="M32 11v22M26.5 20c3 5 4 10 5.5 16M37.5 20c-3 5-4 10-5.5 16" fill="none" stroke="#ffffff70" stroke-width="1.6" stroke-linecap="round"/><path d="M24 36c3 4 8 5 8 5s5-1 8-5c-3 0-6 1-8 1s-5-1-8-1z" fill="url(#mbLeaf)"/>`,
  /*5*/`<path d="M32 58V38" fill="none" stroke="url(#mbStem)" stroke-width="3.8" stroke-linecap="round"/><path d="M32 52c-9 0-13-5-13-11 8 0 13 4 13 11z" fill="url(#mbLeaf)"/>${mbPetals(5,8,11.5,16,'url(#mbPink)',0,32,27)}<circle cx="32" cy="27" r="7.2" fill="url(#mbYel)"/><circle cx="29.5" cy="24.5" r="2.2" fill="#ffffff90"/>`,
  /*6*/`${mbPetals(8,6.4,13,12,'url(#mbLilac)',22.5)}${mbPetals(6,6.6,10,19,'url(#mbPink)',0)}<circle cx="32" cy="32" r="8.4" fill="url(#mbYel)"/><circle cx="28.5" cy="28.5" r="2.6" fill="#ffffffa0"/><circle cx="35" cy="34.5" r="1.3" fill="#c47a00"/><circle cx="29.5" cy="35.5" r="1.1" fill="#c47a00"/><circle cx="35.5" cy="29.5" r="1.1" fill="#c47a00"/>`,
  /*7*/`<circle cx="32" cy="30" r="28" fill="#ffd16622"/><rect x="28.8" y="38" width="6.6" height="19" rx="3" fill="url(#mbSeed)"/><circle cx="32" cy="24" r="16" fill="url(#mbGold)"/><circle cx="19.5" cy="31" r="11.5" fill="url(#mbGold)"/><circle cx="44.5" cy="31" r="11.5" fill="url(#mbGold)"/><ellipse cx="26" cy="17" rx="6" ry="3.6" fill="#ffffff80" transform="rotate(-24 26 17)"/><path d="M50 12l1.6 3.6L55 17l-3.4 1.4L50 22l-1.6-3.6L45 17l3.4-1.4z" fill="#fff"/><path d="M12 20l1.1 2.5L16 23.6l-2.4 1L12 27l-1.1-2.4L8 23.6l2.4-1z" fill="#fff"/><path d="M52 44l1 2.2 2.4.9-2.4.9L52 50l-1-2.2-2.4-.9 2.4-.9z" fill="#fff"/>`
];
const mbIcon=s=>`<svg viewBox="0 0 64 64" class="mbi">${MB_SVG[s]}</svg>`;
registerMode('merge',{name:'Merge Bloom',icon:'🌸',col:'#e45bc4',tip:'Drag a plant onto a matching one to merge them into the next stage. Grow the goal plant!'},{
  goal:'Grow the plant shown at the top.',
  steps:['Drag a plant onto an identical one. They merge into the next stage.','Every merge plants a new seed, so there is always something to grow.','Keep growing one plant: seed → sprout → sapling → bud → flower and beyond.'],
  demo:()=>htStage(`<div class="mgd"><span class="mgdc">${mbIcon(1)}${HT_F}</span><span class="mgdc">${mbIcon(1)}</span><span class="mgdc"></span></div>`,
    `<div class="mgd"><span class="mgdc"></span><span class="mgdc pop">${mbIcon(2)}</span><span class="mgdc">${mbIcon(1)}</span></div>`,'Drag a seed onto the other seed','They grow into a sprout!')
});

/* ---------- level twists (world 2 on): each one changes what the garden asks of you ----------
   rocks: boulders sit in the bed; a merge whose TARGET cell is next to a rock cracks it (two-hit boulders from tier 3),
          and every rock must be cleared, so where you merge (and which twin you drag) matters.
   frost: some plants start frozen solid. They cannot be dragged, only merged INTO with a matching plant, which thaws them;
          the garden wins once the goal is grown and the ice is gone.
   order: a florist's ticket replaces the ladder: each plant on it is picked (and leaves the bed) the moment a merge grows
          that stage, so the board breathes and the order of growth matters. */
registerTwist('merge',{id:'rocks',name:'Rocky Soil',ic:'🪨',col:'#b8a48c',desc:'Merge right next to a rock to crack it: clear every rock to win.',noun:'Rocks'});
registerTwist('merge',{id:'frost',name:'Frost Garden',ic:'🧊',col:'#7fd8ff',desc:'Frozen plants cannot move: drag a matching plant onto one to thaw it.',noun:'Frost'});
registerTwist('merge',{id:'order',name:'Florist Order',ic:'💐',col:'#ff8fba',desc:'Grow each plant on the order ticket: it is picked the moment it grows.',noun:'Bouquets'});
const mbRock=hp=>`<svg viewBox="0 0 64 64" class="mbi mbrock"><ellipse cx="32" cy="55" rx="24" ry="5.5" fill="#00000055"/>
  <path d="M9 47c-3-9 1-19 9-24 4-9 15-13 24-9 10 2 15 11 14 20 3 7 0 14-8 16H17c-5 0-7-1-8-3z" fill="url(#mbRock)"/>
  <path d="M18 23c4-7 13-10 21-8" fill="none" stroke="#ffffff70" stroke-width="3" stroke-linecap="round"/>
  <path d="M46 49c5-2 8-6 8-11" fill="none" stroke="#00000030" stroke-width="3" stroke-linecap="round"/>
  ${hp>=2?`<path d="M13 44c4-5 9-4 12-1-4 3-9 4-12 1z" fill="#6fbf5a"/><path d="M38 15c5-2 9 0 11 3-4 1-8 1-11-3z" fill="#7fd060"/><circle cx="24" cy="34" r="2.4" fill="#00000026"/><circle cx="41" cy="38" r="1.8" fill="#00000026"/>`
  :`<path d="M33 15l-3 9 6 6-5 9 4 7" fill="none" stroke="#2a2420" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M36 30l8 2 4 6M31 39l-9 3" fill="none" stroke="#2a2420" stroke-width="2" stroke-linecap="round"/><path d="M34 16l-3 9 6 6" fill="none" stroke="#ffffff40" stroke-width="1" transform="translate(1.5 0)"/>`}</svg>`;
/* the florist's orders by tier: total growth is close to the classic goal of the same tier (picked plants free the bed) */
const MB_ORD=[[3,4],[3,4],[2,3,4],[3,4,4],[2,4,5],[3,4,5],[3,4,5],[3,5,5],[4,4,5],[3,4,5,5],[3,4,5,5],[4,4,5,5],[4,4,5,5],[3,4,6]];
const MB_GOALS=[{G:4,c:1},{G:5,c:1},{G:4,c:2},{G:6,c:1},{G:5,c:2}];
MAKERS.merge=function({R,tier,level,board,api,twist,TR}){
  const TW=twist==='rocks'||twist==='frost'||twist==='order'?twist:null;TR=TR||R;
  const n=tier<4?4:5,CELLS=n*n,goal=MB_GOALS[clamp(Math.floor(tier/2),0,MB_GOALS.length-1)];
  const salt=hashSeed(level||7,31);
  const NB=[...Array(CELLS)].map((_,i)=>{const x=i%n,y=(i/n)|0,o=[];if(y>0)o.push(i-n);if(x>0)o.push(i-1);if(x<n-1)o.push(i+1);if(y<n-1)o.push(i+n);return o});
  /* ---- pure rules (also used by the par bot). A garden state is {g: plant stage per cell, s: rock hits left per cell
     (rocks), f: frozen flags (frost), o: filled order slots (order)}; the twist fields are null on classic levels ---- */
  let ORD=null;   // order stages (order twist)
  const free=(st,i)=>!st.g[i]&&!(st.s&&st.s[i]);
  const hasPair=st=>{const g=st.g,f=st.f;
    if(!f){const seen={};for(const v of g)if(v&&v<MB_MAX){if(seen[v])return true;seen[v]=1}return false}
    const all={},mv={};g.forEach((v,i)=>{if(v&&v<MB_MAX){all[v]=(all[v]||0)+1;if(!f[i])mv[v]=1}});for(const v in all)if(all[v]>=2&&mv[v])return true;return false};
  function spawnOn(st,mv){
    const g=st.g,empty=[];g.forEach((v,i)=>{if(free(st,i))empty.push(i)});
    if(empty.length){
      const h=hashSeed(mv*131+7,salt),cell=empty[h%empty.length];g[cell]=tier>=3&&(h>>5)%5===0?2:1;
    }
    if(!hasPair(st)){ // never leave the player stuck: a twin of the lowest (movable) plant appears
      const low=Math.min(...g.filter((v,i)=>v&&v<MB_MAX&&!(st.f&&st.f[i])));const e2=[];g.forEach((v,i)=>{if(free(st,i))e2.push(i)});
      const lv=isFinite(low)?low:TW?1:0;
      if(e2.length&&lv)g[e2[hashSeed(mv*17+3,salt)%e2.length]]=lv;
    }
  }
  const grown=st=>st.g.filter(v=>v>=goal.G).length>=goal.c;
  const rocksLeft=st=>st.s?st.s.reduce((a,h)=>a+(h>0),0):0,iceLeft=st=>st.f?st.f.reduce((a,x)=>a+x,0):0;
  const done=st=>st.o?st.o.every(Boolean):grown(st)&&!rocksLeft(st)&&!iceLeft(st);
  const maxNeed=st=>{let m=0;st.o.forEach((x,j)=>{if(!x&&ORD[j]>m)m=ORD[j]});return m};
  /* one merge of a onto b (b is the target cell), then the new seed: returns what happened, for the effects */
  function step(st,a,b,mv){
    const g=st.g,nv=g[a]+1,ev={nv,chips:[],thaw:false,slot:-1};
    g[b]=nv;g[a]=0;
    if(st.f){ev.thaw=!!st.f[b];st.f[b]=0;st.f[a]=0}
    if(st.s)for(const j of NB[b])if(st.s[j]>0){st.s[j]--;ev.chips.push(j)}
    if(st.o){const k=ORD.findIndex((x,j)=>x===nv&&!st.o[j]);if(k>=0){st.o[k]=1;g[b]=0;ev.slot=k}}
    ev.won=done(st);if(!ev.won)spawnOn(st,mv);
    return ev;
  }
  function pick(st){ // merge the highest pair below the goal stage (keeps growing one plant)
    if(TW)return pickT(st);
    const g=st.g;
    for(let v=Math.min(goal.G-1,MB_MAX-1);v>=1;v--){const at=[];g.forEach((x,i)=>{if(x===v)at.push(i)});if(at.length>=2)return[at[0],at[1]]}
    for(let v=MB_MAX-1;v>=1;v--){const at=[];g.forEach((x,i)=>{if(x===v)at.push(i)});if(at.length>=2)return[at[0],at[1]]}
    return null;
  }
  /* twist bot: still grows the highest useful pair, but thawing a frozen twin, cracking a rock next to the target cell and
     stopping at the stages the order wants come first */
  function pickT(st){
    const g=st.g,rl=rocksLeft(st)>0,mn=st.o?maxNeed(st):0;let best=null,bs=-1e9;
    for(let a=0;a<CELLS;a++){const v=g[a];if(!v||v>=MB_MAX||(st.f&&st.f[a]))continue;
      for(let b=0;b<CELLS;b++){if(b===a||g[b]!==v)continue;
        let sc=st.o?(v+1<=mn?v*10+(ORD.some((x,j)=>x===v+1&&!st.o[j])?5:0):v-100):(v<goal.G?v*10:v-100);
        if(st.f&&st.f[b])sc+=500;
        if(rl){let c=0;for(const j of NB[b])if(st.s[j]>0)c++;sc+=c*200}
        if(sc>bs){bs=sc;best=[a,b]}}}
    return best;
  }
  const cp=st=>({g:st.g.slice(),s:st.s&&st.s.slice(),f:st.f&&st.f.slice(),o:st.o&&st.o.slice()});
  const simPar=st0=>{const sim=cp(st0);let par=0;while(!done(sim)&&par<700){const p=pick(sim);if(!p)break;step(sim,p[0],p[1],++par)}return done(sim)||!TW?par:-1};
  /* ---- initial garden ---- */
  function fill(G,skip){
    const cells=[...Array(CELLS).keys()].filter(i=>!skip||!skip[i]),c0=Math.floor((skip?cells.length:CELLS)*.5);
    shuffle(cells,R).slice(0,c0).forEach(i=>{const r=R();G[i]=tier>=3&&r<.06?3:tier>=1&&r<.2?2:1});
    if(!hasPair({g:G})){const e=G.findIndex((v,i)=>!v&&!(skip&&skip[i]));const low=Math.min(...G.filter(Boolean));G[e]=low}
  }
  let st,par=0,K=0;
  if(!TW){const G=Array(CELLS).fill(0);fill(G);st={g:G,s:null,f:null,o:null};par=simPar(st)}
  else{
    /* intensity grows with the tier; a board the bot cannot finish is re-rolled, and after a few misses it gets one obstacle fewer */
    K=TW==='rocks'?Math.min(n===4?3:6,2+(tier>>2)):TW==='frost'?Math.min(n===4?4:6,3+(tier>>2)):0;
    if(TW==='order'){ORD=MB_ORD[clamp(tier,0,MB_ORD.length-1)].slice();if(ORD.length>2&&TR()<.5){const j=Math.floor(TR()*(ORD.length-1));ORD[j]=clamp(ORD[j]+(TR()<.5?-1:1),2,ORD[ORD.length-1])}ORD.sort((a,b)=>a-b)}
    for(let tries=0;;tries++){
      const k=Math.max(0,K-Math.floor(tries/5)),G=Array(CELLS).fill(0);let s=null,f=null;
      if(TW==='rocks'){
        s=Array(CELLS).fill(0);const big=tier<3?0:Math.min(k,Math.floor((tier-1)/3));
        const order=shuffle([...Array(CELLS).keys()],TR);let put=0;
        for(const i of order){if(put>=k)break;s[i]=1;if(NB.every((nb,j)=>!s[j]||nb.some(x=>!s[x]))&&NB[i].some(x=>!s[x]))put++;else s[i]=0}
        shuffle(s.map((h,i)=>h?i:-1).filter(i=>i>=0),TR).slice(0,big).forEach(i=>s[i]=2);
        fill(G,s);
      }else{
        fill(G);
        if(TW==='frost'){
          /* frozen plants are small (seeds and sprouts, a sapling now and then from tier 6): thawing them costs moves, it does not hand out growth */
          f=Array(CELLS).fill(0);
          const plants=shuffle(G.map((v,i)=>v?i:-1).filter(i=>i>=0),TR);
          plants.slice(0,Math.min(k,plants.length-2)).forEach(i=>{f[i]=1;const r=TR();G[i]=tier>=6&&r<.25?3:r<.55?2:1});
          if(!hasPair({g:G,f})){const low=Math.min(...G.filter((v,i)=>v&&!f[i]));const e=G.findIndex(v=>!v);if(e>=0)G[e]=low}
        }
      }
      st={g:G,s,f,o:ORD?ORD.map(()=>0):null};par=simPar(st);
      if(par>=0||k===0&&tries>40)break;
    }
  }
  if(par<0)par=60;
  const s3=par+4+Math.floor(par*.3),s2=Math.ceil(par*1.8)+6;
  const st0=cp(st);
  let G=st.g,moves=0,sel=-1,shown=Array(CELLS).fill(-1);
  const keyOf=i=>G[i]+(st.s?st.s[i]*16:0)+(st.f&&st.f[i]?64:0);

  /* ---- DOM ---- */
  const wrap=el('div','mgw'+(TW?' tw-'+TW:''));
  const ladder=el('div','mgl'+(TW==='order'?' mgord':''));
  if(TW==='order')ladder.innerHTML=`<span class="mgt">Order</span>${ORD.map((s,j)=>`<span class="mgos" data-k="${j}">${mbIcon(s)}<b>✓</b></span>`).join('')}`;
  else ladder.innerHTML=`<span class="mgt">Grow</span>${[...Array(goal.G)].map((_,k)=>`<span class="mgs" data-s="${k+1}">${mbIcon(k+1)}</span>${k<goal.G-1?'<i class="mga">›</i>':''}`).join('')}<span class="mgx">${goal.c>1?`×${goal.c}`:''}</span>${TW==='rocks'||TW==='frost'?`<span class="mgtc">${TW==='rocks'?'🪨':'🧊'}<b></b></span>`:''}`;
  const grid=el('div','mgb glass');grid.style.gridTemplateColumns=`repeat(${n},1fr)`;
  const cells=[...Array(CELLS)].map((_,i)=>{const c=el('div','mg');c.dataset.i=i;grid.appendChild(c);return c});
  wrap.append(ladder,grid);board.appendChild(wrap);api.stagger(cells,22);
  const stageEls=$$('.mgs',ladder),slotEls=$$('.mgos',ladder),tcB=$('.mgtc b',ladder);if(stageEls.length)stageEls[stageEls.length-1].classList.add('mgoal');
  const total=TW==='rocks'?st0.s.reduce((a,h)=>a+(h>0),0):TW==='frost'?iceLeft(st0):0;

  function render(){
    cells.forEach((c,i)=>{
      const k=keyOf(i);
      if(shown[i]!==k){shown[i]=k;
        const rk=st.s&&st.s[i],ice=st.f&&st.f[i];
        c.innerHTML=rk?`<div class="mgi mgrk">${mbRock(rk)}</div>`:G[i]?`<div class="mgi">${mbIcon(G[i])}</div>${ice?'<i class="mgice"></i>':''}`:'';
        c.classList.toggle('full',!!G[i]);c.dataset.s=G[i]||'';
        if(st.s)c.classList.toggle('rock',!!rk);if(st.f)c.classList.toggle('ice',!!ice);
      }
      c.classList.toggle('sel',i===sel);
      if(st.s)c.classList.toggle('byrock',!st.s[i]&&NB[i].some(j=>st.s[j]>0));
      c.classList.toggle('twin',sel>=0&&i!==sel&&G[i]===G[sel]&&G[i]<MB_MAX);   // a picked plant's twins glow: where it can go
    });
    const best=Math.max(0,...G),cnt=G.filter(v=>v>=goal.G).length;
    stageEls.forEach((s,k)=>s.classList.toggle('on',best>=k+1));
    slotEls.forEach((s,j)=>s.classList.toggle('got',!!st.o[j]));
    if(!TW||TW!=='order')ladder.querySelector('.mgx').textContent=goal.c>1?`${Math.min(cnt,goal.c)}/${goal.c}`:'';
    const g0=`Grow a ${MB_NAMES[goal.G]}${goal.c>1?` ×${goal.c}`:''}`;
    if(TW==='rocks'){const r=rocksLeft(st);tcB.textContent=r;ladder.classList.toggle('tcdone',!r);
      api.coach(!r?`🌸 Rocks cleared! ${g0}`:cnt>=goal.c?`🪨 Merge next to the rocks: ${r} left`:`🌸 ${g0} · 🪨 crack ${r} rock${r>1?'s':''}`)}
    else if(TW==='frost'){const r=iceLeft(st);tcB.textContent=r;ladder.classList.toggle('tcdone',!r);
      api.coach(!r?`🌸 Ice is gone! ${g0}`:cnt>=goal.c?`🧊 Drop twins on the ice: ${r} left`:`🌸 ${g0} · 🧊 thaw ${r}`)}
    else if(TW==='order'){const left=ORD.filter((x,j)=>!st.o[j]);api.coach(`💐 Order: grow ${left.map(x=>MB_NAMES[x]).filter((x,j,a)=>a.indexOf(x)===j).map(x=>{const c=left.filter(y=>MB_NAMES[y]===x).length;return c>1?`${x} ×${c}`:x}).join(', ')||'done!'}`)}
    else api.coach(`🌸 ${g0}`);
    api.moves(moves,s3,s2);
  }
  api.setTip(TW==='rocks'?'Merge on a cell next to a rock to crack it. The plant you drop onto is the one that grows, so pick the twin by the rocks.'
    :TW==='frost'?'Frozen plants cannot be dragged. Drag a matching plant onto a frozen one to thaw it.'
    :TW==='order'?'Grow each plant on the order ticket. A plant is picked the moment a merge grows it.'
    :'Drag a plant onto a matching plant to merge them. Tap one, then tap its twin, works too.');
  render();
  /* B8: on capable phones one plant every 2.5 s sways a little: the garden feels alive (paused while dragging or under a popup) */
  const idleT=setInterval(()=>{
    if(!grid.isConnected){clearInterval(idleT);return}
    if(Q.tier!=='high'||FL_RM||ghost||document.hidden||Q.modal||api.over())return;
    const full=cells.filter((c,i)=>G[i]&&c.firstElementChild&&!(st.f&&st.f[i]));if(!full.length)return;
    const t=full[Math.floor(Math.random()*full.length)].firstElementChild;
    wa(t,[{transform:'rotate(0)'},{transform:'rotate(5deg)',offset:.3},{transform:'rotate(-4deg)',offset:.65},{transform:'rotate(0)'}],{duration:600,easing:'ease-in-out'});
  },2500);

  /* ---- merging ---- */
  function cellPos(i){const c=cells[i].getBoundingClientRect();return[c.left+c.width/2,c.top+c.height/2,c.width]}
  /* a merge plays out in beats: the twin flies in, both squeeze together with a flash, the next stage sprouts with a
     squash-and-stretch (light rays from the bud stage on), the neighbours ripple, then the new seed drops in */
  const STAGE_COL=['#9be564','#c8a46a','#9be564','#7fd35a','#ff8fba','#ff8fba','#b99bff','#ffd166'];
  let fgen=0;
  function twin(x0,y0,x1,y1,v,w,dur){
    const t=el('div','mgg mgtw',mbIcon(v));t.style.width=t.style.height=w+'px';document.body.appendChild(t);
    const a=wa(t,[{transform:`translate3d(${x0-w/2}px,${y0-w/2}px,0) scale(1.05)`},{transform:`translate3d(${x1-w/2}px,${y1-w/2}px,0) scale(.8,.7)`,opacity:1,offset:.8},{transform:`translate3d(${x1-w/2}px,${y1-w/2}px,0) scale(.4)`,opacity:0}],{duration:dur,easing:'cubic-bezier(.5,0,.8,.6)',fill:'both'});
    if(a)a.onfinish=()=>t.remove();else t.remove();
  }
  const ftx=(x,y,t,big)=>floatText(clamp(x,96,innerWidth-96),y,t,big);
  /* twist effects: a rock cracks (or crumbles to rubble), the ice shatters, a picked plant flies onto the order ticket */
  function rockFx(j,cw,last,my){
    const c=cells[j],[x,y]=cellPos(j);
    if(st.s[j]>0){const r=c.firstElementChild;
      if(r)wa(r,[{transform:'none'},{transform:'translateX(-9%) rotate(-7deg) scale(1.06,.94)',offset:.2},{transform:'translateX(8%) rotate(6deg)',offset:.45},{transform:'translateX(-4%) rotate(-3deg)',offset:.7},{transform:'none'}],{duration:420,easing:'ease-out'});
      burst(x,y,'#b8a48c',6,.4);mbSfx.chip();ftx(x,y-cw*.45,'Crack!');return}
    const t=el('div','mgg mgcrumble',mbRock(1));t.style.width=t.style.height=cw*.9+'px';document.body.appendChild(t);
    const a=wa(t,[{transform:`translate3d(${x-cw*.45}px,${y-cw*.45}px,0) scale(1)`,opacity:1},{transform:`translate3d(${x-cw*.45}px,${y-cw*.4}px,0) scale(1.18,.8)`,opacity:1,offset:.3},{transform:`translate3d(${x-cw*.45}px,${y-cw*.2}px,0) scale(1.5,.2)`,opacity:0}],{duration:460,easing:'cubic-bezier(.5,0,.7,1)',fill:'both'});
    if(a)a.onfinish=()=>t.remove();else t.remove();
    burst(x,y,'#9c8a76',12,.7);burst(x,y+cw*.2,'#6a5a48',6,.5);ring(x,y,'#e8dccb',cw*1.6,520);mbSfx.crumble();buzz([12,24,12]);
    if(!FL_RM)c.classList.add('mgfresh'),setTimeout(()=>{if(my===fgen)c.classList.remove('mgfresh')},900);
    ftx(x,y-cw*.5,last?'All rocks cleared! 🪨':'Rock cleared!',last);
  }
  function thawFx(b,cw){
    const c=cells[b],[x,y]=cellPos(b),ice=el('i','mgice mgshard');c.appendChild(ice);
    const a=wa(ice,[{transform:'scale(1)',opacity:1},{transform:'scale(1.18)',opacity:.9,offset:.25},{transform:'scale(1.55)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.8,.3,1)',fill:'both'});
    if(a)a.onfinish=()=>ice.remove();else ice.remove();
    burst(x,y,'#bff3ff',12,.7);burst(x,y,'#ffffff',6,.5);ring(x,y,'#9fe8ff',cw*1.8,560);mbSfx.thaw();
    ftx(x,y-cw*.62,iceLeft(st)?'Thawed! 🧊':'All thawed! ❄️',!iceLeft(st));
  }
  function harvestFx(b,k,nv,cw,my){
    const s=slotEls[k];if(!s)return;const[x,y]=cellPos(b),[sx,sy]=centerOf(s),w=cw*.8;
    const t=el('div','mgg mgfly',mbIcon(nv));t.style.width=t.style.height=w+'px';document.body.appendChild(t);
    const mx=(x+sx)/2,my2=Math.min(y,sy)-cw*.8;
    const a=wa(t,[{transform:`translate3d(${x-w/2}px,${y-w/2}px,0) scale(1.15)`},{transform:`translate3d(${mx-w/2}px,${my2-w/2}px,0) scale(1)`,offset:.45},{transform:`translate3d(${sx-w/2}px,${sy-w/2}px,0) scale(.45)`,opacity:.9}],{duration:FL_RM?1:620,easing:'cubic-bezier(.4,0,.6,1)',fill:'both'});
    const land=()=>{t.remove();if(my!==fgen||!grid.isConnected)return;s.classList.add('got');wa(s,[{transform:'scale(1)'},{transform:'scale(1.6) rotate(-8deg)',offset:.4},{transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,1.6,.5,1)'});burst(sx,sy,'#ff8fba',9,.5);mbSfx.pick()};
    if(a)a.onfinish=land;else land();
    burst(x,y,'#ffe3ee',8,.55);ftx(x,y-cw*.55,`Picked! 💐`,st.o.every(Boolean));
  }
  function merge(a,b,from){
    if(api.over()||a===b||!G[a]||G[a]!==G[b]||G[a]>=MB_MAX||(st.f&&st.f[a]))return false;
    const v=G[a],[ax,ay]=cellPos(a),[bx,by,cw]=cellPos(b);
    const bestBefore=Math.max(0,...G);
    moves++;sel=-1;
    const ev=step(st,a,b,moves),won=ev.won;
    const before=shown.map((k,i)=>k===-1?0:k%16);render();api.commit();
    const my=++fgen,FLY=FL_RM?0:200,nv=v+1,col=STAGE_COL[nv];
    sfx.grow(v);buzz(v>=4?[10,20,10]:8);
    // beat 1: both twins meet on the target cell (from where the finger let go, or from the tapped cell)
    if(FLY){const[fx,fy]=from||[ax,ay];twin(fx,fy,bx,by,v,cw*.9,FLY+60);twin(bx,by,bx,by,v,cw*.9,FLY+60)}
    // beat 2: the new stage sprouts out of the soil line
    const tgt=cells[b].firstElementChild;
    if(tgt&&ev.slot<0)wa(tgt,[{transform:'scale(.2,.08)',opacity:0},{transform:'scale(1.12,1.32)',opacity:1,offset:.42},{transform:'scale(1.06,.9)',offset:.66},{transform:'scale(.98,1.03)',offset:.84},{transform:'none'}],{duration:640,delay:FLY,easing:'cubic-bezier(.3,1.3,.5,1)',fill:'backwards'});
    cells[b].classList.add('mgup');
    if(!FL_RM){
      const fl=el('i','mgflash');cells[b].appendChild(fl);wa(fl,[{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:1,offset:.3},{transform:'scale(1.5)',opacity:0}],{duration:560,delay:FLY-40,easing:'ease-out',fill:'both'}).onfinish=()=>fl.remove();
      if(nv>=4&&Q.tier!=='low'){const r=el('i','mgrays');r.style.setProperty('--c',col);cells[b].insertBefore(r,cells[b].firstChild);
        wa(r,[{transform:'rotate(0) scale(.4)',opacity:0},{transform:'rotate(50deg) scale(1)',opacity:1,offset:.3},{transform:'rotate(140deg) scale(1.15)',opacity:0}],{duration:1100,delay:FLY,easing:'ease-out',fill:'both'}).onfinish=()=>r.remove()}
    }
    setTimeout(()=>{
      if(my!==fgen||!grid.isConnected)return;
      cells[b].classList.remove('mgup');
      ring(bx,by,col,cw*(1.4+nv*.12),600);burst(bx,by,col,7+v*2,.6+v*.08);if(nv>=5)burst(bx,by,'#ffffff',6,.5);
      // the neighbours ripple outward from the merge
      const n0=b%n,m0=(b/n)|0;
      cells.forEach((c,i)=>{if(i===b)return;const dx=i%n-n0,dy=((i/n)|0)-m0,d=Math.hypot(dx,dy);if(d>2.3)return;
        /* one CSS animation per cell (twin keyframes, see merge.css): no Element.animate call, so no forced style recalculation each */
        const k=(2.6-d)*2.2;if(!FL_RM){c.style.setProperty('--rx',(dx/d*k).toFixed(1)+'px');c.style.setProperty('--ry',(dy/d*k).toFixed(1)+'px');c.style.setProperty('--rd',Math.round(d*55)+'ms');again(c,'rp')}});
      // twist beats: rocks crack, the ice shatters, a picked plant flies to the ticket
      ev.chips.forEach(j=>rockFx(j,cw,!rocksLeft(st),my));
      if(ev.thaw)thawFx(b,cw);
      if(ev.slot>=0){harvestFx(b,ev.slot,nv,cw,my);return}
      // name the stage that just grew; a brand-new best stage gets a big callout and its ladder icon pops
      if(ev.thaw)return;
      if(nv>bestBefore){
        floatText(bx,by-cw*.55,`${MB_NAMES[nv]}! ${nv>=5?'🌸':'🌱'}`,true);
        const s=stageEls[nv-1];if(s){wa(s,[{transform:'scale(1)'},{transform:'scale(1.7) rotate(-10deg)',offset:.35},{transform:'scale(1.08)'}],{duration:620,easing:'cubic-bezier(.3,1.6,.5,1)'});const[lx,ly]=centerOf(s);burst(lx,ly,col,6,.45)}
      }else if(!FL_RM)floatText(bx,by-cw*.5,MB_NAMES[nv]);
    },FLY);
    // beat 3: the new seed drops into its soil with a little puff
    cells.forEach((c,i)=>{if(i!==b&&G[i]&&before[i]===0&&c.firstElementChild){
      wa(c.firstElementChild,[{transform:'translateY(-70%) scale(.5)',opacity:0},{transform:'translateY(6%) scale(1.12,.82)',opacity:1,offset:.62},{transform:'scale(.96,1.05)',offset:.82},{transform:'none'}],{duration:460,delay:FLY+260,easing:'cubic-bezier(.5,0,.6,1)',fill:'backwards'});
      if(!FL_RM)setTimeout(()=>{if(my===fgen&&grid.isConnected){const[x,y,w]=cellPos(i);burst(x,y+w*.3,'#c8a46a',4,.35)}},FLY+540);
    }});
    api.good(null,{silent:true});
    if(won){api.win(starsFor(moves,s3,s2));setTimeout(()=>{if(grid.isConnected)finish(b)},FLY)}
    else if(!pick(st)&&!hasPair(st)){
      toast('The garden is full: Undo ↩️ and try another order');
      /* B9: a soft red pulse over the garden and the Undo button glows */
      const rd=el('i','mgred');grid.appendChild(rd);wa(rd,[{opacity:0},{opacity:.8,offset:.25},{opacity:.2,offset:.5},{opacity:.7,offset:.75},{opacity:0}],{duration:1100,delay:FLY+300,easing:'ease-in-out'});setTimeout(()=>rd.remove(),1700);
      const u=$('#undoBtn');u.classList.add('glow');setTimeout(()=>u.classList.remove('glow'),3200);
    }
    return true;
  }
  function finish(b){
    const[x,y,cw]=cellPos(b);sfx.sparkle();fountain(x,y,36);ring(x,y,'#fff',cw*3,800);
    cells[b].classList.add('glow');
  }
  /* a frozen plant or a rock says no when touched: it wobbles and the coach repeats the rule */
  let deniedN=0;
  function deny(i){
    const t=cells[i].firstElementChild;sfx.bonk();api.meh();
    if(t)wa(t,[{transform:'none'},{transform:'translateX(-7%) rotate(-4deg)',offset:.25},{transform:'translateX(6%) rotate(3deg)',offset:.55},{transform:'none'}],{duration:320,easing:'ease-out'});
    if(++deniedN<=2||deniedN%4===0)toast(st.f&&st.f[i]?'🧊 Frozen! Drag a matching plant ONTO it to thaw it':'🪨 Rocks crack when you merge on a cell right next to them');
  }

  /* ---- dragging ---- */
  let ghost=null,from=-1,tgt=-1,rect=null,moveOnly=false;
  function mkGhost(i){
    const[,,w]=cellPos(i);ghost=el('div','mgg',mbIcon(G[i]));ghost.style.width=ghost.style.height=w*.94+'px';document.body.appendChild(ghost);
    cells[i].classList.add('lifted');
  }
  function targetAt(x,y){
    const r=rect;if(x<r.left||x>r.right||y<r.top||y>r.bottom)return -1;
    const cx=Math.floor((x-r.left)/r.width*n),cy=Math.floor((y-r.top)/r.height*n);return cy*n+cx;
  }
  dragify(grid,{
    start(e){
      if(api.over())return false;
      const c=e.target.closest('.mg');if(!c)return false;
      const i=+c.dataset.i;
      if(st.s&&st.s[i]){deny(i);return false}
      if(!G[i])return false;
      if(st.f&&st.f[i]){   // frozen: it can only be the target of a tap-tap merge
        if(sel>=0&&sel!==i&&G[sel]===G[i]&&merge(sel,i))return false;
        deny(i);return false;
      }
      const a=cells[0].getBoundingClientRect(),z=cells[CELLS-1].getBoundingClientRect();
      rect={left:a.left,top:a.top,right:z.right,bottom:z.bottom,width:z.right-a.left,height:z.bottom-a.top};
      from=i;tgt=-1;mkGhost(i);sfx.lift();cells.forEach((c,j)=>c.classList.toggle('twin',j!==i&&G[j]===G[i]&&G[i]<MB_MAX));return true;
    },
    move(x,y,e){
      if(!ghost)return;const w=ghost.offsetWidth,ly=y-LIFT(e);
      ghost.style.transform=`translate3d(${x-w/2}px,${ly-w/2}px,0) scale(1.14)`;
      const t=targetAt(x,ly);const ok=t>=0&&t!==from&&G[t]===G[from]&&G[t]<MB_MAX?t:-1;
      if(ok!==tgt){if(tgt>=0)cells[tgt].classList.remove('tg');tgt=ok;if(ok>=0){cells[ok].classList.add('tg');sfx.tick(1.4)}}
    },
    end(x,y,e,moved){
      const i=from;if(!ghost)return;
      const t=tgt;if(t>=0)cells[t].classList.remove('tg');tgt=-1;
      const g=ghost;ghost=null;from=-1;cells[i].classList.remove('lifted');cells.forEach(c=>c.classList.remove('twin'));
      const drop=()=>g.remove();
      if(moved&&t>=0){drop();merge(i,t,[x,y-LIFT(e)]);return}
      if(!moved){ // tap: pick up / merge with the picked-up twin
        drop();
        if(sel>=0&&sel!==i&&G[sel]===G[i]&&merge(sel,i))return;
        sel=sel===i?-1:i;render();sfx.tick(sel>=0?1.3:.8);return;
      }
      // dropped on nothing useful: float back home
      sfx.bonk();api.meh();
      const[hx,hy,w]=cellPos(i);
      const a=wa(g,[{transform:g.style.transform},{transform:`translate3d(${hx-w*.47}px,${hy-w*.47}px,0) scale(1)`}],{duration:200,easing:'cubic-bezier(.3,1.4,.5,1)'});
      if(a)a.onfinish=drop;else drop();
    },
    cancel(){cells.forEach(c=>c.classList.remove('twin'));if(ghost){ghost.remove();ghost=null}if(from>=0)cells[from].classList.remove('lifted');if(tgt>=0)cells[tgt].classList.remove('tg');from=-1;tgt=-1}
  });

  const gName=`${MB_NAMES[goal.G]}${goal.c>1?` ×${goal.c}`:''}`;
  return{
    goal:TW==='rocks'?`Grow a ${gName} and clear ${total} rock${total>1?'s':''} · ★★★ in ${s3}`:TW==='frost'?`Grow a ${gName} and thaw ${total} frozen plant${total>1?'s':''} · ★★★ in ${s3}`:TW==='order'?`Fill the order: ${ORD.map(x=>MB_NAMES[x]).join(', ')} · ★★★ in ${s3}`:undefined,
    snap:()=>JSON.stringify(TW?{G,moves,s:st.s,f:st.f,o:st.o}:{G,moves}),
    restore(s){const o=JSON.parse(s);G=o.G;moves=o.moves;
      st={g:G,s:st0.s?(o.s||st0.s).slice():null,f:st0.f?(o.f||st0.f).slice():null,o:st0.o?(o.o||st0.o).slice():null};
      sel=-1;fgen++;shown.fill(-1);cells.forEach(c=>c.classList.remove('glow','hint','lifted','tg','mgup','mgfresh'));render()},
    hint(){
      const p=pick(st);if(!p){toast('No pairs left: try Undo ↩️');return false}
      cells.forEach(c=>{c.removeAttribute('data-h');c.classList.remove('hint')});
      [0,1].forEach(k=>{cells[p[k]].dataset.h=k+1;api.flash(cells[p[k]],3200)});
      api.coach(st.s&&NB[p[1]].some(j=>st.s[j]>0)?'💡 Drop it on the glowing twin, by the rock':st.f&&st.f[p[1]]?'💡 Drag the glowing plant onto the ice':'💡 Follow the glow');
      return true;
    },
    _bot(){const p=pick(st);if(!p)return false;return merge(p[0],p[1])},
    destroy(){if(ghost)ghost.remove();clearInterval(idleT)}
  };
};
/* twist sounds, built from the shared synth voices (js/audio.js) */
const mbSfx={
  chip(){if(!ok())return;noise({dur:.07,vol:.13,type:'bandpass',f:2200,q:1.6});voice({f:180,dur:.09,type:'triangle',vol:.12,slide:.6,lp:1400})},
  crumble(){if(!ok())return;const t=now();noise({t,dur:.38,vol:.16,type:'lowpass',f:900,f2:160});voice({f:120,dur:.22,vol:.16,slide:.5,t});for(let k=0;k<4;k++)noise({t:t+.08+k*.05,dur:.03,vol:.07,type:'bandpass',f:700+k*260,q:3})},
  thaw(){if(!ok())return;const t=now();noise({t,dur:.12,vol:.09,type:'highpass',f:4200});[96,91,100,95].forEach((m,i)=>bell(mtof(m+(AU.key||0)),.05,.5,.03+i*.04,(i/3-.5)*.6))},
  pick(){if(!ok())return;sfx.coin();marimba(pent(12,60),.16,.06)}
};
