(() => {
  'use strict';
  const {projects,byId,connections,neighbors,layout,curve,onCurve} = Network;
  const $ = id=>document.getElementById(id);
  const stage=$('stage'), paths=$('paths'), sky=$('sky'), tip=$('tip');
  const dialog=document.querySelector('dialog'), details=$('details');
  const ctx=paths.getContext('2d'), rand=Art.seed(159);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!motion.matches, list=false, selected='', zoom=1, dx=0, dy=0;
  let time=0, last=0, raf, view, model, width,height,dpr;
  const pictures={}, buttons={}, sprites={}, lineButtons={}, tracks={}, samples={};
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const ext=(url,text)=>'<a target="_blank" rel="noopener" href="'+url+'">'+text+icon('out')+'</a>';
  const image=p=>'<img alt="" src="'+pictures[p.id]+'">';
  const dot=p=>'<i class="dot" style="--dot:'+p.color+'"></i>';
  const endpoint=(e,id)=>byId[e.a===id ? e.b:e.a];
  const name=e=>byId[e.a].name+' ↔ '+byId[e.b].name;
  const action=(id,label)=>'<button data-open="'+id+'">'+label+'</button>';
  const neighborsOf=p=>neighbors(p.id).map(e=>{
    const other=endpoint(e,p.id);
    return '<button class="related" data-open="'+e.id+'">'+dot(other)+other.name+'<span>'+e.title+'</span>'+icon('arrow')+'</button>';
  }).join('');

  function show(id) {
    const p=byId[id], e=connections.find(edge=>edge.id===id);
    if(!p && !e)return;
    const newDialog=!dialog.open;
    dialog.style.setProperty('--accent',p ? p.color : byId[e.a].color);
    if (p) {
      details.innerHTML=image(p)+'<div class="tag">'+p.category+'</div><h2 id="detailTitle">'+p.name+'</h2><p>'+p.intro+
        '</p><div class="links">'+(p.site?ext(p.site,'Website'):'')+ext(p.repo,'GitHub')+(p.url?ext(p.url,p.action):'')+
        '</div><h3>Verbunden mit</h3>'+neighborsOf(p);
    } else {
      const pair=[byId[e.a],byId[e.b]];
      details.innerHTML='<div class="pair">'+pair.map(n=>action(n.id,dot(n)+n.name)).join('↔')+'</div>'+
        '<h2 id="detailTitle">'+e.title+'</h2><p>'+e.description+'</p><div class="links">'+ext(e.source,'Beleg auf GitHub')+'</div>';
    }
    if (newDialog)dialog.showModal();
    if (location.hash!=='#'+id) history.pushState(null,'','#'+id);
    dialog.scrollTop=0;
    $('dismiss').focus({preventScroll:true});
    highlight(id);
    tip.hidden=true;
    repaint();
  }
  details.onclick=event=>{
    const target=event.target.closest('button[data-open]');
    if(target) show(target.dataset.open);
  };
  $('dismiss').onclick=()=>dialog.close();
  dialog.onclick=event=>{
    if(event.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();
  };
  dialog.onclose=()=>{
    if (location.hash)history.replaceState(null,'',location.pathname+location.search);
    highlight('');repaint();
  };
  function followLink(){
    const id=location.hash.slice(1);
    if(Object.hasOwn(byId,id)||connections.some(e=>e.id===id))show(id);
    else if(dialog.open)dialog.close();
  }
  window.addEventListener('hashchange',followLink);
  $('total').textContent=projects.length;
  $('ties').textContent=connections.length;

  for(const p of projects) {
    const canvas=Art.sculpture(p);
    canvas.setAttribute('aria-hidden','true');
    const mini=document.createElement('canvas');
    mini.width=mini.height=220;
    mini.getContext('2d').drawImage(canvas,0,0,220,220);
    pictures[p.id]=mini.toDataURL();
    sprites[p.id]=canvas;
    const button=document.createElement('button');
    button.className='node';
    button.dataset.id=p.id;
    button.style.setProperty('--accent',p.color);
    button.innerHTML='<span class="label"><strong>'+p.name+'</strong><small>'+p.category+'</small></span>';
    button.prepend(canvas);
    buttons[p.id]=button;
    $('nodes').append(button);
    const count=neighbors(p.id).length;
    const entry=document.createElement('div');
    entry.className='row';
    entry.style.setProperty('--accent',p.color);
    entry.innerHTML=action(p.id,image(p)+'<strong>'+p.name+'</strong><small>'+p.category+'</small><span class="degree">'+count+
      (count===1?' Verbindung':' Verbindungen')+'</span>')+
      '<a class="visit" target="_blank" rel="noopener" aria-label="'+p.name+' auf GitHub" href="'+p.repo+'">'+icon('github')+'<span>GitHub</span>'+icon('out')+'</a>';
    entry.querySelector('button').onclick=()=>show(p.id);
    $('catalog').append(entry);
  }
  for(const e of connections){
    const button=document.createElement('button');
    button.dataset.id=e.id;
    button.setAttribute('aria-label',name(e)+' · '+e.title);
    lineButtons[e.id]=button;
    $('lines').append(button);
    // Each filament follows a variation of the central cubic. Brighter
    // particles run in both directions. They do not represent site traffic.
    tracks[e.id]=Array.from({length:42},(_,i)=>({
      spread:(rand()-.5)*.11, twist:(rand()-.5)*.28,
      phase:rand(), speed:(.048+rand()*.054)*(i%2===0?1:-1),
      width:.28+rand()*.68, alpha:rand()*.14+.026,
      grains:Array.from({length:9},()=>[rand(),rand()*1.34+.42,rand()*.65+.16])
    }));
  }
  function highlight(id) {
    if(selected===id)return;
    selected=id;
    const active=connections.filter(e=>e.id===id || e.a===id || e.b===id);
    for(const p of projects) {
      buttons[p.id].classList.toggle('dim',!!id&&!active.some(e=>e.a===p.id||e.b===p.id));
      buttons[p.id].classList.toggle('active',p.id===id||(id.includes('-')&&active.some(e=>e.a===p.id||e.b===p.id)));
    }
    const edge=connections.find(e=>e.id===id);
    tip.hidden=!edge || dialog.open || dragging;
    if(!tip.hidden){
      const mid=onCurve(curve(edge,view),.5);
      tip.textContent=name(edge);
      tip.style.left=Math.max(86,Math.min(width-86,mid.x))+'px';
      tip.style.top=Math.max(40,mid.y-18)+'px';
    }
    if(!playing)paint();
  }
  function canvasSize(canvas,w,h){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    const c=canvas.getContext('2d');
    c.setTransform(dpr,0,0,dpr,0,0);
    return c;
  }
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight;
    if(!width||!height)return;
    dpr=Math.min(devicePixelRatio||1,2);
    Art.landscape(canvasSize(sky,innerWidth,innerHeight),innerWidth,innerHeight);
    canvasSize(paths,width,height);
    model=layout(width,height);
    position(1,0,0);
  }
  function position(z,x,y) {
    if(!model)return;
    zoom=Math.max(.65,Math.min(z,2.4));
    const clamp=(a,b)=>Math.max(-b,Math.min(b,a));
    dx=clamp(x,width*(zoom-.5)/2);
    dy=clamp(y,height*(zoom-.5)/2);
    view={tall:model.tall,points:{}};
    for(const p of projects){
      const loc=model.points[p.id];
      const px=width/2+(loc.x-width/2)*zoom+dx, py=height/2+(loc.y-height/2)*zoom+dy;
      const r=loc.r*zoom;
      view.points[p.id]={x:px,y:py,r};
      const el=buttons[p.id];
      el.style.cssText='--accent:'+p.color+';width:'+r*2+'px;height:'+r*2+'px;left:'+(px-r)+'px;top:'+(py-r)+'px;--gap:'+Math.min(11,Math.max(3,r*.11))+'px';
    }
    for(const e of connections){
      const line=curve(e,view), center=onCurve(line,.5);
      const button=lineButtons[e.id];
      button.style.left=center.x+'px';button.style.top=center.y+'px';
      samples[e.id]=Array.from({length:69},(_,i)=>onCurve(line,(i+1)/70));
    }
    $('less').disabled=zoom<=.65;
    $('more').disabled=zoom>=2.4;
    tip.hidden=true;
    paint();
  }
  function stroke(path) {
    const [a,b,c,d]=path;
    ctx.beginPath();ctx.moveTo(a.x,a.y);
    ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
    ctx.stroke();
  }
  function drawEdge(e) {
    const spine=curve(e,view);
    const a=spine[0], b=spine[3], ca=byId[e.a].color, cb=byId[e.b].color;
    const active=selected===e.id||selected===e.a||selected===e.b;
    const opacity=selected ? active?1.45:.135 : 1;
    const gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    // Leave a clear center for each of the six sculptures.
    const dist=Math.hypot(a.x-b.x,a.y-b.y);
    const t0=Math.min(a.r/dist,.39), t1=1-Math.min(b.r/dist,.39);
    gradient.addColorStop(t0*.63,Art.rgba(ca,0));
    gradient.addColorStop(t0*1.14,ca);
    gradient.addColorStop(1-(1-t1)*1.14,cb);
    gradient.addColorStop(1-(1-t1)*.63,Art.rgba(cb,0));
    ctx.strokeStyle=gradient;
    ctx.lineWidth=active?2:1.04;ctx.globalAlpha=.6*opacity;
    stroke(spine);
    ctx.lineWidth=8*zoom;ctx.globalAlpha=.034*opacity;
    stroke(spine);
    const paths=tracks[e.id];
    const compact=dist<280;
    const spread=view.tall?.77:1;
    paths.forEach((f,i)=>{
      if(compact && i>25)return;
      const s=f.spread*spread+.014*Math.sin(time*.47+f.phase*6.28);
      const line=curve(e,view,s,f.twist*spread+.05*Math.sin(time*.6+i*.49));
      ctx.lineWidth=f.width*Math.sqrt(zoom);
      ctx.globalAlpha=f.alpha*opacity;
      stroke(line);
      ctx.fillStyle=gradient;
      for(const [t,r,intensity] of f.grains) {
        const pos=onCurve(line,t);
        ctx.globalAlpha=Math.min(1,opacity*intensity);
        ctx.fillRect(pos.x,pos.y,r,r);
      }
      if(i<(compact?5:10)) {
        const u=(f.phase+time*f.speed%1+1)%1;
        const t=t0+(t1-t0)*u;
        const color=t<.5?ca:cb;
        const pos=onCurve(i===0?spine:line,t);
        ctx.globalAlpha=Math.min(1,opacity*Math.sin(u*Math.PI));
        Art.star(ctx,pos.x,pos.y,(i%3===0?2.45:1.36)*Math.sqrt(zoom)*(compact?.74:1),color,.92);
      }
    });
    ctx.globalAlpha=1;
  }
  function paint() {
    if(list||!view)return;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    for(const edge of connections)drawEdge(edge);
    for (let i=0;i<projects.length;i++) {
      const p=projects[i], n=view.points[p.id];
      const a=time*.49+i*1.31;
      const angle=p.id==='vera' ? time*2.7 : Math.sin(a*.52)*(p.id==='giza'?1.1:4);
      sprites[p.id].style.transform='scale('+(1+.021*Math.sin(a))+') rotate('+angle+'deg)';
      ctx.globalAlpha=buttons[p.id].classList.contains('dim')?.23:1;
      Art.halo(ctx,n.x,n.y,n.r*2.55,p.color,(.079+.022*Math.sin(a))*(selected===p.id?2:1));
      for(let j=0;j<12;j++){
        const theta=(j*2.4+i)+time*.099*(j%2===0?1:-1);
        const r=n.r*(1.05+.26*Math.cos(j*2.7+a*.53));
        Art.star(ctx,n.x+r*Math.cos(theta),n.y+r*Math.sin(theta),.78+.48*Math.sin(j),p.color,.5+.42*Math.cos(j+a));
      }
    }
    ctx.globalAlpha=1;
  }
  function tick(now) {
    const elapsed=now-last;
    if(elapsed>=31){
      time+=Math.min(.08,elapsed*.001);
      last=now;paint();
    }
    raf=requestAnimationFrame(tick);
  }
  function repaint() {
    cancelAnimationFrame(raf);
    paint();
    if(playing&&!list&&!dialog.open&&!document.hidden) {
      last=performance.now();
      raf=requestAnimationFrame(tick);
    }
  }
  function setMotion(value){
    playing=value;
    $('motion').innerHTML=icon(playing?'pause':'play');
    $('motion').title=playing?'Bewegung pausieren':'Bewegung starten';
    $('motion').setAttribute('aria-label',$('motion').title);
    repaint();
  }
  function switchView(toList) {
    list=toList;
    $('mapView').setAttribute('aria-pressed',String(!list));
    $('listView').setAttribute('aria-pressed',String(list));
    document.body.classList.toggle('listing',list);
    stage.hidden=list;
    $('catalog').hidden=!list;
    highlight('');
    if(!list)resize();
    repaint();
  }
  $('mapView').onclick=()=>switchView(false);
  $('listView').onclick=()=>switchView(true);
  $('motion').onclick=()=>setMotion(!playing);
  $('less').onclick=()=>position(zoom/1.26,dx/1.26,dy/1.26);
  $('more').onclick=()=>position(zoom*1.26,dx*1.26,dy*1.26);
  $('reset').onclick=()=>position(1,0,0);
  motion.addEventListener('change',()=>setMotion(!motion.matches));
  document.addEventListener('visibilitychange',repaint);
  window.addEventListener('resize',resize);
  function local(event) {
    const box=stage.getBoundingClientRect();
    return {x:event.clientX-box.left,y:event.clientY-box.top};
  }
  function hit(event) {
    const clicked=event.target.closest('[data-id]');
    if (clicked)return clicked.dataset.id;
    const pos=local(event);
    let id='', min=event.pointerType==='touch'?20:11;
    for(const e of connections) {
      for(const dot of samples[e.id]){
        const d=Math.hypot(pos.x-dot.x,pos.y-dot.y);
        if(d<min){id=e.id;min=d}
      }
    }
    return id;
  }
  let drag=null, dragging=false;
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary)return;
    drag={...local(event), dx,dy, id:hit(event), pointer:event.pointerId};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(!event.isPrimary)return;
    if(!drag) {
      if(event.pointerType==='touch')return;
      const id=hit(event);
      stage.style.cursor=id?'pointer':'grab';
      highlight(id);
      return;
    }
    const pos=local(event);
    if(Math.hypot(pos.x-drag.x,pos.y-drag.y)>6)dragging=true;
    if(dragging) {
      stage.style.cursor='grabbing';
      highlight('');
      position(zoom,drag.dx+pos.x-drag.x,drag.dy+pos.y-drag.y);
    }
  });
  function drop(){
    drag=null;dragging=false;stage.style.cursor='grab';
  }
  stage.addEventListener('pointerup',event=>{
    if(!drag||drag.pointer!==event.pointerId)return;
    const id=drag.id, moved=dragging;
    drop();
    if(!moved&&id)show(id);
  });
  stage.addEventListener('pointercancel',drop);
  stage.addEventListener('lostpointercapture',drop);
  stage.addEventListener('pointerleave',()=>{if(!drag&&!dialog.open)highlight('')});
  stage.addEventListener('click',event=>{
    const id=event.target.closest('[data-id]')?.dataset.id;
    if(event.detail===0&&id&&!dialog.open)show(id);
  });
  stage.addEventListener('focusin',event=>{
    const id=event.target.dataset.id;
    if(!id||!event.target.matches(':focus-visible'))return;
    if(zoom!==1||dx||dy)position(1,0,0);
    highlight(id);
  });
  stage.addEventListener('focusout',()=>{if(!dialog.open)highlight('')});
  stage.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    const p=local(event);
    const z=Math.max(.65,Math.min(2.4,zoom*Math.exp(-event.deltaY*.0017)));
    const ratio=z/zoom;
    position(z,dx*ratio+(p.x-width/2)*(1-ratio),dy*ratio+(p.y-height/2)*(1-ratio));
  },{passive:false});
  resize();setMotion(playing);followLink();
})();
