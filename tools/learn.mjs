// Fixed public evidence only. Never import or execute another project's code.
import {readFile, writeFile, rename, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import {trial} from '../exchange/levee.mjs';

const owner='AlexanderR1991';
const readJSON=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
export const evidence=await readJSON('./fixtures/research.json');
const de=(n,d=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
const id=/^[a-f0-9]{40}$/;
function sourcePath({project,path,blob},heads){
  if(!/^[a-zA-Z0-9_-]+$/.test(project)||!id.test(heads[project])||!id.test(blob)||
      !/^[a-zA-Z0-9._/-]+$/.test(path)||path.includes('..'))throw Error('Fehlerhafter Quellenverweis.');
  return project+'/'+heads[project]+'/'+path;
}

export function blobID(bytes){
  return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}

// Extract numerical inputs as data, without executing the downloaded modules.
export function extract(files){
  const array=name=>JSON.parse(files.flow.match(new RegExp('const '+name+'=(\\[[^\\]]+\\])'))?.[1]??'null');
  const row=files.water.split('\n').find(line=>/^\| 310 m \| \d+ \//.test(line));
  return {
    giza:JSON.parse(files.giza).windows.map(r=>[r.length_m,r.centres,r.after_control]),
    terra:JSON.parse(files.terra).search.map(r=>[r.width,r.centres,r.cells]),
    water:row?.match(/\d+/g).map(Number),
    upper:array('oben'),lower:array('unten'),
    startDay:Number(files.flow.match(/const i=tag-(\d+)/)?.[1]),
    weight:Number(files.controls.match(/m\.probe\(24,([.\d]+),false\)/)?.[1])
  };
}

export async function verify({heads,sources,samples}=evidence,request=fetch){
  const files={};
  for(const [key,ref] of Object.entries(sources)){
    const url='https://raw.githubusercontent.com/'+owner+'/'+sourcePath(ref,heads);
    const response=await request(url,{signal:AbortSignal.timeout(15000),redirect:'error',credentials:'omit'});
    if(!response.ok)throw Error('Quelle nicht erreichbar ('+response.status+') '+ref.path);
    const bytes=Buffer.from(await response.arrayBuffer());
    if(blobID(bytes)!==ref.blob)throw Error('Datei unterscheidet sich vom Beleg '+key);
    files[key]=bytes.toString('utf8');
  }
  if(!isDeepStrictEqual(extract(files),samples))throw Error('Zahlen weichen von der Quelle ab.');
}

export function flowCheck({upper,lower,startDay,weight}){
  if(upper.length!==11||lower.length!==11||startDay!==21||
    ![...upper,...lower,weight].every(x=>Number.isFinite(x)&&x>=0)||weight>1)
    throw Error('Unvollständige Tagesreihe.');
  const rows=lower.slice(1).map((actual,i)=>{
    const error=Math.abs((1-weight)*upper[i]+weight*lower[i]-actual);
    const baseline=Math.abs(lower[i]-actual);
    return {day:startDay+i,error,baseline,gain:baseline-error};
  });
  const mean=(list,key)=>list.reduce((sum,row)=>sum+row[key],0)/list.length;
  const reduced=rows.map(drop=>{
    const keep=rows.filter(row=>row!==drop);
    return {day:drop.day,error:mean(keep,'error'),baseline:mean(keep,'baseline')};
  });
  const hardest=reduced.reduce((a,b)=>a.baseline-a.error<b.baseline-b.error?a:b);
  return {error:mean(rows,'error'),baseline:mean(rows,'baseline'),reduced,hardest};
}

export function build(inventory,{heads,sources,samples}=evidence){
  if(!Array.isArray(inventory.repositories))throw Error('Projektübersicht fehlt.');
  const current=new Map(inventory.repositories.map(row=>[row.name,row.head]));
  if(current.size!==inventory.repositories.length)throw Error('Doppelte Projekte im Index.');
  const items=[];
  function add(item,refs){
    const projects=[...new Set(refs.map(([key])=>sources[key].project))];
    const links=refs.map(([key,label,lines=''])=>{
      const ref=sources[key];
      const tail=sourcePath(ref,heads).replace('/','/blob/');
      return {label,url:'https://github.com/'+owner+'/'+tail+lines};
    });
    const changed=projects.filter(name=>heads[name]!==current.get(name));
    if(changed.length)item.limit='Neu prüfen · '+changed.join(', ')+' im Index geändert oder fehlend. '+item.limit;
    items.push({...item,projects,sources:links});
  }
  const same=sources.giza.blob===sources.venus.blob;
  const widths=samples.terra.filter(([w,n,c])=>samples.giza.some(
    ([width,centres,cells])=>width===w&&centres===n&&cells===c));
  add({
    id:'shared-relief',kind:'result',
    title:same?'Zwei Ablagen, ein Ergebnis':'Zwei Fassungen des Blindtests',
    observation:(same?'GIZA und VENUS speichern dieselbe Ergebnisdatei ('+sources.giza.blob.slice(0,8)+').':
      'Die Ergebnisdateien in GIZA und VENUS unterscheiden sich.')+
      ' Bei '+widths.length+' von '+samples.terra.length+' Suchbreiten stimmen in GIZA und TERRA die Zahlen der Prüfpunkte und Trefferzellen überein.',
    question:'Welche Treffer bleiben, wenn wir die gemeinsame SRTM-Höhenkarte weglassen?',
    test:'Die gleichen Fenster auf einem unabhängig vermessenen Höhenmodell prüfen. Treffer nach Ort und Breite vergleichen.',
    limit:'Gleiche Zählwerte verraten noch nichts über die Lage der Treffer. Mehrere Kopien zählen als ein Beleg.'
  },[['giza','GIZA · Blindtest'],['venus','VENUS · Blindtest'],['terra','TERRA · Raster'],['survey','Herkunft der Höhen','#L19-L27'],['origin','Vera · Quellenprobe','#L5-L22']]);

  const q=flowCheck(samples),d=q.hardest;
  add({
    id:'mulde',kind:'result',title:'Wie viel zählt ein einziger Tag?',
    observation:'Zehn Tagespaare an der Mulde im Dezember 2023. Der mittlere absolute Fehler liegt beim Modell bei '+de(q.error,3)+' m³/s, beim Fortschreiben bei '+de(q.baseline)+' m³/s.',
    question:'Bleibt der Vorteil, wenn wir jeweils ein Tagespaar weglassen?',
    test:(d.error<d.baseline?'Ja. Am kleinsten ist der Vorsprung':'Der Vorteil verschwindet')+' ohne den Vergleich vom '+d.day+'. zum '+(d.day+1)+'. Dezember. Dann liegen die Fehler bei '+de(d.error)+' und '+de(d.baseline)+' m³/s.',
    limit:'Ein Hochwasser mit überlappenden Tagespaaren. Die Mischung aus '+de((1-samples.weight)*100,0)+' % oberem und '+de(samples.weight*100,0)+' % unterem Durchfluss in einem zweiten Zeitraum testen. Keine Grundlage für Warnungen.'
  },[['flow','November · Tagesmittel','#L1-L18'],['controls','Gewichtung','#L8-L14'],['origin','Vera · Quellenprobe','#L5-L22']]);

  const ridge=trial();
  add({
    id:'levee-test',kind:'result',title:'Wenn ein Damm im Raster verschwindet',
    observation:'Modellversuch aus TERRA und November. In '+ridge.coarse.length+' von 8 Lagen lässt das grobe Raster Wasser durch einen geschlossenen Damm. Mit halbierter Zellbreite passiert das in '+ridge.fine.length+' von 8 Lagen.',
    question:'Wie kann bei unveränderter Dammhöhe ein Durchgang entstehen?',
    test:'Liegt die Mitte des Damms auf einer Zellgrenze, entfallen auf beide Zellen je 3 von 8 Breitenanteilen. Der Höhenmittelwert 0,375 liegt unter dem Modellpegel 0,5. Wasser kann beide Zellen erreichen.',
    limit:'Künstliches Gelände. Mit einer echten Lücke erkennt das grobe Raster '+ridge.control.length+' von 8 und das feine '+ridge.fineControl.length+' von 8 Durchgängen. Die acht Lagen sind gewählte Testfälle. Daraus lässt sich kein reales Risiko ableiten.',
    experiment:{path:'exchange/levee.mjs',url:'https://alexanderr1991.github.io/alexander-radke/labor.html#damm',crossingOffsets:ridge}
  },[['model','TERRA · Rasterlagen','#L39-L45'],['flow','November · Nachbarzellen','#L19-L33']]);

  const [depth,hits,coast,inside,inland,,mid,,wet]=samples.water;
  add({
    id:'coasts',kind:'idea',title:'Wo beginnt die Küste?',
    observation:'Im Venusmodell mit '+depth+' m globaler Wasserschicht füllen sich auch isolierte Senken. An der Modellküste erreichen '+hits+' von '+coast+' Radarfeldern die Schwelle, im Inland '+inside+' von '+inland+'.',
    question:'Welche Felder wechseln die Gruppe, wenn nur das größte zusammenhängende Gewässer zählt?',
    test:'Den Pegel festhalten und für '+(coast+inland+mid+wet)+' Felder die Entfernung neu berechnen. Wie in November zuerst vier Nachbarzellen zulassen, dann acht. Die Karte bei 0° und 360° verbinden.',
    limit:'Gedankenexperiment auf heutigem Relief. Die Sensitivität der Einteilung sagt nichts über frühere Ozeane aus.'
  },[['water','VENUS · Senken','#L21-L32'],['water','Radarfelder','#L54-L73'],['flow','November · Flächen verbinden','#L19-L35']]);

  add({
    id:'levee',kind:'idea',title:'Was ändert ein schräger Damm?',
    observation:'Bei einem geraden Damm erzeugt die Zellmittelung im Labor einen falschen Durchgang. TERRA variiert auch die Drehung seiner Testprofile.',
    question:'Bleibt der Vorteil des feineren Rasters erhalten, wenn der Damm schräg durch die Zellen läuft?',
    test:'Den Damm in 15°-Schritten drehen und bis an die Ränder verlängern. Acht Rasterlagen je Winkel vergleichen. Mit und ohne echte Lücke vier oder acht Nachbarn zulassen.',
    limit:'Vorschlag für einen Test mit künstlichem Gelände. Keine Aussage über einen realen Damm.'
  },[['model','TERRA · Rasterlagen','#L39-L45'],['controls','November · Schwelle','#L16-L22']]);
  return {version:1,items};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  if(args.some(a=>a!=='--verify'))throw Error('Aufruf mit node tools/learn.mjs [--verify]');
  if(args.includes('--verify'))await verify();
  const result=build(await readJSON('../inventory.json'));
  const dest=fileURLToPath(new URL('../insights.json',import.meta.url)),tmp=dest+'.'+process.pid+'.tmp';
  await writeFile(tmp,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  try{await rename(tmp,dest)}finally{await rm(tmp,{force:true})}
  console.log(result.items.length+' Einträge, '+result.items.filter(i=>i.limit.startsWith('Neu prüfen')).length+' zur erneuten Prüfung.');
}
