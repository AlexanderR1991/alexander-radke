/* Local 3D space: unit radius, y down, +z towards the viewer. Geometry is
   allocated once; the 12-second motion moves the same vertices in place. */
const Sculptures = (() => {
  const {PI, sin, cos, sqrt, exp} = Math, tau=2*PI;
  function tilt([x,y,z],pitch,roll=0) {
    const h=y*cos(pitch)+z*sin(pitch);
    return [x*cos(roll)-h*sin(roll),x*sin(roll)+h*cos(roll),z*cos(pitch)-y*sin(pitch)];
  }
  const between=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  const sphere=(u,v,r)=>[r*cos(v)*cos(u),r*sin(v),r*cos(v)*sin(u)];

  function build(id) {
    let seed=27847;
    const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const points=[],lines=[],model={points,lines};
    function bead(p,alpha,size){
      const b=[...p,alpha,size];
      points.push(b);
      return b;
    }
    function thread(steps,path,alpha,width){
      const curve=[];
      for(let j=0;j<=steps;j++)curve.push(path(j/steps));
      lines.push([curve,alpha,width]);
    }

    function giza(){
      // Scale the model in proportion to Cheops. All four moving vertices
      // belong to one level plane, even after camera rotation.
      const side=1.54, height=side*146.60/230.35;
      const apex=tilt([0,.25-height,0],.436);
      const base=Array.from({length:4},(_,i)=>{
        const u=(i+.5)*PI/2+.38;
        return tilt([side*cos(u)/sqrt(2),.25,side*sin(u)/sqrt(2)],.436);
      });
      const section=base.map(p=>bead(p,.98,2.1));
      model.marker=section[3];
      for(let f=0;f<4;f++){
        const a=base[f],b=base[(f+1)%4],light=[.92,.31,.32,.76][f];
        const face=(u,v)=>between(apex,between(a,b,u),v);
        for(let j=1;j<=23;j++){
          const v=j/24;
          thread(1,t=>face(t,v),light*(j%4?.73:.97),j%4?.76:1.04);
          const n=1+Math.floor(v*18);
          for(let k=0;k<n;k++){
            const u=(k+.32+.34*(j%2))/n;
            // Stagger the joints between courses. Three dots per
            // joint avoid hundreds of separate short canvas strokes.
            for(let s=0;s<3;s++)bead(face(u,v+s/72),light*(.39+.58*random()),1.16);
          }
        }
        lines.push([[a,b],.87,1.06],[[apex,a],f===2?.41:1,1.26],
          [[section[f],section[(f+1)%4]],1,1.63]);
        for(let j=1;j<24;j++)bead(between(apex,a,j/24),.83,1.4);
        bead(a,.96,2.1);
      }
      bead(apex,1,3.8);
      return t=>{
        model.cut=.11+.41*(1-cos(t+.45));
        for(let i=0;i<4;i++)for(let k=0;k<3;k++){
          section[i][k]=apex[k]+model.cut*(base[i][k]-apex[k]);
        }
      };
    }

    function venus(){
      // Divide the cloud bands into arcs so distant filaments can dim
      // independently of the threads on the near hemisphere.
      for(let i=0;i<34;i++){
        const v=PI*((i+.5)/34-.5),band=.5+.5*cos(24*v+2*sin(7*v));
        const clouds=u=>{
          const phi=v+cos(v)*(.108*sin(3*u+2.4*v)+.048*sin(7*u-4*v)+.017*cos(11*u+9*v));
          return tilt(sphere(u,phi,.9),.192,-.45);
        };
        for(let j=0;j<4;j++)thread(19,t=>clouds((t+j)*PI/2),
          .34+.38*band,.65+.34*band);
        const count=Math.ceil(44*cos(v));
        for(let k=0;k<count;k++)bead(clouds(tau*(k+.5)/count),.31+.51*random(),.98);
      }
      const orbit=u=>tilt([1.213*cos(u),0,1.213*sin(u)],.229,-.352);
      for(let i=0;i<8;i++)thread(16,t=>orbit((i+t)*tau/8),.9,1.08);
      for(let i=0;i<128;i++)bead(orbit(tau*i/128),.81,1);
      const moon=bead(orbit(0),1,3.45);
      return t=>{
        const p=orbit(t+.27);
        for(let i=0;i<3;i++)moon[i]=p[i];
      };
    }

    function iris(){
      // Nine families of spiral fibres share a nonagonal, variable pupil.
      const pitch=.256,cp=cos(pitch),sp=sin(pitch),fibres=[];
      for(let blade=0;blade<9;blade++){
        const rim=[];
        for(let j=0;j<14;j++){
          const q=j/14,open=1/cos((q-.5)*tau/9),path=[];
          for(let k=0;k<=17;k++){
            const f=k/17,sweep=1-(1-f)**1.65;
            const a=(blade+q)*tau/9-.23+.864*sweep+.045*q*sin(PI*f);
            const z=.167*sin(PI*f)*(.6+.4*q)-.05;
            const p=j%3===0&&k%3===0?bead([0,0,0],.51,1.035):[0,0,0];
            fibres.push({p,a,z,sweep,r0:.866*f,dr:open*(1-f)});
            if(!k)rim.push(p);
            path.push(p);
          }
          lines.push([path,j?.166+.34*(1-q)**2:.98,j?.74:1.19]);
        }
        lines.push([rim,.94,1.04]);
      }
      const lens=(a,r)=>tilt([r*cos(a),r*sin(a),0],pitch);
      for(const r of [.864,.906,.978])thread(96,t=>lens(t*tau,r),r===.906?.79:.46,r===.906?1.06:.8);
      for(let i=0;i<144;i++){
        const a=i*tau/144;
        lines.push([[lens(a,.936),lens(a,i%12?.961:1.018)],i%12?.4:.84,.8]);
      }
      return t=>{
        const pupil=.273+.075*cos(t),twist=sin(t);
        for(const {p,a,z,sweep,r0,dr} of fibres){
          const angle=a+twist*(.26+.106*sweep);
          const r=r0+dr*pupil,h=r*sin(angle);
          p[0]=r*cos(angle);
          p[1]=h*cp+z*sp;
          p[2]=z*cp-h*sp;
        }
      };
    }

    function november(){
      // A Gaussian wave packet. Precompute the spatial components of
      // both harmonics so a frame only needs four time coefficients.
      const sheet=[],samples=[];
      const pitch=.394,roll=-.218,dy=tilt([0,1,0],pitch,roll);
      for(let i=0;i<=36;i++){
        const v=(i-18)/18,row=[];
        for(let j=0;j<=62;j++){
          const x=sin(PI*(j/62-.5)),k=cos(PI*(j/62-.5)),z=.705*v*k;
          const base=tilt([1.063*x+.24*z,.16*v*x*k,z],pitch,roll);
          const p=i%2===0&&j%2===0&&j>2&&j<60?bead(base,.54,1.12):base.slice();
          const env=exp(-3.17*x*x),a=6.11*x+2.35*v+.22,b=10.3*x+3.1*v;
          samples.push({p,base,s1:env*.667*sin(a),c1:env*.667*cos(a),
            s2:env*.078*sin(b),c2:env*.078*cos(b)});
          row.push(p);
        }
        sheet.push(row);
        lines.push([row,i%6?.42:i%36?.69:.96,i%6?.71:1.04]);
      }
      for(let i=4;i<62;i+=4)lines.push([sheet.map(row=>row[i]),.27,.64]);
      return t=>{
        const u=cos(t),v=sin(t),w=cos(2*t),h=sin(2*t);
        for(const {p,base,s1,c1,s2,c2} of samples){
          const z=s1*u-c1*v+s2*w-c2*h;
          for(let k=0;k<3;k++)p[k]=base[k]+dy[k]*z;
        }
      };
    }

    function singularity(){
      // SINGULARITY: three coaxial laminates. Corners are chamfered and
      // concentric apertures reveal the central travelling pulse.
      const pitch=.62,axis=h=>tilt([0,h,0],pitch);
      const c=.722*cos(.685),s=.722*sin(.685),layers=[];
      const corners=[[-.92,-1],[.92,-1],[1,-.92],[1,.92],[.92,1],[-.92,1],[-1,.92],[-1,-.92]];
      for(let l=-1;l<=1;l++){
        const layer=[];
        function vertex(u,v,h=0,alpha,size){
          const base=tilt([u*c-v*s,h,u*s+v*c],pitch);
          const p=alpha?bead(base,alpha,size):base.slice();
          layer.push({p,y:base[1],z:base[2]});
          return p;
        }
        for(const h of [-.018,.018]){
          const outline=corners.map(([u,v])=>vertex(u,v,h));
          lines.push([[...outline,outline[0]],h<0?.91:.58,h<0?1.02:.82]);
        }
        for(const [u,v] of corners){
          lines.push([[vertex(u,v,-.018),vertex(u,v,.018)],.87,.98]);
          vertex(u,v,0,.98,1.65);
        }
        for(let u=-9;u<=9;u++)for(let v=-9;v<=9;v++){
          if(u*u+v*v>43)vertex(.092*u,.092*v,0,.46+.32*random(),1.15);
        }
        for(const r of [.37,.44])thread(64,t=>vertex(r*cos(t*tau),r*sin(t*tau)),r===.37?.92:.52,.96);
        for(let j=0;j<48;j++){
          const u=cos(j*tau/48),v=sin(j*tau/48);
          const r=j%3?.588:.664;
          lines.push([[vertex(.48*u,.48*v),vertex(r*u,r*v)],j%3?.38:.66,.85]);
        }
        vertex(0,0,0,.98,2.35);
        layers.push(layer);
      }
      lines.push([[axis(-.914),axis(.914)],.94,1.25]);
      const pulse=bead(axis(0),1,3.18);
      return t=>{
        const delta=axis(.53+.041*cos(t));
        for(const i of [0,2])for(const {p,y,z} of layers[i]){
          p[1]=y+(i-1)*delta[1];p[2]=z+(i-1)*delta[2];
        }
        const q=axis(.8*sin(2*t+.45));
        pulse[1]=q[1];pulse[2]=q[2];
      };
    }

    function terra(){
      // Synthetic relief, unrelated to the measured SRTM data in the experiment.
      const field=([x,y,z])=>sin(5*x+3*y+cos(7*z))+cos(4*z-7*y+sin(5*x))
        +.54*sin(11*x+6*z-5*y)+.19*cos(18*y+14*x);
      const terrain=(u,v)=>{
        const p=sphere(u,v,1),h=field(p);
        const r=.866+.064*h;
        return {p:tilt(p.map(x=>x*r),.08,.29),h};
      };
      for(let j=0;j<28;j++){
        const v=PI*((j+.5)/28-.5);
        thread(54,t=>terrain(t*tau,v+.07*cos(v)*sin(3*t*tau+5*v)).p,.41,.81);
      }
      for(let j=0;j<19;j++)thread(28,t=>terrain(j*tau/19,PI*(t-.5)).p,.29,.62);
      // Join directed triangle crossings at h=0 into continuous traces.
      // Shared mesh edge IDs allow exact joins without comparing floats.
      const links=new Map();
      function coast(a,b,c){
        let start,end,point;
        for(const [p,q] of [[a,b],[b,c],[c,a]]){
          if(p.h<0&&q.h>=0){
            start=p.id+':'+q.id;
            point=between(p.p,q.p,p.h/(p.h-q.h));
          }else if(p.h>=0&&q.h<0)end=q.id+':'+p.id;
        }
        if(start)links.set(start,{point,end});
      }
      const grid=Array.from({length:21},(_,j)=>Array.from({length:40},(_,i)=>{
        if(j===0||j===20)i=0;
        return {...terrain(tau*i/40,PI*(j/20-.5)),id:j*40+i};
      }));
      for(let j=0;j<20;j++)for(let i=0;i<40;i++){
        const k=(i+1)%40;
        const a=grid[j][i],b=grid[j][k],c=grid[j+1][i],d=grid[j+1][k];
        if(j!==0)coast(a,b,c);
        if(j!==19)coast(b,d,c);
      }
      for(const start of links.keys()){
        const path=[];
        let key=start;
        do{
          const {point,end}=links.get(key);
          path.push(point);
          links.delete(key);
          key=end;
        }while(key!==start);
        path.push(path[0]);
        lines.push([path,.77,.95]);
      }
      const samples=[];
      for(let j=0;j<1820;j++){
        const u=j*PI*(3-sqrt(5)),v=Math.asin((j+.5)/910-1);
        const {p,h}=terrain(u,v);
        const alpha=h>0?.41+.23*random():.21;
        const b=bead(p,alpha,h>0?1.01+random()*.42:.9);
        samples.push({h,b,alpha});
      }
      return t=>{
        const level=1.6*sin(t);
        for(const {h,b,alpha} of samples){
          const d=(h-level)*2.8;
          b[3]=alpha+.35/(1+d*d);
        }
      };
    }

    const models={giza,venus,iris,november,terra,singularity};
    if(!Object.hasOwn(models,id))throw RangeError('Unbekannte Skulptur');
    const animate=models[id]();
    if(animate){
      // Keep geometry snapshots plain and serializable for regression tests.
      Object.defineProperty(model,'update',{value:t=>animate((t%12)*tau/12)});
      model.update(0);
    }
    return model;
  }
  return {build};
})();
if(typeof module!=='undefined')module.exports=Sculptures;
