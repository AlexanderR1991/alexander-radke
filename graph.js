/* The public research projects. The coordinates are proportions of the stage,
   with separately composed landscape and portrait views. */
const Network = (() => {
  const account = 'https://github.com/AlexanderR1991';
  const pages = 'https://alexanderr1991.github.io/';
  const projects = [
    {
      id: 'vera', name: 'Vera', category: 'Offene KI', color: '#79bcff',
      wide: [.49,.476], tall: [.5,.407], size: 1.72, page:'Vera/de/',
      brief: 'Lässt Thesen, Belege und Gegenargumente nebeneinander prüfen.',
      intro: 'Was würde deine Meinung ändern? Bei Vera kannst du Antworten prüfen, Einwände formulieren und nachvollziehen, wie sich ein Urteil verändert.',
      path: 'Vera/de/open-source-forschung/', action: 'Forschung erkunden'
    },
    {
      id: 'iris', name: 'IRIS', category: 'Weltbeobachtung', color: '#b077ff',
      wide: [.16,.693], tall: [.823,.221], size: 1.03, page: 'IRIS/',
      brief: 'Verortet Umweltdaten und Nachrichten auf der Weltkarte.',
      intro: 'Wo lässt sich die Welt beobachten? Von der Erde bis in die Straße kannst du den Kartenausschnitt eingrenzen. Vera Weltnews legt passende Schlagzeilen und ihre Quellen zum Vergleich nebeneinander.',
      path: 'IRIS/#site-giza', action: 'Gizeh anfliegen'
    },
    {
      id: 'november', name: 'November', category: 'Zivile Rettung', color: '#ff5d70',
      wide: [.132,.272], tall: [.177,.221], size: .98, page:'November/',
      brief: 'Verknüpft Kameraperspektiven für die zivile Rettung.',
      intro: 'Drei Kameras sehen dieselbe Fensterecke. November zeigt, wie Rettungskräfte aus verschiedenen Blickwinkeln einen Ort bestimmen und eine Sichtung überprüfen können.',
      path: 'November/#brand', action: 'Ins Visier schauen'
    },
    {
      id: 'venus', name: 'VENUS', category: 'Planetenforschung', color: '#ff9854',
      wide: [.725,.175], tall: [.188,.625], size: 1.015, page:'VENUS/',
      brief: 'Sucht und prüft geometrische Muster im Magellan-Radar.',
      intro: 'Wie sähe Gizeh im Radar einer Raumsonde aus? VENUS sucht in Magellan-Aufnahmen nach regelmäßigen Formen und prüft sie aus anderen Blickwinkeln. Bisher gibt es keinen belastbaren Hinweis auf Bauwerke.',
      path:'VENUS/#radar', action:'Radarbilder untersuchen'
    },
    {
      id: 'giza', name: 'GIZA', category: 'Archäologie', color: '#ffce67',
      wide: [.726,.787], tall: [.80,.625], size: 1.045, page:'GIZA/',
      brief: 'Rekonstruiert das Plateau von Gizeh aus Messungen.',
      intro: 'Warum wirkt die Chephren-Pyramide höher als die Cheopspyramide? Auf der Karte und im 3D-Modell von Gizeh kannst du Gelände, Höhen und Abstände selbst vergleichen.',
      path:'GIZA/plateau.html', action:'Plateau in 3D öffnen'
    },
    {
      id: 'singularity', name: 'SINGULARITY', repoName: 'Singularity', category: 'Linux-Spielplatz', color: '#54dcea',
      wide: [.31,.138], tall: [.50,.087], size: .82, page:'Singularity/',
      path:'Singularity/de/vera-os/', action:'Linux-Bauplan öffnen',
      brief: 'Ein offener Spielplatz für einen gemeinsam entwickelten Linux-Desktop.',
      intro: 'Was passiert, wenn der Rechner nach einem Update nicht mehr startet? Im Browser kannst du mit Beispieldaten die Rückkehr zur vorherigen Version testen und prüfen, wann eine App erneut um Zugriff bitten muss.'
    },
    {
      id: 'terra', name: 'TERRA', category: 'Geländeanalyse', color: '#45e5b2',
      wide: [.877,.455], tall: [.49,.848], size: 1.025,
      brief: 'Prüft, welche Strukturen im Höhenmodell erkennbar bleiben.',
      intro: 'Wie viel von einer Pyramide lässt sich noch erkennen, wenn ihre Spitze fehlt? TERRA testet an Höhenmodellen der Erde, wann ein Bauwerk kaum noch von einem Hügel zu unterscheiden ist.',
      study:'research/gizeh-01.md', action:'Versuch in Gizeh lesen'
    }
  ];
  for (const p of projects) {
    // Product names can change independently of GitHub repository names.
    p.repoName ??= p.name;
    p.repo = account + '/' + p.repoName;
    if (p.page) p.site = pages + p.page;
    if (p.path) p.url = pages + p.path;
    if (p.study) p.url = p.repo + '/blob/main/' + p.study;
  }
  const byId = Object.fromEntries(projects.map(p => [p.id, p]));
  const connections = [
    ['vera','singularity', {from:null, relation:'family',kind:'Zugehörigkeit',payload:'Linux-Experimente aus Vera'},
      'Ein Spielplatz für Linux',
      'SINGULARITY führt die Desktop-Experimente aus Vera im eigenen Linux-Labor fort. Die gestrichelte Linie zeigt, woher der Versuch stammt. Es werden keine Messwerte übertragen.',
      'Singularity/blob/main/README.md',[.22,.19],[.24,.23]],
    ['vera','iris', {from:'vera', kind:'Methode', payload:'Quellenprobe für Vera Weltnews'},
      'Was bleibt ohne die erste Quelle?',
      'IRIS nutzt Veras Quellenprobe als Vorbild. Vera Weltnews legt Schlagzeilen nebeneinander und prüft, welche weiteren Titel nach Abzug ähnlicher Formulierungen und gleicher Mediengruppen bleiben.',
      'IRIS/blob/main/sources/VERA.md', [.07,-.24], [.11,-.26]],
    ['vera','november', {from:null, kind:'Gedankenexperiment', payload:'Argumente zu einer Einsatzentscheidung'},
      'Eine Entscheidung im Einsatz',
      'Im Gedankenexperiment „The Frozen Moment“ diskutieren Vera und November nach jeder Entscheidung die Argumente beider Seiten.',
      'November/blob/main/README.md#the-frozen-moment', [-.092,-.088], [-.085,.27]],
    ['vera','venus', {from:'venus', kind:'Auswertung', payload:'Radardaten als Grundlage für neun Abbildungen'},
      'Vom Radar zur Ausstellung',
      'Vera zeigt neun Illustrationen aus den Daten von VENUS. Für die Ausstellung ist festgehalten, aus welchem Stand der Radarauswertung sie stammen.',
      'Vera/blob/main/scripts/venus-figures.md', [-.19,-.12], [.25,.04]],
    ['vera','giza', {from:'giza', kind:'Messdaten · JSON', payload:'Dachbalken der Königskammer'},
      'Das Dach der Königskammer',
      'GIZA stellt die Messwerte zu den Dachbalken der Königskammer für Vera bereit. So lässt sich eine Aussage im Forschungsarchiv bis zu den Messungen zurückverfolgen.',
      'GIZA/blob/main/exchange/roof.v1.json', [-.06,.08], [-.25,-.04]],
    ['iris','giza', {from:'iris',relation:'observations',kind:'Ortsdaten',payload:'Sonnenstand, Wetter, Erdbeben und Weltnews für Gizeh'},
      'Heute über Gizeh',
      'IRIS liefert den Sonnenstand und prüft Wetter, Erdbeben und Meldungen. GIZA liefert den Bezugspunkt Cheops. Wenn beide Aufnahmen vorliegen, lässt sich das Niltal auf zwei NASA-Bildern vergleichen.',
      'IRIS/blob/main/docs/js/space.js', [.182,.16], [-.312,-.157]],
    ['venus','giza', {from:'giza', kind:'Referenz', payload:'Anordnung der drei Pyramiden für den Radarvergleich'},
      'Drei Pyramiden als Vergleich',
      'GIZA rekonstruiert die Lage der drei großen Pyramiden. VENUS prüft, wie gut sich ihre Anordnung in einem groben Radarbild wiedererkennen ließe.',
      'VENUS/blob/main/README.md', [-.35,-.11], [.135,.125]],
    ['venus','terra', {from:null, kind:'Vergleich', payload:'Dasselbe Höhenmodell in vier Rasterweiten'},
      'Form oder Zufall?',
      'VENUS nutzt denselben Ausschnitt eines Höhenmodells der Erde wie TERRA. Was geht beim Vergröbern des Bildes verloren?',
      'VENUS/blob/main/research/earth/README.md', [-.33,-.23], [-.26,.1]],
    ['giza','terra', {from:null, kind:'Vergleich', payload:'Cheopspyramide mit veränderter Resthöhe'},
      'Cheops als Testfall',
      'Die Cheopspyramide ist in GIZA ein vermessenes Bauwerk. TERRA flacht ihr Höhenmodell rechnerisch ab und prüft, wie oft sich die Form bei unterschiedlichen Resthöhen erkennen lässt.',
      'TERRA/blob/main/README.md#gizeh--versuch-01', [.17,.13], [.26,-.1]]
  ].map(([a,b,flow,title,description,source,wide,tall]) => ({
    id: a + '-' + b, a, b, ...flow, title, description, source: account + '/' + source, wide, tall
  }));
  // Keep the original URL and control points even when the source is b.
  function route(edge) {
    const reverse = edge.from === edge.b;
    const pair = (reverse ? [edge.b, edge.a] : [edge.a, edge.b]).map(id=>byId[id]);
    const symbol = edge.relation==='family' ? '┄' : edge.from ? '→' : '↔';
    const direction = edge.from ? (reverse ? -1 : 1) : 0;
    return {pair, symbol, direction, name: pair.map(p=>p.name).join(' '+symbol+' ')};
  }
  function neighbors(id) {
    return connections.filter(e=>e.a===id || e.b===id);
  }
  function layout(w,h) {
    const tall = w/h < 1.15;
    const mode = tall ? 'tall' : 'wide';
    const width = Math.min(w, h*(tall ? .91 : 2.26));
    const height = Math.min(h, w*(tall ? 2 : .86));
    const r = tall ? Math.min(width*.094, height*.063) : Math.min(width*.056,height*.102);
    return {tall, width, height, r, points: Object.fromEntries(projects.map(p=>{
      const [x,y] = p[mode];
      return [p.id, {x: w/2+(x-.5)*width, y: h/2+(y-.5)*height, r:r*p.size}];
    }))};
  }
  // Bezier handles use the local normal so the same gesture scales with the viewport.
  function curve(edge, view, fan=0, twist=0) {
    if(view.link)return view.link(edge,fan,twist);
    const a=view.points[edge.a], b=view.points[edge.b];
    const [f,g] = view.tall ? edge.tall : edge.wide;
    const dx=b.x-a.x,dy=b.y-a.y;
    const handle=(t,k)=>({x:a.x+dx*t-dy*k,y:a.y+dy*t+dx*k});
    return [a,handle(.34,f+fan+twist),handle(.66,g+fan-twist),b];
  }
  function onCurve([a,b,c,d],t) {
    const u=1-t, p=u*u*u, q=3*t*u*u, r=3*t*t*u, s=t*t*t;
    // A projected 3D cubic is rational. Weight the screen coordinates
    // by their original camera distance before interpolating.
    if(a.w!==undefined){
      const i=p*a.w, j=q*b.w, k=r*c.w, l=s*d.w, w=i+j+k+l;
      return {x:(i*a.x+j*b.x+k*c.x+l*d.x)/w, y:(i*a.y+j*b.y+k*c.y+l*d.y)/w,
        z:p*a.z+q*b.z+r*c.z+s*d.z};
    }
    return {x:p*a.x+q*b.x+r*c.x+s*d.x, y:p*a.y+q*b.y+r*c.y+s*d.y};
  }
  return {account, projects, byId, connections, route, neighbors, layout, curve, onCurve};
})();
if (typeof module !== 'undefined') module.exports = Network;
