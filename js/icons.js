'use strict';
/* icons: one inline-SVG icon set (v10)
   Every glyph is drawn on a 24 grid as a bold white shape (soft top-to-bottom sheen), a dark ink outline
   and a 1.3px drop under it, so the set reads the same on any candy disc, nav bar or card.
   ICON.<name> is a ready <svg> string; icon(name, cls) adds a class. Elements with data-ic="name"
   are filled on load (fillIcons(root) does it again for markup made later). */
const ICON=(()=>{
  const INK='#22104e',DET='#2a1460';
  /* parts: [kind, d, width]  kind: s = white stroke, f = white fill, d = dark detail stroke, D = dark detail fill, c = white circle 'cx cy r' */
  const P={
    undo:[['s','M9 5.5 4.5 10 9 14.5',3],['s','M5 10h9.5a5 5 0 0 1 0 10H11',3]],
    restart:[['s','M5 12a7 7 0 0 1 12.2-4.7M19 12a7 7 0 0 1-12.2 4.7',3],['s','M17.8 3.4v4.4h-4.4M6.2 20.6v-4.4h4.4',3]],
    skip:[['f','M4.5 5.8v12.4L14 12z'],['s','M18.5 5.8v12.4',3.2]],
    hint:[['f','M12 2.8a6.6 6.6 0 0 0-3.9 11.9c.7.5 1 1.2 1 2V17h5.8v-.3c0-.8.3-1.5 1-2A6.6 6.6 0 0 0 12 2.8z'],['s','M9.4 20h5.2',2.6],['d','M10.3 9.6 12 12l1.7-2.4M12 12v3.6',1.5],['d','M9 5.8a4 4 0 0 0-1.4 2',1.2]],
    peek:[['f','M2.3 12C5.7 6.4 18.3 6.4 21.7 12 18.3 17.6 5.7 17.6 2.3 12z'],['D','M12 8.4a3.6 3.6 0 1 0 .01 0z'],['c','13.2 10.9 1.2']],
    clues:[['s','M10 6.5h10M10 12h10M10 17.5h10',3],['c','5 6.5 1.9'],['c','5 12 1.9'],['c','5 17.5 1.9']],
    home:[['s','M3 11.6 12 4l9 7.6',3],['f','M5.8 10.6 12 5.6l6.2 5V19a1.4 1.4 0 0 1-1.4 1.4h-3.1v-5h-3.4v5H7.2A1.4 1.4 0 0 1 5.8 19z']],
    map:[['f','M3.2 6.6 8.8 4.4l6.4 2.2 5.6-2.2v13l-5.6 2.2-6.4-2.2-5.6 2.2z'],['d','M8.8 4.8v12.6M15.2 6.8v12.4',1.3],['D','M15.2 9.6a1.7 1.7 0 1 0 .01 0z']],
    puzzle:[['f','M3.8 7.6h4.1a2.7 2.7 0 1 1 5.4 0h4.1v4.1a2.7 2.7 0 1 1 0 5.4v4.1H3.8z']],
    letter:[['f','M7 3.6h10a3.4 3.4 0 0 1 3.4 3.4v10a3.4 3.4 0 0 1-3.4 3.4H7A3.4 3.4 0 0 1 3.6 17V7A3.4 3.4 0 0 1 7 3.6z'],['d','M8.4 16.8 12 7.4l3.6 9.4M9.6 13.6h4.8',2.4]],
    bag:[['s','M8.8 10.4V7.6a3.2 3.2 0 0 1 6.4 0v2.8',2.6],['f','M5 8.6h14l-1.1 10.8a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4z'],['D','M8.8 10.6a1.1 1.1 0 1 0 .01 0zM15.2 10.6a1.1 1.1 0 1 0 .01 0z']],
    gear:[['f',null],['D','M12 9.1a2.9 2.9 0 1 0 .01 0z']],
    sound:[['f','M3.6 9.2h3.6L12 5.2v13.6l-4.8-4H3.6z'],['s','M15.6 9.2a3.8 3.8 0 0 1 0 5.6M18.2 6.4a7.6 7.6 0 0 1 0 11.2',2.6]],
    mute:[['f','M3.6 9.2h3.6L12 5.2v13.6l-4.8-4H3.6z'],['s','M15.8 9.4l5 5.2M20.8 9.4l-5 5.2',2.8]],
    music:[['s','M9.4 17.6V6.2l10-2.4v11.4',2.8],['f','M6.6 15a2.8 2.8 0 1 0 .01 0zM16.6 12.6a2.8 2.8 0 1 0 .01 0z']],
    trophy:[['s','M7 6H4.4v1.4a3.4 3.4 0 0 0 3.4 3.4M17 6h2.6v1.4a3.4 3.4 0 0 1-3.4 3.4',2.2],['f','M6.8 3.6h10.4v5.2a5.2 5.2 0 0 1-10.4 0z'],['s','M12 14v3',2.8],['f','M8 17.4h8v3H8z'],['d','M10 6v2.6',1.4]],
    quests:[['f','M6.4 3.6h11.2a1.6 1.6 0 0 1 1.6 1.6v13.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6z'],['d','M8 8.6l1.2 1.2 2-2.2M13 9h3.4M8 13.6l1.2 1.2 2-2.2M13 14h3.4',1.6]],
    gift:[['s','M12 9.4C10.4 5.4 6.6 5.6 7.4 8s4.6 1.4 4.6 1.4M12 9.4c1.6-4 5.4-3.8 4.6-1.4S12 9.4 12 9.4',2],['f','M4 9.6h16v4H4zM5.6 13.6h12.8v6.8H5.6z'],['d','M12 9.8v10.4M4.4 13.6h15.2',1.8]],
    lock:[['s','M8 10.6V8a4 4 0 0 1 8 0v2.6',2.8],['f','M7.6 10.4h8.8a2.4 2.4 0 0 1 2.4 2.4v5.2a2.4 2.4 0 0 1-2.4 2.4H7.6A2.4 2.4 0 0 1 5.2 18v-5.2a2.4 2.4 0 0 1 2.4-2.4z'],['d','M12 14.2v2.2',2.2]],
    play:[['f','M7.6 5v14l11.4-7z']],
    close:[['s','M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6',3.4]],
    back:[['s','M19 12H5.6M11.2 5.8 5 12l6.2 6.2',3.2]],
    star:[['f','M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z']],
    plus:[['s','M12 5.5v13M5.5 12h13',3.4]],
    check:[['s','M5 12.6l4.4 4.4L19 7.4',3.4]],
    calendar:[['f','M5.4 5.4h13.2a1.8 1.8 0 0 1 1.8 1.8v11.4a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8V7.2a1.8 1.8 0 0 1 1.8-1.8z'],['s','M8.4 3.2v4M15.6 3.2v4',2.4],['D','M3.6 7.2a1.8 1.8 0 0 1 1.8-1.8h13.2a1.8 1.8 0 0 1 1.8 1.8V10H3.6z'],['D','M7 12.6h2.6v2.4H7zM10.7 12.6h2.6v2.4h-2.6zM14.4 12.6H17v2.4h-2.6z']],
    wheel:[['f','M12 2.8a9.4 9.4 0 1 0 .01 0z'],['D',null],['D','M12 11a1.2 1.2 0 1 0 .01 0z'],['D','M9.4 1.6h5.2L12 6.4z']],
    brush:[['f','M14.6 3.8 20.2 9.4 12.4 17.2 6.8 11.6z'],['f','M6 12.6l5.4 5.4c-.6 2.2-3 3.4-6.8 2.6-.6-3.6.6-6.4 1.4-8z']],
    leaf:[['f','M19.6 4.4C9 4 4.4 9 4.6 15.6c0 1.4.4 2.8 1 3.8 6.8.6 13.4-3 14-15z'],['d','M6.4 18.4c3-4 6-6.4 9.4-8.4',1.6]],
    bolt:[['f','M13.6 2.8 5.4 13.4h5.4l-1.4 7.8 8.2-10.6h-5.4z']],
    /* the six puzzle modes (modeIcon(type) maps INFO[type] to these) */
    m_arrows:[['f','M3.4 9.4h8.8V5.2l8.4 6.8-8.4 6.8v-4.2H3.4z']],
    m_tubes:[['s','M8.4 3.6h7.2',2.6],['f','M9.4 4h5.2v13.4a2.6 2.6 0 0 1-5.2 0z'],['D','M10.6 11.4h2.8v6a1.4 1.4 0 0 1-2.8 0z']],
    m_threads:[['s','M6.4 17 17.6 7',2.2],['f','M6.4 11.8L7.8 15.1L11.3 15.4L8.6 17.7L9.5 21.2L6.4 19.3L3.3 21.2L4.2 17.7L1.5 15.4L5.0 15.1z'],['f','M17.6 1.8L19.0 5.1L22.5 5.4L19.8 7.7L20.7 11.2L17.6 9.3L14.5 11.2L15.4 7.7L12.7 5.4L16.2 5.1z']],
    m_merge:[['c','12.0 6.8 3.6'],['c','16.9 10.4 3.6'],['c','15.1 16.2 3.6'],['c','8.9 16.2 3.6'],['c','7.1 10.4 3.6'],['D','M12 9.4a2.6 2.6 0 1 0 .01 0z']],
    m_blocks:[['f','M5.4 3.8h4.4a1.6 1.6 0 0 1 1.6 1.6v4.4a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6V5.4a1.6 1.6 0 0 1 1.6-1.6z'],['f','M14.2 3.8h4.4a1.6 1.6 0 0 1 1.6 1.6v4.4a1.6 1.6 0 0 1-1.6 1.6h-4.4a1.6 1.6 0 0 1-1.6-1.6V5.4a1.6 1.6 0 0 1 1.6-1.6z'],['f','M5.4 12.6h4.4a1.6 1.6 0 0 1 1.6 1.6v4.4a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6v-4.4a1.6 1.6 0 0 1 1.6-1.6z']],
    m_pics:[['f','M4.2 4.8h15.6a1.6 1.6 0 0 1 1.6 1.6v11.2a1.6 1.6 0 0 1-1.6 1.6H4.2a1.6 1.6 0 0 1-1.6-1.6V6.4a1.6 1.6 0 0 1 1.6-1.6z'],['D','M4.6 17.4l5-6.2 3.6 4.2 2.4-2.6 3.8 4.6z'],['D','M16.4 7.4a1.7 1.7 0 1 0 .01 0z']]
  };
  /* gear: 8 rounded teeth around a disc, built once */
  P.gear[0][1]=(()=>{let d='';const n=8,R=10,r=7.4;for(let i=0;i<n*4;i++){const a=(i/(n*4))*Math.PI*2-Math.PI/2+Math.PI/n/2,q=i%4,rr=q===1||q===2?R:r;
    d+=(i?'L':'M')+(12+Math.cos(a)*rr).toFixed(2)+' '+(12+Math.sin(a)*rr).toFixed(2)}return d+'z'})();
  /* wheel: four dark wedges out of eight around a white hub, a pointer notch on top */
  P.wheel[1][1]=(()=>{let d='';const c=12,cy=12.2,R=7.9,r=2.9;for(let i=0;i<8;i+=2){const a0=i/8*Math.PI*2-Math.PI/2+Math.PI/8,a1=a0+Math.PI/4,
    pt=(a,rr)=>(c+Math.cos(a)*rr).toFixed(2)+' '+(cy+Math.sin(a)*rr).toFixed(2);
    d+=`M${pt(a0,r)}L${pt(a0,R)}A${R} ${R} 0 0 1 ${pt(a1,R)}L${pt(a1,r)}A${r} ${r} 0 0 0 ${pt(a0,r)}z`}return d})();
  const circ=s=>{const[x,y,r]=s.split(' ').map(Number);return`M${x} ${y-r}a${r} ${r} 0 1 0 .01 0z`};
  const build=parts=>{
    let ink='',body='',det='';
    for(const[k,d0,w]of parts){const d=k==='c'?circ(d0):d0;
      if(k==='s'){ink+=`<path d="${d}" fill="none" stroke-width="${w+2.8}"/>`;body+=`<path d="${d}" fill="none" stroke="url(#icW)" stroke-width="${w}"/>`}
      else if(k==='f'||k==='c'){ink+=`<path d="${d}" fill="${INK}" stroke-width="3.8"/>`;body+=`<path d="${d}" fill="url(#icW)" stroke="url(#icW)" stroke-width="1"/>`}
      else if(k==='d')det+=`<path d="${d}" fill="none" stroke="${DET}" stroke-width="${w}"/>`;
      else det+=`<path d="${d}" fill="${DET}"/>`;
    }
    return`<svg class="svi" viewBox="-1 -1 26 27" aria-hidden="true" focusable="false"><g stroke-linecap="round" stroke-linejoin="round"><g stroke="${INK}" fill="${INK}" opacity=".55" transform="translate(0 1.4)">${ink}</g><g stroke="${INK}">${ink}</g>${body}${det}</g></svg>`;
  };
  const I={};for(const k in P)I[k]=build(P[k]);
  return I;
})();
/* a puzzle mode's glyph: the SVG for the six modes, the mode's own emoji for anything else */
const modeIcon=(type,cls)=>ICON['m_'+type]?icon('m_'+type,'mdi'+(cls?' '+cls:'')):(typeof INFO!=='undefined'&&INFO[type]?INFO[type].icon:'');
const icon=(name,cls)=>cls?ICON[name].replace('class="svi"',`class="svi ${cls}"`):ICON[name];
/* the same glyph painted gold (shop art, reward chips): bulbs read warm, like the emoji they replace */
const iconGold=(name,cls)=>icon(name,'gold'+(cls?' '+cls:'')).replace(/url\(#icW\)/g,'url(#icG)');
/* the shared white sheen every glyph paints with (user space, so straight strokes still get it) */
(()=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('aria-hidden','true');s.setAttribute('width','0');s.setAttribute('height','0');
  s.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  s.innerHTML='<defs><linearGradient id="icW" gradientUnits="userSpaceOnUse" x1="0" y1="3" x2="0" y2="21"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fbf8ff"/><stop offset="1" stop-color="#d6cbff"/></linearGradient><linearGradient id="icG" gradientUnits="userSpaceOnUse" x1="0" y1="3" x2="0" y2="20"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffe36a"/><stop offset=".75" stop-color="#ffb020"/><stop offset="1" stop-color="#e07a00"/></linearGradient></defs>';
  document.body.prepend(s)})();
function fillIcons(root){(root||document).querySelectorAll('[data-ic]').forEach(e=>{if(!e.firstElementChild&&ICON[e.dataset.ic])e.innerHTML=ICON[e.dataset.ic]})}
fillIcons();
