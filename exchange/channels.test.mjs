import test from 'node:test';
import assert from 'node:assert/strict';
import {createChannels} from './channels.mjs';

const at = Date.UTC(2026,11,30,10,30), minute = 60_000;
const target = {lat:29.97918,lon:31.134204};
const city = {id:'weather-giza',lat:30.01,lon:31.21};
const newsUrl = 'https://raw.githubusercontent.com/AlexanderR1991/IRIS/weltnews/news.json';

function forecast(change={}) {
  return {
    latitude:30.00,longitude:31.19,
    current:{time:at/1000,temperature_2m:18,wind_speed_10m:10,relative_humidity_2m:36,precipitation:0,interval:900,...change},
    current_units:{time:'unixtime',temperature_2m:'°C',wind_speed_10m:'km/h',relative_humidity_2m:'%',precipitation:'mm',interval:'seconds'}
  };
}
function local(name,api,read) {
  return createChannels({
    now:()=>at,
    load:async key=>{assert.equal(key,name);return api},
    read:async (url,signal)=>{assert.ok(!signal.aborted);return read(url)}
  });
}
function weatherFixture(data){
  const api = {
    weatherPlaces:[{id:'other'},city],
    parseWeather(rows,clock){
      assert.equal(clock,at);
      assert.equal(rows.length,1);
      const [row]=rows;
      assert.equal(row.location_id,1);
      return {points:[{id:city.id,time:row.current.time*1000}]};
    }
  };
  return local('weather',api,href=>{
    const url=new URL(href);
    assert.equal(url.origin,'https://api.open-meteo.com');
    assert.equal(url.searchParams.get('latitude'),'30.01');
    assert.equal(url.searchParams.get('longitude'),'31.21');
    return data;
  }).weather(target);
}

test('One Open-Meteo cell maps to the correct city in the full IRIS catalogue',async()=>{
  const result=await weatherFixture(forecast());
  assert.deepEqual([result.at,result.temp,result.wind,result.humidity,result.precip,result.minutes],[at,18,10,36,0,15]);
  assert.equal(result.lat,city.lat);
  assert.ok(result.km>8 && result.km<8.2);
  assert.ok(result.gridKm<result.km);
});
test('Weather missing data, wrong units, stale timestamps and mismatched cells stay distinct from zero',async()=>{
  const item=forecast({interval:0,relative_humidity_2m:null});
  item.current_units.wind_speed_10m='mph';
  const w=await weatherFixture(item);
  assert.deepEqual([w.wind,w.humidity,w.precip,w.minutes],[null,null,null,null]);
  for (const invalid of [{...forecast(),latitude:0},{...forecast(),location_id:42},forecast({time:at/1000-3600}),forecast({temperature_2m:null})])
    await assert.rejects(weatherFixture(invalid));
});

test('Quakes are measured from Cheops, sorted by distance, restricted to the USGS day feed',async()=>{
  const base={...target,mag:2.5,depth:5,time:at-10*minute,url:'https://earthquake.usgs.gov/earthquakes/eventpage/test'};
  const points=[{...base,lat:32,mag:4},base,{...base,lat:33},{...base,mag:2.49},{...base,url:'https://invalid.example/'},{...base,time:at-25*60*minute}];
  const api={fetchQuakes:async({signal})=>{assert.ok(!signal.aborted);return {updated:at,points}}};
  const {quakes}=local('feeds',api);
  const out=await quakes(target);
  assert.deepEqual([out.at,out.radius,out.items.length,out.items[0].km],[at,300,2,0]);
  assert.ok(out.items[1].km>220 && out.items[1].km<230);
  api.fetchQuakes=async()=>({updated:at,points:[]});
  assert.deepEqual((await quakes(target)).items,[]);
  api.fetchQuakes=async()=>({updated:at-61*minute,points:[]});
  await assert.rejects(quakes(target));
});

test('A valid news index may have no relevant leads. Geography alone and archaeology alone are both insufficient',async()=>{
  const make=(title,id,extra={})=>({title,source:'feed',date:new Date(at-id*minute).toISOString(),url:'https://news.example/'+id,...extra});
  const snapshot={generatedAt:new Date(at).toISOString(),feeds:new Map([['feed',{name:'Example'}]]),
    items:[make('China archaeology finds',1),make('New roads in Giza',2),make('Egypt museum opening',3),
      make('Excavations at the pyramids of Mexico',4),make('Pyramid scheme discovered in Giza',5)]};
  const api={indexURL:newsUrl,sanitize:(data,clock)=>{assert.equal(clock,at);return data}};
  const {news}=local('news',api,url=>{assert.equal(url,newsUrl);return snapshot});
  assert.deepEqual((await news(target)).items,[]);
  snapshot.items.push(make('New chamber inside the Great Pyramid of Giza',7),make('Ausgrabung in Gizeh',6),
    make('Scan der Cheopspyramide',8),make('Museum excavation',9,{...city,scope:'place',place:'Gizeh'}),
    make('Museum in Giza',10,{url:'javascript:void(0)'}),make('Museum in Giza',11,{url:'https://x:y@news.example/'}),
    make('Museum in Giza',12,{url:'https://127.0.0.1/'}),make('Museum in Giza',13,{date:'2000-01-01'}),
    make('Museum in Giza',9),make('Museum in Giza',14,{source:'unknown'}));
  const result=await news(target);
  assert.deepEqual(result.items.map(p=>p.url),[6,7,8,9].map(n=>'https://news.example/'+n));
  assert.equal(result.items[0].source,'Example');
  snapshot.generatedAt='2000-01-01';
  await assert.rejects(news(target));
});

test('IRIS subsolar positions give clockwise compass azimuth and metres of shadow per metre of height',async()=>{
  const sun=(lat,lon)=>local('space',{sunPosition:t=>{assert.equal(t,at);return {lat,lon}}}).sun({lat:0,lon:0},at);
  const east=await sun(0,45);
  assert.equal(east.azimuth,90);
  assert.ok(Math.abs(east.elevation-45)<1e-8 && Math.abs(east.shadow-1)<1e-8);
  assert.equal((await sun(0,-45)).azimuth,270);
  assert.equal((await sun(-45,0)).azimuth,180);
  assert.equal((await sun(0,90)).shadow,null);
  assert.equal((await sun(0,135)).shadow,null);
});
test('A failing or late data source cannot suppress the other channels',async()=>{
  const channels=createChannels({timeout:25,load:async name=>{
    if(name==='weather')throw Error('offline');
    if(name==='space')return {sunPosition:()=>target};
    return new Promise(()=>{});
  }});
  const ctrl=new AbortController();
  const result=channels.news(target,ctrl.signal);ctrl.abort();
  await assert.rejects(result,{name:'AbortError'});
  await assert.rejects(channels.weather(target),/offline/);
  await assert.rejects(channels.quakes(target),{name:'TimeoutError'});
  assert.equal((await channels.sun(target,at)).elevation,90);
});
