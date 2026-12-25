'use strict';
/* polish: AAA update (v10)
   Swaps the remaining high-traffic emoji for the SVG set in js/icons.js (settings rows, trophy padlocks,
   shop boosters and headers, the daily reward strip) by decorating the screens after they render. */
(()=>{
  const wrap=(name,after)=>{const f=window[name];if(typeof f!=='function')return;window[name]=function(...a){const r=f.apply(this,a);try{after(...a)}catch(e){console.warn('polish: '+name+' decorator',e)}return r}};
  /* a leading emoji in some text swapped for an SVG glyph (keeps working when other code rewrites the text later) */
  const LEAD=(t,map)=>{for(const k in map)if(t.startsWith(k))return[map[k],t.slice(k.length).replace(/^[\s\uFE0F]+/,'')];return null};
  const watch=(sel,fn)=>{const e=$(sel);if(!e)return;fn(e);new MutationObserver(()=>fn(e)).observe(e,{childList:true,characterData:true,subtree:true})};
  const TONE={gift:'gold',quests:'green',gear:'violet'};

  /* settings: an icon disc per row */
  const SET_IC={music:'music',sfx:'sound',haptics:'bolt',symbols:'star'};
  wrap('showSettings',()=>{
    $$('#modal .set').forEach(row=>{const si=$('.si',row);if(!si||row.classList.contains('rng'))return;
      const k=($('.sw',row)||{}).dataset?.k,ic=k?SET_IC[k]:row.classList.contains('gfxset')?'brush':$('#resetBtn',row)?'restart':null;
      if(ic&&ICON[ic])si.innerHTML=ICON[ic];
      if(k==='sfx'||k==='music'){const sync=()=>{const on=!!S[k];si.innerHTML=ICON[on?SET_IC[k]:'mute'];si.classList.toggle('off',!on)};sync();$('.sw',row).addEventListener('click',()=>setTimeout(sync))}});
    medal('gear');
  });

  /* trophies: the padlock badge */
  const TRT={'🧩':'puzzle','⭐':'star','🔥':'bolt','📅':'calendar','🎨':'brush'};
  wrap('showTrophies',()=>{$$('#modal .ach .am em').forEach(e=>{if(!e.firstElementChild)e.innerHTML=ICON.lock});
    $$('#modal .trt').forEach(b=>{const m=LEAD(b.textContent.trim(),TRT);if(m)b.innerHTML=icon(m[0],'tri')+'<span>'+m[1]+'</span>'});
    const cup=$('#modal .trcup span');if(cup&&cup.textContent.trim()==='🏆')cup.innerHTML=icon('trophy','tcup');
  });

  /* daily reward: coin stacks, a hint bulb and a jackpot chest; the amounts read as coin chips */
  const medal=n=>{const m=$('#modal .medal span');if(m&&ICON[n]){m.innerHTML=icon(n,'mdl');m.parentElement.classList.add('pmedal','mt-'+(TONE[n]||'violet'))}};
  wrap('showLogin',()=>{
    medal('gift');
    const L=typeof LOGIN!=='undefined'?LOGIN:ECON.login;
    $$('#modal .day').forEach((d,i)=>{const r=L[i];if(!r)return;const ic=$('i',d),b=$('b',d);
      if(ic){ic.classList.add('dart');
        ic.innerHTML=i===6&&typeof chestSvg==='function'?`<span class="dchest">${chestSvg()}</span>`:
          `<span class="cstack k${r.c>=40?3:r.c>=20?2:1}" style="position:relative">${'<i class="coin"></i>'.repeat(r.c>=40?3:r.c>=20?2:1)}${r.h?`<span class="hbk">${iconGold('hint')}</span>`:''}</span>`}
      if(b)b.innerHTML=[r.c?`<span class="ric"><i class="coin rcoin"></i>${r.c}</span>`:'',r.h?`<span class="ric">${iconGold('hint')}${r.h}</span>`:'',r.s?`<span class="ric">${ICON.skip}${r.s}</span>`:''].filter(Boolean).join('');
    });
  });

  /* quests: the coin quest gets a coin pile, the bonus row a chest, the padlock and hint chips the SVG set */
  wrap('showQuests',()=>{
    medal('quests');
    const QIC={'🧩':'puzzle','⭐':'star','⚡':'bolt','📅':'calendar','🎡':'wheel','🔤':'letter'},QT={star:'gold',bolt:'orange',calendar:'blue',wheel:'pink',letter:'teal',puzzle:'violet'};
    $$('#modal .quest .qi').forEach(q=>{const t=q.textContent.trim();q.classList.add('pq');
      if(t==='🪙'){q.innerHTML='<span class="cstack k3">'+'<i class="coin"></i>'.repeat(3)+'</span>';q.classList.add('qart');q.dataset.tone='violet'}
      else if(QIC[t]){q.innerHTML=ICON[QIC[t]];q.classList.add('qart','qsvg');q.dataset.tone=QT[QIC[t]]}
      else if(t==='🎁'&&typeof chestSvg==='function'){q.innerHTML=`<span class="dchest">${chestSvg()}</span>`;q.classList.add('qart');q.dataset.tone='pink'}});
    $$('#modal .qlock').forEach(e=>{e.innerHTML=ICON.lock});
    $$('#modal .rc').forEach(e=>{if(/^💡/.test(e.textContent.trim()))e.innerHTML=e.innerHTML.replace('💡',iconGold('hint'))});
  });

  /* shop: tiered booster art and SVG section icons */
  const tier=(g,n)=>{const fan=n>1&&g==='hint',G=g==='hint'?iconGold(g):ICON[g],k=fan?(n>=10?'n10':'n3'):'n1';
    return`<span class="tart ${k} g-${g}">${n>=10?'<i class="glow"></i>':''}${fan?G.repeat(n>=10?5:3):G}${n>1?`<em>×${n}</em>`:''}${n>=10?'<i class="spk"></i><i class="spk s2"></i>':''}</span>`};
  const HEAD={'⚡':'bolt','🚀':'bolt','🎨':'brush','🌿':'leaf','🌱':'leaf'};
  wrap('renderShop',()=>{
    $$('#shoplist .shead>i').forEach(i=>{const k=HEAD[i.textContent.trim()];if(k){i.dataset.ic=k;i.innerHTML=ICON[k]}});
    $$('#shoplist .item').forEach(it=>{const ic=$('.ic',it),nm=($('.tx b',it)||{}).textContent||'';if(!ic||ic.querySelector('.tart'))return;
      const t=ic.textContent.trim(),m=nm.match(/×\s*(\d+)/),n=m?+m[1]:1;
      if(t==='💡')ic.innerHTML=tier('hint',n);
      else if(t==='⏭️'||t==='🎟️')ic.innerHTML=tier('skip',n);
      const sm=$('.tx small',it);if(it.classList.contains('best')&&sm&&!sm.querySelector('.bpp'))sm.insertAdjacentHTML('beforeend','<span class="bpp">Best price per hint</span>');
    });
  });
  if($('#shop.active'))renderShop(true);

  /* map: the "more" button gets a chevron instead of an emoji arrow */
  wrap('renderMap',()=>{const b=$('#mapgrid .more');if(b&&/⬇/.test(b.textContent))b.innerHTML='Show more worlds'+icon('back','dn')});
  /* the play title chip: the Jigsaw and Word Search tracks show the nav glyphs, not emoji */
  const PT={'🧩':'puzzle','🔤':'letter','🏹':'m_arrows','⏳':'m_tubes','✨':'m_threads','🌸':'m_merge','🌱':'m_blocks','🖼️':'m_pics','🖼':'m_pics'};
  watch('#ptitle',e=>{if(e.firstElementChild)return;const m=LEAD(e.textContent,PT);if(m)e.innerHTML=icon(m[0],'pti')+m[1]});
  watch('#psub',e=>{const si=$('.si',e);if(!si||si.firstElementChild)return;const m=LEAD(si.textContent.trim(),PT);if(m)si.innerHTML=icon(m[0],'pti')});
  watch('#jgSize',e=>{const i=$('i',e);if(i&&!i.firstElementChild&&i.textContent.trim()==='🧩')i.innerHTML=ICON.puzzle});
  /* one static moon for the home and map scenes in landscape, off-centre (js-built so it can use viewport units) */
  {const sc=$('#scene');if(sc&&!$('.pmoon',sc))sc.insertAdjacentHTML('beforeend','<div class="pmoon"><svg viewBox="0 0 120 120"><defs><radialGradient id="pmo" cx=".4" cy=".35"><stop offset="0" stop-color="#fffdf0"/><stop offset=".7" stop-color="#ffeec4"/><stop offset="1" stop-color="#ffd9a0"/></radialGradient></defs><circle cx="60" cy="60" r="56" fill="url(#pmo)"/><circle cx="42" cy="46" r="9" fill="#f0d9a8" opacity=".55"/><circle cx="78" cy="76" r="6" fill="#f0d9a8" opacity=".5"/><circle cx="66" cy="38" r="4" fill="#f0d9a8" opacity=".45"/></svg></div>')}
  /* the hub page headers */
  $$('.jgpt small').forEach(s=>{const m=LEAD(s.textContent.trim(),{'📖':'puzzle','📚':'letter'});if(m)s.innerHTML=icon(m[0],'hsm')+m[1]});
})();
