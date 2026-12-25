'use strict';
/* polish: AAA update (v10)
   Swaps the remaining high-traffic emoji for the SVG set in js/icons.js (settings rows, trophy padlocks,
   shop boosters and headers, the daily reward strip) by decorating the screens after they render. */
(()=>{
  const wrap=(name,after)=>{const f=window[name];if(typeof f!=='function')return;window[name]=function(...a){const r=f.apply(this,a);try{after(...a)}catch(e){}return r}};

  /* settings: an icon disc per row */
  const SET_IC={music:'music',sfx:'sound',haptics:'bolt',symbols:'star'};
  wrap('showSettings',()=>{
    $$('#modal .set').forEach(row=>{const si=$('.si',row);if(!si||row.classList.contains('rng'))return;
      const k=($('.sw',row)||{}).dataset?.k,ic=k?SET_IC[k]:row.classList.contains('gfxset')?'brush':$('#resetBtn',row)?'restart':null;
      if(ic&&ICON[ic])si.innerHTML=ICON[ic]});
    medal('gear');
  });

  /* trophies: the padlock badge */
  wrap('showTrophies',()=>{$$('#modal .ach .am em').forEach(e=>{if(!e.firstElementChild)e.innerHTML=ICON.lock})});

  /* daily reward: coin stacks, a hint bulb and a jackpot chest; the amounts read as coin chips */
  const medal=n=>{const m=$('#modal .medal span');if(m&&ICON[n])m.innerHTML=icon(n,'mdl')};
  wrap('showLogin',()=>{
    medal('gift');
    const L=typeof LOGIN!=='undefined'?LOGIN:ECON.login;
    $$('#modal .day').forEach((d,i)=>{const r=L[i];if(!r)return;const ic=$('i',d),b=$('b',d);
      if(ic){ic.classList.add('dart');
        ic.innerHTML=i===6&&typeof chestSvg==='function'?`<span class="dchest">${chestSvg()}</span>`:
          `<span class="cstack k${r.c>=40?3:r.c>=20?2:1}" style="position:relative">${'<i class="coin"></i>'.repeat(r.c>=40?3:r.c>=20?2:1)}${r.h?icon('hint','hb'):''}</span>`}
      if(b)b.innerHTML=[r.c?`<span class="ric"><i class="coin rcoin"></i>${r.c}</span>`:'',r.h?`<span class="ric">${ICON.hint}${r.h}</span>`:'',r.s?`<span class="ric">${ICON.skip}${r.s}</span>`:''].filter(Boolean).join('');
    });
  });

  /* quests: the coin quest gets a coin pile, the bonus row a chest, the padlock and hint chips the SVG set */
  wrap('showQuests',()=>{
    medal('quests');
    $$('#modal .quest .qi').forEach(q=>{const t=q.textContent.trim();
      if(t==='🪙'){q.innerHTML='<span class="cstack k3">'+'<i class="coin"></i>'.repeat(3)+'</span>';q.classList.add('qart')}
      else if(t==='📅'){q.innerHTML=ICON.calendar;q.classList.add('qart','qsvg')}
      else if(t==='🎁'&&typeof chestSvg==='function'){q.innerHTML=`<span class="dchest">${chestSvg()}</span>`;q.classList.add('qart')}});
    $$('#modal .qlock').forEach(e=>{e.innerHTML=ICON.lock});
    $$('#modal .rc').forEach(e=>{if(/^💡/.test(e.textContent.trim()))e.innerHTML=e.innerHTML.replace('💡',ICON.hint)});
  });

  /* shop: tiered booster art and SVG section icons */
  const tier=(g,n)=>{const fan=n>1&&g==='hint';return`<span class="tart ${fan?(n>=10?'n10':'n3'):'n1'}">${fan?ICON[g].repeat(3):ICON[g]}${n>1?`<em>×${n}</em>`:''}${n>=10?'<i class="spk"></i>':''}</span>`};
  const HEAD={'⚡':'bolt','🚀':'bolt','🎨':'brush','🌿':'leaf','🌱':'leaf'};
  wrap('renderShop',()=>{
    $$('#shoplist .shead>i').forEach(i=>{const k=HEAD[i.textContent.trim()];if(k){i.dataset.ic=k;i.innerHTML=ICON[k]}});
    $$('#shoplist .item').forEach(it=>{const ic=$('.ic',it),nm=($('.tx b',it)||{}).textContent||'';if(!ic||ic.querySelector('.tart'))return;
      const t=ic.textContent.trim(),m=nm.match(/×\s*(\d+)/),n=m?+m[1]:1;
      if(t==='💡')ic.innerHTML=tier('hint',n);
      else if(t==='⏭️'||t==='🎟️')ic.innerHTML=tier('skip',n);
    });
  });
  if($('#shop.active'))renderShop(true);
})();
