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
    if(!file.startsWith('https://'))assert.ok(fs.existsSync(__dirname+'/'+file),file);
  }
  for(const name of ['dm-400.woff','dm-700.woff','OFL.txt'])assert.ok(fs.existsSync(__dirname+'/fonts/'+name));
});
