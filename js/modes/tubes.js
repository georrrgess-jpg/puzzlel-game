'use strict';
/* one shared grain tile for every sand layer (random specks, so it tiles seamlessly) */
(function(){
  if(document.documentElement.style.getPropertyValue('--sand'))return;
  const c=document.createElement('canvas');c.width=c.height=60;const g=c.getContext('2d'),d=g.createImageData(60,60);
  for(let i=0;i<d.data.length;i+=4){const r=Math.random();if(r<.36){const light=r<.18;d.data[i]=d.data[i+1]=d.data[i+2]=light?255:0;d.data[i+3]=light?58:64}}
  g.putImageData(d,0,0);document.documentElement.style.setProperty('--sand',`url(${c.toDataURL()})`);
})();
/* ---------- Sort Tubes ---------- */
/* the sand's own palette: ten hues far apart (one green only, no teal or mint beside it), so no two layers can be
   mistaken for each other, even through the grain */
const TCOL=['#f0303f','#ff8a12','#ffd60a','#30c23c','#22b8f0','#2a4dff','#9140ff','#ff52c4','#8f4f22','#f2eee6'];
registerMode('tubes',{name:'Sand Tubes',icon:'⏳',col:'#22b8c9',tip:'Tap a tube to scoop up its top sand, then tap another tube to pour it. Make every tube hold one colour.'},{goal:'Make every tube hold a single colour of sand.',steps:['Tap a tube to scoop up its top sand.','Tap another tube to pour. It must be empty, or already have the same colour on top. Tubes you can pour into glow.','Fill each tube with 4 of one colour. The empty tubes are spare space.'],
    demo:()=>htStage(`<div class="mtrow">${tube([0,6],'tap',HT_F)+tube([6],'tap2',HT_F2)+tube([])}</div>`,`<div class="mtrow">${tube([0])+tube([6,6],'grow')+tube([])}</div>`,
      'Tap the tube with blue on top, then the blue tube','The blue pours across')});
/* ---- twists (from world 2): each one changes what the rack is made of, not just how much sand is in it ----
   mystery: layers below the top are buried under grey '?' sand until they come to the top of their tube
   seal:    one to three filled tubes are capped and wax-sealed until enough other tubes are sorted
   vials:   both spare tubes are swapped for little vials that hold only one or two layers, but take any colour */
registerTwist('tubes',{id:'mystery',name:'Hidden Sands',ic:'❓',col:'#8f96b8',noun:'Secrets',
  desc:'Buried layers hide as grey ? sand until they reach the top of their tube.'});
registerTwist('tubes',{id:'seal',name:'Sealed Tubes',ic:'🔒',col:'#e0475e',noun:'Seals',
  desc:'A sealed tube stays shut until you have sorted the number of tubes on its wax seal.'});
registerTwist('tubes',{id:'vials',name:'Tiny Vials',ic:'🧪',col:'#3fd6c6',noun:'Vials',
  desc:'The spare tubes become tiny vials: they take any colour, but hold only one or two layers.'});
MAKERS.tubes=function({R,tier,board,api,twist,TR}){
  const cap=4,nc=Math.min(10,3+Math.floor(tier*.9));
  const TW=twist==='mystery'||twist==='seal'||twist==='vials'?twist:null;
  TR=TR||R;
  /* spare space: classic is two empty tubes; Tiny Vials has no empty tube at all, only vials (fewer slots at higher tiers) */
  const spares=TW==='vials'?(tier<4?[2,2,2]:tier<9?[2,2,1,1]:[2,1,1,1]):[cap,cap];
  const caps=[...Array(nc)].map(()=>cap).concat(spares);
  const VMAX=[...new Set(spares.filter(c=>c<cap))].sort().join(' or ');   // what the vials hold, for the coach line
  const uniform=t=>t.length>0&&t.every(v=>v===t[0]);
  const full=(ts,i)=>caps[i]===cap&&ts[i].length===cap&&uniform(ts[i]);
  const doneN=ts=>{let n=0;for(let i=0;i<ts.length;i++)if(full(ts,i))n++;return n};
  /* seals: {i,need}; bit k of a mask says seal k is broken (a broken seal stays broken, even if a sorted tube is unsorted) */
  let corks=[];
  const lockedAt=(m,i)=>{for(let k=0;k<corks.length;k++)if(corks[k].i===i&&!(m>>k&1))return true;return false};
  const openM=(ts,m)=>{if(!corks.length)return m;const d=doneN(ts);for(let k=0;k<corks.length;k++)if(d>=corks[k].need)m|=1<<k;return m};
  const canPourM=(ts,m,a,b)=>{
    if(a===b)return 0;const A=ts[a],B=ts[b];if(!A.length||B.length>=caps[b])return 0;
    if(corks.length&&(lockedAt(m,a)||lockedAt(m,b)))return 0;
    const col=A[A.length-1];if(B.length&&B[B.length-1]!==col&&caps[b]===cap)return 0;   // a vial takes any colour
    let run=0;for(let i=A.length-1;i>=0&&A[i]===col;i--)run++;return Math.min(run,caps[b]-B.length);
  };
  const solved=ts=>ts.every((t,i)=>!t.length||full(ts,i));
  const pourMovesM=(ts,m,VS)=>{
    const out=[];
    for(let a=0;a<ts.length;a++)for(let b=0;b<ts.length;b++){
      const cnt=canPourM(ts,m,a,b);if(!cnt)continue;
      if(uniform(ts[a])&&!ts[b].length&&caps[a]===caps[b])continue;   // moving a whole one-colour tube into an equal empty one changes nothing
      if(VS&&caps[a]<cap&&caps[b]<cap)continue;   // the solver never shuffles sand from vial to vial (players still may)
      out.push([a,b,cnt]);
    }
    return out;
  };
  const doPour=(ts,a,b,cnt)=>{const nx=ts.slice();nx[a]=ts[a].slice(0,ts[a].length-cnt);nx[b]=ts[b].concat(ts[a].slice(ts[a].length-cnt));return nx};
  const HW=TW==='vials'?5:2;   // heuristic weight: vial boards branch much more (any colour goes in a vial), so their search leans greedier (classic keeps 2)
  // weighted A*; tubes of the same size are interchangeable so states are keyed with sorted tubes (a sealed tube keeps its place)
  function solve(start,m0=0,maxNodes=12000){
    const hf=ts=>{let h=0;for(let i=0;i<ts.length;i++){const t=ts[i];if(!t.length)continue;if(caps[i]<cap){h+=t.length;continue}let r=1;while(r<t.length&&t[r]===t[0])r++;h+=t.length-r}return h};
    /* each tube is one number (its capacity, then one base-11 digit per layer), so a state key is a sorted list of numbers */
    const ck=(ts,m)=>{const u=[];let L='';for(let i=0;i<ts.length;i++){const t=ts[i];let c=caps[i];for(let k=0;k<t.length;k++)c=c*11+t[k]+1;
      if(corks.length&&lockedAt(m,i))L+=i+':'+c+';';else u.push(c)}u.sort((x,y)=>x-y);return m+'#'+L+'#'+u.join(',')};
    m0=openM(start,m0);
    const nodes=[{ts:start,m:m0,g:0,p:-1,mv:null}],heap=[[HW*hf(start),0]],seen=new Set([ck(start,m0)]);
    const push=e=>{heap.push(e);let i=heap.length-1;while(i>0){const q=(i-1)>>1;if(heap[q][0]<=heap[i][0])break;[heap[q],heap[i]]=[heap[i],heap[q]];i=q}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let l=2*i+1,r=l+1,m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
    let exp=0;
    while(heap.length&&exp++<maxNodes){
      const id=pop()[1],nd=nodes[id];
      if(solved(nd.ts)){const path=[];for(let i=id;nodes[i].p>=0;i=nodes[i].p)path.push(nodes[i].mv);return path.reverse()}
      for(const[a,b,cnt]of pourMovesM(nd.ts,nd.m,true)){
        const nx=doPour(nd.ts,a,b,cnt),m=openM(nx,nd.m),k=ck(nx,m);if(seen.has(k))continue;seen.add(k);
        nodes.push({ts:nx,m,g:nd.g+1,p:id,mv:[a,b]});push([nd.g+1+HW*hf(nx),nodes.length-1]);
      }
    }
    return null;
  }
  const deal=()=>{let ts;do{
    const segs=shuffle([...Array(nc*cap).keys()].map(i=>Math.floor(i/cap)),R);
    ts=[...Array(nc)].map((_,i)=>segs.slice(i*cap,i*cap+cap)).concat(spares.map(()=>[]));
  }while(ts.some(t=>t.length&&t.every(v=>v===t[0])));return ts};
  let tubes=deal(),t0sol;
  if(TW==='seal'){
    /* tier 0-3: one seal (opens after 1 sorted tube); 4-7: two (1, 2); 8+: three (1, 1, 2). A quick count first skips
       placements that can't work (a seal waiting for n tubes needs n colours kept wholly outside the seals that are still
       shut by then); boards the solver can't finish are dealt again, and if that keeps failing the last seal is dropped */
    let needs=(tier<4?[1]:tier<8?[1,2]:[1,1,2]).slice(0,Math.max(1,nc-2));
    const feasible=()=>corks.every(c=>{const used=new Set();corks.forEach(d=>{if(d.need>=c.need)tubes[d.i].forEach(v=>used.add(v))});return nc-used.size>=c.need});
    for(let a=0;;a++){
      for(let k=0;k<24;k++){const idx=shuffle([...Array(nc).keys()],TR);corks=needs.map((n,j)=>({i:idx[j],need:n}));if(feasible())break}
      t0sol=feasible()?solve(tubes,0,a<7?5000:12000):null;if(t0sol)break;
      if(a>=8){if(needs.length>1){needs=needs.slice(0,-1);a=0}else{corks=[];t0sol=solve(tubes);break}}
      tubes=deal();
    }
  }else if(TW==='vials'){
    for(let a=0;a<10;a++){t0sol=solve(tubes,0,a<7?1500:a<9?6000:20000);if(t0sol)break;tubes=deal()}   // most deals solve in a few hundred steps: a hard one is simply dealt again
  }else t0sol=solve(tubes);
  let cm=openM(tubes,0);   // the live seal mask
  /* Hidden Sands: every layer but the top one (top two below tier 3) starts buried */
  const vis=tier<3?2:1;
  let hid=tubes.map(t=>t.map((_,j)=>TW==='mystery'&&j<t.length-vis));
  const canPour=(ts,a,b)=>canPourM(ts,cm,a,b),pourMoves=ts=>pourMovesM(ts,cm),isLocked=i=>corks.length>0&&lockedAt(cm,i);
  let plan=t0sol?t0sol.slice():null,hintT=0;   // the generation-time solution: hints follow it for free while the player does
  const par=t0sol?t0sol.length:nc*3;
  /* buried sand costs a few exploring pours, so Hidden Sands gives a little more room for 3 stars */
  const extra=TW==='mystery'?1+Math.floor(nc/3):TW?1:0;
  const s3=par+2+Math.floor(par*.2)+extra,s2=Math.ceil(par*1.7)+5+extra*2;
  let moves=0,sel=-1,hintPair=null,lastNew=null,lastFrom=-1,lastGhost=null,lastRev=null;   // lastRev: the layers uncovered by this pour [{i,j}]
  const revIn=i=>lastRev?lastRev.filter(r=>r.i===i).map(r=>r.j):[];
  const wrap=el('div','tubes');if(tubes.length<=6)wrap.classList.add('row1');/* one row of tubes: bigger sand (sizes in mobile.css) */board.appendChild(wrap);
  if(TW)wrap.classList.add('tt-'+TW);   // rack-level twist class (tt-, so it never collides with the tw- piece classes)
  const tEls=tubes.map((_,i)=>{const t=el('div','tube'+(caps[i]<cap?' vial':''));if(caps[i]<cap)t.style.setProperty('--cap',caps[i]);t.onclick=()=>tapTube(i);wrap.appendChild(t);return t});
  /* the tube rack fits the board: every arrangement from one to four equal rows (8 tubes stand 4 + 4, never 7 + 1) is
     tried at the size the free width and height allow, and the one with the biggest tubes wins. Measured again only
     when the board changes size */
  const DESK=matchMedia('(min-width:860px) and (min-height:480px) and (min-aspect-ratio:5/4)');
  let rowKey='';
  function balanceRows(){
    if(!wrap.isConnected)return;const bw=board.clientWidth,bh=board.clientHeight,k=bw+'|'+bh+'|'+DESK.matches;
    if(!bw||!bh||k===rowKey)return;rowKey=k;
    const n=tEls.length,desk=DESK.matches,W=Math.min(bw-8,desk?940:Math.min(innerWidth*.94,540)),cap=desk?(n<=6?84:66):(n<=6?48:38);
    let best=null;
    for(let r=1;r<=4;r++){const per=Math.ceil(n/r);if(r>1&&Math.ceil(n/(r-1))===per)continue;
      /* desktop gaps scale with the tubes; phone gaps are fixed */
      const cg=desk?.32:0,cgf=desk?0:14,rg=desk?.5:0,rgf=desk?0:22,pad=desk?.4:0,padf=desk?10:28;
      const sw=(W-(per-1)*cgf)/(per*1.3+(per-1)*cg),sh=(bh-padf-r*18-(r-1)*rgf-30)/(r*4+(r-1)*rg+pad);
      const seg=Math.min(cap,sw,sh);if(!best||seg>best.seg+.5)best={r,per,seg,cg,cgf}}
    const seg=Math.max(16,Math.floor(best.seg)),tw=seg*1.3,gap=best.cg*seg+best.cgf;
    wrap.style.setProperty('--seg',seg+'px');wrap.style.maxWidth='none';
    wrap.style.width=Math.ceil(best.per*tw+(best.per-1)*gap+tw*.5)+'px';   // room for exactly `per` tubes a row
  }
  requestAnimationFrame(balanceRows);
  const rowRO=window.ResizeObserver?new ResizeObserver(()=>requestAnimationFrame(balanceRows)):null;if(rowRO)rowRO.observe(board);
  api.stagger(tEls,50);
  /* static decoration is created once per tube; only the sand layers are rebuilt, and only when a tube's contents changed */
  tEls.forEach(e=>{e.appendChild(el('i','gf-tk'));e.appendChild(el('i','gf-sh'));e.appendChild(el('i','gf-gl'));
    /* the selection glows live in their own little layers made once here, and only fade (opacity): selecting a tube never
       repaints its sand or creates layers on the spot, which is what made the first selection stutter on phones */
    e.appendChild(el('i','gf-run'));e.appendChild(el('i','gf-ok'))});
  /* Sealed Tubes: a steel cap with a wax seal that counts the tubes still to sort (made once; render only toggles it) */
  const seals=corks.map(c=>{const T=tEls[c.i],s=el('i','tw-seal','<i class="tw-cap"></i><b><i class="tw-lk"></i><span></span></b>');T.appendChild(s);T.appendChild(el('i','tw-bars','<i></i><i></i>'));T.classList.add('sealable');return s});
  /* Tiny Vials: a little tag above each vial says how much it holds */
  tEls.forEach((e,i)=>{if(caps[i]<cap)e.appendChild(el('i','tw-tag','max '+caps[i]))});
  function buildSand(e,t,i){
    e.querySelectorAll('.seg').forEach(x=>x.remove());
    const isNew=j=>lastNew&&lastNew.i===i&&j>=lastNew.from,ghost=lastGhost&&lastGhost.i===i?lastGhost.segs:[];
    const h=hid[i]||[],rev=revIn(i);
    t.forEach((c,j)=>{
      const s=el('div','seg'+(isNew(j)?' new':'')+(j===t.length-1&&!ghost.length?' top':'')+(j&&t[j-1]===c&&!h[j]&&!h[j-1]?' same':'')+(h[j]?' hid':'')+(rev.includes(j)?' rev':''),h[j]?'?':S.symbols?SYMS[c]:'');
      s.style.setProperty('--c',h[j]?'#6f748c':TCOL[c]);if(isNew(j))s.style.animationDelay=(FL_RM?0:230)+(j-lastNew.from)*90+'ms';e.appendChild(s)});
    /* sand that just left this tube drains away from the top */
    ghost.forEach((c,k)=>{const s=el('div','seg gone'+(k===ghost.length-1?' top':''));s.style.setProperty('--c',TCOL[c]);s.style.animationDelay=(FL_RM?0:200)+(ghost.length-1-k)*90+'ms';e.appendChild(s)});
  }
  /* once the pour animations have played, turn the tube back into plain resting layers */
  function settle(e){
    e.querySelectorAll('.seg.gone').forEach(x=>x.remove());
    e.querySelectorAll('.seg.new').forEach(x=>{x.classList.remove('new');x.style.animationDelay=''});
    e.querySelectorAll('.seg.rev').forEach(x=>x.classList.remove('rev'));
    const segs=e.querySelectorAll('.seg');segs.forEach((x,j)=>x.classList.toggle('top',j===segs.length-1));
  }
  function render(){
    if(!wrap.isConnected)return;
    tEls.forEach(e=>{e.querySelectorAll('.hn').forEach(x=>x.remove())});
    tubes.forEach((t,i)=>{
      const e=tEls[i];
      /* rebuild only when the contents change (or a pour just touched this tube), so selecting another tube never cuts a fill/drain short */
      const key=t.join('')+(S.symbols?'s':'')+(TW==='mystery'?'/'+(hid[i]||[]).map(Number).join(''):''),fresh=lastNew&&lastNew.i===i?1400:lastGhost&&lastGhost.i===i?(revIn(i).length?1300:820):0;
      if(e._k!==key||fresh){e._k=key;buildSand(e,t,i);clearTimeout(e._st);if(fresh)e._st=setTimeout(()=>settle(e),FL_RM?0:fresh)}
      e.classList.toggle('sel',i===sel);
      /* mark the top run of one colour (what a pour would move) on the selected tube */
      let run=0;
      if(i===sel)while(run<t.length&&t[t.length-1-run]===t[t.length-1]&&!(hid[i]&&hid[i][t.length-1-run]))run++;   // buried sand is not given away by the glow
      e.style.setProperty('--rn',run);e.style.setProperty('--rb',t.length-run);e.classList.toggle('full1',run>0&&run===t.length);
      e.classList.toggle('done',full(tubes,i));
      if(corks.length)e.classList.toggle('sealed',isLocked(i));
      e.classList.remove('hint');e.removeAttribute('data-h');
      const can=sel>=0&&i!==sel&&canPour(tubes,sel,i)>0;
      e.classList.toggle('ok',can);e.classList.toggle('no',sel>=0&&i!==sel&&!can);
    });
    api.coach(hintPair?'💡 Follow the glow':sel<0?'👆 Tap a tube to scoop sand':tubes.some((_,i)=>i!==sel&&canPour(tubes,sel,i)>0)?'✨ Tap a glowing tube':'🚫 No room. Tap to put it down');
    if(hintPair){hintPair.forEach((i,k)=>{tEls[i].classList.add('hint');tEls[i].dataset.h=k+1;tEls[i].appendChild(el('div','hn',k+1))})}
    const done=doneN(tubes);
    /* seal numbers: how many more sorted tubes each seal still waits for */
    seals.forEach((s,k)=>{const b=s.querySelector('span'),v=String(Math.max(1,corks[k].need-done));if(b.textContent!==v)b.textContent=v});
    if(!hintPair&&sel<0){const tl=twistLine(done);if(tl)api.coach(tl);else if(done)api.coach(`🧪 ${done}/${nc} tubes sorted`)}
    api.moves(moves,s3,s2);
  }
  /* the goal line names the twist while it still matters */
  function twistLine(done){
    if(TW==='mystery'){const n=hid.reduce((a,h,i)=>a+(full(tubes,i)?0:h.filter(Boolean).length),0);if(n)return`❓ ${n} buried layer${n>1?'s':''} · pour off the tops to dig`}
    if(TW==='seal'){let need=0;corks.forEach((c,k)=>{if(!(cm>>k&1)&&(!need||c.need<need))need=c.need});if(need){const r=need-done;return`🔒 Sort ${r} more tube${r>1?'s':''} to break a seal`}}
    if(TW==='vials'&&(!moves||tubes.some((t,i)=>caps[i]<cap&&t.length)))return `🧪 Any colour fits in a vial · max ${VMAX}`;
    return '';
  }
  function denied(a,b){
    sfx.bad();
    wa(tEls[a],[{rotate:'0deg'},{rotate:'-6deg'},{rotate:'6deg'},{rotate:'-3deg'},{rotate:'0deg'}],{duration:260,easing:'ease-in-out'});
    /* the red flash is created only when needed: a permanent invisible overlay above the sand forced every tube onto extra compositor layers */
    if(FL_RM)return;const f=el('i','gf-no');tEls[b].appendChild(f);
    const an=wa(f,[{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:420,easing:'ease-out'});if(an)an.onfinish=()=>f.remove();else f.remove();
  }
  function tapTube(i){
    if(api.over())return;
    if(!(hintPair&&sel<0&&i===hintPair[0]))hintPair=null;
    if(isLocked(i)){sealNope(i);return}
    if(sel<0){if(!tubes[i].length){sfx.bad();return}sel=i;sfx.pop(1.2);render();return}
    if(sel===i){sel=-1;sfx.pop(.8);render();return}
    const cnt=canPour(tubes,sel,i);
    if(!cnt){
      if(tubes[i].length){denied(sel,i);sel=i}else{sel=-1;sfx.bad()}   // B3: the sand can't go there: the tube shakes its head, the target flashes red, then the tapped tube is picked up instead
      render();return;
    }
    const from=sel,col=tubes[from][tubes[from].length-1],stacking=tubes[i].length>0;
    const mv=tubes[from].splice(tubes[from].length-cnt,cnt),oldLen=tubes[i].length;
    /* Hidden Sands: the poured layers are seen on the way out, and the new top of the source tube is dug out */
    const hf=hid[from]||(hid[from]=[]),ht=hid[i]||(hid[i]=[]),nHid=hf.splice(hf.length-cnt,cnt).filter(Boolean).length,wasHid=nHid>0;
    for(let k=0;k<cnt;k++)ht.push(false);
    lastRev=[];if(hf.length&&hf[hf.length-1]){hf[hf.length-1]=false;lastRev.push({i:from,j:hf.length-1})}
    if(plan&&plan.length&&plan[0][0]===from&&plan[0][1]===i)plan.shift();else plan=null;
    lastNew={i,from:oldLen};tubes[i].push(...mv);lastFrom=from;lastGhost={i:from,segs:mv};
    /* a tube that is now complete has nothing left to hide: whatever was buried in it is dug out with it */
    if(full(tubes,i))ht.forEach((h,j)=>{if(h){ht[j]=false;lastRev.push({i,j})}});
    if(!lastRev.length)lastRev=null;
    sel=-1;moves++;sfx.sand(cnt);buzz(10);
    const geo=pourGeo(from,i,oldLen);   // measured before the board changes, so measuring costs no extra layout
    const pm=cm;cm=openM(tubes,cm);const broke=corks.map((c,k)=>!(pm>>k&1)&&(cm>>k&1)?k:-1).filter(k=>k>=0);
    broke.forEach(k=>tEls[corks[k].i].classList.add('keep'));   // the cap stays on until the break plays (breakSeal)
    render();api.commit();lastFrom=-1;lastNew=null;lastGhost=null;
    pourAnim(from,i,TCOL[col],cnt,geo);
    if(lastRev)revealFx(lastRev,wasHid);else if(wasHid)setTimeout(()=>{if(api.over())return;sfx.sparkle()},FL_RM?0:300);
    /* the poured run was longer than the glow showed: buried sand of the same colour came along, and says so */
    if(wasHid&&!FL_RM){const T=tEls[i];setTimeout(()=>{if(!T.isConnected)return;const r=T.getBoundingClientRect();floatText(r.left+r.width/2,r.top-6,'+'+nHid)},420)}
    lastRev=null;
    const finished=full(tubes,i);
    broke.forEach((k,n)=>breakSeal(k,n,finished));
    /* a seal now one tube from breaking gives a little pulse */
    seals.forEach((s,k)=>{if(!(cm>>k&1)&&corks[k].need-doneN(tubes)===1&&!s._p1){s._p1=1;wa(s,[{transform:'none'},{transform:'scale(1.18)'},{transform:'none'},{transform:'scale(1.1)'},{transform:'none'}],{duration:700,delay:FL_RM?0:600,easing:'ease-in-out'})}});
    if(finished){const T=tEls[i],cc=TCOL[tubes[i][0]];setTimeout(()=>{if(!T.isConnected)return;sfx.done();const[x,y]=centerOf(T);flBurst(x,y-T.offsetHeight*.45,cc,26,1.1);flBurst(x,y,'#ffffff',8,.6);flRing(x,y,cc,180);
      if(!FL_RM)T.animate([{filter:'brightness(1)'},{filter:'brightness(1.7)',offset:.25},{filter:'brightness(1)'}],{duration:700})},FL_RM?0:520)}
    if(stacking||finished)api.good(tEls[i],{silent:true});
    if(solved(tubes)){
      if(hid.some(h=>h.some(Boolean))){hid=hid.map(h=>h.map(()=>false));render()}   // safety: the finished board never shows '?'
      api.win(starsFor(moves,s3,s2))}
    else if(!pourMoves(tubes).length){toast('No moves left — try Undo! ↩️');$('#undoBtn').classList.add('glow');setTimeout(()=>$('#undoBtn').classList.remove('glow'),3000)}
  }
  /* a buried layer comes to light: its grey cover flips away once the tube is back on the rack (CSS .seg.rev) */
  function revealFx(list,also){
    const L=list.map(r=>({T:tEls[r.i],j:r.j,c:TCOL[tubes[r.i][r.j]]}));
    setTimeout(()=>{if(api.over())return;sfx.sparkle();buzz(6);
      L.forEach(({T,j,c})=>{if(!T.isConnected)return;const s=T.querySelectorAll('.seg:not(.gone)')[j];if(!s)return;const[x,y]=centerOf(s);flBurst(x,y,c,also?14:10,.55);flBurst(x,y,'#ffffff',5,.35)})},FL_RM?0:620);
  }
  /* tapping a sealed tube: it rattles and the seal says how many tubes are still needed */
  function sealNope(i){
    sfx.bonk();buzz(8);const k=corks.findIndex(c=>c.i===i),r=Math.max(1,corks[k].need-doneN(tubes));
    wa(tEls[i],[{transform:'none'},{transform:'translateX(-4px) rotate(-2deg)'},{transform:'translateX(4px) rotate(2deg)'},{transform:'translateX(-2px)'},{transform:'none'}],{duration:300,easing:'ease-in-out'});
    const s=seals[k];if(s)wa(s,[{transform:'none'},{transform:'scale(1.25)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.3,1.6,.5,1)'});
    api.coach(`🔒 Sealed: sort ${r} more tube${r>1?'s':''} to open it`);
  }
  /* a seal breaks, in two beats on the tube itself: the lock swells and flashes white, then the cap slides off to one side
     and the straps drop away. The real pieces stay on (class keep) until then; undo or restart in between just cancels it */
  let breakT=[],breakA=[];
  function breakSeal(k,n,after){
    const T=tEls[corks[k].i],s=seals[k],bars=T.querySelector('.tw-bars');
    breakT.push(setTimeout(()=>{if(!T.isConnected||!(cm>>k&1)){T.classList.remove('keep');return}   // undone in the meantime: no break
      if(FL_RM){T.classList.remove('keep');sfx.unlock();api.coach('🔓 Seal broken! That tube is open');return}
      sfx.bonk();buzz(10);
      const b=s.querySelector('b'),[x,y]=centerOf(b),seg=parseFloat(getComputedStyle(wrap).getPropertyValue('--seg'))||30,side=corks[k].i%2?1:-1;
      const A=[];breakA.push(A);const fl=el('i','tw-flash');s.appendChild(fl);
      A.push(wa(fl,[{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1.1)',offset:.3},{opacity:0,transform:'scale(1.6)'}],{duration:520,easing:'ease-out'}));
      setTimeout(()=>fl.remove(),560);
      /* beat 1: swell and crack in place; beat 2: the cap slides off sideways and down, the straps fall, all within the tube's own height */
      A.push(wa(s,[{transform:'none',opacity:1},{transform:'scale(1.3)',opacity:1,offset:.28,easing:'cubic-bezier(.3,1.6,.5,1)'},{transform:'scale(1.22) rotate('+(side*-6)+'deg)',opacity:1,offset:.42,easing:'cubic-bezier(.5,0,.8,.6)'},
        {transform:`translate(${side*seg*1.1}px,${seg*1.6}px) rotate(${side*48}deg) scale(.9)`,opacity:0}],{duration:1100,fill:'both'}));
      if(bars)[...bars.children].forEach((st,j)=>A.push(wa(st,[{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.38},
        {transform:`translate(${side*(j?-1:1)*seg*.35}px,${seg*(1.2+j*.5)}px) rotate(${(j?-1:1)*side*14}deg)`,opacity:0}],{duration:1050,fill:'both',easing:'cubic-bezier(.5,0,.9,.6)'})));
      breakT.push(setTimeout(()=>{if(!T.isConnected||!(cm>>k&1))return;sfx.unlock();buzz(14);flBurst(x,y,'#ffd56a',20,.9);flBurst(x,y,'#ffffff',8,.5);flRing(x,y,'#ffd56a',120);
        T.classList.remove('keep');
        wa(T,[{transform:'none'},{transform:'translateY(-8px) scale(1.04)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.6,.5,1)'});
        api.coach('🔓 Seal broken! That tube is open')},420));
      breakT.push(setTimeout(()=>{A.forEach(a=>a&&a.cancel());breakA=breakA.filter(x=>x!==A)},1150));   // the class now hides them: drop the animations' fill
    },FL_RM?0:(after?980:420)+n*320));
  }
  const cancelBreaks=()=>{breakT.forEach(clearTimeout);breakT=[];breakA.forEach(A=>A.forEach(a=>a&&a.cancel()));breakA=[];tEls.forEach(e=>e.classList.remove('keep'))};
  /* the source tube lifts, tilts over the target and pours a stream of liquid into it */
  /* where everything is, read while the layout is still the one on screen */
  function pourGeo(from,to,oldLen){
    if(FL_RM)return null;const A=tEls[from],B=tEls[to];if(!A.isConnected)return null;
    const segs=B.querySelectorAll('.seg'),b=B.getBoundingClientRect();
    return{w:A.offsetWidth,h:A.offsetHeight,al:A.offsetLeft,at:A.offsetTop,bl:B.offsetLeft,bt:B.offsetTop,bw:B.offsetWidth,bh:B.offsetHeight,b,
      land:oldLen&&segs[oldLen-1]?segs[oldLen-1].getBoundingClientRect().top:b.bottom-6};
  }
  function pourAnim(from,to,color,cnt,G){
    const A=tEls[from],B=tEls[to];
    if(!G||!A.isConnected){return}
    if(A._pa)A._pa.cancel();
    const w=G.w,h=G.h,side=(G.bl+G.bw/2)>=(G.al+w/2)?1:-1;
    const dx=(G.bl+G.bw/2)-(G.al+w/2),dy=(G.bt+G.bh/2)-(G.at+h/2);
    const th=side*74*Math.PI/180,lip=Math.max(18,h*.12);
    const mx=-side*w*.18,my=-G.bh/2-lip;
    const tx=dx+mx-Math.sin(th)*h/2,ty=dy+my+Math.cos(th)*h/2,deg=th*180/Math.PI;
    A.style.zIndex=20;   // above every cap, seal and tag on the rack while it pours
    const an=A.animate([
      {transform:'translate(0,-22px) rotate(0deg)'},
      {transform:`translate(${tx}px,${ty}px) rotate(${deg}deg)`,offset:.3,easing:'ease-in-out'},
      {transform:`translate(${tx}px,${ty+3}px) rotate(${deg+side*8}deg)`,offset:.72,easing:'ease-in-out'},
      {transform:'translate(0,0) rotate(0deg)'}],{duration:820,easing:'cubic-bezier(.4,0,.3,1)'});
    A._pa=an;an.onfinish=an.oncancel=()=>{if(A._pa===an){A._pa=null;A.style.zIndex=''}};
    /* grains fall from the lip to where the sand lands */
    const b=G.b;
    const sx=b.left+b.width/2+mx,sy=b.top-lip+4,ey=G.land,fall=Math.max(12,ey-sy);
    const sw=4+cnt*1.5,st=el('div','pourst');
    st.style.cssText=`left:${sx-sw/2}px;top:${sy}px;width:${sw}px;height:${fall}px;--c:${color}`;document.body.appendChild(st);
    st.animate([{transform:'translateY(0) scaleY(0)'},{transform:'translateY(0) scaleY(1)',offset:.3},{transform:'translateY(0) scaleY(1)',offset:.7},{transform:`translateY(${fall}px) scaleY(0)`}],{duration:460,delay:230,easing:'ease-in-out',fill:'both'}).onfinish=()=>st.remove();
    const n=4+cnt*2;
    for(let g=0;g<n;g++){
      const d=el('i','sgr'),sz=2.6+Math.random()*2.6;
      d.style.cssText=`left:${sx+(Math.random()-.5)*(5+cnt*2)-sz/2}px;top:${sy}px;width:${sz}px;height:${sz}px;--c:${color}`;document.body.appendChild(d);
      d.animate([{transform:'translateY(0)',opacity:0},{transform:`translateY(${fall*.15}px)`,opacity:1,offset:.12},{transform:`translateY(${fall}px)`,opacity:.9}],{duration:300+Math.random()*120,delay:230+g*(180/n)+Math.random()*30,easing:'cubic-bezier(.4,0,.9,.6)',fill:'both'}).onfinish=()=>d.remove();
    }
    setTimeout(()=>{if(B.isConnected)flBurst(sx,Math.min(ey,b.bottom)-4,color,4,.3)},460);
  }
  render();
  /* B4: at the start of a level every layer of sand drops 6 px into place, bottom to top, tube by tube */
  tEls.forEach((e,ti)=>e.querySelectorAll('.seg').forEach((sg,j)=>wa(sg,[{transform:'translateY(-6px)',opacity:0},{transform:'none',opacity:1}],{duration:320,delay:ti*50+280+j*30,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'})));
  return{
    snap:()=>JSON.stringify(TW==='mystery'?{tubes,moves,hid}:TW==='seal'?{tubes,moves,cm}:{tubes,moves}),
    restore(s){const o=JSON.parse(s);tubes=o.tubes;moves=o.moves;
      /* twist fields may be missing (older or hand-made snapshots): buried layers default to seen, seals follow the board */
      hid=tubes.map((t,i)=>t.map((_,j)=>!!(o.hid&&o.hid[i]&&o.hid[i][j])));
      cm=openM(tubes,typeof o.cm==='number'?o.cm:0);
      cancelBreaks();seals.forEach(s=>{s._p1=0});
      sel=-1;hintPair=null;plan=null;lastNew=null;lastFrom=-1;lastRev=null;render()},
    hint(){
      let m=plan&&plan.length?plan[0]:null;
      if(!m){const path=solve(tubes,cm,6000)||solve(tubes,cm,25000);if(path&&path.length){plan=path;m=path[0]}}   // small search first: it keeps big boards from freezing
      if(!m){toast('No way forward from here — try Undo!');return false}
      sel=-1;hintPair=m;render();clearTimeout(hintT);hintT=setTimeout(()=>{if(hintPair===m&&wrap.isConnected){hintPair=null;render()}},3200);
      return true;
    },
    destroy(){clearTimeout(hintT);cancelBreaks();if(rowRO)rowRO.disconnect()}
  };
};

