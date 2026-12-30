/*
 * An illustration, not a ray tracer. The disc has a fixed axis in the world.
 * Its inclination sets the minor axis. The far side curves around the shadow
 * and a second, fainter image appears at the opposite rim.
 */
const Horizon=(()=>{
  const {sin,cos,PI,abs,sqrt,hypot,min,max,pow}=Math,tau=PI*2;
  const unit=(x,y,z)=>{const a=hypot(x,y,z);return {x:x/a,y:y/a,z:z/a}};
  const cross=(a,b)=>unit(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
  const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
  const axis=unit(.19,.977,-.071);
  // Construct the view basis from the position of the observer relative to Vera.
  function frame(yaw,pitch,center,focal) {
    const right={x:cos(yaw),y:0,z:sin(yaw)};
    const toward={x:-sin(yaw)*cos(pitch),y:sin(pitch),z:cos(yaw)*cos(pitch)};
    const eye=unit(focal*toward.x-center.x,focal*toward.y-center.y,focal*toward.z-center.z);
    const skyUp=cross(right,eye);
    const skyRight=cross(eye,skyUp);
    const aspect=min(1,max(-1,dot(axis,eye)));
    return {angle:Math.atan2(-dot(axis,skyRight),-dot(axis,skyUp)),aspect};
  }
  // rho is in shadow radii. At a face-on view the ring is circular.
  function arc(rho,x,y,aspect,secondary,out={}){
    const open=abs(aspect);
    const u=rho*x, v=rho*y;
    const g=max(0,1-open*open);
    const u2=u*u*.49;
    const lens=g/(1+u2*u2*u2);
    const back=y<0;
    out.x=u;
    if(back||secondary){
      const d=1-1/rho,blend=min(1,open*14);
      const bend=1.029+.14*d+blend*(secondary?-.027-.085*d:.02+.11*d);
      const base=open*v*(secondary?.53:1);
      const h=sqrt(base*base+bend*bend*lens*y*y);
      out.y=secondary?h:-h;
    }else out.y=v*(open+.036*lens*min(1,open*15));
    return out;
  }
  let state=2512;
  const random=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const bands=Array.from({length:94},(_,i)=>{
    const f=i/93, r=1.046+1.52*f**1.28;
    const phase=tau*random(),speed=1.32/r**1.5;
    return {r,phase,speed,gain:pow(1-f,.74)*(.09+.71*random()**2),width:.2+.51*random()};
  });
  const count=152;
  const samples=Array.from({length:count+1},(_,i)=>{
    const a=tau*i/count-PI;
    return {x:cos(a),y:sin(a),c3:cos(3*a),s3:sin(3*a),c7:cos(7*a),s7:sin(7*a)};
  });
  const dust=Array.from({length:2060},()=>{
    const r=1.044+1.55*random()**1.38;
    return {r,a:tau*random(),speed:1.32/r**1.5,
      z:(random()-.5)*random()**3*.41,alpha:(1-(r-1)/1.62)*random()**2,size:.23+random()**2*.91};
  });
  function draw(c,n,frame,time,light,active){
    const r=n.r*.535,k=max(.52,min(2,r/60)),pt={};
    const aspect=abs(frame.aspect),side=frame.aspect<0?1:-1;
    const intensity=min(1,light);
    const stride=r<42?2:1, balance=min(aspect*14,1);
    c.save();
    c.translate(n.x,n.y);
    c.rotate(frame.angle);
    c.scale(1,side);
    c.globalCompositeOperation='lighter';
    // A broad soft falloff behind the photon ring.
    const bloom=c.createRadialGradient(0,0,r*.91,0,0,r*1.95);
    for(const [offset,color] of [[0,'#ffe7bb70'],[.065,'#ffb56645'],[.24,'#ed80352b'],[.55,'#ec90360a'],[1,'#c5814500']])bloom.addColorStop(offset,color);
    c.globalAlpha=intensity;c.fillStyle=bloom;c.fillRect(-2.54*r,-2.54*r,5.08*r,5.08*r);
    const gradient=c.createLinearGradient(-2.58*r,0,2.58*r,0);
    for(const [s,tint] of [[0,'#9b461200'],[.16,'#ff883be5'],[.31,'#ffb374'],[.47,'#fff4d9'],[.68,'#ff8942e5'],[.83,'#ef7337c0'],[1,'#bb5a1b00']])gradient.addColorStop(s,tint);
    c.strokeStyle=gradient;
    c.lineJoin='round';
    const end=count/2;
    function stream(band,from,to,ghost,blur){
      const {r:rho,phase,speed,gain,width}=band;
      const spin=time*speed+phase;
      const c3=.012*cos(spin),s3=.012*sin(spin),c7=.006*cos(2.1*spin),s7=.006*sin(2.1*spin);
      c.beginPath();
      for(let j=from;j<=to;j+=stride){
        const q=samples[j];
        const radius=rho*(1+c3*q.c3-s3*q.s3+c7*q.s7+s7*q.c7);
        arc(radius,q.x,q.y,aspect,ghost,pt);
        c.lineTo(r*pt.x,r*(pt.y+.65*(q.x*c3+q.y*s3)*q.s3));
      }
      // Fade between opposing images at grazing incidence.
      const power=ghost ? (.31-.17*balance)*(1-aspect)**2 : (from===0 ? .31+.28*balance : .56);
      c.lineWidth=max(.38,width*k);
      c.globalAlpha=min(1,light*gain*power);
      c.stroke();
      if(blur){
        c.lineWidth=6*k;
        c.globalAlpha*=.095;
        c.stroke();
      }
    }
    // Draw the far side and its pale counter-image first.
    for(let i=0;i<bands.length;i++){
      const b=bands[i];
      stream(b,0,end,false,i%3===0);
      if(aspect<.92)stream(b,0,end,true,i%3===0&&balance<1);
    }
    // Confine the extra light to the plane. At high inclinations the rotating
    // filaments already reveal the full area so the narrow glow can fall away.
    if(aspect<.48){
      c.save();
      c.scale(1,.058+.53*aspect);
      const lightLine=c.createRadialGradient(0,0,r*.35,0,0,r*2.46);
      lightLine.addColorStop(0,'#e1702600');
      lightLine.addColorStop(.31,'#fb84266e');
      lightLine.addColorStop(.62,'#ff78282a');
      lightLine.addColorStop(1,'#ff582000');
      c.globalAlpha=intensity*(1-aspect/.48);c.fillStyle=lightLine;
      c.fillRect(-4*r,-4*r,8*r,8*r);
      c.restore();
    }
    c.globalCompositeOperation='source-over';
    c.globalAlpha=1;
    c.fillStyle='#010102';
    c.beginPath();c.arc(0,0,r,0,tau);c.fill();
    c.globalCompositeOperation='lighter';
    c.globalAlpha=intensity;
    const rim=c.createRadialGradient(0,0,r*.972,0,0,r*1.14);
    rim.addColorStop(0,'#fb841300');rim.addColorStop(.16,'#ffa764b5');rim.addColorStop(.22,'#ffcd82b3');
    rim.addColorStop(.32,'#ff861a44');rim.addColorStop(1,'#ed721500');
    c.fillStyle=rim;c.fillRect(-1.16*r,-1.16*r,r*2.32,r*2.32);
    // Vera's open ring and copper light are kept on the rim.
    const tip=(-PI*.25+.06*sin(time*1.65)-frame.angle)*side;
    c.beginPath();c.arc(0,0,r,tip+.09,tip+tau-.09);
    c.lineWidth=max(1,k*1.27);c.strokeStyle='#fff6df';c.stroke();
    const fx=r*cos(tip),fy=r*sin(tip);
    Art.star(c,fx,fy,(active?3:1.36)*k,'#ff8b38',intensity);
    c.strokeStyle=gradient;
    for(let i=0;i<bands.length;i++){
      stream(bands[i],end,count,false,i%3===0);
    }
    c.fillStyle='#ffd197';
    for(let i=0;i<dust.length;i+=stride){
      const d=dust[i];
      const angle=d.a+time*d.speed;
      arc(d.r,cos(angle),sin(angle),aspect,false,pt);
      if(pt.y<0 && pt.x*pt.x+(pt.y+d.z)**2<1)continue;
      c.globalAlpha=min(1,d.alpha*light*1.39);
      const size=d.size*k;
      c.fillRect(pt.x*r,(pt.y+d.z)*r,size,size);
    }
    c.restore();
  }
  return {frame,arc,draw};
})();
if(typeof module!=='undefined')module.exports=Horizon;
