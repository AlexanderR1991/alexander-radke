import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import graph from '../graph.js';
import {build} from './learn.mjs';
import {match} from '../exchange/match.mjs';

const homepage='https://alexanderr1991.github.io/alexander-radke/';
const json=name=>readFile(new URL('../'+name+'.json',import.meta.url),'utf8').then(JSON.parse);
export function network(index,methods,results){
  if(!isDeepStrictEqual(results,build(index)))throw Error('Zuerst node tools/learn.mjs ausführen.');
  const projects=new Map(graph.projects.map(p=>[p.repoName,p]));
  const displayName=name=>projects.get(name)?.name||name;
  const known=new Map(index.repositories.map(p=>[p.name,p]));
  const items=results.items.concat(match(index,methods,results.items,displayName));
  const names=new Set(['alexander-radke',...projects.keys(),...items.flatMap(x=>x.projects)]);
  for(const name of names)if(!known.has(name))throw Error('Öffentliche Zuordnung prüfen · '+name);
  if(new Set(items.map(i=>i.id)).size!==items.length)throw Error('Doppelte Versuchskennung');
  const links=graph.connections.map(e=>{
    const route=graph.route(e);
    const projects=route.pair.map(p=>p.repoName);
    const owner=projects.map(p=>known.get(p)).find(p=>e.source.startsWith(p.html_url+'/blob/main/'));
    if(!owner?.head)throw Error('Beleg prüfen · '+e.id);
    return {id:e.id,projects,from:e.from?projects[0]:null,to:e.from?projects[1]:null,
      mode:e.relation==='observations'?'on-demand':e.relation==='family'?'origin':'documented',
      kind:e.kind,payload:e.payload,description:e.description,
      evidence:e.source.replace('/blob/main/','/blob/'+owner.head+'/'),url:homepage+'#'+e.id};
  });
  const repositories=index.repositories.map(({name,head,date,subject,html_url,description,archived})=>{
    const p=projects.get(name),hub=name==='alexander-radke';
    return {name,...(p&&p.name!==name?{displayName:p.name}:{}),head,date,subject,archived,repo:html_url,
      purpose:hub?'Öffentliche Repos vergleichen und neue Versuche entwickeln.':p?.brief||description,
      website:hub?homepage:p?.site||null,detail:p?homepage+'#'+p.id:null,
      links:links.filter(e=>e.projects.includes(name)).map(e=>e.id),
      items:items.filter(i=>i.projects.includes(name)).map(i=>i.id)};
  });
  return {version:1,owner:index.owner,updatedAt:index.updatedAt,
    guide:graph.account+'/alexander-radke/blob/main/AGENTS.md',
    history:homepage+'inventory.json',methods:homepage+'methods.json',
    repositories,links,items};
}
export async function generate(){return network(...await Promise.all(['inventory','methods','insights'].map(json)))}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=await generate();
  const file=fileURLToPath(new URL('../network.json',import.meta.url)),tmp=file+'.'+process.pid+'.tmp';
  await writeFile(tmp,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  try{await rename(tmp,file)}finally{await rm(tmp,{force:true})}
  console.log(result.repositories.length+' Repos, '+result.links.length+' Beziehungen, '+result.items.filter(i=>i.kind==='idea').length+' Ideen.');
}
