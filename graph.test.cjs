const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { account, projects, byId, connections, neighbors, layout, curve, onCurve } = require('./graph.js');

test('All six research repositories are distinct and have an entry point',()=>{
  assert.equal(Object.keys(byId).length,projects.length);
  assert.deepEqual(projects.map(p=>p.name).sort(),['GIZA','IRIS','November','TERRA','VENUS','Vera']);
  for (const p of projects) {
    assert.equal(p.repo,account+'/'+p.name);
    for(const url of [p.site,p.url].filter(Boolean)){
      assert.equal(new URL(url).protocol,'https:');
      assert.ok(url.startsWith(p.repo+'/') || url.startsWith('https://alexanderr1991.github.io/'+p.name+'/'));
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
test('Every connection has a computation, a pinned source and valid geometry for every step',()=>{
  assert.deepEqual(Object.keys(math.data).sort(),connections.map(e=>e.id).sort());
  let steps=0;
  for(const {id} of connections){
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

const {route} = require('./graph.js');
const {createReader,placement} = require('./status.js');

test('Stable detail links, source direction and specific payload for each relation',()=>{
  const flows = {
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
