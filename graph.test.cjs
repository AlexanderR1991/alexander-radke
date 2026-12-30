const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { account, projects, byId, connections, neighbors, layout, curve, onCurve } = require('./graph.js');

test('All seven project repositories are distinct and have an entry point',()=>{
  assert.equal(Object.keys(byId).length,projects.length);
  assert.deepEqual(projects.map(p=>p.name).sort(),['GIZA','IRIS','November','SINGULARITY','TERRA','VENUS','Vera']);
  for (const p of projects) {
    assert.equal(p.repo,account+'/'+p.repoName);
    for(const url of [p.site,p.url].filter(Boolean)){
      assert.equal(new URL(url).protocol,'https:');
      assert.ok(url.startsWith(p.repo+'/') || url.startsWith('https://alexanderr1991.github.io/'+p.repoName+'/'));
    }
    assert.ok(p.intro && p.category && neighbors(p.id).length>0);
  }
});

test('All references are sourced, unique and reachable from Vera',()=>{
  const keys=new Set(), reached=new Set(['vera']);
  for(const e of connections){
    assert.notEqual(e.a,e.b);
    assert.ok(byId[e.a] && byId[e.b]);
    assert.ok(e.title && e.description);
    assert.ok([byId[e.a],byId[e.b]].some(p=>e.source.startsWith(p.repo+'/blob/main/')));
    keys.add([e.a,e.b].sort().join(','));
  }
  assert.equal(keys.size,connections.length);
  for(const id of reached){
    for(const e of neighbors(id))reached.add(e.a).add(e.b);
  }
  assert.equal(reached.size,projects.length);
});

test('All artwork and interactive curves start inside phone and desktop stages',()=>{
  for(const [w,h] of [[320,385],[375,494],[390,659],[430,756],[520,550],[768,860],[900,740],[1365,761],[1920,890],[2800,970],[844,285]]){
    const v=layout(w,h), nodes=Object.values(v.points);
    for(const a of nodes){
      assert.ok(a.x>=a.r && a.y>=a.r && a.x+a.r<w && a.y+a.r<h);
      for(const b of nodes)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r);
    }
    for(const e of connections){
      const path=curve(e,v);
      assert.equal(path[0],v.points[e.a]);
      assert.equal(path[3],v.points[e.b]);
      for(let t=0;t<=100;t++){
        const {x,y}=onCurve(path,t/100);
        assert.ok(x>0 && x<w && y>0 && y<h,e.id+' out of bounds at '+w+'×'+h);
      }
      const m=onCurve(path,.5);
      for (const n of nodes)assert.ok(Math.hypot(n.x-m.x,n.y-m.y)>n.r);
    }
  }
});

test('Buildless, local assets and DOM bindings are present',()=>{
  const html=fs.readFileSync(__dirname+'/index.html','utf8');
  const app=fs.readFileSync(__dirname+'/app.js','utf8');
  for(const [,id] of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(html.includes('id="'+id+'"'),id);
  for(const [,file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
    if(!file.startsWith('https://'))assert.ok(fs.existsSync(__dirname+'/'+file.split('?')[0]),file);
  }
  for(const name of ['dm-400.woff','dm-700.woff','OFL.txt'])assert.ok(fs.existsSync(__dirname+'/fonts/'+name));
});

const math=require('./math.js');
const figures=require('./figures.js');
const wave=require('./wave.js');
test('Every quantitative connection has a computation, a pinned source and valid geometry for every step',()=>{
  const measured=connections.filter(e=>e.relation!=='family');
  assert.deepEqual(Object.keys(math.data).sort(),measured.map(e=>e.id).sort());
  let steps=0;
  for(const {id} of measured){
    const model=math.data[id];
    assert.ok(model.sources.length);
    for(const [,url] of model.sources)assert.match(url,/\/blob\/[0-9a-f]{40}\//);
    for(let i=0;i<=model.max;i++){
      const r=math.evaluate(id,i);
      assert.ok(Number.isFinite(r.value));
      assert.equal(r.code.length,3);
      assert.ok(r.input&&r.expression&&r.result&&r.note);
      const chart=figures.draw(id,i,r);
      assert.doesNotMatch(chart+r.note+r.formula,/NaN|undefined|Infinity/);
      assert.match(chart,/<svg .*<path .*<\/svg>$/);
      steps++;
    }
    assert.throws(()=>math.evaluate(id,model.max+1),RangeError);
  }
  assert.equal(steps,56);
});
test('Roof measurements, distances, ratios, raster and trial counts reproduce the documented examples',()=>{
  const ex=math.evaluate;
  const roof=ex('vera-giza');
  assert.equal(roof.value,7.62);
  for(const side of [roof.north,roof.south])assert.equal(side.reduce((x,y)=>x+y),4123);
  assert.equal(ex('vera-giza',0).value.toFixed(2),'-116.84');
  assert.equal(ex('vera-november').counts.reduce((x,y)=>x+y),32);
  assert.deepEqual(ex('vera-november').counts,[1,5,10,10,5,1]);
  assert.deepEqual([0,1,2].map(i=>ex('vera-venus',i).value),[100,90,80]);
  assert.ok(Math.abs(ex('iris-giza').distance-537.586)<.01);
  assert.equal(ex('venus-giza',0).value.toFixed(3),'2.114');
  assert.equal(ex('venus-giza',1).value.toFixed(3),'2.109');
  assert.deepEqual([0,1,2,3].map(i=>ex('venus-terra',i).value),[3500,560,140,35]);
  assert.deepEqual([0,1,2,3,4].map(i=>ex('giza-terra',i).value),[0,9,36,60,73]);
});
test('The solar model uses the UTC day, rising to a higher angle in summer',()=>{
  const winter=Date.UTC(2026,11,21),summer=Date.UTC(2026,5,21);
  const sol=(hour,day)=>math.evaluate('vera-iris',hour,day);
  assert.ok(sol(10,winter).value>35 && sol(10,winter).value<38);
  assert.ok(sol(10,summer).value>81 && sol(22,summer).value<0);
  assert.equal(sol(12,winter).altitudes.length,25);
  assert.equal(sol(10,summer).value,sol(10,summer+23*3600000).value);
});
test('Vera uses 144 points and damped periodic waves independent of the display frame rate',()=>{
  assert.equal(wave.count,144);
  assert.ok(Math.abs(wave.contour(0,0)-wave.contour(2*Math.PI,0))<1e-10);
  const a=new wave.WaveRing(),b=new wave.WaveRing();
  a.excite(0,600);b.excite(0,600);
  a.advance(.25);
  for(let i=0;i<30;i++)b.advance(1/120);
  assert.deepEqual(a.offset,b.offset);
  assert.ok(Math.abs(a.offset[1]-a.offset[143])<1e-9);
  const amplitude=()=>Math.max(...a.offset.map(Math.abs));
  const peak=amplitude();
  assert.ok(peak>1 && a.offset[9]>0);
  a.advance(10);
  assert.ok(amplitude()<peak*.01);
});

const Sculptures=require('./sculptures.js');
test('The six outer sculptures have reproducible 3D geometry within the rendering budgets',()=>{
  for(const {id} of projects.filter(p=>p.id!=='vera')){
    const model=Sculptures.build(id);
    assert.deepEqual(Sculptures.build(id),model);
    const {points,lines}=model;
    assert.ok(points.length>0 && points.length<=3500,id);
    const vertices=lines.flatMap(([path])=>path);
    assert.ok(vertices.length>0 && vertices.length<=3000,id);
    const style=(alpha,size)=>assert.ok(alpha>0 && alpha<=1 && size>0 && Number.isFinite(size),id);
    for(const [path,a,size] of lines){
      assert.ok(path.length>=2,id);
      style(a,size);
    }
    for(const [,,,a,size] of points)style(a,size);
    for(const [x,y,z] of [...points,...vertices]){
      assert.ok([x,y,z].every(Number.isFinite) && Math.hypot(x,y,z)<=1.22,id);
    }
    for(const axis of [0,1,2]){
      const coords=points.map(p=>p[axis]);
      assert.ok(Math.min(...coords)<0 && Math.max(...coords)>0,id);
    }
  }
});

const Space=require('./space.js');
const stages3D=[[320,385],[390,659],[844,285],[1365,761],[1920,890]];
function samePosition(actual,expected,label) {
  for(const key of ['x','y','z']){
    assert.ok(Math.abs(actual[key]-expected[key])<1e-8,label+' '+key);
  }
}
test('3D camera keeps local projections and link endpoints attached on phones and desktops',()=>{
  for(const [w,h] of stages3D){
    const world=Space.world(layout(w,h),w,h);
    for(const args of [[0,0],[Math.PI/2,.27],[Math.PI,0],[-1.8,-1.05,1.7,-75,36],[.8,1.2,.65,72,-50]]){
      const view=Space.camera(world,...args);
      for(const {id} of projects){
        const p=view.points[id], project=view.localProjector(id);
        assert.ok([p.x,p.y,p.z,p.r,p.w,p.k].every(Number.isFinite),id);
        assert.ok(p.r>0 && p.w>0 && p.k>0,id);
        // The projector reports depth relative to the sculpture's center.
        samePosition(project(0,0,0),{x:p.x,y:p.y,z:0},id);
        if(args.length===2)assert.ok(p.r<p.x && p.x<w-p.r && p.r<p.y && p.y<h-p.r,id);
        for(const v of [[1,0,0],[0,1,0],[0,0,1],[-.5,-.4,-.8]]){
          const {x,y,z}=project(...v);
          assert.ok([x,y,z].every(Number.isFinite),id);
        }
      }
      for(const edge of connections){
        for(const [fan,twist] of [[0,0],[-.13,.07]]){
          const path=curve(edge,view,fan,twist);
          assert.deepEqual(path,view.link(edge,fan,twist));
          samePosition(onCurve(path,0),view.points[edge.a],edge.id);
          samePosition(onCurve(path,1),view.points[edge.b],edge.id);
          for(let t=1;t<20;t++){
            const {x,y,z}=onCurve(path,t/20);
            assert.ok([x,y,z].every(Number.isFinite),edge.id);
          }
        }
      }
    }
  }
});
test('A quarter turn converts scene depth into horizontal parallax',()=>{
  for(const [w,h] of stages3D){
    const layout2D=layout(w,h), world=Space.world(layout2D,w,h);
    const front=Space.camera(world,0,0), right=Space.camera(world,Math.PI/2,0);
    for(const {id} of projects){
      const p=world.points[id], side=right.points[id];
      samePosition(front.points[id],{...layout2D.points[id],z:p.z},id);
      samePosition(side,{x:w/2+p.z*side.k,y:h/2+p.y*side.k,z:-p.x},id);
      samePosition(right.localProjector(id)(0,0,1),{x:side.x+side.r,y:side.y,z:0},id);
    }
  }
});
test('A complete turn restores all nodes, sculptures and space curves',()=>{
  for(const [w,h] of stages3D){
    const world=Space.world(layout(w,h),w,h);
    const a=Space.camera(world,.37,-.43), b=Space.camera(world,.37+2*Math.PI,-.43);
    for(const {id} of projects){
      samePosition(a.points[id],b.points[id],id);
      samePosition(a.localProjector(id)(.2,.5,.75),b.localProjector(id)(.2,.5,.75),id);
    }
    for(const e of connections){
      for(const t of [.2,.5,.8])samePosition(onCurve(curve(e,a),t),onCurve(curve(e,b),t),e.id);
    }
  }
});
test('The midpoint of a spatial cubic uses perspective division after interpolation',()=>{
  // Control points project from different depths. At t=.5 the Bernstein
  // coefficients are [1,3,3,1]/8 and the combined camera distance is 4.
  const path=[
    {x:0,y:0,z:8,w:2}, {x:8,y:4,z:6,w:4},
    {x:4,y:8,z:6,w:4}, {x:8,y:0,z:4,w:6}
  ];
  samePosition(onCurve(path,.5),{x:6,y:4.5,z:6},'perspective midpoint');
});
const {route} = require('./graph.js');
const {createReader,placement} = require('./status.js');

test('Stable detail links, source direction and specific payload for each relation',()=>{
  const flows = {
    'vera-singularity':'Vera ┄ SINGULARITY',
    'vera-iris':'Vera → IRIS', 'vera-november':'Vera ↔ November', 'vera-venus':'VENUS → Vera',
    'vera-giza':'GIZA → Vera', 'iris-giza':'IRIS → GIZA', 'venus-giza':'GIZA → VENUS',
    'venus-terra':'VENUS ↔ TERRA', 'giza-terra':'GIZA ↔ TERRA'
  };
  assert.equal(connections.length,Object.keys(flows).length);
  for(const e of connections){
    const value=route(e);
    assert.equal(value.name,flows[e.id]);
    assert.ok(e.payload && e.kind);
    assert.equal(value.direction,!e.from?0:e.from===e.a?1:-1);
    if(e.from)assert.equal(value.pair[0].id,e.from);
  }
  for(const p of projects)assert.ok(p.brief && p.brief.length<80);
  assert.match(connections.find(e=>e.id==='vera-iris').source,/IRIS\/blob\/main\/sources\/VERA\.md$/);
});

test('GitHub main revision is lazy and cached per project, including in-flight requests',async()=>{
  const sha='a'.repeat(40), date='2026-01-01T22:43:00Z';
  const calls=[];
  const get=createReader(async(url,settings)=>{
    calls.push(url);
    assert.equal(settings.credentials,'omit');
    assert.equal(settings.referrerPolicy,'no-referrer');
    assert.ok(settings.signal instanceof AbortSignal);
    return {ok:true,json:async()=>({sha,commit:{committer:{date},message:'Not for display'}})};
  });
  assert.equal(calls.length,0);
  assert.equal(get('Vera'),get('Vera'));
  assert.deepEqual(await get('Vera'),{sha,date});
  await get('IRIS');
  assert.deepEqual(calls,['Vera','IRIS'].map(p=>'https://api.github.com/repos/AlexanderR1991/'+p+'/commits/main'));
});

test('Unavailable, limited, malformed and unsafe GitHub results fall back without retry loops',async()=>{
  for(const response of [
    {ok:false,status:403}, {ok:false,status:429},
    {ok:true,json:async()=>({sha:'<script>',commit:{committer:{date:'2026-01-01T00:00:00Z'}}})},
    {ok:true,json:async()=>({sha:'c'.repeat(40),commit:{committer:{date:'bad'}}})},
    {ok:true,json:async()=>{throw new SyntaxError('no JSON')}},null
  ]){
    let attempts=0;
    const read=createReader(async()=>{
      attempts++;
      if(!response)throw Error('offline');
      return response;
    });
    assert.equal(await read('GIZA'),null);
    assert.equal(await read('GIZA'),null);
    assert.equal(attempts,1);
  }
});

test('Preview position stays within all edges of landscape and portrait stages',()=>{
  for(const [width,height] of [[320,385],[375,494],[390,659],[844,191],[900,740],[1920,890]]){
    const view=layout(width,height);
    const points=Object.values(view.points);
    const anchors=[...points,...connections.map(e=>({...onCurve(curve(e,view),.5),r:0})),
      {x:0,y:0,r:0},{x:width,y:height,r:0}];
    const box={width:272,height:160};
    for (const a of anchors){
      const {top,left}=placement(a,box,{width,height},points);
      assert.ok(top>=6 && left>=6 && left+box.width<=width-6 && top+box.height<=height-6);
    }
  }
});

test('Tooltip leaves the moving and fixed mathematical readouts unobscured',()=>{
  const stage={width:1160,height:550}, view=layout(stage.width,stage.height);
  const box={width:272,height:181};
  for(const anchor of [...Object.values(view.points),...connections.map(e=>({...onCurve(curve(e,view),.5),r:0}))]){
    for (const formula of [{x:anchor.x-170,y:anchor.y,w:300,h:90},
                           {x:anchor.x+100,y:anchor.y-90,w:220,h:90},
                           {x:stage.width/2,y:stage.height-39,w:450,h:84}]) {
      const {top,left}=placement(anchor,box,stage,Object.values(view.points),formula);
      assert.ok(Math.abs(left+box.width/2-formula.x)>=(box.width+formula.w)/2 ||
                Math.abs(top+box.height/2-formula.y)>=(box.height+formula.h)/2);
    }
  }
});

test('Opening camera drift keeps all seven names and nine link midpoints in reach',()=>{
  for(const [w,h] of [...stages3D,[320,340],[520,455],[768,750],[900,552]]){
    const world=Space.world(layout(w,h),w,h);
    for(let i=0;i<80;i++){
      const view=Space.camera(world,.135*Math.sin(i*.205),.065*Math.sin(i*.267));
      const labels=Space.labels(view,w,h,h<490);
      for(const [id,p] of Object.entries(labels)){
        assert.ok(!p.hidden&&p.x>=p.rx&&p.x<=w-p.rx&&p.y>=p.ry&&p.y<=h-p.ry,id);
      }
      for(const edge of connections){
        const path=curve(edge,view), p=onCurve(path,.5);
        assert.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h,edge.id);
        for(const n of Object.values(view.points))
          assert.ok(Math.hypot(n.x-p.x,n.y-p.y)>n.r,edge.id);
      }
    }
  }
});

const Horizon=require('./horizon.js');
test('Disc inclination follows the camera and returns after a full turn',()=>{
  for(const [w,h] of stages3D){
    const world=Space.world(layout(w,h),w,h);
    const frame=(yaw,pitch)=>Horizon.frame(yaw,pitch,world.points.vera,world.focal);
    assert.ok(Math.abs(frame(0,0).aspect)<.25);
    for(const pitch of [-1.47,-.4,0,.4,1.47])for(let i=0;i<30;i++){
      const yaw=i*Math.PI/15;
      const a=frame(yaw,pitch),b=frame(yaw+2*Math.PI,pitch);
      assert.ok(Math.abs(a.aspect)<=1&&Number.isFinite(a.angle));
      assert.ok(Math.abs(a.aspect-b.aspect)<1e-10);
      assert.ok(Math.abs(Math.sin(a.angle-b.angle))<1e-10);
    }
    assert.ok(frame(0,-1).aspect<0 && frame(0,1).aspect>0);
  }
});
test('Horizon filaments meet on the major axis, face-on orbits stay circular and the two arcs coincide at grazing incidence after reflection',()=>{
  for(const r of [1.078,2,3.928])for(let i=0;i<36;i++){
    const a=i*Math.PI/18,x=Math.cos(a),y=Math.sin(a);
    const p=Horizon.arc(r,x,y,1,false);
    assert.ok(Math.abs(Math.hypot(p.x,p.y)-r)<1e-10);
    const upper=Horizon.arc(r,x,-Math.abs(y),0,false);
    const lower=Horizon.arc(r,x,-Math.abs(y),0,true);
    assert.equal(upper.x,lower.x);
    assert.ok(Math.abs(upper.y+lower.y)<1e-10);
    for(const tilt of [-1,-.8,-.25,0,.001,.34,.92,1]){
      const q=Horizon.arc(r,x,y,tilt,false);
      assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y));
      assert.ok(Math.abs(Horizon.arc(r,1,0,tilt,false).y)<1e-10);
      assert.ok(Math.abs(Horizon.arc(r,-1,0,tilt,true).y)<1e-10);
    }
  }
});
test('The opening GIZA–VENUS curve stays clear of TERRA across wide viewports',()=>{
  const edge=connections.find(e=>e.id==='venus-giza');
  for(let w=1150;w<=2500;w+=5){
    const v=layout(w,1000),p=onCurve(curve(edge,v),.5),q=v.points.terra;
    assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>q.r+4);
  }
});

test('All six animated models move, keep their bounds and return to the same phase after 12 seconds',()=>{
  for(const {id} of projects.filter(p=>p.id!=='vera')){
    const model=Sculptures.build(id);
    const start=structuredClone(model);
    for(const seconds of [.25,3,6,9,11.75]){
      model.update(seconds);
      for(const path of [model.points,...model.lines.map(([vertices])=>vertices)]){
        for(const [x,y,z,alpha=1] of path){
          assert.ok(Math.hypot(x,y,z)<=1.22 && alpha>0 && alpha<=1,id);
        }
      }
      if(seconds===3)assert.notDeepEqual(model,start,id+' should animate');
    }
    model.update(12);
    assert.deepEqual(model,start,id+' should close the loop');
    model.update(.25);
    const quarterSecond=structuredClone(model);
    model.update(12.25);
    assert.deepEqual(model,quarterSecond,id+' should support seeking');
  }
});

test('The wave probe follows the middle strand and closes every twelve seconds even when disturbed',()=>{
  const tau=Math.PI*2;
  for(let i=0;i<360;i++){
    const t=i/30;
    const {degrees,phase,radius}=wave.probe(t);
    assert.equal(degrees,(120+i)%360);
    assert.ok(Math.abs(phase-degrees*tau/360)<1e-10);
    assert.ok(Math.abs(radius-(180+42*Math.cos(phase)))<1e-10);
    assert.ok(Math.abs(radius-wave.probe(t+12).radius)<1e-10);
    for(const offset of [-30,0,45]){
      const marker=wave.strand(0,0,phase,offset);
      assert.equal(marker.r,radius);
      assert.equal(Math.abs(marker.z),0);
    }
  }
  for(const u of [-1,-.5,0,.5,1])for(const phase of [0,.9,Math.PI,4.2]){
    for(let i=0;i<wave.count;i++){
      const angle=i*tau/wave.count;
      const p=wave.strand(angle,u,phase,17);
      assert.ok(p.r>0 && Number.isFinite(p.r) && Number.isFinite(p.z));
      for(const q of [wave.strand(angle+tau,u,phase,17),wave.strand(angle,u,phase+tau,17)]){
        assert.ok(Math.abs(p.r-q.r)<1e-9 && Math.abs(p.z-q.z)<1e-9);
      }
    }
  }
  assert.notDeepEqual(wave.strand(Math.PI,0,0),wave.strand(Math.PI,0,0,17));
});

const Instrument=require('./instrument.js');
test('Footer and moving marker stay synchronized across rounding boundaries and the phase wrap',()=>{
  const svg=()=>({setAttribute(key,value){this[key]=value}});
  const fields={'.phase':{},'.radius':{},'.needle':svg(),'.cosine':svg()};
  const draw=Instrument.gauge({querySelector:name=>fields[name]});
  const curve=fields['.cosine'].d.slice(1).split(' L').map(pair=>pair.split(',').map(Number));
  // At 60 fps, two successive frames can share a rounded angle but have
  // different rounded radii (e.g. 120.5° and 121°).
  for(const t of [0,1/60,2/60,2,7.99,8,12]){
    const p=wave.probe(t);
    draw(p);
    assert.equal(fields['.phase'].textContent,'φ = '+(Math.round(p.degrees)%360)+'°');
    assert.equal(fields['.radius'].textContent,'r = '+Math.round(p.radius));
    if(Number.isInteger(p.degrees)){
      const sample=curve[(curve.length-1)*p.degrees/360];
      if(sample){
        const [x,y]=fields['.needle'].transform.slice(10,-1).split(/[ ,]+/).map(Number);
        assert.ok(Math.hypot(x-sample[0],y-sample[1])<1e-8);
      }
    }
  }
});

test('Formula placement avoids the active path, visible labels and the expanded Vera envelope',()=>{
  const near={x:280,y:190}, view={points:{},labels:{}};
  const place=(paths={})=>Instrument.placement(view,560,380,near,62,20,paths);
  assert.deepEqual(place(),{...near,rx:62,ry:20});
  const shifted=place({path:[near]});
  assert.ok(Math.abs(shifted.x-near.x)>62 || Math.abs(shifted.y-near.y)>20);
  view.labels.name={...near,rx:50,ry:18};
  const outside=place();
  assert.ok(Math.abs(outside.x-near.x)>=112 || Math.abs(outside.y-near.y)>=38);
  view.labels.name.hidden=true;
  assert.deepEqual(place(),{...near,rx:62,ry:20});
  view.points.vera={...near,r:55};
  const {x,y,rx,ry}=place();
  const gap=Math.hypot(Math.max(0,Math.abs(x-near.x)-rx),Math.max(0,Math.abs(y-near.y)-ry));
  assert.ok(gap>=1.31*view.points.vera.r);
  assert.ok(x>=rx && x<=560-rx && y>=ry && y<=380-ry);
  // A fully occupied viewport must defer to the fallback readout.
  assert.equal(Instrument.placement(view,95,80,near,62,20,{}),undefined);
});
