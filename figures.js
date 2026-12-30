// Fixed view box. All scales are shared across the steps of each experiment.
const Figures = {
  draw(id, i, r) {
    const ice='#b9defa', warm='#ffae78', dim='#96aec5', grid='#425870';
    let body='';
    function path(d,c=grid,w=.8,dash=''){
      body+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+(dash||'none')+'"/>';
    }
    function box(x,y,w,h,c,opacity=.19){
      body+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" stroke="'+c+'" stroke-width=".9" fill="'+c+'" fill-opacity="'+opacity+'"/>';
    }
    function label(x,y,s,c=dim,a='middle'){
      body+='<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="'+c+'">'+s+'</text>';
    }
    function mark(x,y,c=warm){
      for(const [rad,opacity] of [[10,.09],[6,.2],[2.5,1]])
        body+='<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+c+'" opacity="'+opacity+'"/>';
    }
    function span(x,y,w,c){
      path('M'+x+' '+y+'h'+w+'m0 -4v8m-'+w+' -8v8',c);
    }
    const ink=k=>i===k ? warm : ice;
    const fmt=v=>v.toLocaleString('de-DE',{maximumFractionDigits:2});
    const range=n=>Array.from({length:n},(_,k)=>k);

    if(id==='vera-iris'){
      const x=h=>38+12.6*h, y=a=>47-.43*a;
      for(const h of [0,6,12,18,24]){
        path('M'+x(h)+' 8V89',grid,.65,'2 4');
        label(x(h),104,h);
      }
      for(const a of [-90,-45,0,45,90]){
        path('M38 '+y(a)+'H341',a?grid:dim,a?.5:1);
        label(31,y(a)+4,a+'°',dim,'end');
      }
      label(14,104,'UTC');
      const d=r.altitudes.map((a,h)=>(h?'L':'M')+x(h)+' '+y(a)).join('');
      path(d,grid,4); path(d,ice,1.4);
      path('M'+x(i)+' 8V89',warm,1,'3 3');
      mark(x(i),y(r.value));
    }else if(id==='vera-november'){
      for(const n of [0,5,10]){
        path('M50 '+(82-5.8*n)+'H342',grid,.75,'3 3');
        label(39,86-5.8*n,n,dim,'end');
      }
      r.counts.forEach((v,k)=>{
        const x=75+48*k, h=v*5.8;
        box(x-12,82-h,24,h,ink(k),i===k?.44:.12);
        label(x,76-h,v,ink(k));
        label(x,102,k,ink(k));
      });
      label(39,102,'k',dim,'end');
    }else if(id==='vera-venus'){
      const x=20, dx=r.shift*.83, w=320*.83;
      span(x,19,w,ice);
      label(x+w/2,13,'320 px',ice);
      box(x,29,w,46,ice,.07);
      box(x+dx,29,w,46,warm,.08);
      for(let p=0;p<w-dx-12;p+=9)
        path('M'+(x+dx+p)+' 74l11 -44',ice,.7);
      span(x+dx,85,w-dx,warm);
      label(x+(w+dx)/2,103,(320-r.shift)+' px gemeinsam',warm);
    }else if(id==='vera-giza'){
      [r.north,r.south].forEach((row,j)=>{
        let x=30;
        const y=j?60:34, top=j?90:24;
        label(14,y+13,j?'S':'N',ice);
        row.forEach((v,k)=>{
          const w=320*v/row.reduce((a,b)=>a+b,0);
          box(x,y,w,18,ink(k),k===i?.32:.05);
          if(k===i){
            span(x,top,w,warm);
            label(x+w/2,j?106:16,v,warm);
          }
          x+=w;
        });
      });
    }else if(id==='iris-giza'){
      const x=131,y=95,w=80*r.east/r.north;
      path('M'+x+' '+y+'h'+w,ink(0),i===0?2:1);
      path('M'+(x+w)+' '+y+'V15',ink(1),i===1?2:1);
      path('M'+x+' '+y+'L'+(x+w)+' 15',ink(2),i===2?2:1);
      path('M'+(x+w-8)+' 95v-8h8',dim);
      label(x+w/2,108,Math.round(r.east)+' m',ink(0));
      label(x+w+12,61,Math.round(r.north)+' m',ink(1),'start');
      label(x+7,49,Math.round(r.distance)+' m',ink(2),'end');
      label(x-14,99,'IRIS',dim,'end');
      label(x+w+14,19,'Cheops',dim,'start');
      mark(x,y,ice);mark(x+w,15);
    }else if(id==='venus-giza'){
      r.lengths.forEach((length,k)=>{
        const y=31+53*k, w=.64*length, unit=.64*r.sides[k], c=ink(k);
        span(21,y,w,c);
        label(21+w/2,y-9,fmt(length)+' m',c);
        for(let j=0;j<2;j++){
          box(21+j*unit,y+5,unit,15,c,.11);
          label(21+(j+.5)*unit,y+17,fmt(r.sides[k])+' m',c);
        }
        mark(21+w,y,c);
      });
    }else if(id==='venus-terra'){
      const dx=140/r.cols,dy=100/r.rows;
      path(range(r.cols+1).map(k=>'M'+(37+k*dx)+' 6v100').join('')+
           range(r.rows+1).map(k=>'M37 '+(6+k*dy)+'h140').join(''),grid,.55);
      const x=37+(r.col-.5)*dx,y=6+(r.row-.5)*dy;
      path('M'+x+' 6v100M37 '+y+'h140',ice,.8,'2 2');
      box(x-dx/2,y-dy/2,dx,dy,warm,.42);
      mark(x,y);
      label(210,30,r.cols+' × '+r.rows+' Zellen',ice,'start');
      label(210,61,'Spalte '+r.col,warm,'start');
      label(210,82,'Zeile  '+r.row,warm,'start');
    }else if(id==='giza-terra'){
      for(const k of range(100)){
        const active=k<r.hits[i];
        box(14+k%10*10,8+Math.floor(k/10)*10,6,6,active?warm:grid,active?.75:.08);
      }
      path('M148 12v74h196');
      label(140,16,'100',dim,'end');
      label(140,89,'0',dim,'end');
      r.heights.forEach((height,k)=>{
        const x=168+38*k,h=r.hits[k]*.74;
        if(h)box(x-9,86-h,18,h,ink(k),k===i?.4:.1);
        label(x,80-h,r.hits[k],ink(k));
        label(x,103,height+' m',ink(k));
      });
    }
    return '<svg class="figure" viewBox="0 0 360 112" aria-hidden="true" font-family="monospace" font-size="11">'+body+'</svg>';
  }
};
if (typeof module !== 'undefined') module.exports = Figures;
