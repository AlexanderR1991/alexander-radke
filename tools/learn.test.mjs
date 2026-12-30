import test from 'node:test';
import assert from 'node:assert/strict';
import {blobID,build,evidence,flowCheck,verify} from './learn.mjs';

const index={repositories:Object.entries(evidence.heads).map(([name,head])=>({name,head}))};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);

test('Five reproducible notes separate measured comparisons from proposed trials',()=>{
  const {items}=build(index);
  assert.deepEqual(items.map(i=>i.kind),['result','result','result','idea','idea']);
  assert.equal(new Set(items.map(i=>i.id)).size,5);
  assert.match(items.find(i=>i.id==='coasts').test,/389 Felder/);
  for(const item of items){
    assert.ok(item.projects.length>=2);
    assert.ok(!item.limit.startsWith('Neu prüfen'));
    for(const name of item.projects){
      const prefix='https://github.com/AlexanderR1991/'+name+'/blob/'+evidence.heads[name]+'/';
      assert.ok(item.sources.some(s=>s.url.startsWith(prefix)));
    }
  }
});

test('A revision or absent project flags only affected entries and never silently repins a source',()=>{
  const changed=structuredClone(index);
  changed.repositories.find(r=>r.name==='TERRA').head='0'.repeat(40);
  changed.repositories=changed.repositories.filter(r=>r.name!=='GIZA');
  const before=build(index), after=build(changed);
  before.items.forEach((item,i)=>{
    const update=after.items[i];
    assert.deepEqual(update.sources,item.sources);
    assert.equal(update.observation,item.observation);
    assert.equal(update.limit.startsWith('Neu prüfen'),item.projects.some(n=>n==='TERRA'||n==='GIZA'));
  });
  assert.throws(()=>build({repositories:[...index.repositories,...index.repositories]}),/Doppelte/);
});

test('Equality of Git blobs and equality of counts are separate tests',()=>{
  const modified=structuredClone(evidence);
  modified.sources.giza.blob='a'.repeat(40);
  modified.samples.terra[1][2]++;
  const a=build(index).items[0], b=build(index,modified).items[0];
  assert.match(a.observation,/dieselbe.*6 von 6/);
  assert.match(b.observation,/unterscheiden.*5 von 6/);
  assert.doesNotMatch(b.observation,/unabhängig/);
  assert.equal(blobID(Buffer.alloc(0)),'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});

test('All ten omissions are scored, including the hardest omission on 24–25 December',()=>{
  const q=flowCheck(evidence.samples);
  near(q.error,43.055);
  near(q.baseline,91.18);
  assert.equal(q.reduced.length,10);
  assert.ok(q.reduced.every(row=>row.baseline>row.error));
  assert.equal(q.hardest.day,24);
  near(q.hardest.error,402.8/9);
  near(q.hardest.baseline,629.8/9);
  const control=flowCheck({...evidence.samples,weight:1});
  assert.equal(control.error,control.baseline);
  assert.throws(()=>flowCheck({...evidence.samples,weight:NaN}),/Tagesreihe/);
});

test('Verification uses raw data only and rejects changed bytes or a stale transcription',async()=>{
  const docs={
    giza:'{"windows":[{"length_m":1,"centres":9,"after_control":3}]}',
    terra:'{"search":[{"width":1,"centres":9,"cells":3}]}',
    water:'| 310 m | 1 / 4 | 4 / 7 | 5 / 8 | 1 / 1 |',
    flow:'throw Error("Never run"); const oben=[2,3];const unten=[4,5];const i=tag-21;',
    controls:'m.probe(24,.25,false)'
  };
  const sample={heads:evidence.heads,sources:{},samples:{
    giza:[[1,9,3]],terra:[[1,9,3]],water:[310,1,4,4,7,5,8,1,1],
    upper:[2,3],lower:[4,5],startDay:21,weight:.25
  }};
  for(const [key,data] of Object.entries(docs))
    sample.sources[key]={project:'GIZA',path:key,blob:blobID(Buffer.from(data))};
  const request=async (url,options)=>{
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    return new Response(docs[url.split('/').at(-1)]);
  };
  await verify(sample,request);
  sample.samples.weight=.3;
  await assert.rejects(verify(sample,request),/Zahlen/);
  docs.flow+=' ';
  await assert.rejects(verify(sample,request),/Datei/);
});
