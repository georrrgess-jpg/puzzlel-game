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
const mbRock=hp=>`<svg viewBox="0 0 64 64" class="mbi mbrock"><ellipse cx="32" cy="55" rx="24" ry="5.5" fill="#00000055"/>
  <path d="M9 47c-3-9 1-19 9-24 4-9 15-13 24-9 10 2 15 11 14 20 3 7 0 14-8 16H17c-5 0-7-1-8-3z" fill="url(#mbRock)"/>
  <path d="M18 23c4-7 13-10 21-8" fill="none" stroke="#ffffff70" stroke-width="3" stroke-linecap="round"/>
  <path d="M46 49c5-2 8-6 8-11" fill="none" stroke="#00000030" stroke-width="3" stroke-linecap="round"/>
  ${hp>=2?`<path d="M13 44c4-5 9-4 12-1-4 3-9 4-12 1z" fill="#6fbf5a"/><path d="M38 15c5-2 9 0 11 3-4 1-8 1-11-3z" fill="#7fd060"/><circle cx="24" cy="34" r="2.4" fill="#00000026"/><circle cx="41" cy="38" r="1.8" fill="#00000026"/>`
  :`<path d="M33 15l-3 9 6 6-5 9 4 7" fill="none" stroke="#2a2420" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M36 30l8 2 4 6M31 39l-9 3" fill="none" stroke="#2a2420" stroke-width="2" stroke-linecap="round"/><path d="M34 16l-3 9 6 6" fill="none" stroke="#ffffff40" stroke-width="1" transform="translate(1.5 0)"/>`}</svg>`;
/* a hairline crack drawn over the ice while a matching plant hovers it (and the ❄ countdown badge) */
const MB_CRK='<svg class="mgcrk" viewBox="0 0 64 64"><path d="M30 6l4 15-8 9 9 8-4 19M34 21l14 5M26 30l-15 6M35 38l11 9"/></svg>';
const mbIce=(cd,soon,thick)=>`<i class="mgice${soon?' soon':''}${thick?' thick':''}">${MB_CRK}${cd?`<b>❄<s>${cd}</s></b>`:''}</i>`;
/* the order ticket: one slot per wanted plant, its stage name underneath */
const mbSlot=(s,got)=>`<span class="mgos${got?' got':''}" data-s="${s}"><span class="mgoi">${mbIcon(s)}<b>✓</b></span><em>${MB_NAMES[s]}</em></span>`;

/* ---------- how-to: the classic page, plus one page for the twist of the level being played ---------- */
const MB_STEPS=['Drag a plant onto an identical one. They merge into the next stage.','Every merge plants a new seed, so there is always something to grow.','Keep growing one plant: seed → sprout → sapling → bud → flower and beyond.'];
const MB_HT={
  rocks:{goal:'Grow the goal plant and clear every rock.',
    steps:['Merge on a cell right next to a rock to crack it. The plant you drop ONTO grows there, so pick the twin by the rock.','The dots on a rock show the hits left: mossy boulders take two.'],
    demo:()=>htStage(`<div class="mgd"><span class="mgdc">${mbIcon(1)}${HT_F}</span><span class="mgdc">${mbIcon(1)}</span><span class="mgdc mgdr">${mbRock(1)}</span></div>`,
      `<div class="mgd"><span class="mgdc"></span><span class="mgdc pop">${mbIcon(2)}</span><span class="mgdc mgdrub"></span></div>`,'Drop a seed on its twin, by the rock','The rock crumbles!')},
  frost:{goal:'Grow the goal plant and thaw all the ice.',
    steps:['Frozen plants cannot be dragged. Drop a matching plant ONTO one to thaw it. Thick ice takes two: the plant grows in the ice, then thaws.','Every few moves the frost spreads to the biggest plant next to the ice (the ❄ badge counts down). Keep the ice small!'],
    demo:()=>htStage(`<div class="mgd"><span class="mgdc">${mbIcon(1)}${HT_F}</span><span class="mgdc">${mbIcon(1)}${mbIce(0)}</span><span class="mgdc"></span></div>`,
      `<div class="mgd"><span class="mgdc"></span><span class="mgdc pop">${mbIcon(2)}</span><span class="mgdc"></span></div>`,'Drop a seed on the frozen seed','The ice shatters!')},
  order:{goal:'Deliver every plant on the florist\'s ticket.',
    steps:['A plant the ticket wants gets a 💐 tag. Drag it onto the ticket (or tap it, then the ticket) to deliver it. That is a move.','Or keep it and merge it into a bigger plant the order also wants. You choose when to deliver.'],
    demo:()=>htStage(`<div class="mgd"><span class="mgdc mgdlv">${mbIcon(3)}${HT_F}</span><span class="mgdt">${mbSlot(3)}</span></div>`,
      `<div class="mgd"><span class="mgdc"></span><span class="mgdt pop">${mbSlot(3,true)}</span></div>`,'Drag the tagged sapling to the ticket','Delivered!')}
};
const mbTwNow=()=>{try{return typeof cur!=='undefined'&&cur&&cur.type==='merge'&&cur.twist&&cur.twist.id||null}catch(_){return null}};
registerMode('merge',{name:'Merge Bloom',icon:'🌸',col:'#e45bc4',tip:'Drag a plant onto a matching one to merge them into the next stage. Grow the goal plant!'},{
  get goal(){const t=MB_HT[mbTwNow()];return t?t.goal:'Grow the plant shown at the top.'},
  get steps(){const t=MB_HT[mbTwNow()];return t?[...t.steps,MB_STEPS[0]]:MB_STEPS},
  demo:()=>{const t=MB_HT[mbTwNow()];if(t)return t.demo();
    return htStage(`<div class="mgd"><span class="mgdc">${mbIcon(1)}${HT_F}</span><span class="mgdc">${mbIcon(1)}</span><span class="mgdc"></span></div>`,
    `<div class="mgd"><span class="mgdc"></span><span class="mgdc pop">${mbIcon(2)}</span><span class="mgdc">${mbIcon(1)}</span></div>`,'Drag a seed onto the other seed','They grow into a sprout!')}
});

/* ---------- level twists (world 2 on): each one changes what the garden asks of you ----------
   rocks: boulders sit in the bed; a merge whose TARGET cell is next to a rock cracks it (two-hit boulders from tier 3),
          and every rock must be cleared, so where you merge (and which twin you drag) matters.
   frost: some plants start frozen solid. They cannot be dragged, only merged INTO with a matching plant, which thaws them.
          Every few moves the frost creeps onto the biggest plant next to the ice, so it is a race to keep it small.
   order: a florist's ticket replaces the ladder. A plant that matches an open slot gets a tag: deliver it (drag it onto the
          ticket, a move) or keep it to grow into a bigger plant the order also wants. */
registerTwist('merge',{id:'rocks',name:'Rocky Soil',ic:'🪨',col:'#b8a48c',desc:'Merge right next to a rock to crack it: clear every rock to win.',noun:'Rocks'});
registerTwist('merge',{id:'frost',name:'Frost Garden',ic:'🧊',col:'#7fd8ff',desc:'Drop a matching plant on the ice to thaw it before the frost spreads.',noun:'Frost'});
registerTwist('merge',{id:'order',name:'Florist Order',ic:'💐',col:'#ff8fba',desc:'Drag grown plants onto the order ticket, or keep growing them first.',noun:'Bouquets'});
/* the florist's orders by tier: total growth is close to the classic goal of the same tier (delivered plants free the bed) */
const MB_ORD=[[3,4],[3,4],[2,3,4],[3,4,4],[2,4,5],[3,4,5],[3,4,5],[3,5,5],[4,4,5],[3,4,5,5],[3,4,5,5],[4,4,5,5],[4,4,5,5],[3,4,6]];
const MB_GOALS=[{G:4,c:1},{G:5,c:1},{G:4,c:2},{G:6,c:1},{G:5,c:2}];
MAKERS.merge=function({R,tier,level,board,api,twist,TR}){
  const TW=twist==='rocks'||twist==='frost'||twist==='order'?twist:null;TR=TR||R;
  const n=tier<4?4:5,CELLS=n*n,goal=MB_GOALS[clamp(Math.floor(tier/2),0,MB_GOALS.length-1)];
  const salt=hashSeed(level||7,31);
  const NB=[...Array(CELLS)].map((_,i)=>{const x=i%n,y=(i/n)|0,o=[];if(y>0)o.push(i-n);if(x>0)o.push(i-1);if(x<n-1)o.push(i+1);if(y<n-1)o.push(i+n);return o});
  const FN=tier<9?4:3;   // frost: moves between two spreads
  /* ---- pure rules (also used by the par bot). A garden state is {g: plant stage per cell, s: rock hits left per cell
     (rocks), f: ice thickness per cell (frost: 2 = thick, 1 = thin), o: delivered order slots (order)}; the twist fields are null on classic levels ---- */
  let ORD=null,BV=0;   // order stages (order twist); BV: which bot variant is playing (par is the best of three)
  const free=(st,i)=>!st.g[i]&&!(st.s&&st.s[i]);
  const hasPair=st=>{const g=st.g,f=st.f;
    if(!f){const seen={};for(const v of g)if(v&&v<MB_MAX){if(seen[v])return true;seen[v]=1}return false}
    const all={},mv={};g.forEach((v,i)=>{if(v&&v<MB_MAX){all[v]=(all[v]||0)+1;if(!f[i])mv[v]=1}});for(const v in all)if(all[v]>=2&&mv[v])return true;return false};
  const wantAt=(st,v)=>st.o&&v?ORD.findIndex((x,j)=>x===v&&!st.o[j]):-1;
  const canDlv=st=>!!st.o&&st.g.some(v=>wantAt(st,v)>=0);
  function spawnOn(st,mv,ex){
    const g=st.g;let empty=[];g.forEach((v,i)=>{if(free(st,i))empty.push(i)});
    if(ex&&ex.length){const e=empty.filter(i=>!ex.includes(i));if(e.length)empty=e}   // a rock cleared this move stays rubble for a beat
    if(empty.length){
      const h=hashSeed(mv*131+7,salt),cell=empty[h%empty.length];g[cell]=tier>=3&&(h>>5)%5===0?2:1;
    }
    rescue(st,mv);
  }
  function rescue(st,mv){ // never leave the player stuck: a twin of the lowest (movable) plant appears
    if(hasPair(st)||canDlv(st))return;
    const g=st.g,fz=st.f,low=Math.min(...g.filter((v,i)=>v&&v<MB_MAX&&!(fz&&fz[i])));const e2=[];g.forEach((v,i)=>{if(free(st,i))e2.push(i)});
    const lf=fz?Math.min(...g.filter((v,i)=>v&&v<MB_MAX&&fz[i])):Infinity;
    const lv=isFinite(low)?low:TW?(isFinite(lf)?lf:1):0;
    if(e2.length&&lv)g[e2[hashSeed(mv*17+3,salt)%e2.length]]=lv;
  }
  const grown=st=>st.g.filter(v=>v>=goal.G).length>=goal.c;
  const rocksLeft=st=>st.s?st.s.reduce((a,h)=>a+(h>0),0):0,iceLeft=st=>st.f?st.f.reduce((a,x)=>a+(x>0),0):0;
  const done=st=>st.o?st.o.every(Boolean):grown(st)&&!rocksLeft(st)&&!iceLeft(st);
  const maxNeed=st=>{let m=0;st.o.forEach((x,j)=>{if(!x&&ORD[j]>m)m=ORD[j]});return m};
  /* frost creeps onto the biggest plant (below the goal stage) next to the ice; empty soil and rocks stop it */
  function spread(st){
    const g=st.g,f=st.f;let best=-1;
    for(let i=0;i<CELLS;i++)if(f[i])for(const j of NB[i])if(!f[j]&&g[j]&&g[j]<goal.G&&(best<0||g[j]>g[best]||g[j]===g[best]&&j<best))best=j;
    if(best>=0)f[best]=1;return best;
  }
  /* one merge of a onto b (b is the target cell), then the new seed: returns what happened, for the effects */
  function step(st,a,b,mv){
    const g=st.g,nv=g[a]+1,ev={nv,chips:[],thaw:false,slot:-1,frz:-1};
    g[b]=nv;g[a]=0;
    if(st.f){const fb=st.f[b];if(fb>0){st.f[b]=fb-1;ev.thaw=fb===1;ev.crack=fb>1}st.f[a]=0;if(mv%FN===0&&iceLeft(st))ev.frz=spread(st)}
    if(st.s)for(const j of NB[b])if(st.s[j]>0){st.s[j]--;ev.chips.push(j)}
    ev.won=done(st);if(!ev.won)spawnOn(st,mv,st.s?ev.chips.filter(j=>!st.s[j]):null);
    return ev;
  }
  /* order: deliver the plant on cell i to its ticket slot (a move; no new seed unless the garden would be stuck) */
  function deliverStep(st,i,mv){
    const k=wantAt(st,st.g[i]),ev={nv:st.g[i],slot:k,won:false};
    st.o[k]=1;st.g[i]=0;ev.won=done(st);if(!ev.won)rescue(st,mv);
    return ev;
  }
  function pick(st){ // merge the highest pair below the goal stage (keeps growing one plant)
    if(TW)return pickT(st);
    const g=st.g;
    for(let v=Math.min(goal.G-1,MB_MAX-1);v>=1;v--){const at=[];g.forEach((x,i)=>{if(x===v)at.push(i)});if(at.length>=2)return[at[0],at[1]]}
    for(let v=MB_MAX-1;v>=1;v--){const at=[];g.forEach((x,i)=>{if(x===v)at.push(i)});if(at.length>=2)return[at[0],at[1]]}
    return null;
  }
  /* twist bot: still grows the highest useful pair, but thawing a frozen twin and cracking a rock next to the target cell
     come first; on an order it delivers (variant 0: at once; 1-2: only the biggest wanted stage, else it keeps growing).
     Returns [a,b] for a merge or [i,-1] for a delivery. */
  function pickT(st){
    const g=st.g,rl=rocksLeft(st)>0,mn=st.o?maxNeed(st):0;let best=null,bs=-1e9;
    const rev=TW==='order'?BV===2:BV===1,soft=TW!=='order'&&BV===2,thawB=soft?60:500,rockB=soft?40:200;
    for(let a=0;a<CELLS;a++){const v=g[a];if(!v||v>=MB_MAX||(st.f&&st.f[a]))continue;
      for(let b=0;b<CELLS;b++){if(b===a||g[b]!==v)continue;
        let sc=st.o?(v+1<=mn?v*10+(wantAt(st,v+1)>=0?5:0):v-100):(v<goal.G?v*10:v-100);
        if(st.f){if(st.f[b])sc+=thawB;else if(BV!==2&&st.g.some((x,j)=>x===v+1&&st.f[j]))sc+=150}
        if(rl){let c=0;for(const j of NB[b])if(st.s[j]>0)c++;sc+=c*rockB}
        if(rev?sc>=bs:sc>bs){bs=sc;best=[a,b]}}}
    if(st.o){let d=-1;for(let i=0;i<CELLS;i++)if(wantAt(st,g[i])>=0&&(d<0||g[i]>g[d]))d=i;
      if(d>=0&&(BV===0||g[d]===mn||!best||bs<0))return[d,-1]}
    return best;
  }
  const cp=st=>({g:st.g.slice(),s:st.s&&st.s.slice(),f:st.f&&st.f.slice(),o:st.o&&st.o.slice()});
  const simPar=(st0,bv=0)=>{BV=bv;const sim=cp(st0);let par=0;
    while(!done(sim)&&par<700){const p=pick(sim);if(!p)break;++par;if(p[1]<0)deliverStep(sim,p[0],par);else step(sim,p[0],p[1],par)}
    BV=0;return done(sim)||!TW?par:-1};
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
    K=TW==='rocks'?Math.min(n===4?3:6,2+(tier>>2)):TW==='frost'?Math.min(n===4?3:5,2+(tier>>2)):0;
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
          /* frozen plants start small (seeds and sprouts, a sapling now and then from tier 6), but thick ice takes two thaws, so
             the plant under it has to be grown in place; meanwhile the frost spreads every few moves */
          f=Array(CELLS).fill(0);
          const plants=shuffle(G.map((v,i)=>v?i:-1).filter(i=>i>=0),TR),thick=Math.min(k,1+(tier>>2));
          plants.slice(0,Math.min(k,plants.length-2)).forEach((i,j)=>{const r=TR();G[i]=tier>=6&&r<.25?3:r<.55?2:1;f[i]=j<thick&&G[i]+2<=goal.G?2:1});
          if(!hasPair({g:G,f})){const low=Math.min(...G.filter((v,i)=>v&&!f[i]));const e=G.findIndex(v=>!v);if(e>=0)G[e]=low}
        }
      }
      st={g:G,s,f,o:ORD?ORD.map(()=>0):null};par=simPar(st);
      if(par>=0||k===0&&tries>40)break;
    }
    /* par is the best of three bot styles (other tie-breaks and targets), so the star bar is a fair, tight one */
    if(par>=0)for(const bv of [1,2]){const q=simPar(st,bv);if(q>=0&&q<par)par=q}
  }
  if(par<0)par=60;
  const s3=TW?par+2+Math.floor(par*.15):par+4+Math.floor(par*.3),s2=TW?Math.ceil(par*1.5)+4:Math.ceil(par*1.8)+6;
  const st0=cp(st),hasBig=!!(st0.s&&st0.s.some(h=>h>=2)),hasThick=!!(st0.f&&st0.f.some(h=>h>=2));
  let G=st.g,moves=0,sel=-1,pend=-1,dragD=false,shown=Array(CELLS).fill(-1);
  const cdOf=()=>FN-moves%FN;
  const keyOf=(i,cd)=>G[i]+(st.s?st.s[i]*16:0)+(st.f&&st.f[i]?st.f[i]*64+cd*256:0);

  /* ---- DOM ---- */
  const wrap=el('div','mgw'+(TW?' tw-'+TW:''));
  const ladder=el('div','mgl'+(TW==='order'?' mgord':''));
  if(TW==='order')ladder.innerHTML=`<span class="mgt">Order</span>${ORD.map(s=>mbSlot(s)).join('')}`;
  else ladder.innerHTML=`<span class="mgt">Grow</span>${[...Array(goal.G)].map((_,k)=>`<span class="mgs" data-s="${k+1}">${mbIcon(k+1)}</span>${k<goal.G-1?'<i class="mga">›</i>':''}`).join('')}<span class="mgx">${goal.c>1?`×${goal.c}`:''}</span>${TW==='rocks'||TW==='frost'?`<span class="mgtc">${TW==='rocks'?'🪨':'🧊'}<b></b></span>`:''}`;
  /* the order ticket hides the growth ladder, so a compact "grows from" chain sits under it */
  const chain=TW==='order'?el('div','mgchain',`<span>Grows</span>${[...Array(Math.max(...ORD))].map((_,k)=>`${k?'<i>›</i>':''}<span class="mgcs">${mbIcon(k+1)}</span>`).join('')}`):null;
  const grid=el('div','mgb glass');grid.style.gridTemplateColumns=`repeat(${n},1fr)`;
  const cells=[...Array(CELLS)].map((_,i)=>{const c=el('div','mg');c.dataset.i=i;grid.appendChild(c);return c});
  wrap.append(...[ladder,chain,grid].filter(Boolean));board.appendChild(wrap);api.stagger(cells,22);
  const stageEls=$$('.mgs',ladder),slotEls=$$('.mgos',ladder),tcB=$('.mgtc b',ladder);if(stageEls.length)stageEls[stageEls.length-1].classList.add('mgoal');
  const total=TW==='rocks'?st0.s.reduce((a,h)=>a+(h>0),0):TW==='frost'?iceLeft(st0):0;
  const names=list=>list.map(x=>MB_NAMES[x]).filter((x,j,a)=>a.indexOf(x)===j).map(x=>{const c=list.filter(y=>MB_NAMES[y]===x).length;return c>1?`${x} ×${c}`:x}).join(', ');

  function render(){
    const cd=cdOf();
    cells.forEach((c,i)=>{
      const k=keyOf(i,cd);
      if(shown[i]!==k){shown[i]=k;
        const rk=st.s&&st.s[i],ice=st.f&&st.f[i];
        c.innerHTML=rk?`<div class="mgi mgrk">${mbRock(rk)}</div><i class="mgpip">${'<b></b>'.repeat(rk)}</i>`:G[i]?`<div class="mgi">${mbIcon(G[i])}</div>${ice?mbIce(cd,cd===1,ice>1):''}`:'';
        c.classList.toggle('full',!!G[i]);c.dataset.s=G[i]||'';
        if(st.s)c.classList.toggle('rock',!!rk);if(st.f)c.classList.toggle('ice',!!ice);
      }
      c.classList.toggle('sel',i===sel);
      if(st.s)c.classList.toggle('byrock',!st.s[i]&&NB[i].some(j=>st.s[j]>0));
      if(st.o)c.classList.toggle('dlv',wantAt(st,G[i])>=0);
      c.classList.toggle('twin',sel>=0&&i!==sel&&G[i]===G[sel]&&G[i]<MB_MAX);   // a picked plant's twins glow: where it can go
    });
    const best=Math.max(0,...G),cnt=G.filter(v=>v>=goal.G).length;
    stageEls.forEach((s,k)=>s.classList.toggle('on',best>=k+1));
    slotEls.forEach((s,j)=>{if(j!==pend)s.classList.toggle('got',!!st.o[j])});   // a slot being delivered to is stamped when the plant lands
    if(TW!=='order')ladder.querySelector('.mgx').textContent=goal.c>1?`${Math.min(cnt,goal.c)}/${goal.c}`:'';
    const g0=`Grow a ${MB_NAMES[goal.G]}${goal.c>1?` ×${goal.c}`:''}`;
    if(TW==='rocks'){const r=rocksLeft(st);tcB.textContent=r;ladder.classList.toggle('tcdone',!r);
      api.coach(!r?`🌸 Rocks cleared! ${g0}`:cnt>=goal.c?`🪨 Merge next to the rocks: ${r} left`:`🌸 ${g0} · 🪨 crack ${r} rock${r>1?'s':''}`)}
    else if(TW==='frost'){const r=iceLeft(st);tcB.textContent=r;ladder.classList.toggle('tcdone',!r);
      api.coach(!r?`🌸 Ice is gone! ${g0}`:cd===1?`❄️ The frost spreads after this move! 🧊 ${r} left`:cnt>=goal.c?`🧊 Drop twins on the ice: ${r} left · ❄️ in ${cd}`:`🌸 ${g0} · 🧊 thaw ${r} · ❄️ spreads in ${cd}`)}
    else if(TW==='order'){const left=ORD.filter((x,j)=>!st.o[j]);ladder.classList.toggle('dropok',dragD||sel>=0&&wantAt(st,G[sel])>=0);
      api.coach(!left.length?'💐 Order complete!':canDlv(st)?'💐 Drag the 💐 plant to the ticket, or grow it on':`💐 Grow for the order: ${names(left)}`)}
    else api.coach(`🌸 ${g0}`);
    api.moves(moves,s3,s2);
  }
  api.setTip(TW==='rocks'?`Merge on a cell next to a rock to crack it. The plant you drop onto is the one that grows, so pick the twin by the rocks.${hasBig?' Mossy boulders take two hits (the dots show hits left).':''}`
    :TW==='frost'?`Frozen plants cannot be dragged. Drag a matching plant onto a frozen one to thaw it${hasThick?' (thick ice takes two)':''}. Every ${FN} moves the frost spreads to a plant next to the ice.`
    :TW==='order'?'A plant the ticket wants gets a 💐 tag. Drag it onto the ticket to deliver it, or keep it and grow it further.'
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
  /* twist effects: a rock cracks (or crumbles to rubble), the ice shatters or creeps on, a delivered plant flies to the ticket.
     Their labels sit on the rock / ice itself, so they never stack on the merged plant's stage callout. */
  function rockFx(j,cw,last){
    const c=cells[j],[x,y]=cellPos(j);
    if(st.s[j]>0){const r=c.firstElementChild;
      if(r)wa(r,[{transform:'none'},{transform:'translateX(-9%) rotate(-7deg) scale(1.06,.94)',offset:.2},{transform:'translateX(8%) rotate(6deg)',offset:.45},{transform:'translateX(-4%) rotate(-3deg)',offset:.7},{transform:'none'}],{duration:420,easing:'ease-out'});
      burst(x,y,'#b8a48c',6,.4);mbSfx.chip();ftx(x,y+cw*.08,'Crack!');return}
    const t=el('div','mgg mgcrumble',mbRock(1));t.style.width=t.style.height=cw*.9+'px';document.body.appendChild(t);
    const a=wa(t,[{transform:`translate3d(${x-cw*.45}px,${y-cw*.45}px,0) scale(1)`,opacity:1},{transform:`translate3d(${x-cw*.45}px,${y-cw*.4}px,0) scale(1.18,.8)`,opacity:1,offset:.3},{transform:`translate3d(${x-cw*.45}px,${y-cw*.2}px,0) scale(1.5,.2)`,opacity:0}],{duration:460,easing:'cubic-bezier(.5,0,.7,1)',fill:'both'});
    if(a)a.onfinish=()=>t.remove();else t.remove();
    burst(x,y,'#9c8a76',12,.7);burst(x,y+cw*.2,'#6a5a48',6,.5);ring(x,y,'#e8dccb',cw*1.6,520);mbSfx.crumble();buzz([12,24,12]);
    if(!FL_RM){const o=el('i','mgfr');c.appendChild(o);const f=wa(o,[{opacity:0},{opacity:1,offset:.15},{opacity:0}],{duration:1100,easing:'ease-out'});if(f)f.onfinish=()=>o.remove();else o.remove()}
    ftx(x,y+cw*.08,last?'All rocks cleared! 🪨':'Rock cleared!',last);
  }
  function thawFx(b,cw){
    const c=cells[b],[x,y]=cellPos(b),ice=el('i','mgice mgshard');c.appendChild(ice);
    const a=wa(ice,[{transform:'scale(1)',opacity:1},{transform:'scale(1.18)',opacity:.9,offset:.25},{transform:'scale(1.55)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.8,.3,1)',fill:'both'});
    if(a)a.onfinish=()=>ice.remove();else ice.remove();
    burst(x,y,'#bff3ff',12,.7);burst(x,y,'#ffffff',6,.5);ring(x,y,'#9fe8ff',cw*1.8,560);mbSfx.thaw();
    ftx(x,y-cw*.62,iceLeft(st)?'Thawed! 🧊':'All thawed! ❄️',!iceLeft(st));
  }
  function iceCrackFx(b,cw){   // thick ice loses a layer: a ring of shards, the thin ice left behind shows its cracks
    const c=cells[b],[x,y]=cellPos(b),ice=c.querySelector('.mgice');
    if(ice){ice.classList.add('cracked');wa(ice,[{transform:'scale(1.16)'},{transform:'scale(.94)',offset:.4},{transform:'none'}],{duration:380,easing:'ease-out'})}
    burst(x,y,'#dff8ff',9,.55);ring(x,y,'#bff3ff',cw*1.3,460);mbSfx.chip();mbSfx.thaw();
    ftx(x,y-cw*.62,'Cracked! One more 🧊');
  }
  function frostFx(j,cw){   // the frost creeps onto a neighbour: its ice grows in from nothing
    const[x,y]=cellPos(j);
    burst(x,y,'#e8fbff',10,.55);ring(x,y,'#7fd8ff',cw*1.4,520);mbSfx.freeze();buzz([8,30,8]);
    ftx(x,y+cw*.1,'Frost spreads! ❄️');
  }
  function deliveryFx(i,k,v,my,from){
    const s=slotEls[k];if(!s)return;const[,,cw]=cellPos(i),[x,y]=from,[sx,sy]=centerOf(s.firstElementChild),w=cw*.8;
    const t=el('div','mgg mgfly',mbIcon(v));t.style.width=t.style.height=w+'px';document.body.appendChild(t);
    const mx=(x+sx)/2,my2=Math.min(y,sy)-cw*.6;
    const a=wa(t,[{transform:`translate3d(${x-w/2}px,${y-w/2}px,0) scale(1.1)`},{transform:`translate3d(${mx-w/2}px,${my2-w/2}px,0) scale(1)`,offset:.45},{transform:`translate3d(${sx-w/2}px,${sy-w/2}px,0) scale(.5)`,opacity:.9}],{duration:FL_RM?1:560,easing:'cubic-bezier(.4,0,.6,1)',fill:'both'});
    const land=()=>{t.remove();if(my!==fgen||!grid.isConnected)return;pend=-1;
      s.classList.add('got');wa(s,[{transform:'scale(1)'},{transform:'scale(1.5) rotate(-8deg)',offset:.4},{transform:'scale(1)'}],{duration:480,easing:'cubic-bezier(.3,1.6,.5,1)'});
      burst(sx,sy,'#ff8fba',9,.5);mbSfx.pick();
      if(st.o.every(Boolean))orderWin();else ftx(sx,grid.getBoundingClientRect().top+cw*.45,'Delivered! 💐');
    };
    if(a)a.onfinish=land;else land();
    burst(x,y,'#ffe3ee',8,.55);
  }
  /* the whole ticket celebrates: every slot is stamped in turn, then a burst, a ring and the big callout */
  const cw0=()=>cells[0].getBoundingClientRect().width;
  function orderWin(){
    const[lx,ly]=centerOf(ladder),r=ladder.getBoundingClientRect();ladder.classList.add('odone');
    slotEls.forEach((s,j)=>setTimeout(()=>{if(!grid.isConnected)return;wa(s,[{transform:'scale(1)'},{transform:'scale(1.35) rotate(6deg)',offset:.4},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.3,1.6,.5,1)'});const[x,y]=centerOf(s);burst(x,y,'#ffd166',6,.4);sfx.tick(1.2+j*.15)},j*110));
    setTimeout(()=>{if(!grid.isConnected)return;sfx.sparkle();fountain(lx,ly,30);ring(lx,ly,'#ff8fba',r.width*.9,800);ftx(lx,grid.getBoundingClientRect().top+cw0()*.6,'Order complete! 💐',true)},slotEls.length*110);
  }
  /* beat 3 of a move: the new seed drops into its soil with a little puff */
  function dropIns(before,b,FLY,my){
    cells.forEach((c,i)=>{if(i!==b&&G[i]&&before[i]===0&&c.firstElementChild){
      wa(c.firstElementChild,[{transform:'translateY(-70%) scale(.5)',opacity:0},{transform:'translateY(6%) scale(1.12,.82)',opacity:1,offset:.62},{transform:'scale(.96,1.05)',offset:.82},{transform:'none'}],{duration:460,delay:FLY+260,easing:'cubic-bezier(.5,0,.6,1)',fill:'backwards'});
      if(!FL_RM)setTimeout(()=>{if(my===fgen&&grid.isConnected){const[x,y,w]=cellPos(i);burst(x,y+w*.3,'#c8a46a',4,.35)}},FLY+540);
    }});
  }
  function stuckCheck(FLY){
    if(pick(st)||hasPair(st))return;
    toast('The garden is full: Undo ↩️ and try another order');
    /* B9: a soft red pulse over the garden and the Undo button glows */
    const rd=el('i','mgred');grid.appendChild(rd);wa(rd,[{opacity:0},{opacity:.8,offset:.25},{opacity:.2,offset:.5},{opacity:.7,offset:.75},{opacity:0}],{duration:1100,delay:FLY+300,easing:'ease-in-out'});setTimeout(()=>rd.remove(),1700);
    const u=$('#undoBtn');u.classList.add('glow');setTimeout(()=>u.classList.remove('glow'),3200);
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
    if(tgt)wa(tgt,[{transform:'scale(.2,.08)',opacity:0},{transform:'scale(1.12,1.32)',opacity:1,offset:.42},{transform:'scale(1.06,.9)',offset:.66},{transform:'scale(.98,1.03)',offset:.84},{transform:'none'}],{duration:640,delay:FLY,easing:'cubic-bezier(.3,1.3,.5,1)',fill:'backwards'});
    cells[b].classList.add('mgup');
    if(ev.frz>=0){const ice=cells[ev.frz].querySelector('.mgice');if(ice)wa(ice,[{transform:'scale(.3) rotate(-20deg)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none'}],{duration:520,delay:FLY,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'})}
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
      // twist beats: rocks crack, the ice shatters or creeps on, a stage the ticket wants makes the ticket wiggle
      ev.chips.forEach(j=>rockFx(j,cw,!rocksLeft(st)));
      if(ev.thaw)thawFx(b,cw);
      if(ev.crack)iceCrackFx(b,cw);
      if(ev.frz>=0)frostFx(ev.frz,cw);
      const k=wantAt(st,nv);
      if(k>=0&&slotEls[k]){wa(slotEls[k],[{transform:'none'},{transform:'rotate(-9deg) scale(1.2)',offset:.25},{transform:'rotate(7deg) scale(1.15)',offset:.55},{transform:'none'}],{duration:520,easing:'ease-out'});mbSfx.ready()}
      // name the stage that just grew; a brand-new best stage gets a big callout and its ladder icon pops
      if(ev.thaw||ev.crack)return;
      if(nv>bestBefore){
        floatText(bx,by-cw*.55,`${MB_NAMES[nv]}! ${nv>=5?'🌸':'🌱'}`,true);
        const s=stageEls[nv-1];if(s){wa(s,[{transform:'scale(1)'},{transform:'scale(1.7) rotate(-10deg)',offset:.35},{transform:'scale(1.08)'}],{duration:620,easing:'cubic-bezier(.3,1.6,.5,1)'});const[lx,ly]=centerOf(s);burst(lx,ly,col,6,.45)}
      }else if(!FL_RM&&!ev.chips.length&&ev.frz<0)floatText(bx,by-cw*.5,MB_NAMES[nv]);
    },FLY);
    dropIns(before,b,FLY,my);
    api.good(null,{silent:true});
    if(won){api.win(starsFor(moves,s3,s2));setTimeout(()=>{if(grid.isConnected)finish(b)},FLY)}
    else stuckCheck(FLY);
    return true;
  }
  /* order: hand the plant on cell i to the florist (from = where the finger let go) */
  function deliver(i,from){
    if(api.over()||!st.o||wantAt(st,G[i])<0)return false;
    const v=G[i],[x,y]=cellPos(i);
    moves++;sel=-1;dragD=false;
    const ev=deliverStep(st,i,moves);pend=ev.slot;
    const before=shown.map((k,j)=>k===-1||j===i?0:k%16);render();api.commit();
    const my=++fgen;sfx.swish();buzz(8);
    deliveryFx(i,ev.slot,v,my,from||[x,y]);
    dropIns(before,-1,0,my);
    api.good(null,{silent:true});
    if(ev.won)api.win(starsFor(moves,s3,s2));else stuckCheck(0);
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
    if(++deniedN<=2||deniedN%4===0)toast(st.f&&st.f[i]?(st.f[i]>1?'🧊 Thick ice! Drop a matching plant ONTO it twice to thaw it':'🧊 Frozen! Drag a matching plant ONTO it to thaw it'):hasBig?'🪨 Merge right next to a rock to crack it. Mossy boulders take two hits':'🪨 Rocks crack when you merge on a cell right next to them');
  }
  if(TW==='order')ladder.addEventListener('click',()=>{
    if(api.over())return;
    if(sel>=0&&wantAt(st,G[sel])>=0){deliver(sel);return}
    sfx.tick(.8);toast(canDlv(st)?'💐 Drag a plant with a 💐 tag onto the ticket (or tap it, then the ticket)':'💐 Grow a plant the ticket wants, then deliver it here');
  });

  /* ---- dragging ---- */
  let ghost=null,from=-1,tgt=-1,rect=null,lr=null,onT=false;
  function mkGhost(i){
    const[,,w]=cellPos(i);ghost=el('div','mgg',mbIcon(G[i]));ghost.style.width=ghost.style.height=w*.94+'px';document.body.appendChild(ghost);
    cells[i].classList.add('lifted');
  }
  function targetAt(x,y){
    const r=rect;if(x<r.left||x>r.right||y<r.top||y>r.bottom)return -1;
    const cx=Math.floor((x-r.left)/r.width*n),cy=Math.floor((y-r.top)/r.height*n);return cy*n+cx;
  }
  const offTicket=()=>{onT=false;dragD=false;lr=null;ladder.classList.remove('dropon','dropok')};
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
      if(wantAt(st,G[i])>=0){lr=ladder.getBoundingClientRect();dragD=true;ladder.classList.add('dropok')}
      from=i;tgt=-1;mkGhost(i);sfx.lift();cells.forEach((c,j)=>c.classList.toggle('twin',j!==i&&G[j]===G[i]&&G[i]<MB_MAX));return true;
    },
    move(x,y,e){
      if(!ghost)return;const w=ghost.offsetWidth,ly=y-LIFT(e);
      ghost.style.transform=`translate3d(${x-w/2}px,${ly-w/2}px,0) scale(1.14)`;
      const t=targetAt(x,ly);const ok=t>=0&&t!==from&&G[t]===G[from]&&G[t]<MB_MAX?t:-1;
      if(ok!==tgt){if(tgt>=0)cells[tgt].classList.remove('tg');tgt=ok;if(ok>=0){cells[ok].classList.add('tg');sfx.tick(1.4)}}
      if(lr){const on=x>=lr.left-14&&x<=lr.right+14&&ly>=lr.top-18&&ly<=lr.bottom+18;if(on!==onT){onT=on;ladder.classList.toggle('dropon',on);if(on)sfx.tick(1.7)}}
    },
    end(x,y,e,moved){
      const i=from;if(!ghost)return;
      const t=tgt;if(t>=0)cells[t].classList.remove('tg');tgt=-1;
      const toT=onT;offTicket();
      const g=ghost;ghost=null;from=-1;cells[i].classList.remove('lifted');cells.forEach(c=>c.classList.remove('twin'));
      const drop=()=>g.remove();
      if(moved&&toT){drop();deliver(i,[x,y-LIFT(e)]);return}
      if(moved&&t>=0){drop();merge(i,t,[x,y-LIFT(e)]);return}
      if(!moved){ // tap: pick up / merge with the picked-up twin
        drop();
        if(sel>=0&&sel!==i&&G[sel]===G[i]&&merge(sel,i))return;
        sel=sel===i?-1:i;render();sfx.tick(sel>=0?1.3:.8);return;
      }
      // dropped on nothing useful: float back home
      sfx.bonk();api.meh();render();
      const[hx,hy,w]=cellPos(i);
      const a=wa(g,[{transform:g.style.transform},{transform:`translate3d(${hx-w*.47}px,${hy-w*.47}px,0) scale(1)`}],{duration:200,easing:'cubic-bezier(.3,1.4,.5,1)'});
      if(a)a.onfinish=drop;else drop();
    },
    cancel(){cells.forEach(c=>c.classList.remove('twin'));offTicket();if(ghost){ghost.remove();ghost=null}if(from>=0)cells[from].classList.remove('lifted');if(tgt>=0)cells[tgt].classList.remove('tg');from=-1;tgt=-1}
  });

  const gName=`${MB_NAMES[goal.G]}${goal.c>1?` ×${goal.c}`:''}`;
  return{
    goal:TW==='rocks'?`Grow a ${gName} · clear ${total} 🪨`:TW==='frost'?`Grow a ${gName} · thaw all the 🧊`:TW==='order'?`Deliver: ${names(ORD)}`:undefined,
    snap:()=>JSON.stringify(TW?{G,moves,s:st.s,f:st.f,o:st.o}:{G,moves}),
    restore(s){let o;try{o=JSON.parse(s)}catch(_){o={}}
      const okG=o&&Array.isArray(o.G)&&o.G.length===CELLS;   // a broken snapshot falls back to the level start
      G=okG?o.G:st0.g.slice();moves=okG?o.moves|0:0;
      const ar=(x,d)=>d?(okG&&Array.isArray(x)&&x.length===d.length?x:d).slice():null;
      st={g:G,s:ar(o.s,st0.s),f:ar(o.f,st0.f),o:ar(o.o,st0.o)};
      sel=-1;pend=-1;fgen++;shown.fill(-1);offTicket();
      cells.forEach(c=>c.classList.remove('glow','hint','lifted','tg','mgup'));slotEls.forEach(s=>s.classList.remove('hint'));ladder.classList.remove('odone');render()},
    hint(){
      const p=pick(st);if(!p){toast('No pairs left: try Undo ↩️');return false}
      cells.forEach(c=>{c.removeAttribute('data-h');c.classList.remove('hint')});slotEls.forEach(s=>s.classList.remove('hint'));
      if(p[1]<0){cells[p[0]].dataset.h=1;api.flash(cells[p[0]],3200);const s=slotEls[wantAt(st,G[p[0]])];if(s)api.flash(s,3200);api.coach('💡 Drag the glowing plant onto the ticket');return true}
      [0,1].forEach(k=>{cells[p[k]].dataset.h=k+1;api.flash(cells[p[k]],3200)});
      api.coach(st.s&&NB[p[1]].some(j=>st.s[j]>0)?'💡 Drop it on the twin with the arrow, by the rock':st.f&&st.f[p[1]]?'💡 Drag the glowing plant onto the ice':'💡 Follow the glow');
      return true;
    },
    _bot(){const p=pick(st);if(!p)return false;return p[1]<0?deliver(p[0]):merge(p[0],p[1])},
    destroy(){if(ghost)ghost.remove();clearInterval(idleT)}
  };
};
/* twist sounds, built from the shared synth voices (js/audio.js) */
const mbSfx={
  chip(){if(!ok())return;noise({dur:.07,vol:.13,type:'bandpass',f:2200,q:1.6});voice({f:180,dur:.09,type:'triangle',vol:.12,slide:.6,lp:1400})},
  crumble(){if(!ok())return;const t=now();noise({t,dur:.38,vol:.16,type:'lowpass',f:900,f2:160});voice({f:120,dur:.22,vol:.16,slide:.5,t});for(let k=0;k<4;k++)noise({t:t+.08+k*.05,dur:.03,vol:.07,type:'bandpass',f:700+k*260,q:3})},
  thaw(){if(!ok())return;const t=now();noise({t,dur:.12,vol:.09,type:'highpass',f:4200});[96,91,100,95].forEach((m,i)=>bell(mtof(m+(AU.key||0)),.05,.5,.03+i*.04,(i/3-.5)*.6))},
  freeze(){if(!ok())return;const t=now();noise({t,dur:.3,vol:.07,type:'highpass',f:3000,f2:6000});[100,96,93,88].forEach((m,i)=>bell(mtof(m+(AU.key||0)),.04,.6,.02+i*.06,(.5-i/3)*.6))},
  ready(){if(!ok())return;marimba(pent(10,60),.1,0);marimba(pent(12,60),.1,.07)},
  pick(){if(!ok())return;sfx.coin();marimba(pent(12,60),.16,.06)}
};
