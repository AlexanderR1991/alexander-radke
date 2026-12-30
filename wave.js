// Adapted from Vera's iris-wave.mjs. See NOTICE.txt for the MIT license.
const VeraWave = (() => {
// The circle is periodic. Distances are in the 600-unit drawing, time in seconds.
const count = 144;
const turn = 2 * Math.PI;
const step = 1 / 120;
const speed = 52; // neighbour spacings per second
const damping = 1.65;
const tether = 7;

// The static plate and the live field use the same three travelling harmonics.
// Their amplitudes and directions are visual choices.
const radius = 230;
const modes = [
  (angle, phase) => 19 * Math.cos(2 * (angle + phase)),
  (angle, phase) => 23 * Math.cos(3 * (angle - phase) - 1),
  (angle, phase) => 10 * Math.sin(5 * (angle + phase) + .7)
];

function contour(angle, time) {
  const phase = time * .155;
  return radius + modes[0](angle, phase) + modes[1](angle, phase) + modes[2](angle, phase);
}

class WaveRing {
  offset = new Float64Array(count);
  velocity = new Float64Array(count);
  remainder = 0;

  // A local, smooth kick, also across the seam between the last and first point.
  excite(angle, strength) {
    const center = count * ((angle / turn) % 1 + 1) % count;
    for (let i = 0; i < count; i++) {
      const d = Math.abs(i - center);
      const distance = Math.min(d, count - d);
      if (distance > 14) continue;
      const impulse = strength * Math.exp(-.5 * (distance / 3.8) ** 2);
      this.velocity[i] = Math.max(-850, Math.min(850, this.velocity[i] + impulse));
    }
  }

  advance(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this.remainder += seconds;
    const u = this.offset, v = this.velocity;
    // Semi-implicit Euler. Update every velocity before moving any point.
    // speed * step = 0.433..., below the 1D wave propagation limit.
    while (this.remainder + 1e-12 >= step) {
      for (let i = 0; i < count; i++) {
        const laplacian = u[(i + 1) % count] + u[(i + count - 1) % count] - 2 * u[i];
        v[i] += step * (speed * speed * laplacian - damping * v[i] - tether * u[i]);
      }
      for (let i = 0; i < count; i++) u[i] += step * v[i];
      this.remainder -= step;
    }
  }
}

  // Draw only 144 angular samples. Each copy shares the same wave field.
  // Bright curves near the outer envelope are a consequence of superposition.
  const field = new WaveRing();
  const tau = turn, {sin, cos} = Math;
  const samples = new Float64Array(count);
  const x = new Float64Array(count), y = new Float64Array(count);
  for (let k=0;k<count;k++) {
    x[k]=cos(k*tau/count); y[k]=sin(k*tau/count);
  }
  function draw(canvas,t) {
    const c=canvas.getContext('2d'), pixels=canvas.width;
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,pixels,pixels);
    c.translate(pixels/2,pixels/2);
    c.scale(pixels/930,pixels/930);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<count;i++)samples[i]=contour(i*turn/count,t)+field.offset[i];
    const haze=c.createRadialGradient(0,0,0,0,0,384);
    haze.addColorStop(0,'#2b73ff18');haze.addColorStop(.4,'#236ef91d');
    haze.addColorStop(.59,'#3f95ef3c');haze.addColorStop(1,'#27599200');
    c.fillStyle=haze;
    c.fillRect(-384,-384,768,768);
    // A fan of phase-shifted contours, punctuated by two copper threads.
    c.lineJoin='round';
    for(let j=-28;j<=28;j++){
      const u=j/28;
      const angle=u*(.62+.16*sin(.59*t));
      const size=.92+.052*cos(u*4.5+.55*t);
      c.save();c.rotate(angle);
      c.beginPath();
      for(let i=0;i<count;i++){
        const r=samples[i]*size+u*12*sin(i*tau*3/count+t);
        c.lineTo(x[i]*r,y[i]*r);
      }
      c.closePath();
      const bright=j%7===0;
      c.strokeStyle=(j===-19||j===21)?'#ffac7cc7':j===0?'#fffffff2':bright?'#dbf7ffbf':j%2?'#8dcfff58':'#619fff50';
      c.lineWidth=bright?1.84:1.04;
      c.stroke();
      c.restore();
    }
    // Signs follow the instantaneous displacement of the 144 samples.
    // Faint continuations of the wave encircle the open central mark.
    c.globalCompositeOperation='source-over';
    c.font='18px monospace';c.textAlign='center';c.textBaseline='middle';
    for(let i=0;i<count;i++){
      const k=i*turn/count, delta=field.offset[i], hot=Math.min(1,Math.abs(delta)/18);
      const r=120+24*sin(k*3-t*.56)+10*cos(k*5+t*.34)+delta*.44;
      const angle=k+.21*t;
      c.globalAlpha=.24+.57*hot+.13*cos(t+3*k);
      c.fillStyle=hot>.23?'#ffae78':'#95ceff';
      if(i%4===0)c.fillText(samples[i]>radius?'+':'−',r*cos(angle),r*sin(angle));
      else c.fillRect(r*cos(angle),r*sin(angle),2,2);
      for(let j=0;j<4;j++){
        const d=279+42*cos(i*83+j*3+t*.35)+delta*.55;
        c.fillRect(d*x[i],d*y[i],2,2);
      }
    }
    c.globalAlpha=1;
    c.globalCompositeOperation='lighter';
    // The opening and spark reproduce the geometry of Vera's mark.
    const tip=-Math.PI*.25+.045*sin(t*1.65), inner=67+1.5*sin(t*1.65);
    c.beginPath();c.arc(0,0,inner,tip+.13,tip+tau-.13);
    c.lineWidth=3.25;c.strokeStyle='#fbfaf6';c.lineCap='round';c.stroke();
    const mx=inner*cos(tip),my=inner*sin(tip);
    const spark=c.createRadialGradient(mx,my,0,mx,my,27);
    spark.addColorStop(0,'#ffb166');spark.addColorStop(.17,'#ff72278c');spark.addColorStop(1,'#ff632000');
    c.fillStyle=spark;c.fillRect(mx-27,my-27,54,54);
    c.globalCompositeOperation='source-over';c.fillStyle='#ff995b';
    c.beginPath();c.arc(mx,my,6.6,0,tau);c.fill();
  }
  // One revolution in twelve seconds. At angle 0 the middle strand
  // has exactly this radius in model units, independent of the camera.
  function probe(time){
    const degrees=(120+30*time)%360;
    const phase=degrees*turn/360;
    return {phase,degrees,radius:180+42*cos(phase)};
  }

  // Moving envelope of a three-lobed polar curve. Parameter u fans out
  // the strands in phase and depth. Anchor the probe when a wave passes.
  function strand(a,u,phase,offset=0,out={}){
    const b=3*a-phase;
    const f=b+u*(.65+.26*sin(phase));
    const fold=cos(2.83*u);
    const lateral=20*sin(2.83*u)*sin(f+phase);
    const displacement=offset*sin(a*.5)**2;
    out.r=180+42*fold*cos(f)+lateral+9*u*sin(2*a+phase)+displacement;
    out.z=45*sin(3*a+phase+.9*u)*u+23*sin(2*a)*cos(phase)+.35*displacement;
    return out;
  }
  return {draw,field,contour,count,WaveRing,probe,strand};
})();
if(typeof module!=='undefined')module.exports=VeraWave;
