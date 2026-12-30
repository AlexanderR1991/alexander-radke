/* The on-screen measuring point, sinusoid and numbers share Vera's phase.
   Callouts use the same camera and cubic paths as the hit test. */
const Instrument=(()=>{
  const {min,max,abs,round,cos,PI,hypot}=Math;
  const tau=2*PI;
  function gauge(root){
    const phi=root.querySelector('.phase'),radius=root.querySelector('.radius');
    const marker=root.querySelector('.needle'),path=root.querySelector('.cosine');
    const point=f=>[4+f*148,17-10*cos(f*tau)];
    path.setAttribute('d','M'+Array.from({length:97},(_,i)=>point(i/96)).join(' L'));
    let last;
    return probe=>{
      const deg=round(probe.degrees)%360;
      const key=deg*1000+round(probe.radius);
      if(key===last)return;
      last=key;
      phi.textContent='φ = '+deg+'°';
      radius.textContent='r = '+round(probe.radius);
      const [x,y]=point(deg/360);
      marker.setAttribute('transform','translate('+x+' '+y+')');
    };
  }

  // Minimize displacement from the highlighted link. A free spot must
  // allow a little drift of the entire scene and leave the curve clickable.
  function placement(view,w,h,near,rx,ry,samples){
    const points=Object.entries(view.points);
    const labels=Object.values(view.labels).filter(l=>!l.hidden);
    const paths=Object.values(samples).flat();
    let best=Infinity,spot;
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      const x=near.x+i*18,y=near.y+j*15;
      if(x<rx+12||x>w-rx-12||y<ry+10||y>h-ry-6)continue;
      let cost=i*i+j*j;
      if(cost>=best)continue;
      if(labels.some(l=>abs(x-l.x)<rx+l.rx+16&&abs(y-l.y)<ry+l.ry+13))continue;
      if(points.some(([id,p])=>hypot(max(0,abs(x-p.x)-rx),max(0,abs(y-p.y)-ry))<
        (id==='vera'?1.31:1.04)*p.r+11))continue;
      for(const q of paths){
        if(abs(x-q.x)<rx+13 && abs(y-q.y)<ry+16)cost+=18;
        if(cost>=best)break;
      }
      if(cost<best){best=cost;spot={x,y,rx,ry}}
    }
    return spot;
  }

  function markers(c,view,w,h,{probe,section},readout,signal,detail){
    const labels=Object.values(view.labels);
    const clear=(x,y,half)=>{
      if(x-half<6||x+half>w-6||y<12||y>h-12)return false;
      if(readout&&abs(x-readout.x)<half+readout.rx+10&&abs(y-readout.y)<readout.ry+10)return false;
      return labels.every(l=>l.hidden||abs(x-l.x)>half+l.rx+6||abs(y-l.y)>l.ry+10);
    };
    c.save();c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.font=min(16,max(12,w*.0086))+'px ui-monospace, monospace';
    c.textAlign='left';c.textBaseline='middle';
    function measure(node,p,text,color){
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
      const vera=node===view.points.vera;
      if(vera&&hypot(p.x-node.x,p.y-node.y)<node.r*.58)return;
      const r=node.r;
      const x=node.x+r*(vera?1.32:1.47)+10;
      const half=c.measureText(text).width/2;
      if(detail&&(!vera||p.x>node.x+r*.05)&&clear(x+half,p.y,half)){
        c.strokeStyle=color+'a6';c.lineWidth=.85;
        c.setLineDash([1.5,3]);
        c.beginPath();c.moveTo(p.x,p.y);c.lineTo(x-6,p.y);c.stroke();
        c.setLineDash([]);
        c.strokeStyle='#050608';c.lineWidth=3.5;c.strokeText(text,x,p.y);
        c.fillStyle=color;c.fillText(text,x,p.y);
      }
      const k=min(1.3,max(.7,r/145));
      c.strokeStyle='#ff982e';c.lineWidth=1.15;
      c.beginPath();c.arc(p.x,p.y,5.9*k,0,tau);c.stroke();
      Art.star(c,p.x,p.y,3.35*k,'#ff912b',1);
    }
    measure(view.points.vera,probe,'r = '+round(signal.radius),'#ffcc91');
    if(detail)measure(view.points.giza,section,'h = '+section?.h+' m','#edd6af');
    c.restore();
  }
  return {gauge,placement,markers};
})();
if(typeof module!=='undefined')module.exports=Instrument;
