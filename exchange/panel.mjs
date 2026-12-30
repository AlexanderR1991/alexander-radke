import {sun,weather,quakes,news} from './channels.mjs';

const register='https://alexanderr1991.github.io/GIZA/giza-knowledge.json';
const pinned='https://github.com/AlexanderR1991/GIZA/blob/d4b796f648e86d8ee1ec9eeab50bb12d9ae5d039/site/giza-knowledge.json#L59-L62';
const iris='https://github.com/AlexanderR1991/IRIS/blob/main/docs/js/';
const day=86400000;
export function cheops(p){
  if(p?.id!=='khufu'||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||
    Math.abs(p.lat-29.97918)>.01||Math.abs(p.lon-31.134204)>.01)throw Error('Missing Cheops anchor');
  return {id:p.id,lat:p.lat,lon:p.lon,source:p.source===pinned?pinned:register};
}
export async function targetFromGiza(){
  try{
    const r=await fetch(register,{credentials:'omit',signal:AbortSignal.timeout(6000)});
    if(!r.ok)throw Error('Catalog unavailable');
    return cheops((await r.json()).places.find(p=>p.id==='khufu'));
  }catch{
    return cheops({id:'khufu',lat:29.97918,lon:31.134204,source:pinned});
  }
}
export function sceneURL(target,date){
  const {lat,lon}=cheops(target);
  // WMS 1.1.1 uses lon,lat axes. Approx. 116 × 71 km at this latitude.
  const box=[lon-.6,lat-.32,lon+.6,lat+.32].map(x=>x.toFixed(5)).join(',');
  return 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'+new URLSearchParams({
    SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',SRS:'EPSG:4326',BBOX:box,
    WIDTH:640,HEIGHT:394,LAYERS:'MODIS_Terra_CorrectedReflectance_TrueColor',
    STYLES:'',FORMAT:'image/png',TRANSPARENT:'TRUE',TIME:date
  });
}
function add(parent,tag,copy,cls){
  const e=document.createElement(tag);
  if(copy!==undefined)e.textContent=copy;
  if(cls)e.className=cls;
  parent.append(e);
  return e;
}
function link(p,label,href){
  const el=add(p,'a',label+' ↗');el.href=href;el.target='_blank';el.rel='noopener noreferrer';return el;
}
function photo(url,signal){
  return new Promise((resolve,reject)=>{
    const image=new Image();
    const timer=setTimeout(()=>end(false),6000);
    function stop(){end(false)}
    function end(ok){
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
      image.onload=image.onerror=null;
      if(ok)resolve(image);
      else {image.removeAttribute('src');reject(Error('Missing scene'))}
    }
    image.onload=()=>{
      if(image.naturalWidth!==640||image.naturalHeight!==394)return end(false);
      try{
        const canvas=document.createElement('canvas');
        canvas.width=32;canvas.height=20;
        const c=canvas.getContext('2d');
        c.drawImage(image,0,0,32,20);
        const data=c.getImageData(0,0,32,20).data;
        let lo=255,hi=0,samples=0;
        for(let i=0;i<data.length;i+=4){
          if(data[i+3]<128||data[i]+data[i+1]+data[i+2]<10)continue;
          lo=Math.min(lo,data[i]);hi=Math.max(hi,data[i]);samples++;
        }
        end(samples>80&&hi-lo>3);
      }catch{end(false)}
    };
    image.onerror=stop;
    image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
    signal.addEventListener('abort',stop,{once:true});image.src=url;
  });
}

// A missing pass is normal. Return the date actually loaded, never relabel an image.
export async function sceneNear(target,at,offset,signal,load=photo){
  const attempts=[];
  for(let delta=0;delta<4;delta++){
    if(signal.aborted)break;
    const date=new Date(at-day*(offset+delta)).toISOString().slice(0,10);
    const url=sceneURL(target,date);
    attempts.push(date);
    try{
      const image=await load(url,signal);
      return {scene:{date,url,loaded:true,attempts},image};
    }catch{ /* Try the previous pass. */ }
  }
  const date=attempts[0];
  return {scene:{date,url:date?sceneURL(target,date):null,loaded:false,attempts},image:null};
}

// When recent coverage is missing, compare two older scenes. Keep the failed
// requests in the export and display the change in period next to the slider.
export async function scenePair(target,at,signal,load=photo){
  const pair=await Promise.all([32,2].map(n=>sceneNear(target,at,n,signal,load)));
  const missing=pair.filter(p=>!p.image);
  if(missing.length!==1||signal.aborted)return {pics:pair,unavailable:[]};
  const previous=await sceneNear(target,at,62,signal,load);
  if(previous.image)return {pics:[previous,...pair.filter(p=>p.image)],unavailable:[missing[0].scene]};
  return {pics:pair,unavailable:[previous.scene]};
}

// Identical reader inside GIZA and on the network edge. The host can close the
// reader at any time. Nothing is written back to the archaeological catalogue.
export function mount(parent,p,en=false){
  const target=cheops(p),root=parent.attachShadow({mode:'open'});
  const t=(de,eng)=>en?eng:de;
  const number=(x,digits=1)=>x.toLocaleString(en?'en-GB':'de-DE',{maximumFractionDigits:digits});
  const stamp=ms=>new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC';
  const css=add(root,'link');css.rel='stylesheet';css.href=new URL('./panel.css',import.meta.url);
  const el=add(root,'div',undefined,'frame');
  const bar=add(el,'div',undefined,'bar');
  add(bar,'b',t('CHEOPS  /  BEOBACHTUNGEN','KHUFU  /  OBSERVATIONS'));
  const load=add(bar,'button',t('Aktualisieren','Refresh'));
  const source=add(el,'div',undefined,'origin');
  link(source,target.source===pinned?t('Gesicherter Kartenstand','Saved location'):t('GIZA-Ortsregister','GIZA gazetteer'),target.source);
  add(source,'span',target.lat+'° N · '+target.lon+'° E');
  const body=add(el,'div');
  const footer=add(el,'div',undefined,'bar');
  const counts=add(footer,'small');counts.setAttribute('role','status');
  const save=add(footer,'button',t('JSON laden','Save JSON'));
  let current,report;
  save.onclick=()=>{
    const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='IRIS-GIZA-'+report.requestedAt.slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  function row(title,label,url){
    const block=add(body,'section'),line=add(block,'div',undefined,'bar');
    add(line,'strong',title);link(line,label,url);
    const copy=add(block,'div',t('Abruf läuft …','Loading …'),'copy');
    return copy;
  }
  async function refresh(){
    current?.abort();
    current=new AbortController();
    const signal=current.signal,at=Date.now();
    const data={};
    report={schema:'iris-giza/v1',requestedAt:new Date(at).toISOString(),target,
      units:'UTC ms, degrees clockwise from north, km, m shadow per 1 m pole, °C, km/h, mm per interval in minutes, % RH',
      sources:{sun:iris+'space.js',weather:'https://open-meteo.com/en/docs',weatherLicense:'https://creativecommons.org/licenses/by/4.0/',
        quakes:'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
        news:'https://raw.githubusercontent.com/AlexanderR1991/IRIS/weltnews/news.json',
        satellite:'NASA EOSDIS GIBS · MODIS Terra True Color'},channels:data};
    body.replaceChildren();
    save.disabled=true;
    counts.textContent=t('Quellen werden geprüft …','Checking sources …');
    async function read(key,block,work,format){
      try{
        const value=await work();
        if(signal.aborted)return;
        block.replaceChildren();format(block,value);
        data[key]={status:'ok',...value};
        if(value.at)add(block,'small',stamp(value.at));
      }catch{
        if(signal.aborted)return;
        data[key]={status:'unavailable'};
        block.textContent=t('Keine geprüften Daten verfügbar.','No validated data available.');
        block.classList.add('missing');
      }
    }
    const jobs=[];
    const solar=row(t('Sonne über Cheops','Sun over Khufu'),'IRIS',iris+'space.js');
    jobs.push(read('sun',solar,()=>sun(target,at),(b,x)=>{
      const dial=add(b,'div',undefined,'solar');
      const face=add(dial,'div','N','face');face.setAttribute('aria-hidden','true');
      face.style.setProperty('--deg',x.azimuth+'deg');
      const right=add(dial,'div');
      add(right,'em',number(x.elevation)+'° '+t('Höhe','elevation'));
      add(right,'div',t('Azimut ','Azimuth ')+number(x.azimuth)+'°');
      add(right,'div',x.shadow===null?t('Sonne unter dem Horizont','Sun below horizon'):
        number(x.shadow,2)+t(' m Schatten je Meter Stabhöhe',' m shadow per metre of pole height'));
      add(b,'small',t('Rechenmodell für heute auf ebener Fläche. Keine historische Ausrichtung.','Present-day model over level ground. No inference about ancient alignment.'));
    }));
    const met=row(t('Wettermodell','Modelled weather'),'Open-Meteo',report.sources.weather);
    jobs.push(read('weather',met,()=>weather(target,signal),(b,x)=>{
      const fields=[number(x.temp)+' °C'];
      if(x.wind!==null)fields.push(number(x.wind)+' km/h '+t('Wind','wind'));
      if(x.humidity!==null)fields.push(number(x.humidity)+' % '+t('Feuchte','humidity'));
      if(x.precip!==null)fields.push(number(x.precip,2)+' mm / '+x.minutes+' min');
      add(b,'em',fields.join(' · '));
      add(b,'small',t('IRIS-Stadtpunkt in ','IRIS city point ')+number(x.km)+t(' km Entfernung. Modellzelle ',' km away. Model cell ')+number(x.gridKm)+t(' km von Cheops. Keine Messung am Stein.',' km from Khufu. No on-site measurement.'));
      link(b,'CC BY 4.0',report.sources.weatherLicense);
    }));
    const seismic=row(t('Beben · 300 km','Quakes · 300 km'),'USGS',report.sources.quakes);
    jobs.push(read('quakes',seismic,()=>quakes(target,signal),(b,x)=>{
      add(b,'em',x.items.length+t(' im Katalog · M ≥ 2,5 · 24 h',' in catalogue · M ≥ 2.5 · 24 h'));
      for(const q of x.items.slice(0,3))link(b,'M '+number(q.mag)+' · '+number(q.km,0)+' km · '+stamp(q.time),q.url);
      add(b,'small',t('Entfernung zum Epizentrum. Daraus folgt keine Aussage über Schäden.','Epicentral distance alone cannot establish damage.'));
    }));
    const headlines=row(t('Archäologie in Gizeh','Archaeology in Giza'),'IRIS Weltnews',iris+'news.js');
    jobs.push(read('news',headlines,()=>news(target,signal),(b,x)=>{
      add(b,'em',x.items.length?t('Hinweise zur Prüfung','Leads to check')+' · '+x.items.length:t('Keine passenden Titel im Index','No matching headlines in this index'));
      for(const item of x.items.slice(0,3))link(b,item.source+' · '+item.title,item.url);
      add(b,'small',t('Orts- und Themenfilter für Titel aus bis zu 31 Tagen. Hinweise brauchen unabhängige Quellen.','Place and topic filter on titles up to 31 days old. Leads need independent sources.'));
    }));
    const images=row(t('Niltal im Vergleich','Compare the Nile Valley'),'NASA GIBS','https://worldview.earthdata.nasa.gov/?v=30.53,29.66,31.73,30.30');
    const {pics,unavailable}=await scenePair(target,at,signal);
    if(signal.aborted)return;
    const scenes=pics.map(p=>p.scene);
    const valid=scenes.filter(p=>p.loaded).length;
    data.satellite={status:valid===2?'ok':valid===1?'partial':'unavailable',scenes,unavailable};
    images.replaceChildren();
    if(valid){
      const frame=add(images,'div',undefined,'compare');
      pics.forEach((p,i)=>{
        if(!p.image)return;
        p.image.alt='MODIS Terra · '+scenes[i].date;frame.append(p.image);
      });
      if(valid===2){
        const slider=add(images,'input');slider.type='range';slider.value=50;
        slider.setAttribute('aria-label',t('Bildgrenze verschieben','Slide image divider'));
        slider.oninput=()=>frame.style.setProperty('--split',slider.value+'%');
      }
    }else add(images,'div',t('Keine prüfbaren Bilddaten verfügbar.','No usable imagery available.'),'missing');
    const legends=add(images,'div',undefined,'bar');
    scenes.forEach(p=>link(legends,p.date+(p.loaded?'':t(' · fehlt',' · unavailable')),p.url));
    if(valid===2&&unavailable.length)add(images,'small',t('Archivvergleich · Für den Zeitraum um ','Archive comparison · No usable imagery around ')+unavailable[0].date+t(' fehlt ein brauchbares Bild. Wir zeigen ein früheres Bild zum Vergleich.','. An earlier pass is shown instead.'));
    else if(scenes.some(s=>s.attempts.length>1))add(images,'small',t('Bei Bildlücken prüfen wir bis zu drei frühere Tage. Die Daten am Bild zeigen die tatsächliche Auswahl.','For gaps we check up to three earlier days. Labels show the selected dates.'));
    add(images,'small',t('NASA EOSDIS · MODIS Terra. Wolken und Dunst können Unterschiede vortäuschen. Die Auflösung reicht nicht für einzelne Steine.','NASA EOSDIS · MODIS Terra. Clouds and haze may mimic changes. Individual stones cannot be resolved.'));
    await Promise.all(jobs);
    if(signal.aborted)return;
    const n=Object.values(data).filter(x=>x.status==='ok').length;
    counts.textContent=n+t(' von 5 vollständig',' of 5 complete');save.disabled=false;
  }
  load.onclick=refresh;
  refresh();
  return ()=>current?.abort();
}
