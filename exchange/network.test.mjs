import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {cheops,sceneURL} from './panel.mjs';
import {match} from './match.mjs';
import Network from '../graph.js';
const json=async name=>JSON.parse(await readFile(new URL('../'+name+'.json',import.meta.url)));
const [index,methods,results]=await Promise.all(['inventory','methods','insights'].map(json));
test('Every indexed public repository is a project or the index itself',()=>{
  const listing=index.repositories.map(p=>p.name);
  for(const name of [...Network.projects.map(p=>p.repoName),'alexander-radke'])assert.ok(listing.includes(name),name);
  assert.equal(Network.connections.filter(e=>e.relation==='family').length,1);
  assert.equal(Network.connections.find(e=>e.relation==='observations').id,'iris-giza');
});
test('Singularity links the Linux site, repository, Vera relationship and pinned evidence',async()=>{
  const project=Network.byId.singularity;
  assert.equal(project.name,'SINGULARITY');
  assert.equal(project.repoName,'Singularity');
  assert.equal(project.repo,'https://github.com/AlexanderR1991/Singularity');
  assert.equal(project.site,'https://alexanderr1991.github.io/Singularity/');
  assert.equal(project.url,project.site+'de/vera-os/');
  const data=await json('network');
  const entry=data.repositories.find(p=>p.name===project.repoName);
  assert.equal(entry.displayName,project.name);
  assert.ok(entry.detail.endsWith('#singularity'));
  assert.equal(entry.website,project.site);
  assert.deepEqual(entry.links,['vera-singularity']);
  const origin=data.links.find(link=>link.id===entry.links[0]);
  assert.equal(origin.evidence,project.repo+'/blob/'+entry.head+'/README.md');
  assert.ok(origin.url.endsWith('#vera-singularity'));
  const idea=data.items.find(i=>i.projects.includes(entry.name));
  assert.ok(idea.observation.includes(project.name));
  assert.ok(idea.sources.some(s=>s.label.startsWith(project.name+' · ')&&s.url.startsWith(project.repo+'/blob/'+entry.head+'/')));
});
test('Proposals link only compatible inputs and still-public projects and do not manufacture graph edges',()=>{
  const edges=JSON.stringify(Network.connections);
  const items=match(index,methods,results.items);
  assert.ok(items.some(i=>i.projects.join('/')==='VENUS/TERRA'));
  assert.ok(items.every(i=>i.kind==='idea'&&i.projects[0]!==i.projects[1]&&i.sources.length===2));
  for(const i of items)for(const {url} of i.sources)assert.match(url,/^https:\/\/github\.com\/AlexanderR1991\/[\w-]+\/blob\/[0-9a-f]{40}\//);
  assert.equal(match({repositories:[]},methods).length,0);
  assert.equal(JSON.stringify(Network.connections),edges);
});
test('Satellite comparisons use identical GIZA extent with distinct dates, lon first',()=>{
  const target=cheops({id:'khufu',lat:29.97918,lon:31.134204});
  const a=new URL(sceneURL(target,'2026-01-02')),b=new URL(sceneURL(target,'2026-02-01'));
  assert.equal(a.host,'gibs.earthdata.nasa.gov');
  assert.equal(a.searchParams.get('BBOX'),b.searchParams.get('BBOX'));
  const box=a.searchParams.get('BBOX').split(',').map(Number);
  assert.ok(Math.abs((box[0]+box[2])/2-target.lon)<.00001);
  assert.ok(Math.abs((box[1]+box[3])/2-target.lat)<.00001);
  assert.notEqual(a.searchParams.get('TIME'),b.searchParams.get('TIME'));
  assert.throws(()=>cheops({id:'khufu',lat:30.01,lon:31.21}));
  assert.throws(()=>cheops({...target,id:'wrong'}));
});
test('Satellite gap chooses the previous valid day and logs misses without inventing a scene',async()=>{
  const {sceneNear}=await import('./panel.mjs');
  const target={id:'khufu',lat:29.97918,lon:31.134204},at=Date.parse('2026-03-02T10:00Z');
  const controller=new AbortController();
  const fail=async()=>{throw Error('empty')};
  const get=reader=>sceneNear(target,at,2,controller.signal,reader);
  const x=await get(async url=>url.endsWith('2026-02-27')?'image':fail());
  assert.equal(x.scene.date,'2026-02-27');
  assert.deepEqual(x.scene.attempts,['2026-02-28','2026-02-27']);
  assert.equal(x.image,'image');
  const missing=await get(fail);
  assert.equal(missing.scene.loaded,false);
  assert.equal(missing.scene.attempts.length,4);
  controller.abort();
  assert.equal((await get(fail)).scene.attempts.length,0);
});
test('Published machine index agrees with the UI, separates live flows, origins and proposals, and pins its evidence', async()=>{
  const {generate,network}=await import('../tools/network.mjs');
  const data=await generate();
  assert.deepEqual(data,await json('network'));
  assert.equal(data.repositories.length,index.repositories.length);
  assert.deepEqual(data.links.filter(x=>x.mode==='on-demand').map(x=>x.id),['iris-giza']);
  assert.ok(data.links.every(e=>/\/blob\/[0-9a-f]{40}\//.test(e.evidence)));
  assert.equal(data.items.length,results.items.length+match(index,methods,results.items).length);
  assert.throws(()=>network(index,methods,{items:[]}));
  for(const p of data.repositories)for(const id of p.items)
    assert.ok(data.items.some(i=>i.id===id&&i.projects.includes(p.name)));
});
test('Archive fallback keeps actual dates in chronological order and records the missing period',async()=>{
  const {scenePair}=await import('./panel.mjs');
  const target={id:'khufu',lat:29.97918,lon:31.134204},at=Date.parse('2026-12-30T10:00Z');
  const load=async url=>{
    const d=new URL(url).searchParams.get('TIME');
    if(d.startsWith('2026-12-'))throw Error('no coverage');
    return d;
  };
  const x=await scenePair(target,at,new AbortController().signal,load);
  assert.deepEqual(x.pics.map(p=>p.scene.date),['2026-10-29','2026-11-28']);
  assert.equal(x.unavailable[0].date,'2026-12-28');
  assert.equal(x.unavailable[0].attempts.length,4);
});
test('Averaging a closed ridge can create a false passage, controls retain a real opening',async()=>{
  const {terrain,trial}=await import('./levee.mjs');
  const all=[0,1,2,3,4,5,6,7];
  assert.deepEqual(trial(),{coarse:[4],fine:[],control:all,fineControl:all});
  for(const cell of [4,8])for(const i of all)for(const gap of [false,true]){
    const a=terrain(i,cell,gap);
    assert.equal(a.heights.reduce((n,x)=>n+x*cell*cell,0),6*(gap?24:32));
    assert.ok(a.wet.every((v,k)=>!v||a.heights[k]<.5));
  }
  assert.throws(()=>terrain(0,0));
});
