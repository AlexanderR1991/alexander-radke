/* Each sculpture is drawn locally from equations. Layers are cached at high
   resolution so motion does not require redrawing every individual sample. */
const Art = (() => {
  const {PI, sin, cos, abs, sqrt, pow, exp} = Math, tau=2*PI;
  function seed(n) {
    return () => (n = (Math.imul(1664525,n)+1013904223)>>>0) / 4294967296;
  }
  function rgba(hex, alpha) {
    return 'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+Math.min(1,alpha)+')';
  }
  function halo(ctx, x,y,r,color,alpha) {
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,rgba(color,alpha));
    grad.addColorStop(.28,rgba(color,alpha*.45));
    grad.addColorStop(.65,rgba(color,alpha*.13));
    grad.addColorStop(1,rgba(color,0));
    ctx.fillStyle=grad;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function star(ctx,x,y,r,color,alpha) {
    halo(ctx,x,y,r*6,color,alpha*.45);
    ctx.fillStyle=rgba(color,alpha);
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    ctx.fillStyle=rgba('#ffffff',alpha);
    ctx.fillRect(x-r*.5,y-r*.5,r,r);
  }
  function landscape(ctx,w,h) {
    const rand=seed(47);
    ctx.clearRect(0,0,w,h);
    halo(ctx,w*.46,h*.445,Math.max(w,h)*.61,'#183265',.22);
    halo(ctx,w*.76,h*.56,w*.36,'#174057',.082);
    for(let i=0;i<w*h/650;i++) {
      let x=rand()*w,y=rand()*h, a=pow(rand(),3)*.65+.08, r=.35+rand()*.83;
      if (i%37===0) star(ctx,x,y,r*.84,'#abc8f1',a+.19);
      else {
        ctx.fillStyle=rgba('#c8dbff',a);
        ctx.fillRect(x,y,r,r);
      }
    }
    for(let i=0;i<w*h/88000;i++) {
      let x=rand()*w,y=rand()*h;
      ctx.fillStyle=rgba('#90aadb',rand()*.2+.18);
      ctx.fillRect(x-3,y,6,.7);ctx.fillRect(x,y-3,.7,6);
    }
  }
  function sculpture(project) {
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    const big=project.id==='vera';
    const scale = innerWidth<700 ? (big ? 2 : 1.55) : (big ? 3.2 : 2.4);
    canvas.width=canvas.height=Math.round(360*scale);
    ctx.scale(scale,scale);ctx.translate(180,180);
    const rand=seed(4201+project.name.charCodeAt(0)), tint=project.color;
    const jitter=()=>rand()+rand()+rand()-1.5;
    const white='#eaf4ff';
    let point=(x,y,r,a,c=tint)=>{
      ctx.globalAlpha=Math.max(0,Math.min(1,a));
      ctx.fillStyle=c;
      ctx.fillRect(x-r/2,y-r/2,r,r);
      ctx.globalAlpha=1;
    };
    function thread(path,n,width,opacity,color=tint,beads=0) {
      ctx.strokeStyle=rgba(color,opacity);ctx.lineWidth=width;ctx.beginPath();
      for (let k=0;k<=n;k++) {
        const [x,y,z=1]=path(k/n);
        if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        if (beads && rand()<beads) point(x,y,.42+rand()*1.14,(.15+rand()*.62)*z,rand()<.16 ? white : color);
      }
      ctx.stroke();
    }
    function orbit(rx,ry,angle,alpha,dashes=[]) {
      ctx.setLineDash(dashes);
      ctx.lineWidth=.58;ctx.strokeStyle=rgba(tint,alpha);
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,angle,0,tau);ctx.stroke();ctx.setLineDash([]);
    }
    halo(ctx,0,0,172,tint,big?.24:.19);
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<610;i++) {
      const t=rand()*tau, r=72+rand()**2*81;
      point(cos(t)*r,sin(t)*r,.3+rand()**3*1.35,rand()*.64*(1-(r-72)/95));
    }
    function vera() {
      canvas.width=canvas.height=innerWidth<700?380:640;
      VeraWave.draw(canvas,0);
    }
    function iris() {
      ctx.rotate(-.27);
      for(let j=0;j<83;j++) {
        const q=j/82;
        thread(t=>{
          const u=t*tau, r=64+24*sin(u*3+tau*q)+5*sin(u*7+q*7);
          return [cos(u)*r, sin(u)*r*.88+11*cos(u*3+q*tau)];
        },260,.43,.105,'#9651ff',.07);
      }
      for(let j=0;j<730;j++) {
        const u=rand()*tau, inner=27+rand()*11, outer=62+rand()*31, tilt=jitter()*.18;
        thread(t=>{
          const a=u+t*tilt+.031*sin(t*8+u*5);
          const r=inner+t*(outer-inner);
          return [r*cos(a),r*sin(a)*.94];
        },40,rand()*.85+.19,rand()*.18+.055,j%4 ? tint:'#8b5dff',.11);
      }
      for(let j=0;j<33;j++){
        const r=30+rand()**2*15;
        orbit(r,r*.94,0,.1+rand()*.15);
      }
      orbit(100,91,-.11,.42,[1,3]);orbit(109,86,-.18,.27);
      star(ctx,88,-43,2.4,'#c59aff',1);
    }
    function november() {
      // The changing height of the same signal across parallel planes.
      ctx.rotate(-.21);
      for(let j=0;j<135;j++){
        const v=2*j/134-1;
        thread(t=>{
          const x=t*2-1;
          const y=55*sin(x*6.8+v*2.7+.3)*exp(-x*x*4.3)+15*sin(11*x+v*3.1)*exp(-x*x*4);
          return [101*x+15*v, y+v*41*sqrt(Math.max(0,1-x*x))+.18*v*x*120,.68+.31*cos(5*v)];
        },230,.53,j%12===0?.34:.145,j%3===0?'#ff3658':'#ff6579',.23);
      }
      for(let j=0;j<25;j++) {
        const k=rand();
        thread(t=>{
          const x=2*t-1;
          return [115*x, (74*sin(7*x+5*k)*exp(-3*x*x)+95*(k-.5))*sqrt(1-x*x)];
        },160,.5,.13,tint,.1);
      }
      star(ctx,-15,-54,2.45,tint,1);
      star(ctx,40,52,1.9,tint,1);
    }
    function venus() {
      ctx.rotate(-.43);
      halo(ctx,-18,-12,110,'#ea5723',.31);
      for(let j=0;j<=126;j++){
        const a=PI*(j/126-.5),y=87*sin(a),r=87*cos(a);
        const bands=.5+.5*sin(a*22+3*cos(a*8));
        thread(t=>{
          const u=t*PI,x=cos(u)*r,z=sin(u)*r;
          const h=y+z*(.09+.099*sin(u*4+a*7)+.035*sin(u*6+a*16)+.022*cos(u*11-a*4));
          return [x,h,.68+.37*cos(u+1)];
        },Math.ceil(60+r*2.2),.48+bands*.43,.12+bands*.24,j%4===0 ? '#ff6328':tint,.21+bands*.23);
      }
      for(let j=0;j<7;j++)orbit(87+j*.66,87+j*.66,0,.25-j*.027);
      orbit(99,99,0,.28,[.8,4]);
      orbit(124,29,.065,.63);
      orbit(128,31,.08,.23);
      star(ctx,118,17,2.8,tint,1);
    }
    function giza() {
      const top=[0,-95],base=[[-98,45],[28,85],[98,23],[-22,-6]];
      const mix=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
      for(let face=3;face>=0;face--) {
        const b=base[face],c=base[(face+1)%4];
        const shade=[1,.52,.085,.09][face];
        const surface=(u,v)=>mix(top,mix(b,c,u),v);
        for(let j=1;j<=75;j++) {
          const v=j/75;
          thread(t=>surface(t,v),Math.ceil(94*v),.55,shade*(j%6?.33:.92));
          if(face<2) for(let k=0;k<120*v;k++) {
            const [x,y]=surface(rand(),v);
            point(x+jitter()*.52,y+jitter()*.68,.55+rand()*1.13,rand()*.82*shade);
          }
          if(j%3===0)thread(t=>surface(v,t),50,.47,.42*shade);
        }
        thread(t=>mix(top,b,t),130,1.1,face===3?.24:.9,tint,.3);
        thread(t=>mix(b,c,t),120,1,face<2?.83:.26);
        star(ctx,...b,1.7,tint,.85);
      }
      halo(ctx,0,-94,33,tint,.52);
      star(ctx,0,-95,3.1,'#ffecac',1);
      for(let i=0;i<440;i++){
        const u=rand()*tau, r=rand()**.5*119;
        point(cos(u)*r, 47+sin(u)*r*.36,rand()*1.6,rand()*.66);
      }
    }
    function singularity() {
      // Front view of the two tapered diamond sections. Brighten the
      // filaments as the nearer tongue passes in front of the taller one.
      const facets=[[.814,0],[.385,.285],[.068,0],[.47,-.235]];
      for(const short of [false,true]){
        function flame(t,r,w){
          const a=(short?0:PI)-.32+t*(short?3.5:4.99);
          const k=2.36*t**.42*(1-t);
          const x=(short?-.388:-.05)*t*t*t+k*(r*cos(a)-w*sin(a));
          const y=.915-t*(short?1.49:1.885)+k*(.36*w-.26*r);
          return [106*x,106*y,.72+.65*k*(r*sin(a)+w*cos(a))];
        }
        for(let i=0;i<4;i++){
          const [r,w]=facets[i], [s,v]=facets[(i+1)%4];
          const face=(t,u)=>flame(t,r+u*(s-r),w+u*(v-w));
          for(let j=0;j<14;j++){
            thread(t=>face(t,j/14),112,j?.54:1,j?.14:.74,short?tint:'#39bde8',.29);
          }
          for(let j=1;j<=16;j++){
            thread(t=>face(j/18+.04*t,t),26,.55,.3,tint,.14);
            thread(t=>face(j/18-.015*t,t),26,.48,.16);
          }
        }
        for(let j=0;j<220;j++){
          const [x,y]=flame(.1+rand()*.8,...facets[0]);
          point(x+16*jitter(),y-rand()*19,.68+rand(),.23+.46*rand());
        }
        const [x,y]=flame(1,0,0);
        star(ctx,x,y,short?2.16:2.79,tint,1);
      }
      star(ctx,0,97,3.1,tint,1);
    }
    function terra() {
      ctx.rotate(.27);
      // A synthetic relief field. Not a map of terrain measurements.
      function relief(a,u) {
        const x=cos(a)*cos(u), z=cos(a)*sin(u), y=sin(a);
        const k=sin(5*x+3*y+cos(7*z))+cos(4*z-7*y+sin(5*x))+sin(11*x+6*z-5*y)*.54+.19*cos(18*y+14*x);
        const h=Math.max(0,k+.5);
        return [(82+5*h)*x, (82+5*h)*y+1.6*k, z*.55+.45,h];
      }
      for(let i=0;i<97;i++) {
        const a=PI*(i/96-.5);
        thread(t=>relief(a,t*PI),200,.5,.21,tint,.24);
        for(let j=0;j<180*cos(a);j++){
          const [x,y,z,h]=relief(a,rand()*PI);
          if(h>.08)point(x,y,rand()*.95+.8,(.25+rand()*.6)*Math.min(1,h)*z);
        }
      }
      for(let i=0;i<30;i++) thread(t=>relief(PI*(t-.5),i*PI/29),130,.47,.24);
      orbit(91,91,0,.38);orbit(99,99,0,.33,[.75,3]);
      orbit(96,83,-.25,.25);
      star(ctx,-69,-59,2.1,tint,.94);
    }
    ({vera,iris,november,venus,giza,terra,singularity})[project.id]();
    return canvas;
  }
  return {seed,rgba,halo,star,landscape,sculpture};
})();
