// Synthetic 64 × 32 terrain, binary elevations 0 and 1, water level 1/2.
// One step equals one eighth of a coarse cell. Average the exact area,
// then flood only below-water cells connected to the left edge by four neighbours.
export function terrain(shift,cell,gap=false) {
  if(![4,8].includes(cell)||!Number.isInteger(shift)||shift<0||shift>7)throw RangeError('Raster');
  const w=64/cell,h=32/cell,left=25+shift;
  const heights=Array.from({length:w*h},(_,i)=>{
    const x=(i%w)*cell,y=Math.floor(i/w)*cell;
    if(gap&&y>=8&&y<16)return 0;
    return Math.max(0,Math.min(x+cell,left+6)-Math.max(x,left))/cell;
  });
  const wet=heights.map(()=>false),queue=[];
  const visit=i=>{if(!wet[i]&&heights[i]<.5){wet[i]=true;queue.push(i)}};
  for(let i=0;i<w*h;i+=w)visit(i);
  for(const i of queue){
    if(i%w)visit(i-1);
    if(i%w!==w-1)visit(i+1);
    if(i>=w)visit(i-w);
    if(i<w*(h-1))visit(i+w);
  }
  return {left,cell,w,h,gap,heights,wet,crosses:wet.some((v,i)=>v&&i%w===w-1)};
}
export function trial(){
  const crossings=(cell,gap)=>Array.from({length:8},(_,phase)=>phase).filter(i=>terrain(i,cell,gap).crosses);
  return {coarse:crossings(8,false),fine:crossings(4,false),control:crossings(8,true),fineControl:crossings(4,true)};
}
