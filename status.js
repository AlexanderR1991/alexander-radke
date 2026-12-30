/* Fetch the public revision once on demand. A project timestamp says nothing
   about when two projects last exchanged an idea or a file. */
const RepoStatus = (() => {
  function createReader(request = fetch) {
    const cache = new Map();
    async function read(name) {
      const url = 'https://api.github.com/repos/AlexanderR1991/'+encodeURIComponent(name)+'/commits/main';
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(), 6500);
      try {
        const res = await request(url, {
          credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal,
          headers:{Accept:'application/vnd.github+json'}
        });
        if (!res.ok) return null;
        const {sha,commit} = await res.json();
        const date = commit?.committer?.date;
        if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/i.test(sha) ||
            typeof date !== 'string' || !Number.isFinite(Date.parse(date))) return null;
        return {sha,date};
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }
    return name => {
      if (!cache.has(name)) cache.set(name,read(name));
      return cache.get(name);
    };
  }

  // Try both sides, then above and below. Protect the focused shape and
  // prefer open space over covering another project's name or artwork.
  function placement(anchor, box, stage, points, reserved = null) {
    const {x,y,r} = anchor, {width:w,height:h} = box;
    const clamp = (n,end) => Math.max(6,Math.min(end-6,n));
    const gap = r + 17;
    const options = [
      [x+gap,y-h/2],[x-gap-w,y-h/2],[x-w/2,y-gap-h],[x-w/2,y+gap+(r?42:0)]
    ];
    if (reserved) {
      // The formula can sit directly above, below or beside an active line.
      // Test positions beside the actual formula before using a distant corner.
      options.push([reserved.x-reserved.w/2-w,y-h/2],[reserved.x+reserved.w/2,y-h/2],
        [x-w/2,reserved.y-reserved.h/2-h],[x-w/2,reserved.y+reserved.h/2]);
    }
    let best, lowest = Infinity;
    for (const [px,py] of options) {
      const left = clamp(px,stage.width-w), top = clamp(py,stage.height-h);
      let cost = Math.hypot(left+w/2-x,top+h/2-y)+Math.abs(left-px)+Math.abs(top-py);
      if (reserved && Math.abs(left+w/2-reserved.x)<(w+reserved.w)/2 &&
          Math.abs(top+h/2-reserved.y)<(h+reserved.h)/2) cost+=1e8;
      for(const p of [anchor,...points]) {
        const half = p===anchor ? r+8 : Math.max(52,p.r);
        const overlapX = Math.min(left+w,p.x+half)-Math.max(left,p.x-half);
        const overlapY = Math.min(top+h,p.y+p.r+(p.r?48:8))-Math.max(top,p.y-p.r-8);
        if(overlapX>0 && overlapY>0)cost+=overlapX*overlapY*(p===anchor?30:1);
      }
      if(cost<lowest){lowest=cost;best={left,top};}
    }
    return best;
  }
  return {createReader,placement};
})();
if (typeof module !== 'undefined') module.exports = RepoStatus;
