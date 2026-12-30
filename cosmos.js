/* A cylindrical sky. The galactic plane and the dust noise repeat at the
   meridian, so the camera can make any number of turns without a cut. */
const Cosmos = (() => {
  const tau = 2 * Math.PI;
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function galaxy(random, aspect) {
    const width = Math.round(Math.sqrt(230000 * aspect));
    const height = Math.round(width / aspect);
    const cloud = canvas(width, height);
    const ctx = cloud.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    const values = new Float32Array(256 * 256);
    for (let i = 0; i < values.length; i++) values[i] = random() * 2 - 1;

    // Smooth periodic value noise. Each octave wraps at its own lattice width.
    function noise(x, y, mask) {
      const col = Math.floor(x), row = Math.floor(y);
      const a = col & mask, b = (col + 1) & mask;
      const c = (row & 255) << 8, d = ((row + 1) & 255) << 8;
      x -= col;
      y -= row;
      x *= x * (3 - 2 * x);
      y *= y * (3 - 2 * y);
      const top = values[c + a] * (1 - x) + values[c + b] * x;
      const bottom = values[d + a] * (1 - x) + values[d + b] * x;
      return top * (1 - y) + bottom * y;
    }

    for (let i = 0; i < width; i++) {
      const u = (i + .5) / width;
      // The starting view looks between the wisps, well off the bright plane.
      const plane = .5 - .437 * Math.sin(tau * u + .8) - .047 * Math.sin(2 * tau * u + .3);
      for (let j = 0; j < height; j++) {
        const y = 1.44 * (j + .5) / height - .22;
        const bend = noise(8 * u, 3 * y + 26, 7);
        const x = 16 * u + .39 * bend, v = 6 * (y - plane) + .28 * bend;
        const detail = .43 * noise(x, v, 15) + .29 * noise(x*2, v*2, 31)
          + .19 * noise(x*4, v*4, 63) + .13 * noise(x*8, v*8, 127)
          + .09 * noise(x*16, v*16, 255) + .06 * noise(x*32, v*32, 255);
        const r = v + .66 * detail;
        const dust = r - .17 + .46 * noise(x*3, v*4 + 30, 15);
        // A thin lit edge borders the darker dust lane. Compress the highlights
        // to keep a graphite sky behind even the faintest project geometry.
        const gas = (.84 + detail) ** 2 / (1 + 3.6 * r * r);
        const edge = Math.abs(dust) - .14;
        const light = gas * (1 - .94 / (1 + 48 * dust * dust) + .72 / (1 + 540 * edge * edge));
        const tone = 4 + 16 * light / (1 + light) + .72 * detail;
        const k = (j * width + i) * 4;
        pixels.data[k] = tone;
        pixels.data[k+1] = tone + .42;
        pixels.data[k+2] = tone + 1.3;
        pixels.data[k+3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return {cloud, data: pixels.data};
  }

  function create(w, h, dpr) {
    let seed = 134177;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const {cloud, data} = galaxy(random, 2 * w / h);
    function layer(near) {
      const width = w * (near ? 1.8 : 2.88), height = h * 1.44;
      const scale = Math.min(dpr, Math.sqrt(4100000 / (width * height)));
      const plate = canvas(Math.ceil(width * scale), Math.ceil(height * scale));
      const ctx = plate.getContext('2d');
      ctx.scale(plate.width / width, plate.height / height);
      if (!near) ctx.drawImage(cloud, 0, 0, width, height);

      // More faint stars shine through in the brighter regions of the galaxy.
      const count = Math.min(22000, width * height / (near ? 8700 : 275));
      const sx = plate.width / width, sy = plate.height / height;
      for (let i = 0; i < count; i++) {
        const u = random(), v = random();
        const k = Math.floor(v * cloud.height) * cloud.width + Math.floor(u * cloud.width);
        if (!near && random() > .19 + (data[k*4] - 4) * .043) continue;
        // Center the smallest points on the plate's sampling grid. This keeps
        // their light concentrated even on a large, downsampled panorama.
        const x = (Math.floor(u * plate.width) + .5) / sx;
        const y = (Math.floor(v * plate.height) + .5) / sy;
        const bright = random() ** 2;
        const size = near ? .69 + bright * .91 : .51 + bright * .46;
        const hue = random();
        const color = hue < .115 ? '#f5d6ae' : hue < .39 ? '#c7ced9' : '#f1efea';
        ctx.globalAlpha = near ? .25 + bright * .6 : .13 + bright * .31;
        if (near && bright > .80) {
          const glow = ctx.createRadialGradient(x, y, 0, x, y, 5 * size);
          glow.addColorStop(0, color + '62');
          glow.addColorStop(.24, color + '15');
          glow.addColorStop(1, color + '00');
          ctx.fillStyle = glow;
          ctx.fillRect(x - 5*size, y - 5*size, 10*size, 10*size);
          if (bright > .945) {
            ctx.fillStyle = color + '55';
            ctx.fillRect(x - 3.4, y - .21, 6.8, .42);
            ctx.fillRect(x - .21, y - 3.4, .42, 6.8);
          }
        }
        ctx.fillStyle = color;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      return plate;
    }
    const far = layer(false), near = layer(true);
    function paint(ctx, image, turns, width, height, dy) {
      const left = w/2 - width * (turns - Math.floor(turns));
      const top = (h - height)/2 + dy;
      // Overlap by one device pixel to avoid alpha gaps on subpixel boundaries.
      const span = width + 1/dpr;
      ctx.drawImage(image, left, top, span, height);
      if (left > 0) ctx.drawImage(image, left - width, top, span, height);
      if (left + width < w) ctx.drawImage(image, left + width, top, span, height);
    }
    return function draw(ctx, yaw = 0, pitch = 0, zoom = 1) {
      const s = zoom ** .075, t = zoom ** .145;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      paint(ctx, far, yaw/tau, w*2.88*s, h*1.44*s, h*.104*Math.sin(pitch));
      paint(ctx, near, 2*yaw/tau + .25, w*1.8*t, h*1.44*t, h*.158*Math.sin(pitch));
      ctx.restore();
    };
  }
  return {create};
})();
