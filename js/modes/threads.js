'use strict';
/* ---------- Star Threads: light up every thread of a constellation in one continuous path ----------
   Press a star and slide to a star it is linked to: that thread lights up and the path carries on from there. Each
   thread can be lit only once. The constellation is generated so that a single path through every thread exists
   (connected, at most two stars with an odd number of threads), so every level can be finished. Hints and the bot use
   Hierholzer's algorithm from the current end of the path, and rewind the path first if it can no longer finish. */
const CONSTELLATIONS=['The Sleepy Fox','The Little Teapot','The Paper Lantern','The Gentle Whale','The Moon Moth','The Tiny Crown','The Garden Gate','The Night Owl','The Dancing Crane','The Lucky Clover','The Silver Kite','The Quiet Harbor'];
const thrDemo=(P,E,lit,finger)=>`<svg class="thd" viewBox="0 0 120 80">${E.map(([a,b],i)=>`<line class="${lit.includes(i)?'g':'d'}" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join('')}${P.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5.5"/>`).join('')}${finger?`<text class="fg" x="${finger[0]}" y="${finger[1]}">👆</text>`:''}</svg>`;
registerMode('threads',{name:'Star Threads',icon:'✨',col:'#7c6bff',tip:'Light up every thread in one continuous path: press a star and slide to a linked star. Each thread lights only once.'},{
  goal:'Light up every thread of the constellation in one continuous path.',
  steps:['Press a star and slide to a star it is linked to. The thread lights up.','Keep going from the bright star. Each thread can only be lit once. You can lift your finger and carry on.','Light every thread to finish. Stuck? Undo ↩️, or tap 💡 for the next thread.'],
  demo:()=>{const P=[[16,62],[60,14],[104,62],[60,62]],E=[[0,1],[1,2],[2,3],[3,0],[1,3]];
    return htStage(thrDemo(P,E,[],[10,76]),thrDemo(P,E,[0,1,2,3,4]),'Press a star and slide along the threads','Every thread lit: the stars shine!')}
});
/* Twists, in debut order: hidden pictures in the dark, one-way comet threads, threads that must be lit twice */
const THR_TW={
  figure:{id:'figure',name:'Hidden Pictures',ic:'🔭',col:'#ffd166',desc:'Threads hide in the dark until you reach one of their stars: light them all to reveal the picture.',noun:'Pictures'},
  comet:{id:'comet',name:'Comet Trails',ic:'☄️',col:'#6be4ff',desc:'Comet threads fly one way only: slide along their arrows.',noun:'Comets'},
  twin:{id:'twin',name:'Twin Threads',ic:'〰️',col:'#ff8ad8',desc:'Double threads must be lit twice: once for each strand.',noun:'Twins'}};
for(const k in THR_TW)registerTwist('threads',THR_TW[k]);
/* how hard a board is for a player who wanders: the share of random walks (from a star a path can start at, taking any
   free thread) that light every thread. Used to re-roll twist boards that came out easier than classic ones. */
function thrRW(N,E,dir,T,rng){
  const adj=[...Array(N)].map(()=>[]),dg=Array(N).fill(0),io=Array(N).fill(0);
  E.forEach(([a,b],i)=>{adj[a].push(i);if(!dir)adj[b].push(i);dg[a]++;dg[b]++;io[a]++;io[b]--});
  let S0=[...Array(N).keys()].filter(v=>dir?io[v]>0:dg[v]%2);if(!S0.length)S0=[...Array(N).keys()];
  let ok=0;const u=new Uint8Array(E.length),opt=[];
  for(let k=0;k<T;k++){u.fill(0);let v=S0[Math.floor(rng()*S0.length)],c=0;
    for(;;){opt.length=0;for(const i of adj[v])if(!u[i])opt.push(i);if(!opt.length)break;const i=opt[Math.floor(rng()*opt.length)];u[i]=1;c++;v=E[i][0]===v?E[i][1]:E[i][0]}
    if(c===E.length)ok++}
  return ok/T;
}
/* the wander score a twist board must not beat (classic boards sit at about .70 / .61 / .60 at these tiers) */
const thrRWMax=tier=>tier<3?.68:tier<7?.58:.55;

/* Star Pictures: hand-drawn figures in the 100x100 board. Each is connected with at most two odd stars (one continuous
   path through every thread exists), no two threads cross and no star sits on another star's thread. O is the outline
   that glows in behind the stars as the picture is lit. Ordered roughly by size. */
const THR_FIGS=[
  {id:'house',name:'The Little House',ic:'🏠',P:[[50,12],[18,42],[82,42],[18,88],[82,88],[42,88],[58,88],[42,64],[58,64]],
    E:[[0,1],[1,3],[3,5],[5,7],[7,8],[8,6],[6,4],[4,2],[2,0],[1,2]],O:[0,2,4,3,1]},
  {id:'kite',name:'The Silver Kite',ic:'🪁',P:[[50,8],[22,38],[78,38],[50,68],[50,38],[38,82],[58,90],[26,90],[24,74]],
    E:[[0,1],[1,3],[3,2],[2,0],[0,4],[4,3],[3,5],[5,6],[5,7],[7,8],[8,5]],O:[0,2,3,1]},
  {id:'sail',name:'The Brave Sailboat',ic:'⛵',P:[[50,8],[50,40],[50,70],[22,52],[78,52],[12,72],[88,72],[28,88],[72,88]],
    E:[[0,1],[1,2],[0,3],[3,2],[0,4],[4,2],[5,2],[2,6],[5,7],[7,8],[8,6]],O:[0,4,6,8,7,5,3]},
  {id:'crown',name:'The Tiny Crown',ic:'👑',P:[[12,30],[31,48],[50,18],[69,48],[88,30],[82,78],[18,78],[50,62],[50,78]],
    E:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,8],[8,6],[6,0],[1,7],[7,3],[7,8],[1,3]],O:[0,1,2,3,4,5,8,6]},
  {id:'cat',name:'The Curious Cat',ic:'🐱',P:[[14,46],[22,12],[40,30],[60,30],[78,12],[86,46],[76,74],[50,86],[24,74],[50,58]],
    E:[[0,1],[1,2],[3,4],[4,5],[5,6],[6,7],[7,8],[8,0],[2,9],[3,9],[0,9],[5,9]],O:[0,1,2,3,4,5,6,7,8]},
  {id:'tree',name:'The Winter Pine',ic:'🌲',P:[[50,8],[34,30],[66,30],[24,54],[76,54],[12,78],[88,78],[42,78],[58,78],[42,91],[58,91]],
    E:[[0,1],[0,2],[1,3],[2,4],[3,4],[3,5],[4,6],[5,7],[7,9],[9,10],[10,8],[8,6]],O:[0,2,4,6,8,10,9,7,5,3,1]},
  {id:'fish',name:'The Happy Fish',ic:'🐟',P:[[12,50],[30,30],[54,24],[74,50],[54,76],[30,70],[90,28],[90,72],[40,50],[40,88]],
    E:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[3,6],[6,7],[7,3],[1,8],[8,5],[4,9],[9,5]],O:[0,1,2,3,6,7,3,4,9,5]},
  {id:'fox',name:'The Sleepy Fox',ic:'🦊',P:[[22,12],[78,12],[34,36],[66,36],[50,28],[16,52],[84,52],[36,70],[64,70],[50,88],[50,54]],
    E:[[0,2],[2,4],[4,3],[3,1],[1,6],[6,8],[8,9],[9,7],[7,5],[5,0],[2,10],[3,10],[10,7],[10,8],[7,8]],O:[0,2,4,3,1,6,8,9,7,5]},
  {id:'whale',name:'The Gentle Whale',ic:'🐋',P:[[10,54],[24,36],[46,30],[66,38],[78,54],[90,36],[92,68],[62,72],[38,74],[20,68],[34,52],[40,12]],
    E:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,4],[4,7],[7,8],[8,9],[9,0],[1,11],[11,2],[10,1],[10,9]],O:[0,1,2,3,4,5,6,4,7,8,9]},
  {id:'fly',name:'The Moon Butterfly',ic:'🦋',P:[[50,24],[50,50],[50,78],[18,14],[12,44],[82,14],[88,44],[22,82],[78,82],[40,9],[60,9]],
    E:[[0,1],[1,2],[0,3],[3,4],[4,1],[0,5],[5,6],[6,1],[1,7],[7,2],[1,8],[8,2],[0,9],[0,10],[9,10]],O:[0,3,4,1,7,2,8,1,6,5]},
  {id:'rocket',name:'The Star Rocket',ic:'🚀',P:[[50,8],[38,28],[62,28],[38,62],[62,62],[22,82],[78,82],[42,77],[58,77],[50,91],[50,44]],
    E:[[0,1],[0,2],[1,2],[1,3],[2,4],[3,4],[3,5],[5,7],[7,3],[4,6],[6,8],[8,4],[7,8],[7,9],[9,8],[1,10],[10,2]],O:[0,2,4,6,8,9,7,5,3,1]},
];
const thrSeg=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
const thrPtSeg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const thrOdd=(N,E)=>{const d=Array(N).fill(0);E.forEach(([a,b])=>{d[a]++;d[b]++});return d.map((x,i)=>x%2?i:-1).filter(i=>i>=0)};
const thrConnected=(N,E)=>{const seen=new Set([0]),st=[0];while(st.length){const v=st.pop();for(const[a,b]of E){const o=a===v?b:b===v?a:-1;if(o>=0&&!seen.has(o)){seen.add(o);st.push(o)}}}return seen.size===N};
/* a picture for this tier: small ones first, bigger ones later, mirrored half the time and nudged a little; from tier 2
   on a few extra threads are woven in (only between stars that keep the one-path rule, else the plain picture) */
function thrFigure(R,tier){
  const pool=THR_FIGS.filter(f=>tier<3?f.E.length<=12:tier<7?f.E.length>=11&&f.E.length<=15:f.E.length>=12);
  const f=pool[Math.floor(R()*pool.length)],flip=R()<.5;
  const P=f.P.map(([x,y])=>[clamp((flip?100-x:x)+(R()-.5)*3,10,90),clamp(y+(R()-.5)*3,10,90)]),N=P.length;
  let E=f.E.map(e=>e.slice());
  const extra=tier<2?0:tier<5?2:tier<9?3:4;
  if(extra){
    const has=new Set(E.map(([a,b])=>Math.min(a,b)+','+Math.max(a,b))),ang=(u,w)=>Math.atan2(P[w][1]-P[u][1],P[w][0]-P[u][0]);
    const ok=(EE,a,b)=>{if(has.has(Math.min(a,b)+','+Math.max(a,b)))return false;
      for(const[c,d]of EE)if(c!==a&&c!==b&&d!==a&&d!==b&&thrSeg(P[a],P[b],P[c],P[d]))return false;
      for(let v=0;v<N;v++)if(v!==a&&v!==b&&thrPtSeg(P[v],P[a],P[b])<7)return false;
      for(const[c,d]of EE)for(const[u,w]of[[a,b],[b,a]]){const o=c===u?d:d===u?c:-1;if(o<0)continue;let t=Math.abs(ang(u,w)-ang(u,o));if(t>Math.PI)t=2*Math.PI-t;if(t<.45)return false}
      return true};
    const cand=[];for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){const d=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);if(d>14&&d<46)cand.push([a,b,R()])}
    cand.sort((x,y)=>x[2]-y[2]);
    for(let t=0;t<12;t++){
      const EE=E.slice(),added=[];
      for(const[a,b]of cand.slice(t*3))if(added.length<extra&&ok(EE,a,b)){EE.push([a,b]);added.push(EE.length-1)}
      /* pair off odd stars with more extra threads (never touching the picture's own) */
      for(let g=0;g<6;g++){const odd=thrOdd(N,EE);if(odd.length<=2)break;let done=false;
        for(let x=0;x<odd.length&&!done;x++)for(let y=x+1;y<odd.length&&!done;y++){const a=odd[x],b=odd[y],d=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);if(d>14&&d<50&&ok(EE,a,b)){EE.push([a,b]);done=true}}
        if(!done)break}
      if(EE.length>E.length&&thrOdd(N,EE).length<=2){E=EE;break}
    }
  }
  return{P,E,fig:f,flip};
}

/* A constellation: N stars spread over the board, threads between near neighbours that never cross, never pass close
   to another star and never meet at a sliver angle. Then the odd-thread stars are paired off until at most two remain,
   which makes one continuous path through every thread possible. Returns {P,E}.
   With twins>0 (Twin Threads) that many long threads are doubled before the pairing-off: a doubled thread adds one to
   each end, so doubling a thread between two odd stars pairs them off too. */
function thrGenerate(R,N,Et,SIZE,PAD,twins=0,TR=R){
  const seg=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
  const ptSeg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
  for(let tries=0;tries<300;tries++){
    const P=[],minD=N>9?16:18;
    for(let k=0;k<4000&&P.length<N;k++){const p=[PAD+R()*(SIZE-2*PAD),PAD+R()*(SIZE-2*PAD)];if(P.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=minD))P.push(p)}
    if(P.length<N)continue;
    const E=[],deg=Array(N).fill(0),has=new Set(),key=(a,b)=>Math.min(a,b)+','+Math.max(a,b);
    const ok=(a,b,maxDeg)=>{
      if(has.has(key(a,b))||deg[a]>=maxDeg||deg[b]>=maxDeg)return false;
      for(const[c,d]of E)if(c!==a&&c!==b&&d!==a&&d!==b&&seg(P[a],P[b],P[c],P[d]))return false;
      for(let v=0;v<N;v++)if(v!==a&&v!==b&&ptSeg(P[v],P[a],P[b])<6)return false;
      const ang=(u,w)=>Math.atan2(P[w][1]-P[u][1],P[w][0]-P[u][0]);
      for(const[c,d]of E)for(const[u,w]of[[a,b],[b,a]]){const o=c===u?d:d===u?c:-1;if(o<0)continue;let t=Math.abs(ang(u,w)-ang(u,o));if(t>Math.PI)t=2*Math.PI-t;if(t<.42)return false}
      return true;
    };
    const add=(a,b)=>{E.push([a,b]);deg[a]++;deg[b]++;has.add(key(a,b))};
    const cand=[];for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){const d=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);if(d<52)cand.push([a,b,d*(.8+R()*.45)])}
    cand.sort((x,y)=>x[2]-y[2]);
    // connect everything first (Kruskal over the planar candidates), then add threads up to the target count
    const comp=[...Array(N).keys()],find=v=>comp[v]===v?v:comp[v]=find(comp[v]);
    for(const[a,b]of cand)if(find(a)!==find(b)&&ok(a,b,4)){add(a,b);comp[find(a)]=find(b)}
    if(new Set(P.map((_,v)=>find(v))).size>1)continue;
    for(const[a,b]of cand)if(E.length<Et&&ok(a,b,4))add(a,b);
    if(twins){
      /* long threads between busy stars (3+ threads each) first, never two twins on one star: a twin on a quiet star
         is a free bounce there and back */
      const pool=shuffle(E.map((_,i)=>i).filter(i=>Math.hypot(P[E[i][0]][0]-P[E[i][1]][0],P[E[i][0]][1]-P[E[i][1]][1])>=17),TR);
      const busy=i=>Math.min(deg[E[i][0]],deg[E[i][1]])>=3?1:0,oddN=i=>deg[E[i][0]]%2+deg[E[i][1]]%2;
      pool.sort((x,y)=>busy(y)-busy(x)||oddN(y)-oddN(x));
      const on=new Set(),pick=[];for(const i of pool){if(pick.length>=twins)break;const[a,b]=E[i];if(on.has(a)||on.has(b))continue;pick.push(i);on.add(a);on.add(b)}
      for(const i of pick){const[a,b]=E[i];E.push([a,b]);deg[a]++;deg[b]++}
    }
    // pair off odd stars: join two of them with a new thread, or drop a thread between two of them if that keeps it connected
    const connected=()=>{const seen=new Set([0]),st=[0];while(st.length){const v=st.pop();for(const[a,b]of E){const o=a===v?b:b===v?a:-1;if(o>=0&&!seen.has(o)){seen.add(o);st.push(o)}}}return seen.size===N};
    for(let guard=0;guard<40;guard++){
      const odd=[...Array(N).keys()].filter(v=>deg[v]%2);if(odd.length<=2)break;
      let done=false;
      for(const[a,b]of cand)if(deg[a]%2&&deg[b]%2&&ok(a,b,5)){add(a,b);done=true;break}
      if(done)continue;
      for(let i=E.length-1;i>=0&&!done;i--){const[a,b]=E[i];if(!(deg[a]%2&&deg[b]%2))continue;E.splice(i,1);if(connected()){deg[a]--;deg[b]--;if(!E.some(([c,d])=>key(c,d)===key(a,b)))has.delete(key(a,b));done=true}else E.splice(i,0,[a,b])}
      if(!done)break;
    }
    if([...Array(N).keys()].filter(v=>deg[v]%2).length>2||!connected()||E.length<N)continue;
    if(twins&&new Set(E.map(([a,b])=>key(a,b))).size>E.length-Math.min(2,twins))continue;   // too few doubles left
    return{P,E,tries};
  }
  return{P:[[22,78],[50,22],[78,78],[50,58],[22,40],[78,40]],E:[[0,1],[1,2],[2,3],[3,0],[0,4],[4,1],[1,5],[5,2]],fallback:true};
}

MAKERS.threads=function({R,tier,board,api,twist,TR}){
  const SIZE=100,PAD=11,TW=twist==='figure'||twist==='comet'||twist==='twin'?twist:null;TR=TR||R;
  const N0=tier<1?5:tier<2?6:tier<4?7:tier<6?8:tier<9?9:tier<13?10:11;
  const Et=N0+1+Math.min(Math.floor(N0*.7),1+Math.floor(tier*.8));
  /* twist boards: a few candidates, keeping the hardest to wander through, so a twist level is never easier than a classic one */
  let gen;
  if(TW==='figure'||TW==='twin'){const t0=performance.now(),cap=thrRWMax(tier);let best=null,bs=2;
    for(let k=0;k<6;k++){const g=TW==='figure'?thrFigure(TR,tier):thrGenerate(R,N0,Et,SIZE,PAD,tier<4?2:tier<8?3:4,TR);
      const sc=g.fallback?1.5:thrRW(g.P.length,g.E,false,160,TR);if(sc<bs){bs=sc;best=g}if(bs<=cap||performance.now()-t0>40)break}
    gen=best;gen.rw=bs;gen.ms=performance.now()-t0}
  else gen=thrGenerate(R,N0,Et,SIZE,PAD,0,TR);
  const P=gen.P,E=gen.E,N=P.length,NS='http://www.w3.org/2000/svg',fig=gen.fig||null;
  const pk=(a,b)=>a+','+b,ePairs={};E.forEach(([a,b],i)=>{(ePairs[pk(a,b)]=ePairs[pk(a,b)]||[]).push(i);if(a!==b)(ePairs[pk(b,a)]=ePairs[pk(b,a)]||[]).push(i)});
  const deg=Array(N).fill(0);E.forEach(([a,b])=>{deg[a]++;deg[b]++});
  const odd=[...Array(N).keys()].filter(v=>deg[v]%2);
  const other=(i,v)=>E[i][0]===v?E[i][1]:E[i][0];
  let dir=false;   // Comet Trails: every thread runs from E[i][0] to E[i][1]
  /* Twin Threads: the two strands of a doubled thread (sib[i] is the other strand, or -1) */
  const sib=E.map((_,i)=>{const l=ePairs[pk(E[i][0],E[i][1])];return l.length>1?l.find(j=>j!==i):-1});
  const twinPairs=E.map((_,i)=>i).filter(i=>sib[i]>i).map(i=>[i,sib[i]]);
  const s3=E.length+Math.max(2,Math.ceil(E.length*.3)),s2=2*E.length+4;
  const name=fig?fig.name:R.pick(CONSTELLATIONS);
  let path=[],moves=0,used=new Uint8Array(E.length),over=false,hintTO=0;
  /* Hidden Pictures: a thread stays in the dark until one of its stars has been reached (seen: stars ever on the path) */
  const fog=TW==='figure';let seen=new Uint8Array(N),fx=false;
  const vis=i=>!fog||!!(seen[E[i][0]]||seen[E[i][1]]);
  /* Comet Trails and Hidden Pictures only let a path begin where it can finish (the ringed stars) */
  const starts=dir=>odd.length?(dir?[odd[0]]:odd):[];

  /* ---- path logic ---- */
  /* the thread a step from a to b lights: the first unlit strand between them that runs that way, or -1 */
  const edgeTo=(a,b,u=used)=>{const l=ePairs[pk(a,b)];if(!l)return-1;for(const i of l)if(!u[i]&&(!dir||E[i][0]===a))return i;return-1};
  const canGo=(i,v)=>!used[i]&&(dir?E[i][0]===v:E[i][0]===v||E[i][1]===v);
  /* the threads a path lights, in order; stops at the first step that is not a free thread (an old or foreign snapshot) */
  const walk=pth=>{const u=new Uint8Array(E.length),seq=[];let k=1;for(;k<pth.length;k++){const i=edgeTo(pth[k-1],pth[k],u);if(i<0)break;u[i]=1;seq.push(i)}return{u,seq,ok:k>=pth.length}};
  const usedOf=pth=>walk(pth).u;
  const left=()=>E.length-used.reduce((a,b)=>a+b,0);
  const freeFrom=v=>E.some((_,i)=>canGo(i,v));
  /* one path through every unused thread starting at s (Hierholzer; directed on Comet Trails), as edge indices; null if impossible */
  function trailFrom(s,u){
    const cnt=E.length-u.reduce((a,b)=>a+b,0);if(!cnt)return[];
    const adj=[...Array(N)].map(()=>[]);E.forEach(([a,b],i)=>{if(!u[i]){adj[a].push(i);if(!dir)adj[b].push(i)}});
    const taken=new Uint8Array(E.length),ptr=Array(N).fill(0),stack=[[s,-1]],out=[];
    while(stack.length){
      const[v,e]=stack[stack.length-1];
      while(ptr[v]<adj[v].length&&taken[adj[v][ptr[v]]])ptr[v]++;
      if(ptr[v]===adj[v].length){stack.pop();if(e>=0)out.push(e)}
      else{const ei=adj[v][ptr[v]];taken[ei]=1;stack.push([other(ei,v),ei])}
    }
    if(out.length!==cnt)return null;
    out.reverse();let cur=s;for(const ei of out){if(dir?E[ei][0]!==cur:E[ei][0]!==cur&&E[ei][1]!==cur)return null;cur=other(ei,cur)}
    return out;
  }
  const goodStart=()=>odd.length?odd[0]:0;
  /* Comet Trails: point every thread the way one full path from the start walks it, so that path always exists */
  if(TW==='comet'){const t=trailFrom(goodStart(),new Uint8Array(E.length));if(t){let v=goodStart();for(const i of t){if(E[i][0]!==v)E[i].reverse();v=E[i][1]}dir=true}}
  /* the next thread to light; if the current path can no longer finish, how far to rewind first */
  function plan(){
    if(!path.length){const s=goodStart();return{keep:0,from:s,to:other(trailFrom(s,used)[0],s)}}
    for(let k=path.length;k>=1;k--){const pth=path.slice(0,k),t=trailFrom(pth[k-1],usedOf(pth));if(t&&t.length)return{keep:k,from:pth[k-1],to:other(t[0],pth[k-1])}}
    const s=goodStart();return{keep:0,from:s,to:other(trailFrom(s,new Uint8Array(E.length))[0],s)};
  }

  /* ---- DOM ---- */
  const box=el('div','thr glass'+(TW?' tw-'+TW:''));
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('class','thsvg');
  svg.innerHTML=`<defs><radialGradient id="thHalo"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd166" stop-opacity=".55"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
    <radialGradient id="thHaloDim"><stop offset="0" stop-color="#dfe6ff" stop-opacity=".7"/><stop offset=".4" stop-color="#8fa2ff" stop-opacity=".22"/><stop offset="1" stop-color="#8fa2ff" stop-opacity="0"/></radialGradient>
    <linearGradient id="thStar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".55" stop-color="#ffd166"/><stop offset="1" stop-color="#f0a020"/></linearGradient>
    <linearGradient id="thStarDim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#aab8ff"/></linearGradient>
    <radialGradient id="thFig" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff1c4" stop-opacity=".5"/><stop offset=".6" stop-color="#ffb84a" stop-opacity=".28"/><stop offset="1" stop-color="#ff7ad9" stop-opacity=".22"/></radialGradient></defs>
    <g class="tfg"></g><g class="tl"></g><g class="tx"></g><line class="trb"/><g class="ts"></g><g class="tfx"></g>`;
  const banner=el('div','thname',`<small>${fig?'hidden picture':'constellation'}</small>${fig?fig.ic+' ':''}${name}`);
  box.append(svg,banner);board.appendChild(box);
  const gl=svg.querySelector('.tl'),gx=svg.querySelector('.tx'),gs=svg.querySelector('.ts'),gfx_=svg.querySelector('.tfx'),band=svg.querySelector('.trb');
  const mk=(tag,cls)=>{const e=document.createElementNS(NS,tag);if(cls)e.setAttribute('class',cls);return e};
  const setL=(l,a,b)=>{l.setAttribute('x1',a[0].toFixed(2));l.setAttribute('y1',a[1].toFixed(2));l.setAttribute('x2',b[0].toFixed(2));l.setAttribute('y2',b[1].toFixed(2))};
  /* a twin's strands sit side by side: the offset is fixed by the pair (lower star first), not by the way it is travelled */
  const offOf=i=>{if(sib[i]<0)return[0,0];const[a,b]=E[i][0]<E[i][1]?E[i]:[E[i][1],E[i][0]],dx=P[b][0]-P[a][0],dy=P[b][1]-P[a][1],l=Math.hypot(dx,dy)||1,s=(i<sib[i]?1:-1)*1.25;return[-dy/l*s,dx/l*s]};
  const OFF=E.map((_,i)=>offOf(i)),at=(v,i)=>[P[v][0]+OFF[i][0],P[v][1]+OFF[i][1]];
  const thr=E.map(([a,b],i)=>{const g=mk('line','thg'),c=mk('line','th'+(sib[i]>=0?' tw':'')+(TW==='comet'?' cm':''));setL(g,at(a,i),at(b,i));setL(c,at(a,i),at(b,i));gl.append(g,c);return{g,c}});
  /* Comet Trails: chevrons along each thread show its way (they flow on the threads that leave the bright star) */
  const chev=dir?E.map(([a,b])=>{const dx=P[b][0]-P[a][0],dy=P[b][1]-P[a][1],L=Math.hypot(dx,dy),deg_=Math.atan2(dy,dx)*180/Math.PI,g=mk('g','tcv');
    for(const f of L>36?[.34,.66]:[.5]){const h=mk('g');h.setAttribute('transform',`translate(${(P[a][0]+dx*f).toFixed(2)} ${(P[a][1]+dy*f).toFixed(2)}) rotate(${deg_.toFixed(1)})`);h.innerHTML='<path class="chv" d="M-1.5-2.1L1.1 0-1.5 2.1"/>';g.appendChild(h)}
    gx.appendChild(g);return g}):null;
  /* Twin Threads: a ×2 badge on each double thread, counting down as its strands are lit */
  const badges=twinPairs.map(([i])=>{const[a,b]=E[i],g=mk('g','ttw');g.setAttribute('transform',`translate(${((P[a][0]+P[b][0])/2).toFixed(2)} ${((P[a][1]+P[b][1])/2).toFixed(2)})`);
    g.innerHTML='<g class="tb"><circle r="3.1"/><text y="1.15">×2</text></g>';gx.appendChild(g);return g});
  /* Star Pictures: the outline that fills in behind the stars as the picture is lit */
  const figEl=fig?(()=>{const p=mk('path','tfig');p.setAttribute('d','M'+fig.O.map(v=>P[v][0].toFixed(1)+' '+P[v][1].toFixed(1)).join('L')+'Z');svg.querySelector('.tfg').appendChild(p);return p})():null;
  /* ...and each edge of the outline strokes in gold as soon as both its stars are lit */
  const figSeg=fig?fig.O.map((v,k)=>[v,fig.O[(k+1)%fig.O.length]]):[];
  const figLn=figSeg.map(([a,b])=>{const l=mk('line','tfs');setL(l,P[a],P[b]);svg.querySelector('.tfg').appendChild(l);return l});
  let segOn=new Uint8Array(figSeg.length);
  const STAR_D='M0-4.6L1.35-1.5 4.4-1.3 2.1 .7 2.8 3.8 0 2.1-2.8 3.8-2.1 .7-4.4-1.3-1.35-1.5z';
  const sg=P.map((p,i)=>{const g=mk('g','st');g.dataset.i=i;g.setAttribute('transform',`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})`);
    g.innerHTML=`<circle class="ring" r="6.6"/><circle class="halo" r="9"/><path class="core" d="${STAR_D}"/><circle class="hit" r="9"/>`;gs.appendChild(g);return g});
  api.stagger(sg,45);

  function render(){
    const lit=new Uint8Array(N),dark=new Uint8Array(N);
    let shown=[];
    E.forEach(([a,b],i)=>{if(used[i]){lit[a]=lit[b]=1}else{dark[a]=dark[b]=1}thr[i].c.classList.toggle('lit',!!used[i]);thr[i].g.classList.toggle('lit',!!used[i]);
      if(fog){const h=!vis(i);if(!h&&thr[i].c.classList.contains('fog'))shown.push(i);thr[i].c.classList.toggle('fog',h)}});
    if(fx&&shown.length)revealFx(shown);
    const end=path.length?path[path.length-1]:-1,stuck=end>=0&&!freeFrom(end)&&left()>0;
    sg.forEach((g,i)=>{g.classList.toggle('done',!dark[i]);g.classList.toggle('part',!!lit[i]&&!!dark[i]);g.classList.toggle('end',i===end&&!over);g.classList.toggle('stuck',i===end&&stuck);
      g.classList.toggle('start',!path.length&&(fog||dir?starts(dir).includes(i):tier<2&&i===goodStart()));if(fog)g.classList.toggle('unseen',!seen[i])});
    if(fig){let nw=[];figSeg.forEach(([a,b],k)=>{const on=lit[a]&&lit[b]?1:0;if(on&&!segOn[k])nw.push(k);segOn[k]=on;figLn[k].classList.toggle('on',!!on)});if(fx&&nw.length)segFx(nw)}
    if(chev)chev.forEach((c,i)=>{c.classList.toggle('lit',!!used[i]);c.classList.toggle('go',!over&&!used[i]&&(end<0?E[i][0]===goodStart():E[i][0]===end))});
    let twl=0;badges.forEach((b,k)=>{const[i,j]=twinPairs[k],n=2-used[i]-used[j];twl+=n;b.classList.toggle('half',n===1);b.classList.toggle('done',n===0);b.querySelector('text').textContent='×'+Math.max(1,n)});
    const n=left();
    const segN=segOn.reduce((a,b)=>a+b,0),hid=fog?E.filter((_,i)=>!vis(i)).length:0;
    if(figEl)figEl.style.opacity=over?'':(.15+.75*segN/Math.max(1,figSeg.length)).toFixed(3);
    if(over)api.coach(fig?`${fig.ic} ${name}!`:`🌟 ${name}`);
    else if(stuck)api.coach('🌑 Dead end: Undo or tap a star');
    else if(!path.length)api.coach(dir?'☄️ Launch from the comet ring, follow the arrows':fig?(odd.length?'🔭 Threads hide in the dark: start on a ringed star':'🔭 Threads hide in the dark: start on any star'):TW==='twin'?'〰️ Double threads need two passes':tier<2?'👆 Start at the green ring':'👆 Press a star, slide a thread');
    else if(dir)api.coach(`☄️ ${n} one-way thread${n>1?'s':''} left`);
    else if(fig)api.coach(hid?`🔭 ${n} thread${n>1?'s':''} left · ${hid} still hidden`:`🔭 ${n} thread${n>1?'s':''} to reveal the picture`);
    else if(twl)api.coach(`✨ ${n} thread${n>1?'s':''} left · 〰️ ${twl} twin strand${twl>1?'s':''}`);
    else api.coach(`✨ ${n} thread${n>1?'s':''} left`);
    api.moves(moves,s3,s2);
  }
  api.setTip(dir?'Comet threads fly one way: slide from star to star along the arrows, lighting every thread once in one continuous path. Start on the comet ring.'
    :TW==='twin'?'Light every thread in one continuous path. A double thread (×2) must be lit twice: slide along it once for each strand.'
    :fig?'The stars draw a hidden picture. Its threads stay dark until you reach one of their stars: explore, and light every thread once in one continuous path. Start on a ringed star.'
    :'Light every thread once, in one continuous path: press a star and slide to a linked star. You can lift your finger and carry on from the bright star.');

  /* ---- effects ---- */
  let rect=svg.getBoundingClientRect();
  const toClient=p=>[rect.left+p[0]/SIZE*rect.width,rect.top+p[1]/SIZE*rect.height];
  function lightUp(i,from,to){
    const{c,g}=thr[i],A=at(from,i),B=at(to,i);setL(c,A,B);setL(g,A,B);   // draw in the direction travelled
    const len=Math.hypot(P[to][0]-P[from][0],P[to][1]-P[from][1]);
    wa(c,[{strokeDasharray:String(len),strokeDashoffset:String(len)},{strokeDasharray:String(len),strokeDashoffset:'0'}],{duration:220,easing:'ease-out'});
    wa(g,[{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
    if(!FL_RM){const sp=mk('circle','tspark'+(dir?' cm':''));sp.setAttribute('r',dir?'2.6':'2.2');gfx_.appendChild(sp);
      const a=wa(sp,[{transform:`translate(${P[from][0]}px,${P[from][1]}px) scale(1)`,opacity:1},{transform:`translate(${P[to][0]}px,${P[to][1]}px) scale(1.6)`,opacity:1,offset:.85},{transform:`translate(${P[to][0]}px,${P[to][1]}px) scale(2.6)`,opacity:0}],{duration:260,easing:'ease-out'});
      if(a)a.onfinish=()=>sp.remove();else sp.remove();
      /* a comet: a streak with a tail flies along the arrow */
      if(dir){const st=mk('g','tstreak'),ang=Math.atan2(P[to][1]-P[from][1],P[to][0]-P[from][0])*180/Math.PI;st.innerHTML='<path d="M0 0L-9-1.3-9 1.3z"/>';gfx_.appendChild(st);
        const b=wa(st,[{transform:`translate(${P[from][0]}px,${P[from][1]}px) rotate(${ang}deg) scale(.4,1)`,opacity:0},{transform:`translate(${(P[from][0]+P[to][0])/2}px,${(P[from][1]+P[to][1])/2}px) rotate(${ang}deg) scale(1,1)`,opacity:1,offset:.5},{transform:`translate(${P[to][0]}px,${P[to][1]}px) rotate(${ang}deg) scale(.3,1)`,opacity:0}],{duration:300,easing:'ease-out'});
        if(b)b.onfinish=()=>st.remove();else st.remove()}}
    const core=sg[to].querySelector('.core');
    wa(core,[{transform:'scale(1.35)'},{transform:'scale(2.3)',offset:.35},{transform:'scale(1.35)'}],{duration:380,delay:180,easing:'cubic-bezier(.3,1.6,.5,1)'});
  }
  function starDone(v){
    const[x,y]=toClient(P[v]);setTimeout(()=>{if(box.isConnected&&!Q.modal){flBurst(x,y,'#ffd166',6,.45)}},200);
    const h=sg[v].querySelector('.halo');wa(h,[{transform:'scale(1)'},{transform:'scale(1.9)',offset:.35},{transform:'scale(1)'}],{duration:600,delay:180,easing:'ease-out'});
  }
  /* Twin Threads: both strands lit, the pair braids together with a burst */
  function twinDone(i){
    const k=twinPairs.findIndex(([a,b])=>a===i||b===i);if(k<0)return;const[a,b]=E[i],m=[(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2];
    setTimeout(()=>{if(!box.isConnected||Q.modal)return;const[x,y]=toClient(m);flBurst(x,y,'#ff8ad8',9,.6);flRing(x,y,'#ffb3ec',60,480);sfx.done()},160);
    for(const j of[i,sib[i]]){wa(thr[j].g,[{opacity:.3},{opacity:.95,offset:.3},{opacity:.3}],{duration:700,delay:120,easing:'ease-out'});
      /* the braid: the two strands swap sides and settle back */
      const[ox,oy]=OFF[j];wa(thr[j].c,[{transform:'translate(0,0)'},{transform:`translate(${(-2*ox).toFixed(2)}px,${(-2*oy).toFixed(2)}px)`,offset:.5},{transform:'translate(0,0)'}],{duration:620,delay:220,easing:'ease-in-out'})}
  }
  /* Hidden Pictures: threads come out of the dark from the star just reached, with a spark running along each */
  function revealFx(list){
    sfx.tick(1.5);
    list.forEach((i,k)=>{const c=thr[i].c,[a,b]=E[i],from=seen[a]&&path.includes(a)&&a===path[path.length-1]?a:seen[b]&&b===path[path.length-1]?b:a,to=from===a?b:a;
      wa(c,[{opacity:0},{opacity:1}],{duration:420,delay:k*40,easing:'ease-out',fill:'backwards'});
      if(FL_RM)return;const sp=mk('circle','tspark rv');sp.setAttribute('r','1.5');gfx_.appendChild(sp);
      const an=wa(sp,[{transform:`translate(${P[from][0]}px,${P[from][1]}px)`,opacity:.95},{transform:`translate(${P[to][0]}px,${P[to][1]}px)`,opacity:0}],{duration:460,delay:k*40,easing:'ease-out',fill:'backwards'});
      if(an)an.onfinish=()=>sp.remove();else sp.remove()});
  }
  /* Hidden Pictures: an edge of the picture strokes in gold with a soft chime */
  function segFx(list){
    setTimeout(()=>{if(box.isConnected&&!Q.modal&&!over)sfx.good()},120);
    list.forEach((k,j)=>{wa(figLn[k],[{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1.06)',offset:.6},{opacity:1,transform:'scale(1)'}],{duration:480,delay:120+j*70,easing:'ease-out',fill:'backwards'});
      const[a,b]=figSeg[k];if(j<2){const[x,y]=toClient([(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2]);setTimeout(()=>{if(box.isConnected&&!Q.modal)flBurst(x,y,'#ffe9a8',4,.35)},160+j*70)}});
  }
  function flashThread(i){const c=thr[i].c;c.classList.remove('no');void c.getBoundingClientRect();c.classList.add('no');setTimeout(()=>c.classList.remove('no'),420)}
  function wrongWay(i){flashThread(i);if(chev){const c=chev[i];c.classList.remove('nope');void c.getBoundingClientRect();c.classList.add('nope');setTimeout(()=>c.classList.remove('nope'),520)}}
  function nudgeEnd(){const end=path[path.length-1];if(end==null)return;const g=sg[end];g.classList.remove('nudge');void g.getBoundingClientRect();g.classList.add('nudge');setTimeout(()=>g.classList.remove('nudge'),600)}

  /* ---- moves ---- */
  function addSeg(to){
    const from=path[path.length-1],i=edgeTo(from,to);
    used[i]=1;path.push(to);moves++;seen[to]=1;
    lightUp(i,from,to);sfx.pluck(path.length+3);if(dir)sfx.swish();buzz(8);
    const doneTo=E.every(([a,b],j)=>used[j]||(a!==to&&b!==to)),doneFrom=E.every(([a,b],j)=>used[j]||(a!==from&&b!==from));
    if(doneTo)starDone(to);if(doneFrom&&from!==to)starDone(from);
    if(sib[i]>=0&&used[sib[i]])twinDone(i);
    clearHint();fx=true;render();fx=false;api.commit();
    if(!left())finish();
    else if(!freeFrom(to)){sfx.bonk();buzz([20,40,20]);api.meh();nudgeEnd();const u=$('#undoBtn');u.classList.add('glow');setTimeout(()=>u.classList.remove('glow'),3000)}
    else if(doneTo)api.good(null,{silent:true});   // a star fully lit keeps the combo going
  }
  function startAt(v){clearTimeout(cueT);sg.forEach(g=>g.classList.remove('cue'));path=[v];used=new Uint8Array(E.length);seen[v]=1;clearHint();fx=true;render();fx=false;sfx.lift();
    wa(sg[v].querySelector('.core'),[{transform:'scale(1.35)'},{transform:'scale(2.1)',offset:.4},{transform:'scale(1.35)'}],{duration:340,easing:'cubic-bezier(.3,1.6,.5,1)'})}
  function finish(){
    over=true;box.classList.add('solved');band.classList.remove('on');render();
    sfx.sparkle();buzz([20,40,30]);
    /* the wave runs the whole path in at most about 1.1 s, so it is over before the win card comes up */
    const wd=Math.min(55,1100/path.length),seq=walk(path).seq;
    seq.forEach((i,k)=>{thr[i].c.style.animationDelay=thr[i].g.style.animationDelay=Math.round((k+1)*wd)+'ms'});
    sg.forEach((g,i)=>{g.style.setProperty('--tw',(i*137%900)+'ms');setTimeout(()=>{if(!g.isConnected||Q.modal)return;const[x,y]=toClient(P[i]);flBurst(x,y,'#ffd166',5,.45)},150+i*60)});
    if(fig)setTimeout(()=>{if(!box.isConnected||Q.modal)return;const r=box.getBoundingClientRect();flRing(r.left+r.width/2,r.top+r.height/2,'#ffe9a8',Math.min(r.width,360),700);sfx.unlock()},420);
    if(!FL_RM){const sh=el('i','tshoot');box.appendChild(sh);setTimeout(()=>sh.remove(),1600)}
    api.win(starsFor(moves,s3,s2));
  }

  /* ---- input: press a star, slide along threads ---- */
  const toView=(x,y)=>[(x-rect.left)/rect.width*SIZE,(y-rect.top)/rect.height*SIZE];
  const starAt=(x,y,r)=>{let best=-1,bd=r;P.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;best=i}});return best};
  /* a comet thread between end and s that is still dark but points the other way */
  const against=(end,s)=>dir?(ePairs[pk(end,s)]||[]).find(i=>!used[i]&&E[i][0]===s):undefined;
  /* a start that can never finish (Comet Trails, Hidden Pictures): refused, and the ringed stars pulse */
  const badStart=s=>(dir||fog)&&starts(dir).length>0&&!starts(dir).includes(s);
  function denyStart(s){sfx.bonk();buzz(12);const g=sg[s];g.classList.remove('nudge');void g.getBoundingClientRect();g.classList.add('nudge');setTimeout(()=>g.classList.remove('nudge'),600);
    starts(dir).forEach(v=>wa(sg[v].querySelector('.ring'),[{transform:'scale(1)',opacity:1},{transform:'scale(1.9)',opacity:.2,offset:.45},{transform:'scale(1)',opacity:1}],{duration:700,easing:'ease-out'}));
    api.coach(dir?'☄️ Comets launch from the cyan ring':'🔭 The picture starts on a ringed star')}
  function denyWay(i){sfx.bonk();wrongWay(i);api.coach('☄️ One way only: follow the arrows')}
  let drawing=false,lastNo=-1;
  dragify(svg,{
    start(e){
      if(api.over()||over)return false;
      rect=svg.getBoundingClientRect();
      const[x,y]=toView(e.clientX,e.clientY),s=starAt(x,y,9.5);if(s<0)return false;
      const end=path.length?path[path.length-1]:-1;
      if(end<0){if(badStart(s)){denyStart(s);return false}startAt(s)}
      else if(s!==end){
        const i=edgeTo(end,s);
        if(i>=0)addSeg(s);                                               // tapping a linked star draws to it
        else if(path.length===1||!freeFrom(end)){if(badStart(s)){denyStart(s);return false}const had=path.length>1;startAt(s);if(had)api.commit()}   // re-pick the start, or start over after a dead end
        else{const w=against(end,s);if(w!=null){nudgeEnd();denyWay(w);return false}
          sfx.bonk();nudgeEnd();const l=ePairs[pk(end,s)];if(l)flashThread(l[0]);api.coach('✨ Carry on from the bright star');return false}
      }
      drawing=true;lastNo=-1;band.classList.add('on');setL(band,P[path[path.length-1]],[x,y]);return true;
    },
    move(x,y){
      if(!drawing||over)return;
      const[vx,vy]=toView(x,y),end=path[path.length-1];
      setL(band,P[end],[vx,vy]);
      const s=starAt(vx,vy,7);
      if(s<0||s===end){lastNo=-1;return}
      const i=edgeTo(end,s);
      if(i>=0){addSeg(s);lastNo=-1;if(!over)setL(band,P[s],[vx,vy])}
      else if(s!==lastNo){lastNo=s;const w=against(end,s);if(w!=null)denyWay(w);else{const l=ePairs[pk(end,s)];if(l){flashThread(l[0]);sfx.bonk()}}}
    },
    end(){drawing=false;band.classList.remove('on')},
    cancel(){drawing=false;band.classList.remove('on')}
  });

  /* ---- hint / bot ---- */
  function clearHint(){clearTimeout(hintTO);thr.forEach(t=>t.c.classList.remove('next'));sg.forEach(g=>{g.classList.remove('hint');g.removeAttribute('data-h')})}
  /* rewinds a path that can no longer finish (the hint does it for you), then returns the next thread */
  function fixAndPlan(){
    const p=plan();
    if(p.keep<path.length){
      const drop=path.length-Math.max(p.keep,1);
      path=p.keep?path.slice(0,p.keep):[p.from];used=usedOf(path);render();api.commit();
      if(drop>0)toast(`Rewound ${drop} thread${drop>1?'s':''}: that route could not finish ✨`);
    }
    if(!path.length){path=[p.from];seen[p.from]=1;fx=true;render();fx=false}
    return p;
  }
  /* the twist state (which strands are lit, which way) all follows from the path, so the snapshot is just {path,moves};
     a path that does not fit this board (an old snapshot) is cut back to its part that does */
  function restore(s){const o=typeof s==='string'?JSON.parse(s):s||{};path=Array.isArray(o.path)?o.path.filter(v=>Number.isInteger(v)&&v>=0&&v<N):[];moves=o.moves|0;
    const w=walk(path);if(!w.ok)path=path.slice(0,w.seq.length+1);used=w.u;over=false;
    /* Hidden Pictures: what has been seen stays seen through undo (a missing list is rebuilt from the path) */
    if(fog){if(Array.isArray(o.seen))o.seen.forEach(v=>{if(Number.isInteger(v)&&v>=0&&v<N)seen[v]=1});path.forEach(v=>seen[v]=1)}box.classList.remove('solved');clearHint();
    thr.forEach(t=>{t.c.style.animationDelay=t.g.style.animationDelay=''});render()}
  render();
  /* B10: after the first levels, if nothing has been touched for 6 s the stars a path can start from (the odd ones) pulse once */
  let cueT=0;const cueStars=dir?[goodStart()]:odd;
  const armCue=()=>{clearTimeout(cueT);if(tier>=2&&!path.length&&!over&&cueStars.length)cueT=setTimeout(()=>{if(!box.isConnected||path.length||over||Q.modal)return;cueStars.forEach(v=>sg[v].classList.add('cue'));setTimeout(()=>sg.forEach(g=>g.classList.remove('cue')),2600)},6000)};armCue();
  return{
    snap:()=>JSON.stringify(fog?{path,moves,seen:[...Array(N).keys()].filter(v=>seen[v])}:{path,moves}),
    restore,
    hint(){
      if(over)return;const p=fixAndPlan();clearHint();
      sg[p.from].dataset.h=1;sg[p.to].dataset.h=2;api.flash(sg[p.to],3200);sg[p.to].classList.add('hint');
      const i=edgeTo(p.from,p.to);if(i>=0)thr[i].c.classList.add('next');
      hintTO=setTimeout(clearHint,3200);
      api.coach('💡 Follow the glow');
      return true;
    },
    goal:TW?`${THR_TW[TW].ic} ${THR_TW[TW].name} · ★★★ in ${s3} moves or fewer`:undefined,
    goalShort:TW?`${THR_TW[TW].ic} ★★★ ≤${s3}`:undefined,
    _info:{stars:N,threads:E.length,odd:odd.length,fallback:!!gen.fallback,twist:TW,figure:fig&&fig.id,twins:twinPairs.length,comet:dir,edges:E,rw:gen.rw,gms:gen.ms,hidden:fog?E.filter((_,i)=>!vis(i)).length:0},
    _bot(){if(over)return false;const p=fixAndPlan();addSeg(p.to);return true},
    destroy(){clearHint();clearTimeout(cueT)}
  };
};
