/* Project every particle and every filament in the same camera as the paths.
   No rasterized 2D project badge is used for a spatial model. */
const Universe = (() => {
  const {min,max,cos,sin,PI}=Math,tau=PI*2;
  const models={};
  // Give the six materials a muted reflection in the resting view.
  // The original project colours return on focus.
  const metal={iris:'#bbb5f4',november:'#ffc0a5',venus:'#f9ce87',
    terra:'#95ded1',singularity:'#c1d6e5',giza:'#ffe6b7',vera:'#f1d0a6'};
  function material(id,active){return active?Network.byId[id].color:metal[id]}
  const {field,count,strand}=VeraWave;
  const ring=Array.from({length:count},(_,i)=>{
    const a=tau*i/count;
    return {a,x:cos(a),y:sin(a),pos:{}};
  });

  // Pick the projected strand, including when its far side is facing us.
  function touch(x,y,strength) {
    let a=0,d=Infinity;
    for(const s of ring){
      const diff=(s.pos.x-x)**2+(s.pos.y-y)**2;
      if(diff<d){d=diff;a=s.a}
    }
    field.excite(a,strength);
  }
  function vera(c,n,P,t,light,frame,active,probe){
    const shape={},p={},size=max(.68,min(1.65,n.r/155));
    const steps=n.r<75?13:24;
    c.lineJoin='round';
    for(let j=-steps;j<=steps;j++){
      const u=j/steps;
      c.beginPath();
      for(let i=0;i<count;i++){
        const s=ring[i];
        strand(s.a,u,probe.phase,field.offset[i],shape);
        const pos=P(s.x*shape.r/180,s.y*shape.r/180,shape.z/180,j===0?s.pos:p);
        c.lineTo(pos.x,pos.y);
      }
      c.closePath();
      const edge=Math.abs(j)===steps;
      c.lineWidth=(j===0?1.32:edge?1.06:.83)*size;
      c.strokeStyle=j===0?'#fff5dc':active?'#bacfea':j<0?'#d4def2':'#f4e3db';
      const sheen=.54+.46*cos(3*u+t*.66)**2;
      c.globalAlpha=min(1,(j===0?.97:edge?.78:(.24+.16*sheen)*(steps<20?1.26:1))*light);
      c.stroke();
    }
    for(let i=0;i<6;i++){
      const a=i*2.4+(i%2===0?t:-t)*.52;
      strand(a,.78*sin(t*.52+i),probe.phase,field.offset[Math.round((a/tau%1+1)*count)%count],shape);
      P(cos(a)*shape.r/180,sin(a)*shape.r/180,shape.z/180,p);
      c.globalAlpha=min(1,light*.86);
      Art.star(c,p.x,p.y,size*(1.15+.42*sin(t+4*i)),'#fff0d6',.72);
    }
    Horizon.draw(c,n,frame,t,light,active);
  }
  // Accumulate subpixel coverage in linear, premultiplied intensity.
  // A single additive blit replaces thousands of separate canvas draw calls.
  let plate, pixels, coverage, buffer, span=0;
  function particleLayer(c,n,color) {
    const dpr=min(c.getTransform().a,430/n.r);
    const reach=Math.ceil(n.r*1.65*dpr+8);
    const side=reach*2;
    if(side>span){
      span=Math.ceil(side/64)*64;
      plate=document.createElement('canvas');
      plate.width=plate.height=span;
      buffer=plate.getContext('2d',{willReadFrequently:true});
      pixels=buffer.createImageData(span,span);
      coverage=new Float32Array(span*span);
    }
    const left=Math.round(n.x*dpr)-reach,top=Math.round(n.y*dpr)-reach;
    const red=parseInt(color.slice(1,3),16), green=parseInt(color.slice(3,5),16), blue=parseInt(color.slice(5,7),16);
    coverage.fill(0,0,span*side);
    function add(x,y,width,a){
      const size=dpr*width;
      const x0=x*dpr-left-size*.5,y0=y*dpr-top-size*.5;
      const x1=min(x0+size,side),y1=min(y0+size,side);
      for(let j=max(0,Math.floor(y0));j<y1;j++){
        const f=a*(min(j+1,y1)-max(j,y0));
        for(let i=max(0,Math.floor(x0));i<x1;i++)
          coverage[span*j+i]+=f*(min(i+1,x1)-max(i,x0));
      }
    }
    function flush(){
      const bytes=pixels.data;
      for(let j=0;j<side;j++){
        const end=j*span+side;
        for(let i=j*span;i<end;i++){
          const a=coverage[i],k=i*4;
          if(!a){bytes[k+3]=0;continue}
          const gain=max(1,a);
          bytes[k]=red*gain;bytes[k+1]=green*gain;bytes[k+2]=blue*gain;bytes[k+3]=a*255;
        }
      }
      buffer.putImageData(pixels,0,0,0,0,side,side);
      c.globalAlpha=1;
      c.drawImage(plate,0,0,side,side,left/dpr,top/dpr,side/dpr,side/dpr);
    }
    return {add,flush};
  }
  function sculpture(c,id,n,P,t,light,color){
    const model=models[id]??=Sculptures.build(id);
    model.update?.(t);
    const s=max(.56,n.r/78),a=.12*sin(t*.4+n.z*.013),u=cos(a),v=sin(a);
    const p={};
    c.strokeStyle=color;
    for(const line of model.lines){
      const [thread,alpha,width]=line;
      if(id==='singularity'&&line===model.lines.at(-1))c.strokeStyle='#ffae67';
      c.beginPath();
      let depth=0;
      for(const [x,y,z] of thread){
        P(u*x+v*z,y,u*z-v*x,p);
        c.lineTo(p.x,p.y);
        depth+=p.z;
      }
      c.globalAlpha=min(1,alpha*light*max(.24,1+depth/thread.length*.74));
      c.lineWidth=max(.36,width*s);
      c.stroke();
    }
    const layer=particleLayer(c,n,color);
    for(const [x,y,z,alpha,size] of model.points){
      P(u*x+v*z,y,u*z-v*x,p);
      const side=max(.53,size*s*(1+.18*p.z));
      const brightness=min(1,alpha*light*max(.15,.91+.84*p.z));
      layer.add(p.x,p.y,side,brightness);
      if(size>2){
        c.globalAlpha=brightness;
        Art.star(c,p.x,p.y,side*.71,color,.99);
      }
    }
    layer.flush();
    if(id==='singularity'){
      const [x,y,z]=model.points.at(-1);
      P(u*x+v*z,y,u*z-v*x,p);
      Art.star(c,p.x,p.y,s*2.2,'#ff9943',.95);
    }
    if(id==='giza'&&model.marker){
      const [x,y,z]=model.marker;
      return {...P(u*x+v*z,y,u*z-v*x),h:Math.round(146.6*(1-model.cut))};
    }
  }
  function draw(c,view,t,buttons,width,height,probe) {
    let section,measured;
    const order=Object.entries(view.points).sort((a,b)=>a[1].z-b[1].z);
    for(const [id,n] of order){
      if(n.x< -2.7*n.r||n.y< -2.7*n.r||n.x>width+2.7*n.r||n.y>height+2.7*n.r)continue;
      const cls=buttons[id].classList,dim=cls.contains('dim');
      const light=n.light*(dim?.25:cls.contains('active')?1.4:1.04);
      const active=cls.contains('active'), color=material(id,active);
      c.save();
      c.globalAlpha=1;
      c.globalCompositeOperation='source-over';
      const r=n.r*1.18;
      const shadow=c.createRadialGradient(n.x,n.y,0,n.x,n.y,r);
      shadow.addColorStop(0,'#050506fe');shadow.addColorStop(.53,'#050506fb');shadow.addColorStop(.68,'#050506d8');shadow.addColorStop(1,'#05050600');
      c.fillStyle=shadow;c.fillRect(n.x-r,n.y-r,r*2,r*2);
      c.globalCompositeOperation='lighter';
      Art.halo(c,n.x,n.y,n.r*2.7,color,(.052+.009*sin(t*.63+n.z*.01))*light);
      // A fine hairline connects displaced labels to the correct body.
      const label=view.labels[id];
      if(!label.hidden&&Math.abs(label.x-n.x)>n.r*.65){
        const vx=label.x-n.x,vy=label.y-n.y;
        const len=Math.hypot(vx,vy), end=1-min(label.rx/Math.abs(vx),label.ry/Math.abs(vy));
        const start=n.r*.83/len;
        if(end>start){
          c.strokeStyle=Art.rgba(color,.47*light);c.lineWidth=.85;
          c.beginPath();c.moveTo(n.x+vx*start,n.y+vy*start);
          c.lineTo(n.x+vx*end,n.y+vy*end);c.stroke();
        }
      }
      const P=view.localProjector(id);
      if(id==='vera'){vera(c,n,P,t,light,view.disk,active,probe);measured=ring[0].pos}
      else {
        const marker=sculpture(c,id,n,P,t,light,color);
        if(id==='giza')section=marker;
      }
      c.restore();
    }
    return {probe:measured,section};
  }
  return {draw,touch,material};
})();
