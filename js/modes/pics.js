'use strict';
/* ---------- Picture Pop: swap tiles to put pictures back together ----------
   Every picture is cut into 2 halves (side by side) or, on harder levels, 4 quarters (a 2x2 square). The grid holds
   shuffled pieces; swap any two tiles (or move one into an empty slot). When all pieces of a picture sit in place, the
   picture pops off and the freed cells refill from the deck, which can set off a chain.
   The deck deals pictures whole and in order, so at most one picture is ever split between grid and deck: the grid
   always holds every piece of some picture, and the level can always be finished. */
const PP_DEFS=(()=>{const d=document.createElement('div');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML='<svg width="0" height="0" aria-hidden="true"><defs></defs></svg>';document.body.appendChild(d);return d.querySelector('defs')})();
const ppMade=new Set();
/* the art for picture i at height H goes into the shared defs once; tiles show their part of it with a viewBox */
function ppArt(i,H){
  const id=`pp${i}h${H}`;
  if(!ppMade.has(id)){ppMade.add(id);const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.id=id;g.innerHTML=PIC_ART[i].d(H,id+'_',mulberry32(hashSeed(i+1,H)));PP_DEFS.appendChild(g)}
  return id;
}
const ppPiece=(art,H,q)=>`<svg class="pim" viewBox="${q%2?60:0} ${q>1?80:0} 60 80" preserveAspectRatio="none"><use href="#${art}"/></svg>`;
/* Performance: a tile that shows its picture through <use> re-draws the whole scene every time it paints, and a board
   holds 20 or more tiles. So each picture is drawn once into a JPEG (kept in Cache Storage between visits, so this
   happens once per device), and tiles, the finished-picture overlay and the peek show that image instead. Until a
   picture's image is ready its tiles use the SVG, and they switch over the moment it arrives (they look the same). */
const PPBMP=(()=>{
  const made=new Map(),wait=new Map(),q=[],V='p1';let busy=false,store=null;
  try{if(window.caches&&window.isSecureContext)store=caches.open('pp-bmp-'+V).catch(()=>null)}catch(e){}
  const key=(i,H)=>i+'h'+H;
  async function make(i,H){
    const k=key(i,H),req='pp-bmp/'+V+'/'+k,c=store&&await store;
    if(c){try{const r=await c.match(req);if(r)return URL.createObjectURL(await r.blob())}catch(e){}}
    const id='ppb'+k+'_',svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 ${H}" width="480" height="${H*4}" preserveAspectRatio="none">${PIC_ART[i].d(H,id,mulberry32(hashSeed(i+1,H)))}</svg>`;
    const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try{const im=new Image();im.src=u;await im.decode();const cv=document.createElement('canvas');cv.width=480;cv.height=H*4;cv.getContext('2d').drawImage(im,0,0,480,H*4);
      const b=await new Promise(r=>{try{cv.toBlob(r,'image/jpeg',.9)}catch(e){r(null)}});if(!b)return null;
      if(c)try{await c.put(req,new Response(b,{headers:{'content-type':'image/jpeg'}}))}catch(e){}
      return URL.createObjectURL(b)}catch(e){return null}finally{URL.revokeObjectURL(u)}
  }
  /* one picture at a time, in quiet moments */
  function pump(){if(busy||!q.length)return;busy=true;
    const go=()=>{const it=q.shift();if(!it){busy=false;return}const[i,H]=it;make(i,H).then(u=>{busy=false;const k=key(i,H);if(u)made.set(k,u);const cbs=wait.get(k)||[];wait.delete(k);cbs.forEach(f=>f(u));pump()})};
    window.requestIdleCallback?requestIdleCallback(go,{timeout:400}):setTimeout(go,30)}
  /* the image's URL now, or null; then cb(url) is called once it is made */
  function get(i,H,cb){const k=key(i,H);if(made.has(k))return made.get(k);if(cb){if(!wait.has(k)){wait.set(k,[]);q.push([i,H]);pump()}wait.get(k).push(cb)}return null}
  /* at start-up, in a quiet moment: every picture already saved on this device is loaded, so a Picture Pop level later
     in the session shows its tiles at once */
  async function warm(){const c=store&&await store;if(!c)return;
    for(let i=0;i<PIC_ART.length;i++)for(const H of[80,160]){const k=key(i,H);if(made.has(k))continue;try{const r=await c.match('pp-bmp/'+V+'/'+k);if(r)made.set(k,URL.createObjectURL(await r.blob()))}catch(e){}}}
  setTimeout(()=>{(window.requestIdleCallback||setTimeout)(()=>warm(),{timeout:4000})},2500);
  return{get};
})();
/* the picture as an image inside the tile's SVG (the tile keeps its viewBox, so it still shows only its piece) */
const ppImg=(u,H)=>`<image href="${u}" width="120" height="${H}" preserveAspectRatio="none"/>`;
/* two pieces of a 4-piece picture lock together: a short wooden two-note click, higher for each new join */
sfx.picJoin=k=>{if(!ok())return;const b=Math.min(6,k||0);marimba(pent(b+7,60),.16);marimba(pent(b+9,60),.12,.05);noise({dur:.03,vol:.05,type:'bandpass',f:2400,q:2})};
sfx.picPop=k=>{if(!ok())return;const b=Math.min(4,k||0);[0,2,4,7].forEach((s,i)=>marimba(pent(s+5+b,60),.2,i*.06));bell(pent(14+b,60),.1,1,.2);
  noise({dur:.3,vol:.06,type:'bandpass',f:2000,f2:6500,q:.7,verb:.35})};

/* a face-down tile turns over: a papery flick and a bright note */
sfx.picFlip=k=>{if(!ok())return;noise({dur:.07,vol:.07,type:'highpass',f:2600,f2:5200,q:.8});marimba(pent(9+Math.min(5,k||0),60),.11,.03)};
/* the Masterpiece is whole: a rising arpeggio over the usual pop */
sfx.picGrand=hi=>{if(!ok())return;[0,2,4,5,7,9].forEach((s,i)=>bell(pent(s+7+(hi?2:0),60),.09,1.1,i*.07));noise({dur:.6,vol:.05,type:'bandpass',f:3000,f2:8000,q:.6,verb:.5})};

registerMode('pics',{name:'Picture Pop',icon:'🖼️',col:'#2fae6a',tip:'Swap tiles to put the pictures back together. A whole picture pops off the board and new tiles drop in.'},{
  goal:'Put every picture back together.',
  steps:['Drag a tile onto another tile to swap them. Tap one, then the other, works too.','Put the two halves of a picture side by side: it pops off the board and new tiles drop in.','Harder levels have 4-piece pictures: build them as a 2×2 square.'],
  demo:()=>{const a=ppArt(2,80),b=ppArt(0,80),t=(art,q,c='')=>`<span class="ppdt ${c}">${ppPiece(art,80,q)}</span>`;
    return htStage(`<div class="ppd">${t(a,0)}${t(b,1)}${t(a,1,'tap')}${HT_F}</div>`,`<div class="ppd"><span class="ppdw">${t(a,0)}${t(a,1)}</span>${t(b,1)}</div>`,
      'Swap the right half into place','The picture is whole: pop!')}
});

/* ---- twists, in debut order ---- */
registerTwist('pics',{id:'tall',name:'Tall Tales',ic:'↕️',col:'#2bc4ff',noun:'Towers',
  desc:'Railed tiles belong to tall pictures: stack their pieces in one column.'});
registerTwist('pics',{id:'secret',name:'Face Down',ic:'🃏',col:'#8c5bff',noun:'Secrets',
  desc:'Face-down cards flip when you swap them with a picture tile, or when a picture next to them pops.'});
registerTwist('pics',{id:'master',name:'Masterpiece',ic:'👑',col:'#ffc531',noun:'Masterpieces',
  desc:'One grand picture is cut into 9 pieces: build it as a 3×3 square.'});

/* frame colours, one per picture in a level (bright and far apart) */
const PP_FRAME=['#ff4f8b','#ffb020','#2bc4ff','#8c5bff','#3ad67a','#ff7a3d','#ff5ad8','#18c7b4','#ffe14a','#4a7dff','#c0ff4a','#ff3d4d','#b47aff'];
/* grid size and picture mix by difficulty tier */
const PP_T=[{C:4,R:3,two:8,four:0},{C:4,R:4,two:11,four:0},{C:4,R:4,two:9,four:1},{C:5,R:4,two:9,four:2},{C:5,R:5,two:10,four:3},{C:5,R:5,two:9,four:4},{C:5,R:5,two:8,four:5}];
MAKERS.pics=function({R,tier,board,api,twist,TR}){
  const T=PP_T[Math.min(twist==='master'?Math.max(tier,2):tier,PP_T.length-1)],C=T.C,RW=T.R,G=C*RW,TW=twist||'';TR=TR||R;
  const tt=Math.min(tier,8);   // twist intensity grows with the tier, up to tier 8
  /* ---- pictures and pieces ---- */
  /* scenes that look alike in every corner (a round window, a mosaic, layered hills) are only used as two halves */
  const art=shuffle([...PIC_ART.keys()],R),art4=art.filter(i=>!PIC_ART[i].no4),art2=art.filter(i=>!art4.slice(0,T.four).includes(i));
  const kinds=shuffle([...Array(T.two).fill(2),...Array(T.four).fill(4)],R);
  if(kinds[0]===4&&T.two){const i=kinds.indexOf(2);[kinds[0],kinds[i]]=[kinds[i],kinds[0]]}   // the first picture dealt is an easy one
  let n2=0,n4=0;
  /* a picture is w pieces wide and h tall; H is the height its art is drawn at and vb the part of that art it shows */
  const shape=(P,w,h,H,vb)=>Object.assign(P,{w,h,H,vb});
  let pics;
  if(!TW||TW==='secret'){
    pics=kinds.map((k,j)=>shape({k,a:k===4?art4[n4++%art4.length]:art2[n2++%art2.length],fc:PP_FRAME[j%PP_FRAME.length],ids:[]},2,k===4?2:1,k===4?160:80,k===4?[0,0,120,160]:[0,0,120,80]));
  }else{
    /* twists: portrait art (towers, quarters, the masterpiece) and landscape art are dealt from one list, never twice */
    let ks=kinds.slice();
    const nM=TW==='master'?(tier>=7?2:1):0;
    if(nM){const n2w=Math.max(3,T.two-3*nM),n4w=Math.max(0,T.four-nM);ks=shuffle([...Array(n2w).fill(2),...Array(n4w).fill(4)],TR);
      if(ks[0]===4){const i=ks.indexOf(2);[ks[0],ks[i]]=[ks[i],ks[0]]}
      ks.splice(1,0,9);if(nM>1)ks.splice(3+Math.floor(TR()*(ks.length-3)),0,9)}   // the first masterpiece is on the opening board
    const two=ks.map((k,j)=>k===2?j:-1).filter(j=>j>=0);
    const nT=TW==='tall'?Math.min(two.length,Math.max(2,Math.round(two.length*(.32+.04*tt)))):0;
    const tallL=shuffle(two,TR).slice(0,nT),tallSet=new Set(tallL);
    /* from tier 4 some towers are three pieces tall: they need a whole free column of three rows (a packing puzzle) */
    const n3=TW==='tall'&&tier>=4&&RW>=4?Math.min(nT,Math.max(1,Math.round(nT*(.22+.06*(tt-4))))):0,tall3=new Set(tallL.slice(0,n3));
    const port=art.filter(i=>!PIC_ART[i].no4),used=new Set();let pi=0,li=0;
    const take=pt=>{const L=pt?port:art;for(let t=0;t<L.length;t++){const i=L[((pt?pi++:li++))%L.length];if(!used.has(i)){used.add(i);return i}}return L[0]};
    /* next to the gold (and platinum) masterpieces: nine clearly different frame colours, none of them gold-like, dealt
       with their own counter so the ordinary pictures of a level never share one */
    const FR=nM?['#ff4f8b','#2bc4ff','#3ad67a','#8c5bff','#f4f4f4','#18c7b4','#ff3d4d','#9a6a3a','#4a7dff']:PP_FRAME;let fi=0,mi=0;
    pics=ks.map((k,j)=>{const P={k:k,ids:[]};if(k!==9)P.fc=FR[fi++%FR.length];
      if(k===9){P.a=take(1);P.m=++mi;P.fc=P.m>1?'#d6e4f5':'#ffc531';return shape(P,3,3,160,[0,0,120,160])}
      if(k===4){P.a=take(1);return shape(P,2,2,160,[0,0,120,160])}
      if(tall3.has(j)){P.a=take(1);P.v=1;P.k=3;return shape(P,1,3,160,[40,0,40,160])}
      if(tallSet.has(j)){P.a=take(1);P.v=1;return shape(P,1,2,160,[30,0,60,160])}
      P.a=take(0);return shape(P,2,1,80,[0,0,120,80])});
  }
  const pcs=[];
  pics.forEach((P,j)=>{for(let q=0;q<P.k;q++){P.ids.push(pcs.length);pcs.push({pic:j,q})}});
  const NP=pics.length;
  const deck=[];pics.forEach(P=>deck.push(...shuffle(P.ids.slice(),R)));
  const off=(P,q)=>q%P.w+Math.floor(q/P.w)*C;          // where piece q of picture P sits relative to its piece 0
  const fits=(cell,P)=>cell%C<=C-P.w&&Math.floor(cell/C)<=RW-P.h;
  /* the piece of the art a tile shows: [x,y,w,h] in the art's own units */
  const pbox=(P,q)=>{const[x,y,w,h]=P.vb,pw=w/P.w,ph=h/P.h;return[x+(q%P.w)*pw,y+Math.floor(q/P.w)*ph,pw,ph]};
  const vbs=b=>b.map(v=>Math.round(v*100)/100).join(' ');
  /* two pieces of one picture that belong side by side (right: b is right of a) or one above the other */
  const linkR=(A,B)=>A.pic===B.pic&&A.q%pics[A.pic].w<pics[A.pic].w-1&&B.q===A.q+1;
  const linkD=(A,B)=>A.pic===B.pic&&B.q===A.q+pics[A.pic].w;
  /* ---- rules (pure: also used by the solver) ---- */
  function complete(g){
    const pos=new Int16Array(pcs.length).fill(-1);g.forEach((a,i)=>{if(a>=0)pos[a]=i});
    const out=[];
    pics.forEach((P,j)=>{const c0=pos[P.ids[0]];if(c0<0||!fits(c0,P))return;for(let q=1;q<P.k;q++)if(pos[P.ids[q]]!==c0+off(P,q))return;out.push(j)});
    return out;
  }
  /* clear finished pictures, refill their cells from the deck, repeat while that finishes more; returns the chain of steps */
  function resolve(g,dp){
    const steps=[];
    for(;;){
      const done=complete(g);if(!done.length)break;
      const freed=[];done.forEach(j=>pics[j].ids.forEach(a=>{const i=g.indexOf(a);g[i]=-1;freed.push(i)}));
      freed.sort((a,b)=>a-b);const spawn=[];
      for(const i of freed){if(dp>=deck.length)break;g[i]=deck[dp++];spawn.push([i,g[i]])}
      steps.push({done,spawn,freed});
    }
    return{steps,dp};
  }
  /* correct neighbours (a measure of how close the board is) */
  function adj(g){
    let s=0;
    for(let i=0;i<G;i++){const a=g[i];if(a<0)continue;const A=pcs[a];
      if(i%C<C-1){const b=g[i+1];if(b>=0&&linkR(A,pcs[b]))s++}
      if(i+C<G){const b=g[i+C];if(b>=0&&linkD(A,pcs[b]))s++}}
    return s;
  }
  /* the solver: finish a picture if one swap can; else keep building the picture it is focused on; else the swap that adds
     the most correct neighbours; else focus on the picture closest to done. Every branch makes progress, so it ends. */
  /* Face Down: two face-down cards can't be swapped with each other (unless nothing on the board is face up) */
  const blocked=(g,dn,a,b)=>{if(!dn||!dn.size||g[a]<0||g[b]<0||!dn.has(g[a])||!dn.has(g[b]))return false;for(let i=0;i<G;i++)if(g[i]<0||!dn.has(g[i]))return true;return false};
  function choose(g,dp,F,dn){
    /* each swap is scored from the few cells it touches (the correct-neighbour links around a and b, and whether the one or
       two pictures involved are now whole) instead of re-simulating the board: the same choice, a fraction of the work */
    let best=null,bs=-1e9;const base=adj(g),h=g.slice();
    const rel=(x,y,down)=>{const A=h[x],B=h[y];if(A<0||B<0)return 0;const P=pcs[A],Q=pcs[B];
      return down?(linkD(P,Q)?1:0):(linkR(P,Q)?1:0)};
    const links=(a,b)=>{let n=0;const seen=new Set();for(const c of[a,b]){
      for(const[x,y,d]of[[c,c+1,0],[c-1,c,0],[c,c+C,1],[c-C,c,1]]){if(x<0||y>=G||(!d&&(x%C===C-1)))continue;const k=x*64+y;if(seen.has(k))continue;seen.add(k);n+=rel(x,y,d)}}return n};
    const whole=j=>{const P=pics[j];let c0=-1;for(let i=0;i<G;i++)if(h[i]===P.ids[0]){c0=i;break}
      if(c0<0||!fits(c0,P))return false;for(let q=1;q<P.k;q++)if(h[c0+off(P,q)]!==P.ids[q])return false;return true};
    for(let a=0;a<G;a++)for(let b=a+1;b<G;b++){
      if(g[a]<0&&g[b]<0)continue;
      if(dn&&dn.size&&blocked(g,dn,a,b))continue;
      const before=links(a,b);[h[a],h[b]]=[h[b],h[a]];
      const after=links(a,b);let n=0;const ja=h[a]>=0?pcs[h[a]].pic:-1,jb=h[b]>=0?pcs[h[b]].pic:-1;
      if(ja>=0&&whole(ja))n++;if(jb>=0&&jb!==ja&&whole(jb))n++;
      [h[a],h[b]]=[h[b],h[a]];
      const sc=n*1000+base+after-before;if(sc>bs){bs=sc;best=[a,b]}
    }
    if(bs>=1000)return best;
    const pos=new Int16Array(pcs.length).fill(-1);g.forEach((a,i)=>{if(a>=0)pos[a]=i});
    const onGrid=j=>pics[j].ids.every(a=>pos[a]>=0);
    const frameMove=(j,c0)=>{const P=pics[j];for(let q=0;q<P.k;q++){const want=c0+off(P,q),at=pos[P.ids[q]];if(at!==want)return unblock([Math.min(at,want),Math.max(at,want)],j,c0)}return null};
    /* a swap of two face-down cards is not allowed: first turn one of them over by swapping it with a face-up tile that is
       not part of the picture being built (every such detour turns a card over, so it always ends) */
    function unblock(m,j,c0){if(!dn||!blocked(g,dn,m[0],m[1]))return m;const P=pics[j],keep=new Set();for(let q=0;q<P.k;q++)keep.add(c0+off(P,q));
      let x=-1,xs=1e9;for(let i=0;i<G;i++){if(keep.has(i)||(g[i]>=0&&(dn.has(g[i])||pcs[g[i]].pic===j)))continue;
        const a=g[i];let s=a<0?-1:0;if(a>=0){if(i%C<C-1&&g[i+1]>=0&&linkR(pcs[a],pcs[g[i+1]]))s+=2;if(i%C&&g[i-1]>=0&&linkR(pcs[g[i-1]],pcs[a]))s+=2;
          if(i+C<G&&g[i+C]>=0&&linkD(pcs[a],pcs[g[i+C]]))s+=2;if(i>=C&&g[i-C]>=0&&linkD(pcs[g[i-C]],pcs[a]))s+=2}
        if(s<xs){xs=s;x=i}}
      return x<0?m:[Math.min(m[0],x),Math.max(m[0],x)]}
    if(F.j>=0&&onGrid(F.j)&&!complete(g).includes(F.j)){const m=frameMove(F.j,F.c0);if(m)return m}
    if(bs>base)return best;
    let pick=null,pc=-1;
    pics.forEach((P,j)=>{if(!onGrid(j))return;for(let c0=0;c0<G;c0++){if(!fits(c0,P))continue;let n=0;for(let q=0;q<P.k;q++)if(pos[P.ids[q]]===c0+off(P,q))n++;if(n>pc&&n<P.k){pc=n;pick=[j,c0]}}});
    if(!pick)return best;
    F.j=pick[0];F.c0=pick[1];return frameMove(F.j,F.c0)||best;
  }

  /* ---- the deal ---- */
  let g=Array(G).fill(-1),dp=Math.min(G,deck.length);
  for(let tries=0;tries<80;tries++){
    const cells=shuffle([...Array(G).keys()],R);g.fill(-1);for(let i=0;i<dp;i++)g[cells[i]]=deck[i];
    if(!complete(g).length&&adj(g)===0)break;
  }
  /* face-down tiles: which start face down, and which pieces arrive face down from the deck (decided now, so a replay,
     an undo or a resume always shows the same) */
  let down=new Set();const deckDown=new Set();
  if(TW==='secret'){
    const on=g.map((a,i)=>a).filter(a=>a>=0),nD=Math.max(3,Math.round(on.length*(.24+.028*tt)));
    shuffle(on,TR).slice(0,nD).forEach(a=>down.add(a));
    if(tier>=3)deck.slice(dp).forEach(a=>{if(TR()<.14+.02*tt)deckDown.add(a)});
  }
  const nHid=down.size+deckDown.size;
  /* which face-down cards a move turns over (the moved ones, and the neighbours of every picture that pops), and which new
     tiles arrive face down: shared by play and the solver's par run. Each step gets rev (turned over) and dn (spawned down). */
  function flips(h,a,b,steps,dn){
    const now=[h[a],h[b]].filter(x=>x>=0&&dn.has(x));now.forEach(x=>dn.delete(x));
    steps.forEach(st=>{const fr=new Set(st.freed),rev=[];
      st.freed.forEach(i=>{for(const n of[i-C,i+C,i%C?i-1:-1,i%C<C-1?i+1:-1]){if(n<0||n>=G||fr.has(n))continue;const x=h[n];if(x>=0&&dn.has(x)){dn.delete(x);rev.push(x)}}});
      st.freed.forEach(i=>h[i]=-1);st.spawn.forEach(([i,x])=>{h[i]=x;if(deckDown.has(x))dn.add(x)});
      st.rev=rev;st.dn=st.spawn.map(([i,x])=>dn.has(x))});
    return now;
  }
  /* par from the solver (on Face Down it plays by the card rule, though it knows what every card is) */
  let par=0;{const h=g.slice();let d=dp,left=NP;const F={j:-1,c0:0},dn=new Set(down);
    while(left>0&&par<400){const m=choose(h,d,F,dn);if(!m)break;[h[m[0]],h[m[1]]]=[h[m[1]],h[m[0]]];const h0=h.slice(),r=resolve(h,d);d=r.dp;
      if(TW==='secret')flips(h0,m[0],m[1],r.steps,dn);left-=r.steps.reduce((s,x)=>s+x.done.length,0);par++}}
  /* stars: the solver sees every tile; a player has to turn hidden tiles over, and a masterpiece takes a little planning */
  const extra=Math.ceil(nHid*.3)+(TW==='master'?pics.filter(P=>P.m).length*2:0);
  const s3=par+2+Math.floor(par*.25)+extra,s2=Math.ceil(par*1.7)+4+extra*2;

  /* ---- play state ---- */
  let lastFour=false,moves=0,doneN=0,shown=0,sel=-1,busy=false,gen=0,fast=false;   // shown: pictures that have reached the gallery on screen
  const timers=[],fx=new Set(),botF={j:-1,c0:0};
  const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);return t};
  const H4=j=>pics[j].H;
  pics.forEach((P,j)=>PPBMP.get(P.a,H4(j),()=>{}));

  /* ---- DOM ---- */
  const wrap=el('div','ppw');wrap.style.setProperty('--C',C);wrap.style.setProperty('--R',RW);
  const top=el('div','pptop',`<div class="ppgal"><i>🖼️</i><b class="ppdn">0</b><small>/${NP}</small></div><div class="pppeek"><span class="ppph"><i class="pphc">👆</i><span>Tap a tile<br>to peek</span></span></div><div class="ppdeck"><span class="ppcb"></span><span class="ppcb"></span><span class="ppcb"></span><b class="ppdk">0</b></div>`);
  const felt=el('div','ppg'),inner=el('div','ppb');felt.appendChild(inner);wrap.append(top,felt);board.appendChild(wrap);
  const slots=[...Array(G)].map((_,i)=>{const s=el('div','pps');s.style.setProperty('--r',Math.floor(i/C));s.style.setProperty('--c',i%C);s.dataset.i=i;inner.appendChild(s);return s});
  const els=new Map();   // piece id -> tile element (pieces on the board)
  function tileEl(a,dn){
    const P=pics[pcs[a].pic],H=H4(pcs[a].pic),q=pcs[a].q,e=el('div','pt'+(P.m?' pm'+(P.m>1?' m2':''):P.v?' pv':''));
    const u=PPBMP.get(P.a,H,u=>{if(!e.isConnected)return;const s=e.querySelector('svg.pim');if(!s)return;s.classList.remove('ppl');s.innerHTML=u?ppImg(u,H):`<use href="#${ppArt(P.a,H)}"/>`});
    e.innerHTML=`<svg class="pim${u?'':' ppl'}" viewBox="${vbs(pbox(P,q))}" preserveAspectRatio="none">${u?ppImg(u,H):''}</svg>${TW==='secret'?'<i class="ppbk"></i>':''}${P.v?`<i class="pptw">${'<b></b>'.repeat(P.k)}</i>`:''}${P.m?`<i class="pp9">${[...Array(9)].map((_,c)=>c===q?'<b class="on"></b>':'<b></b>').join('')}</i>`:''}`;
    if(dn===undefined?down.has(a):dn)e.classList.add('down');
    e.style.setProperty('--pc',P.fc);   // every picture has its own frame colour, so its pieces are easy to group
    e.dataset.a=a;inner.appendChild(e);els.set(a,e);return e;
  }
  const place=(e,i)=>{e.style.setProperty('--r',Math.floor(i/C));e.style.setProperty('--c',i%C);e.dataset.i=i};
  function build(){   // the board from the state, no animation
    els.forEach(e=>e.remove());els.clear();
    g.forEach((a,i)=>{if(a>=0)place(tileEl(a),i)});
    shown=doneN;seams();counters();
  }
  /* pieces of a 4-piece picture that already fit together close the gap between them */
  let joinedNow=new Set();   // pieces currently locked to a neighbour (for the snap effect when a new join appears)
  function seams(fxOn){
    const at=i=>i>=0&&i<G?g[i]:-1,was=joinedNow,fresh=[];joinedNow=new Set();
    g.forEach((a,i)=>{if(a<0)return;const e=els.get(a);if(!e)return;const A=pcs[a],P=pics[A.pic];let l=0,r=0,t=0,b=0;
      if(P.k>2&&!down.has(a)){const c=i%C,w=P.w,same=(j,q)=>{const x=at(j);return x>=0&&!down.has(x)&&pcs[x].pic===A.pic&&pcs[x].q===q};
        if(A.q%w<w-1&&c<C-1&&same(i+1,A.q+1))r=1;if(A.q%w>0&&c>0&&same(i-1,A.q-1))l=1;
        if(A.q+w<P.k&&same(i+C,A.q+w))b=1;if(A.q>=w&&same(i-C,A.q-w))t=1}
      e.style.setProperty('--jx',r-l);e.style.setProperty('--jy',b-t);
      e.classList.toggle('jl',!!l);e.classList.toggle('jr',!!r);e.classList.toggle('jt',!!t);e.classList.toggle('jb',!!b);
      if(l||r||t||b){joinedNow.add(a);if(!was.has(a))fresh.push(e)}});
    /* new joins: the pieces flash, a few sparkles where they meet, and a click */
    if(fxOn&&fresh.length&&!FL_RM){let sx=0,sy=0;fresh.forEach(e=>{again(e,'jn');const r=e.getBoundingClientRect();sx+=r.left+r.width/2;sy+=r.top+r.height/2});
      sx/=fresh.length;sy/=fresh.length;flBurst(sx,sy,'#fff3b0',Q.tier==='low'?4:9,.55);sfx.picJoin(joinedNow.size>>1);buzz(6)}
  }
  function counters(){$('.ppdn',top).textContent=shown;$('.ppdk',top).textContent=deck.length-dp;top.classList.toggle('empty',dp>=deck.length)}
  function coach(){
    if(sel>=0)api.coach('👉 Now tap the tile to swap with');
    else if(!moves)api.coach(TW==='tall'?'↕️ Railed tiles stack in a column':TW==='secret'?'🃏 Swap a card with a picture tile':
      TW==='master'?(pics.some(P=>P.m>1)?'👑💎 Build two 3×3 Masterpieces':'👑 Gold tiles: build a 3×3 Masterpiece'):pics.some(P=>P.k===4)?'🧩 4-piece pictures make a 2×2 square':'👆 Drag a tile onto another to swap them');
    else if(TW==='secret'&&down.size)api.coach(`🖼️ ${doneN}/${NP} pictures · 🃏 ${down.size} face down`);
    else if(TW==='master'&&pics.some((P,j)=>P.m&&!doneSet().has(j)))api.coach(`🖼️ ${doneN}/${NP} pictures · 👑 3×3 Masterpiece`);
    else if(TW==='tall'&&g.some(a=>a>=0&&pics[pcs[a].pic].v))api.coach(`🖼️ ${doneN}/${NP} · ↕️ rails stack in a column`);
    else api.coach(`🖼️ ${doneN}/${NP} pictures`);
    api.moves(moves,s3,s2);
  }
  /* pictures already popped: none of their pieces are on the grid or in the deck */
  const doneSet=()=>{const s=new Set(),on=new Set(g);for(let j=0;j<NP;j++)if(pics[j].ids.every(a=>!on.has(a)&&deck.indexOf(a)<dp))s.add(j);return s};
  api.setTip(TW==='tall'?'Swap tiles until a picture is whole. Tiles with side rails belong to tall pictures: stack them in one column (the dots say how many tall), in the order the art shows. The rest sit side by side.':
    TW==='secret'?'Face-down cards hide their picture. Swap one with a picture tile, or pop a picture next to it, and it flips over. Two cards can\'t be swapped with each other.':
    TW==='master'?'The gold-framed Masterpiece is cut into 9 pieces: build it as a 3×3 square. The dot badge shows where each piece goes. Other pictures pop as usual.':
    'Swap tiles until a picture is whole: halves side by side, quarters as a 2×2 square.');
  build();coach();
  if(!FL_RM)els.forEach((e,a)=>{const i=+e.dataset.i;e.style.animationDelay=(120+i*28)+'ms';e.classList.add('popin')});

  /* ---- moves ---- */
  function doMove(a,b,dragged){
    if(busy||api.over()||a===b||a<0||b<0||(g[a]<0&&g[b]<0))return false;
    if(TW==='secret'&&blocked(g,down,a,b)){   // two cards: refused, each card is turned over by a move that also places a picture tile
      if(!dragged){sfx.bonk();setSel(-1)}api.coach('🃏 Swap a card with a face-up tile');
      if(!FL_RM&&!fast)[a,b].forEach(i=>{const e=els.get(g[i]);if(e)wa(e,[{translate:'0 0'},{translate:'-4px 0'},{translate:'4px 0'},{translate:'-2px 0'},{translate:'0 0'}],{duration:260})});
      return false}
    clearHint();setSel(-1);
    const ea=g[a]>=0?els.get(g[a]):null,eb=g[b]>=0?els.get(g[b]):null;
    const r0=new Map([ea,eb].filter(Boolean).map(e=>[e,e.getBoundingClientRect()]));
    [g[a],g[b]]=[g[b],g[a]];moves++;
    /* face-down: the moved tiles turn over now; a popped picture turns over its neighbours; deck tiles may arrive face down */
    const g0=g.slice();
    const r=resolve(g,dp);dp=r.dp;
    const flipNow=TW==='secret'?flips(g0,a,b,r.steps,down):[];
    const n=r.steps.reduce((s,x)=>s+x.done.length,0);doneN+=n;lastFour=r.steps.some(x=>x.done.some(j=>pics[j].k===4));
    if(!n)api.meh();
    if(doneN>=NP)api.lock();
    api.commit();
    sfx.tok();buzz(8);
    if(FL_RM||fast){build();coach();if(n)sfx.picPop(0);if(doneN>=NP)finish();return true}
    flipNow.forEach((x,k)=>flipUp(els.get(x),k,k*60));
    /* the swap: both tiles glide to their new cells (the dragged one from where the finger let go) */
    [[ea,b],[eb,a]].forEach(([e,i])=>{if(!e)return;e.classList.remove('drag','sel');e.style.translate='';place(e,i)});
    r0.forEach((rc,e)=>{const r1=e.getBoundingClientRect(),dx=rc.left-r1.left,dy=rc.top-r1.top;if(dx||dy)wa(e,[{translate:`${dx}px ${dy}px`,scale:e===ea&&dragged?1.1:1.04},{translate:'0 0',scale:.95,offset:.72},{translate:'0 0',scale:1}],{duration:280,easing:'cubic-bezier(.3,1.1,.5,1)'})});
    if(!r.steps.length){later(()=>{if(wrap.isConnected)seams(true)},210);coach();return true}
    play(r.steps);return true;
  }
  /* a chain of finished pictures, one link at a time; input waits until it has played */
  function play(steps){
    busy=true;const my=gen,BL=Q.tier==='low'?640:820;
    steps.forEach((st,k)=>{
      const t=240+k*(BL+80);
      later(()=>{if(my!==gen)return;st.done.forEach((j,x)=>pop(j,k+x));},t);
      if(st.rev&&st.rev.length)later(()=>{if(my!==gen)return;st.rev.forEach((x,q)=>flipUp(els.get(x),q,q*70,true))},t+BL*.3);
      later(()=>{if(my!==gen)return;st.spawn.forEach(([i,a],x)=>drop(tileEl(a,st.dn?st.dn[x]:false),i,x));counters()},t+BL-260);
    });
    later(()=>{if(my!==gen)return;busy=false;els.forEach((e,a)=>{if(e.classList.contains('down')&&!down.has(a))flipUp(e,0,0)});seams(true);coach();if(doneN>=NP)finish()},240+steps.length*(BL+80));
  }
  /* the finish of one picture: its pieces close up into the whole picture with a gold frame and a shine,
     sparkles and the picture's name, then it flies into the gallery counter */
  function pop(j,chain){
    const my=gen,P=pics[j],ids=P.ids,cells=ids.map(a=>+els.get(a).dataset.i),c0=Math.min(...cells);
    const tiles=ids.map(a=>els.get(a));tiles.forEach(e=>{els.delete(+e.dataset.a);e.classList.add('gone')});
    const ov=el('div','ppf'+(P.k===4?' f4':'')+(P.w!==2||P.h>2?' fx':'')+(P.m?' fm'+(P.m>1?' m2':''):'')+(P.v?' fv':''),`${Q.tier==='high'||P.m?'<i class="pprays"></i>':''}<svg viewBox="${vbs(P.vb)}" preserveAspectRatio="none">${(u=>u?ppImg(u,H4(j)):`<use href="#${ppArt(P.a,H4(j))}"/>`)(PPBMP.get(P.a,H4(j)))}</svg><i class="ppsh"></i>`);
    ov.style.setProperty('--r',Math.floor(c0/C));ov.style.setProperty('--c',c0%C);ov.style.setProperty('--pw',P.w);ov.style.setProperty('--ph',P.h);inner.appendChild(ov);fx.add(ov);
    const or=ov.getBoundingClientRect(),gr=$('.ppgal',top).getBoundingClientRect();
    const cx=or.left+or.width/2,cy=or.top+or.height/2,dx=gr.left+gr.width/2-cx,dy=gr.top+gr.height/2-cy;
    const low=Q.tier==='low',BL=low?640:820,grand=!!P.m,DUR=grand?BL+520:BL;
    const a=ov.animate([
      {opacity:0,scale:.96,translate:'0 0'},{opacity:1,scale:1,offset:.1},{scale:1.1,offset:.3},{scale:1.06,offset:.62,translate:'0 0',opacity:1},
      {scale:.12,translate:`${dx}px ${dy}px`,opacity:.4}],{duration:DUR,easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});
    a.onfinish=()=>{ov.remove();fx.delete(ov);if(my!==gen)return;shown++;counters();again($('.ppgal',top),'gb')};
    later(()=>tiles.forEach(e=>e.remove()),130);
    api.good(ov,{silent:true});sfx.picPop(chain);buzz(grand?[16,40,20,40,30]:[12,30,16]);if(grand)sfx.picGrand(P.m>1);
    later(()=>{if(!wrap.isConnected)return;const PC=PIC_ART[P.a];
      flBurst(cx,cy,'#ffd166',low?8:grand?34:20,grand?1.4:1);if(!low||grand){flBurst(cx,cy,'#ffffff',grand?16:8,.7);flRing(cx,cy,'#ffe9a8',or.width*1.6,560)}
      if(grand&&!low)fountain(cx,cy,26);
      /* the masterpiece's name sits on the picture itself (above it would land on the top bar), kept inside the screen */
      if(grand){const fr=felt.getBoundingClientRect(),lb=el('div','ppgl'+(P.m>1?' m2':''),`${P.m>1?'💎':'👑'} ${PC.n}`),hw=Math.min(innerWidth/2-6,PC.n.length*7.6+26);
        lb.style.left=Math.max(hw+6,Math.min(innerWidth-hw-6,cx))-fr.left+'px';lb.style.top=cy+or.height*.12-fr.top+'px';felt.appendChild(lb);fx.add(lb);
        lb.animate([{opacity:0,transform:'translateY(10px) scale(.5)'},{opacity:1,transform:'translateY(-6px) scale(1.12)',offset:.16},{opacity:1,transform:'translateY(-14px) scale(1)',offset:.7},{opacity:0,transform:'translateY(-40px) scale(1)'}],{duration:1500,easing:'cubic-bezier(.2,1,.3,1)',fill:'forwards'}).onfinish=()=>{lb.remove();fx.delete(lb)}}
      else floatText(cx,or.top-6,`✨ ${PC.n}`,chain>0)},BL*.22);
  }
  /* a face-down tile turns over: it spins edge-on, shows its face, and a few sparkles pop off it */
  function flipUp(e,k,delay,byPop){
    if(!e||!e.classList.contains('down'))return;
    if(FL_RM||fast){e.classList.remove('down');return}
    /* run with the Web Animations API, so no class is left behind on the tile (a leftover CSS animation would mask the
       hint pulse and the join squeeze later) */
    later(()=>{if(!e.isConnected)return;e.animate([{rotate:'y 0deg'},{rotate:'y 90deg',offset:.5},{rotate:'y 0deg'}],{duration:380,easing:'cubic-bezier(.45,0,.35,1)'});later(()=>{e.classList.remove('down');if(!busy)seams(false)},190);
      later(()=>{if(!e.isConnected)return;const r=e.getBoundingClientRect();flBurst(r.left+r.width/2,r.top+r.height/2,byPop?'#d9c8ff':'#ffffff',Q.tier==='low'?3:7,.5)},200);
      sfx.picFlip(k);buzz(5)},delay||0);
  }
  /* a new tile from the deck drops into a freed cell */
  function drop(e,i,x){
    place(e,i);if(FL_RM)return;
    const rows=Math.floor(i/C)+1,h=e.offsetHeight+5;
    wa(e,[{translate:`0 ${-rows*h-40}px`,opacity:0},{translate:'0 6px',opacity:1,offset:.75},{translate:'0 0'}],{duration:420,delay:x*70,easing:'cubic-bezier(.5,0,.6,1.3)',fill:'backwards'});
    if(x===0)later(()=>sfx.tick(1.3),x*70+300);
  }
  function finish(){
    const r=felt.getBoundingClientRect();felt.classList.add('won');sfx.sparkle();
    if(!FL_RM)fountain(r.left+r.width/2,r.top+r.height*.5,Q.tier==='low'?16:34);
    later(()=>{if(wrap.isConnected)api.win(starsFor(moves,s3,s2))},FL_RM||fast?0:500);
  }

  /* ---- selecting, dragging ---- */
  function setSel(i){
    if(sel>=0&&g[sel]>=0){const e=els.get(g[sel]);if(e)e.classList.remove('sel')}
    sel=i;if(i>=0&&g[i]>=0){els.get(g[i]).classList.add('sel');peek(g[i])}
  }
  /* the peek: the whole picture a tile belongs to, with that tile's place in it outlined */
  function peek(a){
    const pk=$('.pppeek',top);if(a<0||!pk)return;
    const j=pcs[a].pic,P=pics[j],H=H4(j),q=pcs[a].q;
    if(down.has(a)){pk.innerHTML='<span class="ppph ppqd"><i class="pphc">🃏</i><span>Face down: swap it<br>with a picture tile</span></span>';pk.style.removeProperty('--pc');again(pk,'pk');return}
    const[bx,by,bw,bh]=pbox(P,q),rr=`x="${bx+1}" y="${by+1}" width="${bw-2}" height="${bh-2}" rx="5" fill="none"`;
    pk.innerHTML=`<svg class="${P.m?'p9':P.v?(P.k===3?'p13':'p1'):P.k===4?'p4':'p2'}" viewBox="${vbs(P.vb)}" preserveAspectRatio="none">${(u=>u?ppImg(u,H):`<use href="#${ppArt(P.a,H)}"/>`)(PPBMP.get(P.a,H))}<rect ${rr} stroke="#fff" stroke-width="4"/><rect ${rr} stroke="${P.fc}" stroke-width="2"/></svg>`;
    pk.style.setProperty('--pc',P.fc);again(pk,'pk');
  }
  let drag=null;
  /* the board's geometry is read once when a drag begins, not on every frame of it */
  let geo=null;const measureGeo=()=>{const b=inner.getBoundingClientRect(),s=slots[0].getBoundingClientRect(),gp=slots[1].getBoundingClientRect().left-s.right;geo={l:b.left,t:b.top,w:s.width,h:s.height,gp}};
  const cellAt=(x,y)=>{if(!geo)measureGeo();const{l,t,w,h,gp}=geo;
    const c=Math.floor((x-l+gp/2)/(w+gp)),r=Math.floor((y-t+gp/2)/(h+gp));return c>=0&&c<C&&r>=0&&r<RW?r*C+c:-1};
  /* the tile under a dragged tile leans towards the dragged tile's cell: a preview of the swap */
  let tgEl=null;const target=(e,from)=>{if(tgEl===e)return;if(tgEl){tgEl.classList.remove('tg');tgEl.style.removeProperty('--sx');tgEl.style.removeProperty('--sy')}tgEl=e;
    if(e){if(from>=0&&e.classList.contains('pt')){const t=+e.dataset.i;e.style.setProperty('--sx',Math.sign(from%C-t%C));e.style.setProperty('--sy',Math.sign(Math.floor(from/C)-Math.floor(t/C)))}e.classList.add('tg');sfx.tick(1.5)}};
  dragify(inner,{
    start(e){
      if(busy||api.over())return false;
      const t=e.target.closest('.pt,.pps');if(!t)return false;
      const i=+t.dataset.i;drag={i,x:e.clientX,y:e.clientY,el:g[i]>=0?els.get(g[i]):null,on:false};measureGeo();return true;
    },
    move(x,y,e){
      if(!drag||!drag.el)return;
      if(!drag.on&&Math.hypot(x-drag.x,y-drag.y)>7){drag.on=true;drag.el.classList.add('drag');setSel(-1);peek(+drag.el.dataset.a);sfx.lift()}
      if(!drag.on)return;
      const ly=y-LIFT(e)*.5;drag.el.style.translate=`${x-drag.x}px ${ly-drag.y}px`;
      const c=cellAt(x,ly);target(c>=0&&c!==drag.i?(g[c]>=0?els.get(g[c]):slots[c]):null,drag.i);
    },
    end(x,y,e,moved){
      const d=drag;drag=null;target(null);if(!d)return;
      if(d.on){
        const c=cellAt(x,y-LIFT(e)*.5);
        if(c>=0&&c!==d.i&&doMove(d.i,c,true))return;
        d.el.classList.remove('drag');const tr=d.el.style.translate;d.el.style.translate='';
        wa(d.el,[{translate:tr||'0 0'},{translate:'0 0'}],{duration:220,easing:'cubic-bezier(.3,1.4,.5,1)'});sfx.bonk();return;
      }
      /* a tap: pick a tile up, put it down, or swap it with the one picked up */
      if(sel<0){if(g[d.i]>=0){setSel(d.i);sfx.pop(1.2);coach()}return}
      if(sel===d.i){setSel(-1);sfx.pop(.8);coach();return}
      doMove(sel,d.i,false);
    },
    cancel(){if(drag&&drag.el){drag.el.classList.remove('drag');drag.el.style.translate=''}drag=null;target(null)}
  });
  function clearHint(){inner.querySelectorAll('.hint').forEach(e=>{e.classList.remove('hint');e.removeAttribute('data-h')})}

  return{
    snap:()=>JSON.stringify(TW==='secret'?{g,dp,moves,doneN,dn:[...down].sort((a,b)=>a-b)}:{g,dp,moves,doneN}),
    restore(s){
      const o=JSON.parse(s);g=o.g;dp=o.dp;moves=o.moves;doneN=o.doneN;if(TW==='secret')down=new Set(o.dn||[]);
      gen++;busy=false;timers.forEach(clearTimeout);timers.length=0;fx.forEach(x=>x.remove());fx.clear();
      sel=-1;botF.j=-1;felt.classList.remove('won');build();coach();
    },
    hint(){
      if(busy){toast('One moment…');return false}
      const m=choose(g,dp,botF,down);if(!m){toast('No move to suggest: try Undo ↩️');return false}
      clearHint();setSel(-1);
      m.forEach((i,k)=>{const e=g[i]>=0?els.get(g[i]):slots[i];e.dataset.h=k+1;api.flash(e,3200)});
      api.coach('💡 Swap the two glowing tiles');
      return true;
    },
    _done:h=>complete(h).length>0,get _lastFour(){return lastFour},   // tests
    _play(){if(busy)return true;const m=choose(g,dp,botF,down);return m?doMove(m[0],m[1],false):false},   // tests: the solver's move, animated
    /* tools/pics-perf.cjs: the solver's next swap as screen points (drag the first tile onto the second) */
    _plan(){if(busy)return null;const m=choose(g,dp,botF,down);if(!m)return null;const c=i=>{const r=slots[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
      const h=g.slice();[h[m[0]],h[m[1]]]=[h[m[1]],h[m[0]]];return{from:c(m[0]),to:c(m[1]),pops:resolve(h,dp).steps.length>0}},
    _bot(){if(busy)return true;const m=choose(g,dp,botF,down);if(!m)return false;fast=true;const ok=doMove(m[0],m[1],false);fast=false;return ok},
    destroy(){gen++;timers.forEach(clearTimeout);fx.forEach(x=>x.remove())}
  };
};
