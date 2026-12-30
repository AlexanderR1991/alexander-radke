import {terrain} from './exchange/levee.mjs';
const $=id=>document.getElementById(id);
const buttons=Array.from(document.querySelectorAll('nav button'));
const select=$('filter'),cards=$('cards'),summary=$('summary'),refresh=$('refresh');
let mode='result', selection='', index, items, live=null;
const projects=new Map(Network.projects.map(p=>[p.repoName,p]));
const displayName=name=>projects.get(name)?.name||name;
const fromRepo=name=>projects.get(name)?.color||'#b9d1ff';
const repo=name=>'https://github.com/AlexanderR1991/'+encodeURIComponent(name);
const date=d=>new Date(d).toLocaleDateString('de-DE',{dateStyle:'medium',timeZone:'Europe/Berlin'});
function add(parent,tag,value,cls){
  const node=document.createElement(tag);
  if(value!==undefined)node.textContent=value;
  if(cls)node.className=cls;
  parent.append(node);return node;
}
function link(parent,label,url){
  const a=add(parent,'a',label);a.href=url;
  if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
}
function change(to,filter=''){
  mode=to;selection=filter;select.value=filter;
  history.replaceState(null,'','#'+to+(filter?'/'+encodeURIComponent(filter):''));
  render();
}
function loadLocation(){
  const [raw,name]=location.hash.slice(1).split('/');
  const key=raw==='ideen'?'idea':raw==='befunde'?'result':raw;
  const p=Object.hasOwn(Network.byId,key)?Network.byId[key]:null;
  if(p){
    selection=p.repoName;
    mode=items.some(i=>i.kind==='result'&&i.projects.includes(selection))?'result':'idea';
    if(!items.some(i=>i.projects.includes(selection)))mode='repos';
  }else{
    mode=buttons.some(b=>b.dataset.mode===key)?key:'result';
    selection=index.repositories.some(p=>p.name===name)?name:'';
  }
  select.value=selection;render();
}
function demo(parent){
  const host=add(parent,'div',undefined,'demo');
  const grid=add(host,'div',undefined,'terrain');
  const views=[8,4].map(cell=>{
    const col=add(grid,'div'),legend=add(col,'div');
    add(legend,'b',cell===8?'Grobes Raster':'Feines Raster');
    const status=add(legend,'strong');
    const canvas=add(col,'canvas');canvas.width=768;canvas.height=384;
    canvas.setAttribute('aria-hidden','true');
    return {cell,canvas,status};
  });
  const control=add(host,'div',undefined,'shifts');
  const label=add(control,'label','Versatz '),value=add(label,'b');
  const input=add(control,'input');input.type='range';input.min=0;input.max=7;input.step=1;input.value=4;
  input.id=label.htmlFor='shift';
  const check=add(control,'label'),gap=add(check,'input');gap.type='checkbox';
  add(check,'span','Lücke einbauen');
  add(host,'small','Gold markiert den Damm, Blau das vom linken Rand erreichbare Wasser. Helle Felder liegen auf oder über dem Modellpegel.');
  const report=add(host,'div',undefined,'report');
  report.setAttribute('role','status');
  function draw(){
    const dx=Number(input.value);
    value.textContent=dx+'/8';
    const statements=[];
    for(const {cell,canvas,status} of views){
      const m=terrain(dx,cell,gap.checked),c=canvas.getContext('2d');
      c.setTransform(12,0,0,12,0,0);c.clearRect(0,0,64,32);
      for(const [i,z] of m.heights.entries()){
        const x=i%m.w*cell,y=Math.floor(i/m.w)*cell;
        c.fillStyle=m.wet[i]?(z?'#2874ad':'#135182'):z>=.5?'#baa279':'#162238';
        c.fillRect(x+.075,y+.075,cell-.15,cell-.15);
        if(m.wet[i]){
          c.fillStyle='#73cafa';
          c.fillRect(x+cell*.4,y+cell*.48,cell*.2,.125);
        }
      }
      c.lineWidth=.25;c.strokeStyle='#ffce78';c.fillStyle='#ffaf371f';
      for(const [y,h] of gap.checked?[[0,8],[16,16]]:[[0,32]]){
        c.fillRect(m.left,y,6,h);c.strokeRect(m.left,y,6,h);
      }
      status.textContent=m.crosses?(gap.checked?'Lücke erkannt':'Falscher Durchgang'):'Geschlossen';
      status.style.color=m.crosses&&!gap.checked?'#ffb779':'#78e0c2';
      statements.push((cell===8?'Grob · ':'Fein · ')+status.textContent);
    }
    report.textContent=statements.join('. ');
  }
  input.oninput=gap.onchange=draw;draw();
  link(host,'Versuchscode ↗','https://github.com/AlexanderR1991/alexander-radke/blob/main/exchange/levee.mjs');
}

function card(item,k){
  const panel=add(cards,'details');panel.open=k===0;
  const summary=add(panel,'summary');
  add(summary,'span',String(k+1).padStart(2,'0'),'num');
  const column=add(summary,'span');
  add(column,'span',item.title,'title');
  const tags=add(column,'span',undefined,'projects');
  for(const name of item.projects)add(tags,'span',displayName(name)).style.setProperty('--dot',fromRepo(name));
  if(item.generated)add(column,'span','Aus passenden Methoden und Fragen kombiniert','flag');
  const inner=add(panel,'div',undefined,'inner');
  add(inner,'p',item.observation);
  if(item.id==='levee-test')demo(inner);
  if(item.id==='levee')link(inner,'Zum ersten Dammversuch →','#damm');
  const dl=add(inner,'dl');
  for(const [caption,copy] of [['Frage',item.question],[item.id==='mulde'?'Auslassungstest':item.id==='levee-test'?'Rechnung':'Versuch',item.test]]){
    const group=add(dl,'div');add(group,'dt',caption);add(group,'dd',copy);
  }
  add(inner,'p',item.limit,'limit');
  const anchors=add(inner,'div',undefined,'sources');
  for(const a of item.sources)link(anchors,a.label+' ↗',a.url);
}
function row(repoInfo){
  const {name,head,subject,description}=repoInfo,p=projects.get(name),hub=name==='alexander-radke';
  const el=add(cards,'div',undefined,'repo');el.style.setProperty('--dot',fromRepo(name));
  link(add(el,'strong'),displayName(name)+' ↗',repo(name));
  const col=add(el,'div');
  add(col,'p',hub?'Verknüpft die Projekte, vergleicht Ergebnisse und sammelt neue Versuche.':repoInfo.purpose||p?.brief||description||'Noch ohne Beschreibung.');
  const sources=add(col,'div',undefined,'sources');
  if(p)link(sources,'Im Netz','./#'+p.id);
  if(hub)link(sources,'Zum Labor','#result');
  if(p?.site)link(sources,'Website ↗',p.site);
  for(const [type,label] of [['result','Befunde'],['idea','Ideen']]){
    const count=items.filter(i=>i.kind===type&&i.projects.includes(name)).length;
    if(count)link(sources,label+' · '+count,'#'+type+'/'+name);
  }
  const last=add(el,'div',undefined,'rev');
  const current=live?.get(name);
  if(live&&!index.repositories.some(e=>e.name===name))add(last,'div','Neu im öffentlichen Profil','flag');
  if(current?.head&&head!==current.head&&!hub&&head)add(last,'div','Seit dem Index geändert','flag');
  const info=current?.head?current:repoInfo;
  if(info.head){
    link(add(last,'code'),info.head.slice(0,7)+' · '+date(info.date)+' ↗',repo(name)+'/commit/'+info.head);
    add(last,'div',info.subject);
  }else link(last,hub?'Eigenen Verlauf öffnen ↗':'Auf GitHub ansehen ↗',repo(name));
  if(live&&!current?.head)add(last,'small',current?' · Commit nicht abrufbar':' · Im Profil nicht gelistet');
}
function render(){
  const repos=mode==='repos';
  cards.replaceChildren();refresh.hidden=!repos;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  if(repos){
    const entries=[...index.repositories];
    if(live)for(const item of live.values())if(!entries.some(p=>p.name===item.name))entries.push(item);
    const list=entries.filter(p=>!selection||selection===p.name);
    summary.textContent=(live?'Öffentliches Profil abgefragt · ':'')+list.length+' von '+entries.length+' Repos · Index vom '+date(index.updatedAt);
    list.forEach(row);
  }else{
    const list=items.filter(i=>i.kind===mode&&(!selection||i.projects.includes(selection)));
    summary.textContent=mode==='result'?list.length+(list.length===1?' Befund':' Befunde')+' · Quellen, Rechnungen und Modellversuche.':list.length+(list.length===1?' Idee':' Ideen')+' · Noch offen, bis die Gegenprobe vorliegt.';
    if(location.hash!=='#damm'&&list.some(i=>i.id==='levee-test'||i.id==='levee'))
      link(summary,'Dammversuch starten →','#damm');
    if(location.hash==='#damm')list.sort((a,b)=>Number(b.id==='levee-test')-Number(a.id==='levee-test'));
    list.forEach(card);
    if(location.hash==='#damm')cards.scrollIntoView({block:'start'});
    if(!list.length){
      add(cards,'p','Hier ist noch kein Eintrag für dieses Projekt vorhanden.');
      const anchors=add(cards,'div',undefined,'sources');
      link(anchors,'Alle Befunde','#result');link(anchors,'Alle Ideen','#idea');
    }
  }
}

async function json(url){
  const r=await fetch(url,{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10500)});
  if(!r.ok)throw Error('Quelle nicht erreichbar');
  return r.json();
}
async function compare(){
  refresh.disabled=true;
  summary.textContent='Öffentliche GitHub-Stände werden verglichen …';
  const api='https://api.github.com/';
  try{
    const found=new Map();
    for(let page=1;;page++){
      const rows=await json(api+'users/AlexanderR1991/repos?type=owner&per_page=100&page='+page);
      if(!Array.isArray(rows))throw Error('Unvollständig');
      for(const p of rows){
        if(p.private!==false||p.visibility!=='public'||p.owner?.login!=='AlexanderR1991'||
          !/^[a-zA-Z0-9._-]+$/.test(p.name)||p.name==='.'||p.name==='..')continue;
        found.set(p.name,{name:p.name,description:p.description,branch:p.default_branch});
      }
      if(rows.length<100)break;
    }
    if(!found.has('alexander-radke'))throw Error('Unvollständig');
    // Keep an on-demand visit well below a full GitHub API quota.
    const batch=[...found.values()].filter(p=>p.branch&&(!selection||p.name===selection)).slice(0,18);
    await Promise.allSettled(batch.map(async p=>{
      const c=await json(api+'repos/AlexanderR1991/'+encodeURIComponent(p.name)+'/commits/'+encodeURIComponent(p.branch));
      if(/^[a-f0-9]{40}$/.test(c?.sha)&&Number.isFinite(Date.parse(c.commit?.committer?.date))&&typeof c.commit.message==='string')
        Object.assign(p,{head:c.sha,date:c.commit.committer.date,subject:c.commit.message.split('\n')[0].slice(0,240)});
    }));
    live=found;if(mode==='repos')render();
  }catch{if(mode==='repos')summary.textContent='Vergleich nicht verfügbar. Der gespeicherte Index bleibt sichtbar.'}
  finally{refresh.disabled=false}
}
try{
  // One generated snapshot keeps the repository versions, results and
  // suggestions consistent even if the CDN still holds older individual files.
  const source=new URL('./network.json',import.meta.url);
  source.search=new URL(import.meta.url).search;
  index=await json(source);
  items=index.items;
  for(const p of index.repositories)if(p.name!=='alexander-radke')select.add(new Option(displayName(p.name),p.name));
  select.onchange=()=>change(mode,select.value);
  for(const b of buttons)b.onclick=()=>change(b.dataset.mode,selection);
  refresh.onclick=compare;
  window.addEventListener('hashchange',loadLocation);
  loadLocation();
}catch{
  summary.textContent='Das Labor konnte nicht geladen werden. Die Daten stehen unten als JSON bereit.';
}
