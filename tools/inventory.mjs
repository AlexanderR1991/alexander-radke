// Standalone reader. Never authenticate, execute repository code or import files from a project.
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const OWNER = 'AlexanderR1991';
const SELF = 'alexander-radke';
const DEFAULT_FILE = fileURLToPath(new URL('../inventory.json', import.meta.url));
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const timestamp = value => typeof value === 'string' &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)===value.slice(0,10);
const key = repo => repo.name.toLowerCase();

function metadata(row) {
  if (!row || typeof row.full_name !== 'string') throw Error('Ein Repository hat keinen vollständigen Namen.');
  if (!row.full_name.startsWith(OWNER+'/') || row.private===true ||
      ['private','internal'].includes(row.visibility)) return null;
  if (row.private!==false || row.visibility!=='public') throw Error('Sichtbarkeit ist unbekannt.');
  const {name,full_name,html_url,archived,description=null} = row;
  const branch = row.default_branch==='' ? null : row.default_branch??null;
  if (typeof name !== 'string' || !/^[\w.-]+$/.test(name) || name==='.' || name==='..' ||
      full_name !== OWNER+'/'+name || html_url !== 'https://github.com/'+full_name ||
      typeof archived !== 'boolean' || (description!==null && typeof description!=='string') ||
      (branch!==null && (typeof branch!=='string' || branch.includes('..') || branch==='.' || /\s/.test(branch))))
    throw Error('Ungültige GitHub-Metadaten.');
  return {name,full_name,html_url,default_branch:branch,archived,description};
}

function normalize(row) {
  const repo = metadata(row);
  if (!repo) return null;
  if (key(repo)!==SELF && repo.default_branch && row.head===null && (row.date!=null||row.subject!=null))
    throw Error('Unvollständige Revision für '+repo.name);
  if (key(repo)===SELF || !repo.default_branch || row.head===null) {
    return {...repo,head:null,date:null,subject:null};
  }
  if (!sha(row.head) || !timestamp(row.date) || typeof row.subject!=='string')
    throw Error('Unvollständiger Commit für '+repo.name);
  return {...repo,head:row.head,date:new Date(row.date).toISOString(),
    subject:row.subject.split(/[\r\n]/,1)[0].trim().slice(0,240)};
}

export async function collect(request=fetch) {
  async function get(path) {
    return request('https://api.github.com/'+path, {
      headers:{Accept:'application/vnd.github+json','User-Agent':'alexander-radke-inventory'},
      signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit'
    });
  }
  const projects = new Map();
  for (let page=1;;page++) {
    const response = await get('users/'+OWNER+'/repos?type=owner&sort=full_name&direction=asc&per_page=100&page='+page);
    if (!response.ok) throw Error('GitHub-Projektliste nicht verfügbar (HTTP '+response.status+').');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error('Projektliste ist kein Array.');
    for (const row of rows) {
      const repo = metadata(row);
      if (!repo) continue;
      if (projects.has(key(repo))) throw Error('Doppelte Ergebnisse bei der Seitennavigation.');
      projects.set(key(repo),{...repo,visibility:'public',private:false,head:null});
    }
    if (rows.length<100 && !response.headers.get('link')?.includes('rel="next"')) break;
  }
  for (const repo of projects.values()) {
    if (key(repo)===SELF || !repo.default_branch) continue;
    const response = await get('repos/'+repo.full_name+'/commits/'+encodeURIComponent(repo.default_branch));
    if (!response.ok) {
      if (response.status===409 && /repository is empty/i.test((await response.json()).message)) continue;
      throw Error('Commit für '+repo.name+' nicht verfügbar (HTTP '+response.status+').');
    }
    const {sha:head,commit} = await response.json();
    if (!sha(head)) throw Error('GitHub lieferte keine gültige Commit-ID für '+repo.name);
    Object.assign(repo,{head,date:commit?.committer?.date,subject:commit?.message});
  }
  return [...projects.values()];
}

export function build(rows, previous=null, now=new Date().toISOString()) {
  if (!Array.isArray(rows) || !timestamp(now)) throw Error('Ungültige Eingabedaten.');
  const repositories = rows.map(normalize).filter(Boolean).sort((a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0);
  const current = new Map(repositories.map(r=>[key(r),r]));
  if (!current.has(SELF) || current.size!==repositories.length)
    throw Error('Die Übersicht selbst fehlt oder ein Projekt ist doppelt.');
  const snapshot = {version:1,owner:OWNER,updatedAt:now,repositories,history:[]};
  if (previous===null) return snapshot;
  if (previous.version!==1 || previous.owner!==OWNER || !timestamp(previous.updatedAt) ||
      !Array.isArray(previous.repositories) || !Array.isArray(previous.history))
    throw Error('Vorhandener Index hat ein unbekanntes Format.');
  const last = new Map(previous.repositories.map(r=>[key(r),r]));
  if (!last.has(SELF) || last.size!==previous.repositories.length ||
      previous.repositories.some(r=>!normalize({...r,visibility:'public',private:false})) ||
      previous.history.some(h=>!timestamp(h.at)||!Array.isArray(h.changes)))
    throw Error('Vorhandener Index ist unvollständig.');
  const changes = [];
  for (const repo of repositories) {
    const old = last.get(key(repo));
    let kind;
    if (!old) kind='added';
    else if (old.head!==repo.head) kind='revised';
    else if (Object.keys(repo).some(k=>repo[k]!==old[k])) kind='metadata';
    if (kind) changes.push({name:repo.name,kind,before:old?.head??null,after:repo.head});
  }
  // An old public project may now be private. Do not retain identifiers for it.
  for (const id of last.keys()) if (!current.has(id))
    changes.push({name:null,kind:'removed',before:null,after:null});
  if (!changes.length) return previous;
  const names = new Set(repositories.map(r=>r.name));
  const history = previous.history.map(entry=>({at:entry.at,
    changes:entry.changes.filter(c=>c.name===null||names.has(c.name))})).filter(entry=>entry.changes.length);
  snapshot.history = [{at:now,changes}, ...history].slice(0,24);
  return snapshot;
}

export async function update({input,output=DEFAULT_FILE,request}={}) {
  let previous=null;
  try { previous=JSON.parse(await readFile(output,'utf8')); }
  catch (error) { if (error.code!=='ENOENT') throw error; }
  const rows = input ? JSON.parse(await readFile(input,'utf8')) : await collect(request);
  const next = build(rows, previous);
  if (next===previous) return 'Keine Änderungen.';
  const tmp = output+'.'+process.pid+'.tmp';
  await writeFile(tmp,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
  try { await rename(tmp,output); }
  finally { await rm(tmp,{force:true}); }
  return next.repositories.length+' öffentliche Repositories, '+(previous?next.history[0].changes.length+' Änderungen.':'erster Stand.');
}

if (process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  try {
    const {values} = parseArgs({options:{input:{type:'string'},output:{type:'string'}}});
    if (values.input===''||values.output===''||(values.input && resolve(values.input)===resolve(values.output??DEFAULT_FILE)))
      throw Error('Quelle und Ziel müssen unterschiedliche Dateien sein.');
    console.log(await update(values));
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
