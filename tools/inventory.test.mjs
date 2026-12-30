import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, collect, update } from './inventory.mjs';

const self = 'alexander-radke';
const iso = '2026-12-30T10:00:00Z';
const hash = 'a'.repeat(40);
function project(name, metadata={}) {
  const full_name='AlexanderR1991/'+name;
  return {name,full_name,html_url:'https://github.com/'+full_name,visibility:'public',private:false,
    archived:false,default_branch:'main',description:null,head:hash,date:iso,subject:'Beobachtung\n\nDetails',...metadata};
}

test('Publiziert nur öffentliche eigene Projekte und den Betreff, ohne URLs oder Autoren aus dem Commit',()=>{
  const result = build([project('B'),project(self),project('A',{author:'ignorieren'}),
    project('C',{private:true,visibility:'private'}),project('D',{full_name:'Fremd/D'})]);
  assert.deepEqual(result.repositories.map(repo=>repo.name),['A',self,'B']);
  assert.equal(result.repositories[1].head,null);
  assert.equal(result.repositories[0].subject,'Beobachtung');
  assert.ok(!JSON.stringify(result).includes('ignorieren'));
  assert.equal(result.history.length,0);
});

test('Änderungen an der eigenen Revision und der Reihenfolge erzeugen kein Update',()=>{
  const base = build([project('IRIS'),project(self)],null,iso);
  const next = build([project(self,{head:'f'.repeat(40)}),project('IRIS')],base);
  assert.equal(next,base);
});

test('Unterscheidet Revision, Metadaten, Zugang und anonymisierten Wegfall',()=>{
  const base = build([project(self),project('A'),project('B')]);
  const first = build([project(self),project('A',{archived:true}),
    project('B',{head:'b'.repeat(40)}),project('PrivatBald',{head:'f'.repeat(40)})],base);
  assert.deepEqual(first.history[0].changes.map(c=>c.kind),['metadata','revised','added']);
  assert.deepEqual(first.history[0].changes[1],{name:'B',kind:'revised',before:hash,after:'b'.repeat(40)});
  const second=build([project(self),project('A',{archived:true}),project('B',{head:'b'.repeat(40)})],first);
  assert.deepEqual(second.history[0].changes,[{name:null,kind:'removed',before:null,after:null}]);
  assert.ok(!JSON.stringify(second).includes('PrivatBald'));
  assert.ok(!JSON.stringify(second).includes('f'.repeat(40)));
  let history=second;
  for(let i=0;i<30;i++) history=build([project(self), project('A',{description:String(i)})],history);
  assert.equal(history.history.length,24);
});

test('Ungültige Eingabedaten, Dubletten und unsichere URLs werden abgelehnt',()=>{
  for (const patch of [{date:'gestern'},{date:'2026-02-31T12:00:00Z'},{visibility:undefined},{head:null},{html_url:'https://example.com'},{full_name:'AlexanderR1991/Other'},
    {head:'1234'},{head:undefined},{archived:1},{subject:{}}]) {
    assert.throws(()=>build([project(self),project('A',patch)]));
  }
  assert.throws(()=>build([]));
  assert.throws(()=>build([project(self),project('Vera'),project('VERA')]));
  assert.throws(()=>build([project(self)],{version:2}));
});

test('Seitenwechsel, leere Zweige, alternative Standardzweige und öffentliche GitHub-Antworten',async()=>{
  const urls=[];
  const request = async (url,options)=>{
    urls.push(url);
    assert.ok(url.startsWith('https://api.github.com/'));
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    if(url.endsWith('page=1')) return Response.json([project(self),project('KeinZweig',{default_branch:null})],
      {headers:{link:'<https://irrelevant.example>; rel="next"'}});
    if(url.endsWith('page=2')) return Response.json([project('IRIS',{default_branch:'karten/neu'}),project('Leer')]);
    if(url.endsWith('Leer/commits/main')) return Response.json({message:'Git Repository is empty.'},{status:409});
    assert.ok(url.endsWith('/IRIS/commits/karten%2Fneu'));
    return Response.json({sha:hash,commit:{committer:{date:iso},message:'Erster Stand\nBeschreibung'}});
  };
  const {repositories}=build(await collect(request));
  assert.equal(urls.length,4);
  assert.equal(repositories.find(r=>r.name==='IRIS').subject,'Erster Stand');
  assert.ok(repositories.filter(r=>r.name!=='IRIS').every(r=>r.head===null&&r.date===null));
});

test('Ein Abbruch oder eine unvollständige API-Antwort überschreibt den letzten Stand nicht',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'inventory-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const output=join(dir,'inventory.json'), input=join(dir,'heads.json');
  await writeFile(input, JSON.stringify([project(self),project('IRIS')]));
  await update({input,output});
  const baseline=await readFile(output,'utf8');
  assert.equal(await update({input,output}),'Keine Änderungen.');
  for(const status of [403,404,409,429,500]){
    const request=async url=>url.includes('/users/')?Response.json([project(self),project('IRIS')]):Response.json({}, {status});
    await assert.rejects(update({output,request}));
    assert.equal(await readFile(output,'utf8'),baseline);
  }
  await writeFile(input,'[]');
  await assert.rejects(update({output,input}));
  assert.equal(await readFile(output,'utf8'),baseline);
});
