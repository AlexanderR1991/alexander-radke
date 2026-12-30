/* Project every particle and every filament in the same camera as the paths.
   No rasterized 2D project badge is used for a spatial model. */
const Universe = (() => {
  const {min,max,cos,sin,PI}=Math,tau=PI*2;
  const models={};
  const {field,contour,count}=VeraWave;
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
  function vera(c,n,P,t,light){
    const p={}, size=max(.62,n.r/110);
    for(let i=0;i<count;i++){
      const s=ring[i];
      s.r=(contour(s.a,t)+field.offset[i])/273;
      s.depth=.19*sin(2*s.a+t*.47)+.08*cos(3*s.a-t*.46);
      P(s.x*s.r,s.y*s.r,s.depth,s.pos);
    }
    // A pleated surface around Vera's travelling wave. Its 144 samples
    // expand both radially and in depth when the pointer excites the field.
    for(let j=-24;j<=24;j++){
      const u=j/24;
      c.beginPath();
      for(const s of ring){
        const r=s.r+u*(.128*sin(3*s.a-t*.56)+.055*cos(5*s.a+t*.23+.96*u))-.074*u*u;
        const z=s.depth+u*(.295+.063*cos(2*s.a-t*.6));
        P(r*s.x,r*s.y,z,p);
        c.lineTo(p.x,p.y);
      }
      c.closePath();
      c.lineWidth=(j===0?1.18:.74)*size;
      c.strokeStyle=j%6===0?'#e1f4ff':'#76baff';
      c.globalAlpha=min(1,(j===0?.95:j%6===0?.5:.23)*light);
      c.stroke();
    }
    c.fillStyle='#badfff';
    for(let i=0;i<count;i++){
      const s=ring[i], k=i%12===0;
      const a=1.105+field.offset[i]/400;
      P(a*s.x,a*s.y,0,p);
      c.beginPath();c.moveTo(p.x,p.y);
      P((a+(k?.048:.017))*s.x,(a+(k?.048:.017))*s.y,0,p);
      c.lineTo(p.x,p.y);c.lineWidth=(k?1.25:.75)*size;c.strokeStyle='#b8e3ff';
      c.globalAlpha=min(1,light*(k?.84:.43));c.stroke();
      for(let j=0;j<4;j++){
        const d=1+.17*cos(i*83+j*3+t*.35)+field.offset[i]/280;
        P(d*s.x,d*s.y,.32*sin(i*3+j+t*.3),p);
        c.fillRect(p.x,p.y,size,size);
      }
      if(i%4===0){
        const r=.49+.074*sin(3*s.a-t*.39);
        P(r*s.x,r*s.y,-s.depth,p);
        c.fillRect(p.x-1.6*size,p.y,3.2*size,size);
        if(s.r>230/273)c.fillRect(p.x-size/2,p.y-1.1*size,size,3.2*size);
      }
    }
    // The white opening and copper point are Vera's symbol. Keep this core
    // legible even as the ring passes edge-on.
    c.globalCompositeOperation='source-over';c.globalAlpha=min(1,light);
    const a=-PI/4+.052*sin(t*1.65),r=n.r*(.245+.006*sin(t*1.65));
    const x=n.x+r*cos(a),y=n.y+r*sin(a);
    const shade=c.createRadialGradient(n.x,n.y,0,n.x,n.y,1.56*r);
    shade.addColorStop(0,'#07101f');shade.addColorStop(.71,'#07101fc9');shade.addColorStop(1,'#07101f00');
    c.fillStyle=shade;c.fillRect(n.x-1.6*r,n.y-1.6*r,3.2*r,3.2*r);
    c.beginPath();c.arc(n.x,n.y,r,a+.15,a+tau-.15);
    c.lineWidth=max(1.3,1.72*size);c.strokeStyle='#fff';c.lineCap='round';c.stroke();
    Art.halo(c,x,y,12*size,'#ff7327',.96);
    c.fillStyle='#ffa263';c.beginPath();c.arc(x,y,3.05*size,0,tau);c.fill();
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
  function sculpture(c,id,n,P,t,light){
    const model=models[id]??=Sculptures.build(id);
    const s=max(.46,n.r/73),a=.12*sin(t*.4+n.z*.013),u=cos(a),v=sin(a);
    const p={}, color=Network.byId[id].color;
    c.strokeStyle=color;
    for(const [thread,alpha,width] of model.lines){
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
  }
  function draw(c,view,t,buttons,width,height) {
    const order=Object.entries(view.points).sort((a,b)=>a[1].z-b[1].z);
    for(const [id,n] of order){
      if(n.x< -2.7*n.r||n.y< -2.7*n.r||n.x>width+2.7*n.r||n.y>height+2.7*n.r)continue;
      const cls=buttons[id].classList,dim=cls.contains('dim');
      const light=n.light*(dim?.25:cls.contains('active')?1.4:1.04);
      const color=Network.byId[id].color;
      c.save();
      c.globalAlpha=1;
      c.globalCompositeOperation='source-over';
      const r=n.r*1.18;
      const shadow=c.createRadialGradient(n.x,n.y,0,n.x,n.y,r);
      shadow.addColorStop(0,'#040812fe');shadow.addColorStop(.53,'#040812fb');shadow.addColorStop(.68,'#040812d8');shadow.addColorStop(1,'#04081200');
      c.fillStyle=shadow;c.fillRect(n.x-r,n.y-r,r*2,r*2);
      c.globalCompositeOperation='lighter';
      Art.halo(c,n.x,n.y,n.r*2.7,color,(.135+.021*sin(t*.63+n.z*.01))*light);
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
      if(id==='vera')vera(c,n,P,t,light);
      else sculpture(c,id,n,P,t,light);
      c.restore();
    }
  }
  return {draw,touch};
})();
