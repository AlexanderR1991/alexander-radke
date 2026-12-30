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

  const steps=Object.fromEntries(Object.entries(Calculations.data).map(([id,d])=>[id,d.start]));
  function experiment(e){
    const id=e.id, spec=Calculations.data[id];
    const section=document.createElement('section');
    section.className='experiment';
    section.innerHTML='<h3>'+(id==='vera-giza'?'Breiten in Zehntelzoll':spec.name)+'</h3><div class="plot"></div>'+
      '<output for="sample"></output><label for="sample">'+spec.variable+'<strong></strong></label>'+
      '<input id="sample" type="range" min="0" max="'+spec.max+'" step="1" value="'+steps[id]+'">'+
      '<p></p><div class="sources">'+spec.sources.map(([label,href])=>ext(href,label)).join('')+'</div>';
    const range=section.querySelector('input');
    const sync=()=>{
      const i=steps[id]=Number(range.value);
      const r=Calculations.evaluate(id,i);
      section.querySelector('.plot').innerHTML=Figures.draw(id,i,r);
      section.querySelector('output').textContent=r.formula;
      section.querySelector('strong').textContent=r.input;
      range.setAttribute('aria-valuetext',r.input);
      section.querySelector('p').textContent=r.note;
      readKey='';
      packets[id]=r.code;
    };
    range.oninput=sync;
    sync();
    return section;
  }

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
    if(id==='vera'){
      const model=document.createElement('p');
      model.className='waveInfo';
      model.innerHTML='Auf dem Ring laufen drei Wellen mit 2, 3 und 5 Wellenbergen. Bewege den Zeiger über Vera. Der Impuls breitet sich über 144 Punkte aus. '+ext('https://github.com/AlexanderR1991/Vera/blob/60513cea30f5ea051d7be9f224db001f083b2c47/src/lib/iris-wave.mjs','Wellenformel');
      details.insertBefore(model,details.querySelector('h3'));
    }
    if(e) details.insertBefore(experiment(e),details.querySelector('.links'));
    dialog.classList.toggle('calculation',Boolean(e));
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
    if(byId[selected]||connections.some(e=>e.id===selected))startTrace(selected);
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
    if(id)startTrace(id);
    const active=connections.filter(e=>e.id===id || e.a===id || e.b===id);
    for(const p of projects) {
      buttons[p.id].classList.toggle('dim',!!id&&!active.some(e=>e.a===p.id||e.b===p.id));
      buttons[p.id].classList.toggle('active',p.id===id||(id.includes('-')&&active.some(e=>e.a===p.id||e.b===p.id)));
    }
    const edge=connections.find(e=>e.id===id);
    tip.hidden=mathEnabled || !edge || dialog.open || dragging;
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
    if (list)return;
    width=stage.clientWidth;height=stage.clientHeight;
    compactReadout=width<1050||height<520||width/height<1.32;
    stage.classList.toggle('compact',compactReadout);
    if(compactReadout && mathEnabled)height-=height<365?38:58;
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
    readKey='';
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
  const packets=Object.fromEntries(connections.map(e=>[e.id,Calculations.evaluate(e.id).code]));
  // Carry actual fragments of the local expressions along the tangent of
  // each strand. The individual glyphs have their own smooth arc positions.
  function stream(line,id,a,b,dist,opacity){
    const cycle=time*.126+order.indexOf(id)*1.71;
    const u=cycle%1, tokens=packets[id];
    const label=tokens[Math.floor(cycle)%tokens.length];
    const strength=Math.sin(Math.PI*u);
    const s=a+(b-a)*(.1+.8*u);
    const p=onCurve(line,s), q=onCurve(line,s+.002);
    const sign=p.x>q.x?-1:1;
    const step=sign*6.2/dist;
    ctx.save();
    ctx.font='10px ui-monospace,monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=Math.min(.91,opacity*strength*.72);
    ctx.fillStyle='#d2e7ff';
    for(let j=0;j<label.length;j++){
      const v=s+(j-.5*(label.length-1))*step;
      const p=onCurve(line,v),q=onCurve(line,v+.003);
      const angle=Math.atan2(sign*(q.y-p.y),sign*(q.x-p.x));
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
      ctx.fillText(label[j],0,-14-3*Math.sin(time+v*5));
      ctx.restore();
    }
    ctx.restore();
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
    if(mathEnabled && !compactReadout && order[traceIndex]!==e.id && dist*(t1-t0)>95)
      stream(spine,e.id,t0,t1,dist,opacity);
  }
  // One moving readout. Its marker, the hit area and each lit path all
  // follow the same cubic. Never infer numbers from animation progress.
  const reading=$('reading'), duration=8;
  const order=['vera-giza','venus-giza','venus-terra','giza-terra','iris-giza','vera-iris','vera-november','vera-venus'];
  const slots={
    'vera-iris':[.15,.455], 'vera-november':[.402,.125],
    'vera-venus':[.477,.123], 'vera-giza':[.388,.724],
    'iris-giza':[.34,.69], 'venus-giza':[.635,.45],
    'venus-terra':[.869,.16], 'giza-terra':[.848,.807]
  };
  let mathEnabled=true, compactReadout=false, readingFocus=false;
  let traceIndex=0, traceTime=playing?0:duration/2, lastKick=-1, readKey='', readingId='', sample, labelWidth=0;
  function startTrace(id){
    const next=order.findIndex(k=>k===id||k.split('-').includes(id));
    if(next>=0 && next!==traceIndex){traceIndex=next;traceTime=0}
  }
  reading.addEventListener('pointerenter',()=>{readingFocus=true});
  reading.addEventListener('focus',()=>{readingFocus=true});
  reading.addEventListener('pointerleave',()=>{readingFocus=reading.matches(':focus-visible')});
  reading.addEventListener('blur',()=>{readingFocus=false});
  reading.onclick=()=>{readingFocus=false;if(readingId)show(readingId)};
  // Fit the callout into nearby negative space. Keep the text clear of
  // other measurements, each sculpture and all six project labels.
  function callout(id){
    const [u,v]=slots[id], x0=width/2+(u-.5)*model.width, y0=height/2+(v-.5)*model.height;
    const rx=reading.offsetWidth/2, ry=reading.offsetHeight/2;
    const boxes=Object.values(view.points);
    const points=Object.values(samples).flat();
    let best=Infinity, pos=[x0,y0];
    for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
      const x=x0+i*18,y=y0+j*14;
      if(x<rx+8||x>width-rx-8||y<ry+10||y>height-ry-5)continue;
      let score=i*i+j*j;
      if(score>=best)continue;
      for(const p of boxes){
        const ax=Math.abs(p.x-x)-rx, ay=Math.abs(p.y-y)-ry;
        if(Math.hypot(Math.max(0,ax),Math.max(0,ay))<p.r*1.1)score+=500;
        if(ax<73 && Math.abs(y-p.y-p.r-29)<ry+30)score+=500;
      }
      if(score>=best)continue;
      for(const p of points){
        if(Math.abs(x-p.x)<rx+15 && Math.abs(y-p.y)<ry+19)score+=8;
        if(score>=best)break;
      }
      if(score<best){best=score;pos=[x,y]}
    }
    return pos;
  }
  function drawTrace(){
    if(!mathEnabled||dragging||dialog.open){
      readingFocus=false;reading.hidden=true;
      return;
    }
    const idx=order[traceIndex], e=connections.find(edge=>edge.id===idx);
    const line=curve(e,view), mid=onCurve(line,.5);
    const inPlace=zoom===1 && dx===0 && dy===0;
    reading.hidden=false;
    const overlay=compactReadout||!inPlace;
    const key=[idx,steps[idx],overlay,Math.floor(Date.now()/86400000)].join('|');
    if(readKey!==key){
      readingId=idx;
      readKey=key;
      sample=Calculations.evaluate(idx,steps[idx]);
      packets[idx]=sample.code;
      $('pairName').textContent=name(e);
      $('readingName').textContent=Calculations.data[idx].name;
      $('equation').textContent=sample.formula;
      reading.classList.toggle('fixed',overlay);
      reading.classList.toggle('tiny',height<330);
      const [x,y]=overlay?[0,0]:callout(idx);
      reading.style.left=(overlay?width/2:x)+'px';
      reading.style.top=(overlay?(compactReadout?(height+stage.clientHeight)/2:height-39):y)+'px';
      reading.title='Rechnung öffnen';
      labelWidth=reading.offsetWidth;
    }
    const period=selected?(time%duration)/duration:traceTime/duration;
    const u=period;
    const phase=Math.min(1,u*1.38);
    const a=line[0], b=line[3], span=Math.hypot(b.x-a.x,b.y-a.y);
    const from=Math.min(.4,a.r/span*.93),to=1-Math.min(.4,b.r/span*.93);
    const t=from+(to-from)*phase;
    ctx.save();
    ctx.globalCompositeOperation='source-over';
    // Subtle PCB-like leader to the selected measurement.
    const warm='#ffaf7a';
    if(!overlay){
      const x=parseFloat(reading.style.left),y=parseFloat(reading.style.top);
      const sign=Math.sign(mid.x-x)||1;
      const end=x+sign*Math.min(64,Math.abs(mid.x-x)*.5);
      ctx.strokeStyle='#b8d5f687';ctx.lineWidth=.76;
      ctx.beginPath();ctx.moveTo(mid.x,mid.y);
      let anchorX=x, anchorY=y+45*(Math.sign(mid.y-y)||1);
      if(idx==='vera-giza'){
        // Pass below Vera's label on the way to the readout.
        anchorX=x+labelWidth/2+3;anchorY=y;
        ctx.lineTo(mid.x,y-18);ctx.lineTo(mid.x-18,y);
      }else ctx.lineTo(end,anchorY);
      ctx.lineTo(anchorX,anchorY);ctx.stroke();
      ctx.fillStyle=warm;
      ctx.fillRect(anchorX-2,anchorY-2,4,4);
    }
    // A graduated baseline and an amber wave front following its curvature.
    const count=Math.max(9,Math.min(38,Math.round((to-from)*span/7)));
    for(let k=0;k<=count;k++){
      const s=from+(to-from)*k/count;
      const p=onCurve(line,s), q=onCurve(line,s+.002);
      const len=(k%5===0?6:2.6)/Math.max(.0001,Math.hypot(q.x-p.x,q.y-p.y));
      const nx=(q.y-p.y)*len, ny=(p.x-q.x)*len;
      ctx.lineWidth=.78;
      ctx.strokeStyle=s<t?'#ffb57eeb':'#d7eaff93';
      ctx.beginPath();ctx.moveTo(p.x-nx,p.y-ny);ctx.lineTo(p.x+nx,p.y+ny);ctx.stroke();
    }
    const tipPoint=onCurve(line,t);
    ctx.strokeStyle=warm;ctx.lineWidth=.9;
    ctx.beginPath();ctx.arc(mid.x,mid.y,6,0,Math.PI*2);ctx.stroke();
    const head=onCurve(line,Math.max(from,t-.09));
    const trail=ctx.createLinearGradient(head.x,head.y,tipPoint.x+.01,tipPoint.y+.01);
    trail.addColorStop(0,'#ffb16e00');trail.addColorStop(1,'#ffb16eff');
    ctx.strokeStyle=trail;ctx.lineWidth=2;
    ctx.beginPath();
    for(let k=0;k<=20;k++){
      const p=onCurve(line,Math.max(from,t-(20-k)*.0045));
      ctx.lineTo(p.x,p.y);
    }
    ctx.stroke();
    Art.star(ctx,tipPoint.x,tipPoint.y,3.8,warm,1);
    // One meaningful token travels with the active computation.
    if(!compactReadout&&span>260){
      const token=sample.code[Math.min(2,Math.floor(phase*3))];
      const s=from+(to-from)*(.22+.53*phase);
      const p=onCurve(line,s);
      const q=onCurve(line,s+.005);
      const m=28/Math.max(.1,Math.hypot(q.x-p.x,q.y-p.y));
      const nx=(q.y-p.y)*m, ny=(p.x-q.x)*m;
      const side=['vera-giza','vera-november','vera-iris','venus-terra','venus-giza'].includes(idx)?1:-1;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='12px ui-monospace, monospace';ctx.lineWidth=4;
      ctx.strokeStyle='#070b14e6';ctx.fillStyle='#ffca9e';
      ctx.strokeText(token,p.x+nx*side,p.y+ny*side);
      ctx.fillText(token,p.x+nx*side,p.y+ny*side);
    }
    ctx.restore();
  }

  function paint() {
    if(list||!view)return;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    for(const edge of connections)drawEdge(edge);
    drawTrace();
    VeraWave.draw(sprites.vera,time);
    for (let i=0;i<projects.length;i++) {
      const p=projects[i], n=view.points[p.id];
      const a=time*.49+i*1.31;
      const angle=p.id==='vera' ? 0 : Math.sin(a*.52)*(p.id==='giza'?1.1:4);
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
      const dt=Math.min(.09,elapsed*.001);
      time+=dt;
      VeraWave.field.advance(dt);
      if(!selected && !readingFocus && !dragging && mathEnabled){
        traceTime+=dt;
        if(traceTime>=duration){
          traceTime-=duration;
          traceIndex=(traceIndex+1)%order.length;
        }
      }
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
  $('mathMode').onclick=()=>{
    mathEnabled=!mathEnabled;
    $('mathMode').setAttribute('aria-pressed',String(mathEnabled));
    highlight('');resize();
  };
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
    if(event.target.closest('#reading'))return '';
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
    if(event.target.closest('#reading')||event.button!==0||!event.isPrimary)return;
    const v=view.points.vera, pt=local(event);
    if(playing && Math.hypot(pt.x-v.x,pt.y-v.y)<v.r*1.35)
      VeraWave.field.excite(Math.atan2(pt.y-v.y,pt.x-v.x),750);
    drag={...local(event), dx,dy, id:hit(event), pointer:event.pointerId};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(!event.isPrimary||event.target.closest('#reading'))return;
    if(!drag) {
      if(playing && event.pointerType!=='touch'){
        const v=view.points.vera, pos=local(event);
        const vx=pos.x-v.x, vy=pos.y-v.y;
        if(Math.hypot(vx,vy)<v.r*1.35 && time-lastKick>.085) {
          VeraWave.field.excite(Math.atan2(vy,vx),410);
          lastKick=time;
        }
      }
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
    const moved=dragging;drag=null;dragging=false;stage.style.cursor='grab';
    if(moved&&!playing)paint();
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
