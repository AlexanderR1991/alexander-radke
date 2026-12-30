/* Local 3D model space. Unit radius, positive y down, positive z towards
   the viewer. Each point or thread carries its own luminance and width. */
const Sculptures = (() => {
  const {PI, sin, cos, sqrt, exp, abs, max, min} = Math;
  const tau = 2 * PI;
  function tilt([x,y,z], pitch, roll) {
    const h = y*cos(pitch)+z*sin(pitch);
    return [x*cos(roll)-h*sin(roll),x*sin(roll)+h*cos(roll),z*cos(pitch)-y*sin(pitch)];
  }
  const between = (a,b,t) => a.map((v,k)=>v+(b[k]-v)*t);
  const sphere = (u,v,r) => [r*cos(v)*cos(u),r*sin(v),r*cos(v)*sin(u)];

  function build(id) {
    let seed=27847;
    const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const noise=()=>random()+random()+random()-1.5;
    const points=[],lines=[];
    const bead=(p,a=.28+random()*.42,size=.68+random()*.93)=>points.push([...p,a,size]);
    function thread(steps,path,alpha=.27,width=.62){
      const curve=[];
      for(let j=0;j<=steps;j++)curve.push(path(j/steps));
      lines.push([curve,alpha,width]);
    }
    function spark(p,size){
      bead(p,1,size);
      bead(p,.85,size*.65);
      for(let j=0;j<12;j++)bead(p.map(v=>v+.03*noise()),.23+random()*.41,.9);
    }

    function giza(){
      // Four ruled faces share the same apex and square base.
      const lean=p=>tilt(p,.355,0);
      const apex=lean([0,-.994,0]);
      const base=Array.from({length:4},(_,i)=>{
        const u=i*PI/2-.275;
        return lean([.945*cos(u),.411,.945*sin(u)]);
      });
      for(let f=0;f<4;f++){
        const a=base[f], b=base[(f+1)%4], light=[.65,1,.39,.45][f];
        const face=(u,v)=>between(apex,between(a,b,u),v);
        for(let j=1;j<=49;j++){
          thread(1,t=>face(t,j/49),light*(j%7?.34:.69),j%7?.58:.84);
        }
        for(let j=1;j<24;j++)thread(1,t=>face(j/24,t),light*.23,.49);
        thread(1,t=>between(a,b,t),.86,1.08);
        thread(1,t=>between(apex,a,t),.92,1.13);
        for(let k=0;k<791;k++){
          const v=sqrt(random());
          bead(face(random(),v),light*(.28+random()*.65),.74+random()*.91);
        }
        for(let j=0;j<35;j++)bead(between(apex,a,j/35),.76,.94);
        spark(a,1.85);
      }
      spark(apex,3.8);
      for(let k=0;k<117;k++){
        const u=k*2.39996323,r=.933*sqrt(random());
        bead(lean([r*cos(u),.45+.03*noise(),r*sin(u)]),.37,1.09);
      }
    }

    function venus(){
      // Longitudinal shear bends each cloud band along the spherical surface.
      function clouds(u,v){
        const phi=v+cos(v)*(.097*sin(4*u+4*v)+.043*sin(8*u-6*v)+.017*cos(11*u+16*v));
        return tilt(sphere(u,phi,.887),.172,-.42);
      }
      for(let i=0;i<42;i++){
        const v=PI*((i+.5)/42-.5), band=.5+.5*cos(24*v+2*sin(7*v));
        thread(64,t=>clouds(t*tau,v),.15+.36*band,.55+.34*band);
      }
      for(let j=0;j<3220;j++){
        const u=tau*random(), v=PI*((Math.floor(random()*42)+.5+.37*noise())/42-.5);
        const band=.5+.5*cos(24*v+2*sin(7*v));
        bead(clouds(u,v),.18+.45*band,.72+random()*.88);
      }
      const orbit=(u,r)=>tilt([r*cos(u),0,r*sin(u)],.235,-.306);
      thread(96,t=>orbit(t*tau,1.187),.69,.99);
      thread(64,t=>orbit(t*tau,1.215),.23,.57);
      for(let j=0;j<198;j++)bead(orbit(tau*j/198,1.15),.75,.87);
      spark(orbit(.32,1.187),2.9);
      spark(orbit(PI+.44,1.187),1.85);
    }

    function iris(){
      // A plaited torus. Varying both angles preserves depth at the rim.
      function fibre(u,v){
        const a=u+.093*sin(v+5*u)+.056*sin(3*v-7*u);
        const r=.596+(.277+.035*cos(7*u+v))*cos(v)+.028*sin(3*u-v);
        const h=.313*sin(v)+.062*cos(3*u+.2);
        return tilt([r*cos(a),r*sin(a),h],.31,-.27);
      }
      for(let j=0;j<158;j++){
        const a=tau*j/158, face=j%4===0?-1:1;
        const arc=t=>fibre(a+.07*t,face*t*PI);
        thread(10,arc,j%8===0?.41:.23,.65);
        for(let k=0;k<19;k++){
          const t=random();
          bead(arc(t),.27+.38*t,.72+.81*random());
        }
      }
      for(let i=0;i<12;i++){
        const v=i*tau/12;
        thread(84,t=>fibre(tau*t,v+.42*sin(tau*4*t+v)),.27,.68);
      }
      const ring=(u,r)=>tilt([r*cos(u),r*sin(u),0],.31,-.27);
      thread(90,t=>ring(t*tau,.965),.46,.67);
      thread(90,t=>ring(t*tau,.306),.66,.83);
      for(let i=0;i<318;i++)bead(ring(i*tau/318,1.015),.55,.91);
      spark(ring(-.22,.965),2.5);
    }

    function november(){
      // Successive slices of one decaying signal form a folded sheet.
      function signal(x,v){
        const taper=sqrt(max(0,1-x*x)), z=.61*v*taper;
        const pulse=exp(-4.3*x*x)*(.584*sin(6.8*x+v*2.66+.3)+.162*sin(11*x+v*3.1));
        return tilt([.995*x+.132*z,pulse+.15*v*x*taper,z],.41,-.212);
      }
      for(let j=0;j<43;j++){
        const v=j/21-1;
        const slice=t=>signal(t*2-1,v);
        thread(60,slice,j%7===0?.69:.29,j%7===0?.98:.64);
        for(let i=0;i<76;i++)bead(slice(random()),.24+random()*.48);
      }
      for(let i=0;i<10;i++)thread(30,t=>signal(i*.19-.855,2*t-1),.18,.54);
      for(const x of [-.21,.17])spark(signal(x,0),2.36);
      for(const x of [-1,1])bead(signal(x,0),.96,2);
    }

    function terra(){
      // Synthetic relief, unrelated to the measured SRTM data in the experiment.
      const field=([x,y,z])=>sin(5*x+3*y+cos(7*z))+cos(4*z-7*y+sin(5*x))
        +.54*sin(11*x+6*z-5*y)+.19*cos(18*y+14*x);
      const terrain=(u,v)=>{
        const p=sphere(u,v,1),h=field(p);
        const r=.818+.062*max(0,h+.25);
        return {p:tilt(p.map(x=>x*r),.08,.29),h};
      };
      for(let j=0;j<22;j++)thread(50,t=>terrain(t*tau,PI*((j+.5)/22-.5)).p,.22,.59);
      for(let j=0;j<22;j++)thread(28,t=>terrain(j*tau/22,PI*(t-.5)).p,.24,.56);
      // Triangulate each latitude cell and trace the coastline at h = 0.
      function coast(a,b,c){
        const crossings=[];
        for(const [p,q] of [[a,b],[b,c],[c,a]]){
          if((p.h<0)!==(q.h<0))crossings.push(between(p.p,q.p,p.h/(p.h-q.h)));
        }
        if(crossings.length)lines.push([crossings,.72,.95]);
      }
      const grid=Array.from({length:21},(_,j)=>Array.from({length:40},(_,i)=>
        terrain(tau*i/40,PI*(j/20-.5))));
      for(let j=0;j<20;j++)for(let i=0;i<40;i++){
        const k=(i+1)%40;
        const a=grid[j][i],b=grid[j][k],c=grid[j+1][i],d=grid[j+1][k];
        coast(a,b,c); coast(b,d,c);
      }
      for(let j=0;j<3400;j++){
        const u=j*PI*(3-sqrt(5)), v=Math.asin((j+.5)/1700-1);
        const {p,h}=terrain(u,v);
        const high=h>0;
        bead(p, high?min(.85,.38+.25*h):.17, high?1.06+random()*.88:.72);
      }
    }

    const models={giza,venus,iris,november,terra};
    if(!Object.hasOwn(models,id))throw RangeError('Unbekannte Skulptur');
    models[id]();
    return {points,lines};
  }
  return {build};
})();
if(typeof module!=='undefined')module.exports=Sculptures;
