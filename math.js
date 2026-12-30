// Numbers come from fixed public snapshots. Only the solar model uses the clock.
// IRIS sunPosition is reproduced under the MIT license in NOTICE.txt.
const Calculations=(()=>{
  const commits={
  "VENUS": "ca9266cdbd8d1c82dd59d1af231bda7d7e0c49f0",
  "Vera": "60513cea30f5ea051d7be9f224db001f083b2c47",
  "November": "edbf3f3718ee3156b5aced77fd496dad1b4c9a8c",
  "IRIS": "099d86c9b6579971a67ae94425b42427b5a0253e",
  "GIZA": "d4b796f648e86d8ee1ec9eeab50bb12d9ae5d039",
  "TERRA": "d4664b13128ec53aa19c280144ac277a9d69dae6"
};
  const link=(repo,file)=>'https://github.com/AlexanderR1991/'+repo+'/blob/'+commits[repo]+'/'+file;
  const DEG=Math.PI/180, minute=60000, wrap=x=>((x+180)%360+360)%360-180;
// Approximate subsolar point, NOAA GML fractional-year method, UTC.
function sunPosition(now=Date.now()){
  const year=new Date(now).getUTCFullYear(), start=Date.UTC(year,0,1);
  const fraction=(now-start-43200000)/(Date.UTC(year+1,0,1)-start);
  const g=2*Math.PI*fraction;
  const c=Math.cos, s=Math.sin;
  const correction=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
  const decl=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
  return {lat:decl/DEG,lon:wrap(180-((now%86400000)/minute+correction)/4)};
}


  const {sin,cos,asin,sqrt,abs}=Math;
  const lat=29.976, lon=31.13;
  function solarAngle(ts){
    const sun=sunPosition(ts);
    const height=sin(DEG*lat)*sin(DEG*sun.lat)+cos(DEG*lat)*cos(DEG*sun.lat)*cos(DEG*(sun.lon-lon));
    return asin(Math.min(1,Math.max(-1,height)))/DEG;
  }
  function n(value,places=0){
    return value.toLocaleString('de-DE',{minimumFractionDigits:places,maximumFractionDigits:places}).replace('-','−');
  }
  const clock=h=>String(h).padStart(2,'0')+':00';
  function choose(n,k){
    let c=1;
    for(let j=1;j<=k;j++) c=c*(n-j+1)/j;
    return c;
  }
  const data={
    'vera-iris':{
      name:'Sonnenstand in Gizeh', variable:'Stunde · UTC', start:new Date().getUTCHours(), max:23,
      sources:[['Sonnenmodell',link('IRIS','docs/js/space.js')],['Ort',link('IRIS','docs/js/catalog.js#L119-L121')]],
      solve(i,now) {
        const midnight=Math.floor(now/86400000)*86400000;
        const altitudes=Array.from({length:25},(_,hour)=>solarAngle(midnight+hour*3600000));
        const value=altitudes[i];
        const stamp=new Date(midnight).toLocaleDateString('de-DE',{timeZone:'UTC'});
        return {altitudes,value,input:clock(i),expression:'α('+clock(i)+' UTC)',result:n(value,1)+'°',
          code:['sun(φ, λ, t)','asin(n · s)',n(value,1)+'°'],
          note:stamp+' um '+clock(i)+' UTC. Aus der Richtung zur Sonne und der Senkrechten in Gizeh ergibt sich die Sonnenhöhe. Negative Werte liegen unter dem Horizont. Näherung aus IRIS, ohne Lichtbrechung.'};
      }
    },
    'vera-november':{
      name:'Fünf offene Stimmen', variable:'Weitere Ja-Stimmen',start:2,max:5,
      sources:[['Modell',link('November','MOMENT.md#das-kleine-modell-hinter-den-balken')]],
      solve(i){
        const counts=Array.from({length:6},(_,k)=>choose(5,k)), value=counts[i];
        return {counts,value,input:i+' von 5',expression:'C(5, '+i+')',result:n(value)+' von '+n(2**5),
          code:['2⁵ = 32','k = '+i,'C(5,'+i+') = '+value],
          note:'Sechs Haushalte sagen Ja, einer Nein. Fünf Antworten fehlen. Für insgesamt '+(6+i)+' Ja-Stimmen '+(value===1?'passt eines':'passen '+value)+' der 32 möglichen Ja/Nein-Muster. Wie wahrscheinlich ein Muster ist, bleibt offen.'};
      }
    },
    'vera-venus':{
      name:'Überlappung im Radar',variable:'Versatz nach Osten',start:1,max:2,
      sources:[['Bildfenster',link('Vera','scripts/venus-figures.md#reproducing-the-view')]],
      solve(i){
        const shift=i*32, value=(320-shift)/320*100;
        return {shift,value,input:shift+' px',expression:'(320 − '+shift+') / 320',result:n(value)+' %',
          code:['N = 320','Δx = '+shift+' px',n(value)+' %'],
          note:'Zwei gleich große Fenster sind horizontal um '+shift+' Pixel versetzt. Bei nominell 75 m je Pixel sind das '+n(shift*75/1000,1)+' km. Die Schraffur zeigt die gemeinsame Fläche beider Fenster.'};
      }
    },
    'vera-giza':{
      name:'Dach der Königskammer',variable:'Dachbalken',start:1,max:8,
      sources:[['Petries Messreihe',link('GIZA','exchange/roof.v1.json')]],
      solve(i){
        const north=[224,455,525,491,539,448,581,627,233],south=[178,458,530,510,554,458,593,608,234];
        const value=(south[i]-north[i])*2.54;
        return {north,south,value,input:(i+1)+' von 9',expression:'('+south[i]+' − '+north[i]+') × 2,54',result:n(value,2)+' mm',
          code:['N = '+north[i],'S = '+south[i],'Δ = '+n(value,2)+' mm'],
          note:'Petrie maß die Breite an zwei Seiten in Zehntelzoll. Ein Schritt entspricht 2,54 mm. Am Südrand ist Balken '+(i+1)+' nach dieser Messreihe um '+n(abs(value),2)+' mm '+(value>0?'breiter':'schmaler')+' als am Nordrand.'};
      }
    },
    'iris-giza':{
      name:'Vom Plateau zu Cheops',variable:'Strecke',start:2,max:2,
      sources:[['IRIS-Punkt',link('IRIS','docs/js/catalog.js#L119-L121')],['Cheops',link('GIZA','site/giza-knowledge.json#L59-L62')]],
      solve(i){
        const radius=6371000,lat2=29.97918,lon2=31.134204;
        const dl=DEG*(lon2-lon),dp=DEG*(lat2-lat);
        const east=radius*dl*cos(DEG*(lat2+lat)/2),north=radius*dp;
        const distance=2*radius*asin(sqrt(sin(dp/2)**2+cos(lat*DEG)*cos(lat2*DEG)*sin(dl/2)**2));
        const value=[east,north,distance][i];
        return {east,north,distance,value,input:['Ost','Nord','Direkt'][i],expression:['R · Δλ · cos φ̄','R · Δφ','√(405² + 354²)'][i],approx:true,result:n(value)+' m',
          code:['Δx ≈ '+n(east)+' m','Δy ≈ '+n(north)+' m','d ≈ '+n(distance)+' m'],
          note:'IRIS markiert das Plateau, GIZA die Mitte der Cheopspyramide. Der direkte Abstand folgt aus der Großkreisformel. Das Dreieck zeigt die lokale Näherung mit gerundeten Kartenpunkten.'};
      }
    },
    'venus-giza':{
      name:'Abstand in Grundseiten',variable:'Pyramidenpaar',start:0,max:1,
      sources:[['Achsmaße',link('VENUS','research/giza.md#zwei-fast-gleiche-schritte')]],
      solve(i){
        const lengths=[486.88,453.98],sides=[230.35,215.26],value=lengths[i]/sides[i];
        return {lengths,sides,value,input:['Cheops → Chephren','Chephren → Mykerinos'][i],expression:n(lengths[i],2)+' / '+n(sides[i],2),approx:true,result:n(value,3),
          code:[n(lengths[i],2)+' m','÷ '+n(sides[i],2)+' m','≈ '+n(value,3)],
          note:'Teile den Abstand der Mittelpunkte durch die jeweilige erste Grundseite. Beide Paare liegen bei rund 2,11 Seitenlängen. Im ersten Radarvergleich erreichte keines der sieben Gebiete die Suchschwelle.'};
      }
    },
    'venus-terra':{
      name:'Höhenraster von Gizeh',variable:'Rasterweite',start:3,max:3,
      sources:[['Rastervergleich',link('VENUS','research/earth/README.md')]],
      solve(i){
        const [width,cols,rows,peak,col,row]=[[30,70,50,120.4,37,26],[75,28,20,111.4,15,11],[150,14,10,100.8,2,5],[300,7,5,99.2,1,3]][i];
        const value=cols*rows;
        return {cols,rows,col,row,value,input:width+' m',expression:cols+' × '+rows,result:n(value)+' Zellen',
          code:['Δ = '+width+' m',cols+' × '+rows,'N = '+n(value)],
          note:'Gleicher Ausschnitt, andere Rasterweite. Die markierte Zelle hat mit '+n(peak,1)+' m die höchste mittlere Geländeoberfläche. '+(i?'Das sind '+n(120.4-peak,1)+' m weniger als im 30-m-Raster. ':'')+'Grundlage sind irdische SRTM-Höhen.'};
      }
    },
    'giza-terra':{
      name:'Erkennung im Gelände',variable:'Simulierte Resthöhe',start:2,max:4,
      sources:[['Versuchsreihe',link('TERRA','README.md#gizeh--versuch-01')]],
      solve(i){
        const heights=[5,10,20,40,80],hits=[0,9,36,60,73],value=100*hits[i]/100;
        return {heights,hits,value,input:heights[i]+' m',expression:hits[i]+' / 100',result:n(value)+' %',
          code:['h = '+heights[i]+' m','N = 100','p = '+n(value)+' %'],
          note:'TERRA setzte das abgeflachte Cheops-Modell an 100 Stellen ins Gelände. Bei '+heights[i]+' m Resthöhe wurde es '+hits[i]+' Mal erkannt. Die Quote gilt für diesen Versuch mit vorgegebener Lage und Breite.'};
      }
    }
  };
  function evaluate(id,i=data[id].start,now=Date.now()){
    const item=data[id];
    if(!Number.isInteger(i)||i<0||i>item.max)throw RangeError('Ungültiger Messpunkt');
    const result=item.solve(i,now);
    result.formula=result.expression+(result.approx?' ≈ ':' = ')+result.result;
    return result;
  }
  return {data,evaluate,solarAngle};
})();
if(typeof module!=='undefined')module.exports=Calculations;
