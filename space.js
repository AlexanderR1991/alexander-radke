/* Right is +x, down is +y, the observer sits at +z. Construct a spatial
   scene once per viewport. Only the camera moves during an orbit. */
const Space = (() => {
  const {sin,cos,min,max,hypot,abs,PI} = Math;
  const depth = {singularity:-.01,vera:.064, iris:.21, november:-.124, venus:.139, giza:-.142, terra:.015};
  function pose(yaw,pitch){
    return {yaw:Math.atan2(sin(yaw),cos(yaw)),pitch:max(-1.47,min(1.47,pitch))};
  }
  function world(model,w,h) {
    const extent=max(model.width,model.height);
    const focal=extent*1.14, points={};
    // Unproject the designed opening view, preserving its framing on phones.
    for(const [id,p] of Object.entries(model.points)){
      const z=extent*depth[id], s=1-z/focal;
      points[id]={x:(p.x-w/2)*s,y:(p.y-h/2)*s,z,r:p.r*s};
    }
    return {points,w,h,tall:model.tall,focal,extent};
  }
  function camera(world,yaw,pitch,zoom=1,dx=0,dy=0) {
    const {w,h,tall,points:nodes,focal,extent}=world;
    const c=cos(yaw),s=sin(yaw),u=cos(pitch),v=sin(pitch);
    function rotate({x,y,z}){
      const f=c*z-s*x;
      return {x:c*x+s*z,y:u*y-v*f,z:v*y+u*f};
    }
    const centers={},points={};
    let fit=1;
    for(const [id,p] of Object.entries(nodes)){
      const q=centers[id]=rotate(p);
      const k=focal/(focal-q.z);
      fit=min(fit,(w*.495)/(k*(abs(q.x)+1.23*p.r)),(h*.495)/(k*(abs(q.y)+1.23*p.r)));
    }
    const cx=w/2+dx,cy=h/2+dy,unit=focal*zoom*fit;
    function project(q,r=0){
      const w=focal-q.z, k=unit/w;
      return {x:cx+q.x*k,y:cy+q.y*k,z:q.z,w,k,r:r*k,light:min(1.1,max(.59,.98+q.z/extent*.95))};
    }
    for(const id in nodes)points[id]=project(centers[id],nodes[id].r);
    // Control points are fixed in the world. The depth bend separates
    // filaments even when an orbit turns an edge nearly end-on.
    function link(edge,fan=0,twist=0) {
      const a=nodes[edge.a], b=nodes[edge.b];
      const [f,g]=tall?edge.tall:edge.wide;
      const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,length=hypot(x,y,z);
      const sign=(f+g>=0?1:-1);
      const control=(t,k,bend)=>project(rotate({x:a.x+x*t-y*k,y:a.y+y*t+x*k,
        z:a.z+z*t+length*(sign*.118+bend)}));
      return [points[edge.a],control(.34,f+fan+twist,fan-twist*.57),
        control(.66,g+fan-twist,-fan+twist*.57),points[edge.b]];
    }
    function localProjector(id){
      const o=centers[id],r=nodes[id].r;
      return (x,y,z,out={})=>{
        const f=c*z-s*x;
        out.z=v*y+u*f;
        const k=unit/(focal-o.z-r*out.z);
        out.x=cx+k*(o.x+r*(c*x+s*z));
        out.y=cy+k*(o.y+r*(u*y-v*f));
        return out;
      };
    }
    return {points,tall,fit,link,localProjector};
  }

  // Keep the text upright and avoid collisions. Prefer below the body,
  // then its other sides. At a conjunction, the nearer object has priority.
  function labels(view,w,h,compact,reserve=false) {
    const result={},all=Object.entries(view.points).sort((a,b)=>b[1].z-a[1].z);
    const scale=compact?.85:min(1.3,max(1,w/1320));
    const sizes={singularity:80,vera:48,iris:64,november:56,giza:46,venus:67,terra:57};
    for(const [id,p] of all){
      const rx=scale*sizes[id],ry=compact?12:scale*22, gap=min(13,4+p.r*.075)+(id==='vera'?p.r*(view.tall?.219:.29):0);
      let best=Infinity,choice;
      for(const [i,t] of [0,PI,PI/2,-PI/2,PI/4,-PI/4,3*PI/4,-3*PI/4].entries()){
        const offset=id==='venus'&&!view.tall&&i===0?-min(20,.235*p.r):0;
        const x=max(rx+2,min(w-rx-2,p.x+offset+(p.r+gap+rx)*sin(t)));
        const y=max(ry+3,min(h-ry-3,p.y+(p.r+gap+ry)*cos(t)));
        let cost=i*3;
        // Keep the fixed calculation readable when the camera is turning.
        if(reserve&&abs(x-w/2)<rx+195&&y+ry>h-68)cost+=450;
        for(const [,q] of all){
          const d=hypot(max(0,abs(x-q.x)-rx),max(0,abs(y-q.y)-ry));
          cost+=max(0,q.r-d)*2;
        }
        for(const q of Object.values(result)){
          if(!q.hidden&&abs(q.x-x)<q.rx+rx+2&&abs(q.y-y)<q.ry+ry+2)cost+=600;
        }
        if(cost<best){best=cost;choice={x,y,rx,ry,side:i}}
        if(!cost)break;
      }
      choice.hidden=best>=600 || p.x<0||p.x>w||p.y<0||p.y>h;
      result[id]=choice;
    }
    return result;
  }
  return {world,pose,camera,labels};
})();
if(typeof module!=='undefined')module.exports=Space;
