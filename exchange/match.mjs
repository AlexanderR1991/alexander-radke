// A match is a question, never a graph edge. Only pair evidence and tasks
// for which there is an indexed public source on both sides.
export function match(index,methods,items=[],displayName=name=>name){
  const heads=new Map(index.repositories.filter(p=>!p.archived&&/^[0-9a-f]{40}$/.test(p.head)).map(p=>[p.name,p.head]));
  const source=(p)=>({label:displayName(p.project)+' · '+p.file.split('/').pop(),
    url:'https://github.com/AlexanderR1991/'+p.project+'/blob/'+heads.get(p.project)+'/'+p.file});
  const ideas=[];
  for(const a of methods.providers)for(const b of methods.questions){
    if(a.project===b.project||a.type!==b.type||!heads.has(a.project)||!heads.has(b.project))continue;
    if(items.some(i=>i.kind==='idea'&&i.projects.includes(a.project)&&i.projects.includes(b.project)))continue;
    ideas.push({id:[a.project,b.project,a.type].join('-').toLowerCase(),projects:[a.project,b.project],
      kind:'idea',generated:true,title:b.subject+' mit '+a.method,
      observation:displayName(a.project)+' liefert eine Methode für die Frage aus '+displayName(b.project)+'.',
      question:b.question,test:a.procedure,limit:'Gegenprobe · '+b.control,sources:[source(a),source(b)]});
  }
  return ideas;
}
