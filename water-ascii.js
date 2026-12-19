/* TKW1 · Nền ASCII V3. Chỉ lớp nước cập nhật theo thời gian. */
(() => {
  'use strict';
  if (!document.body || document.getElementById('tkw-water')) return;

  const LOOP_MS = 10000, FPS = 25, INK = '#62664d';
  const W = 1309, H = 1148, TAU = 2 * Math.PI;
  const { sin, cos, abs, min, max, hypot, floor, round, exp } = Math;
  const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const pulse = x => exp(-x * x);
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  // Mỗi bộ gồm trục gốc, bề rộng hai bờ theo chiều dài cung, chu kỳ và pha.
  const streams = [
    {
      knots: [[.4181,.0122],[.416,.1165],[.3606,.2063],[.2597,.2217],[.16,.167],[.0628,.1698],[0,.2498]],
      width: [[0,20,21],[.071,23,34],[.143,31,33],[.214,36,46],[.286,32,54],
              [.357,17,62],[.429,20,56],[.500,34,26],[.571,44,38],[.643,34,34],
              [.714,38,33],[.786,29,23],[.857,37,24],[.929,44,27],[1,28,48]],
      seed: 31, scale: .97, cycle: 468
    },
    {
      knots: [[1,.1326],[.7737,.1273],[.5594,.2717],[.4281,.5607],[.2404,.8246],[0,.9087]],
      width: [[0,92,15],[.071,88,52],[.143,89,38],[.214,78,31],[.286,66,29],
              [.357,41,29],[.429,34,27],[.500,27,35],[.571,24,49],[.643,20,64],
              [.714,31,54],[.786,48,52],[.857,63,85],[.929,19,93],[1,45,80]],
      seed: 53, scale: .94, cycle: 678
    },
    {
      knots: [[1,.5971],[.8086,.5831],[.5883,.6491],[.4505,.8273],[.4357,1]],
      width: [[0,15,30],[.08,25,46],[.17,32,64],[.24,19,45],[.32,16,25],
              [.38,2,1],[.41,2,1],[.47,28,32],[.56,44,48],[.64,17,27],
              [.685,1.5,1.5],[.72,2,2],[.80,33,43],[.89,25,32],[1,9,9]],
      seed: 71, scale: 1, cycle: 546
    }
  ].map(curve);

  function hash(x,y) {
    let z=Math.imul(x+1723,374761393)^Math.imul(y+911,668265263);
    z=Math.imul(z^(z>>>13),1274126177);
    return ((z^(z>>>16))>>>0)/4294967295;
  }
  function noise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(0,1,x-ix),fy=smooth(0,1,y-iy);
    return 2*mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy)-1;
  }

  // Nội suy Catmull–Rom qua đúng 18 điểm gốc. Chỉ dựng hình học một lần.
  function curve({ knots, width, scale, cycle, seed }, index) {
    const path = [];
    const cat = (a,b,c,d,t) => b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(3*(b-c)+d-a)));
    let length = 0;
    function add(x,y) {
      const prev = path[path.length - 1];
      if (prev) length += hypot(x - prev.x, y - prev.y);
      path.push({ x, y, length });
    }
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[max(0,i-1)], b = knots[i], c = knots[i+1], d = knots[min(i+2,knots.length-1)];
      const count = max(38, Math.ceil(hypot((c[0]-b[0])*W, (c[1]-b[1])*H) / 4));
      for (let j = 0; j < count; j++) {
        const at = k => cat(a[k], b[k], c[k], d[k], j/count);
        add(W*at(0), H*at(1));
      }
    }
    const end = knots[knots.length-1];
    add(end[0]*W, end[1]*H);

    // Làm mượt biên một lần thay vì tính lại cho từng ô ở mỗi frame.
    const profile = Array.from({ length: 1025 }, (_, n) => {
      let left = 0, right = 0, sum = 0;
      for (let k = -5; k <= 5; k++) {
        const s = clamp(n/1024 + k*.018), weight = pulse(k*.018/.05/Math.SQRT2);
        let i = 0;
        while (i < width.length-2 && width[i+1][0] < s) i++;
        const a = width[i], b = width[i+1], t = smooth(a[0], b[0], s);
        left += mix(a[1], b[1], t)*weight;
        right += mix(a[2], b[2], t)*weight;
        sum += weight;
      }
      const half = (left + right)*scale/(2*sum);
      return { shift: (right-left)*scale/(2*sum), radius: index === 2 ? 25+.81*half : 3+1.1*half };
    });
    return { path, length, profile, cycle, seed, short: index === 0 };
  }

  // Chiếu các ô gần trục lên từng đoạn thẳng, giữ đoạn gần nhất.
  function project(stream, cols, rows) {
    const { path, profile, length, cycle, seed } = stream;
    const dx = W/cols, dy = H/rows, count = cols*rows;
    const best = new Float64Array(count).fill(Infinity);
    const along = new Float64Array(count), normal = new Float64Array(count);
    for (let j = 1; j < path.length; j++) {
      const a = path[j-1], b = path[j], vx = b.x-a.x, vy = b.y-a.y;
      const squared = vx*vx + vy*vy, len = Math.sqrt(squared), pad = 150;
      const x0 = max(0,floor((min(a.x,b.x)-pad)/dx)), x1 = min(cols-1,floor((max(a.x,b.x)+pad)/dx));
      const y0 = max(0,floor((min(a.y,b.y)-pad)/dy)), y1 = min(rows-1,floor((max(a.y,b.y)+pad)/dy));
      for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) {
        const x = (c+.5)*dx-a.x, y = (r+.5)*dy-a.y, i = r*cols+c;
        const t = clamp((x*vx+y*vy)/squared);
        const d2 = (x-t*vx)**2 + (y-t*vy)**2;
        if (d2 >= best[i]) continue;
        best[i] = d2;
        along[i] = mix(a.length,b.length,t);
        normal[i] = (vx*y-vy*x)/len;
      }
    }
    const cells = [];
    for (let i = 0; i < count; i++) {
      if (best[i] > 150**2 || abs(normal[i]) > 145) continue;
      const s = along[i]/length, pos = s*1024, j = min(1023,floor(pos));
      if ((s === 0 || s === 1) && best[i]-normal[i]**2 > 225) continue;
      const p = profile[j], next = profile[j+1];
      const n = normal[i]-mix(p.shift,next.shift,pos-j);
      const radius = mix(p.radius,next.radius,pos-j);
      if (abs(n) > radius*2.25+15) continue;
      const dither = ((i%cols & 3)*7 + (floor(i/cols) & 3)*11)%16/16;
      cells.push({ i, s, n, radius, u: (along[i]+17*seed)%cycle, dither });
    }
    return cells;
  }

  // Các khoảng rỗng và giọt nhỏ cùng trôi theo trục. Không gieo lại nhiễu mỗi frame.
  const holes = [[.04,77,.07,.56], [.32,64,.79,.83], [.61,74,.23,.50], [.83,59,.78,.78]];
  function prepare(stream, T) {
    return holes.map(([phase,w,center,size],j) => {
      const side = j%2 ? 1 : -1, k = stream.seed;
      return {
        side, j, offset: stream.cycle*phase - side*15*sin(T+2*j+k),
        bow: 20+9*sin(T+k+j), skew: 9*cos(T+j),
        width: w*(1+.17*sin(2*T+j+k))*(stream.short ? .82 : 1),
        center: center+.18*sin(T+4*j+k), size: size*(1+.19*cos(j+T+k))
      };
    });
  }

  const tones = [.26,.42,.62,.84,1];
  function shade(cell, z, cover, light) {
    const edge = smooth(0,.87,abs(z));
    const sun = .5+.5*sin(cell.s*7.1+z*1.2-light*.7);
    const band = .5+.5*sin(cell.s*20-light*1.3+z*2.4);
    const tone = clamp(.39+.26*z+.16*edge+.12*(1-sun)+.07*band);
    return tones[clamp(floor((tone*min(1,cover*1.4)+(cell.dither-.5)*.18)*5.95),0,4)];
  }

  function flow(stream, time, power, ink) {
    const T = TAU*time, cycle = stream.cycle, light = .08*sin(T);
    const cuts = prepare(stream,T);
    for (const cell of stream.cells) {
      const u = cell.u-cycle*time, a = u*TAU/cycle;
      const R = cell.radius*(1+.055*sin(4*a-T+.9)+.26*sin(2*a+.8)+.09*cos(5*a+.4)+.045*sin(9*a-1));
      const q = cell.n-4*sin(3*a+.5)-2*sin(5*a+1.1)-1.6*cos(6*a+T);
      if (abs(q) > 1.5*R+12) continue;
      const z = q/R;
      const edge = R-abs(q)+2.7*sin(13*a+3*z)+1.4*cos(21*a-4*z+2*T)+3*sin(7*a+2*z-T);
      if (edge < -15) continue;
      let gap = 0, spray = 0, rim = edge;
      for (const h of cuts) {
        let x = u-h.offset+z*z*h.bow+z*h.skew;
        x -= cycle*round(x/cycle);
        if (abs(x) >= h.width) continue;
        const f = x/h.width, shape = (1-f*f)**.65;
        const center = h.side*(h.center+.13*sin(3*f+T+1.3*h.j)-.18*f);
        const cut = (h.size*(1+.28*f)*shape-abs(z-center))*R+1.4*sin(8*f+z+T);
        rim = min(rim,-cut+13*(1-smooth(0,.18,shape)));
        gap = max(gap,smooth(-3,4,cut));
        if (h.side > 0) spray = max(spray,shape*smooth(-1,4,(.155*shape-abs(z-1.12-.22*shape))*R));
      }
      const cover = max(spray,smooth(-4,5,edge)*(1-gap));
      if (cover < .18 || cover <= power[cell.i]) continue;
      power[cell.i] = cover;
      const side = shade(cell,z,cover,light);

      // Vệt trong và hai mép phản chiếu của bản V3.
      const lean = a+.24*z+.034*sin(6*a-T+z*4);
      const v = z-.32*sin(2*lean+.58)-.115*sin(5*lean-T+.2)-.065*sin(8*lean+T);
      const fold = .38+.185*sin(3*lean+T+.1)+.08*sin(6*lean-.3);
      const lens = smooth(.9,.28,abs(v)/fold);
      const glint = sin(3*lean+4*z+.25*sin(11*lean+4*z+T))*sin(2*lean-5*z+T);
      const body = (.175+.5*side+.075*cos(6*lean-T+6*v))*(1-.98*lens)*(1-.92*pulse((glint-.28)/.22));
      const density = max(body, spray*.86,
        pulse((rim-3.9)/5.6)*(.68+.29*side), pulse((rim-8)/9.5)*(.23+.43*side),
        pulse((v-fold)*R/6.7)*(.72+.28*cos(3*lean+1.2)),
        pulse((v+fold)*R/7.1)*(.72-.28*cos(2*lean+T)));
      ink[cell.i] = round(100*density*smooth(.05,.82,cover));
    }
  }

  // Giữ khoảng thở quanh chữ và không vẽ lên ảnh, bảng hay ví dụ.
  function textBounds() {
    const boxes = [], range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const protectedAreas = 'img, table, marquee, .example, .sample, video, input, textarea, button, select';
    const add = b => {
      if (b.width && b.height) boxes.push([b.left+scrollX-2, b.top+scrollY, b.right+scrollX+2, b.bottom+scrollY]);
    };
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || node.parentElement.closest('script,style,noscript,'+protectedAreas)) continue;
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) add(box);
    }
    document.querySelectorAll(protectedAreas).forEach(el => add(el.getBoundingClientRect()));
    return boxes;
  }

  function clearance(boxes, x, y, water = false) {
    let fade = 1;
    for (const b of boxes) {
      const dx = max(0,b[0]-x,x-b[2]), dy = max(0,b[1]-y,y-b[3]);
      if (dx > 21 || dy > 21) continue;
      const low = water ? (b[3]-b[1] > 25 && b[3]-b[1] < 125 ? .48 : .06) : 0;
      fade = min(fade,mix(low,1,smooth(2,21,Math.sqrt(dx*dx+dy*dy))));
    }
    return fade;
  }

  function paper(ctx,w,h,boxes,opacity) {
    const cols = round(w/8.5), rows = round(h/11.8);
    ctx.fillStyle = INK;
    ctx.font = '11px "DejaVu Sans Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let r = 0; r < rows; r++) {
      const y = round((r+.5)*h/rows), v = y/111;
      const near = boxes.filter(b => y > b[1]-24 && y < b[3]+24);
      for (let c = 0; c < cols; c++) {
        const x = round((c+.5)*w/cols), u = x/125;
        const p = v+.63*sin(1.28*u+.44*v)+.39*sin(1.2*v+.65*u)+.16*cos(2.4*u-.8*v);
        const fine = noise(2*u,2*v);
        const broad = .5+.5*sin(3.7*p+.83*u+.64*noise(u,v));
        const lace = .5+.5*cos(10.4*p-1.33*u+1.55*cos(1.3*u+v)+.3*fine);
        const strength = clamp(.13+.48*broad+.21*lace+.17*fine+.1*sin(2*u-.4*v));
        if (hash(c+139,r+31) > .41+.52*strength) continue;
        const safe = clearance(near,x,y);
        if (safe < .05) continue;
        const grain = hash(c+842,r+5);
        ctx.globalAlpha = opacity*safe*(.061+.079*strength+.022*grain);
        ctx.fillText('··:+xoO'[floor(6.65*clamp(strength+(grain-.5)*.38))],x,y);
      }
    }
  }

  const root = document.createElement('div');
  root.id = 'tkw-water';
  root.setAttribute('aria-hidden','true');
  root.style.cssText = 'position:absolute;top:0;left:0;width:100%;z-index:-1;overflow:hidden;pointer-events:none;user-select:none;contain:strict';
  function layer() {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    root.append(canvas);
    return canvas.getContext('2d');
  }
  const background = layer(), water = layer();
  if (!background || !water) return;
  document.body.style.isolation = 'isolate';
  document.body.append(root);

  // Một dải ký tự mẫu nhỏ thay cho việc raster font trong từng frame.
  const atlas = document.createElement('canvas');
  atlas.width = 1616;
  atlas.height = 16;
  const pen = atlas.getContext('2d');
  pen.fillStyle = INK;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  for (let i = 10; i <= 100; i++) {
    const v = i/100;
    pen.globalAlpha = (.08+.362*v**1.18)*(i >= 90 ? .83 : 1);
    pen.font = 'bold '+(5.7+1.8*v)+'px "DejaVu Sans Mono", Consolas, monospace';
    pen.fillText(' ··:+xoO@●'[min(9,floor(i/10))],16*i+8,8);
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const catalog = !!document.querySelector('.topbar + main .exercises');
  let grid, phase = .06, last = 0, raf = 0, resizeTimer;

  function fit() {
    root.hidden = true;
    const doc = document.documentElement;
    const w = doc.clientWidth, h = max(doc.clientHeight,doc.scrollHeight);
    const boxes = textBounds();
    root.style.height = h+'px';
    root.hidden = false;
    if (!w || !h) return;
    // Chặn canvas quá lớn trên màn hình rộng và bài dài.
    const ratio = min(1,8192/h,8192/w,Math.sqrt(4000000/(w*h)));
    for (const ctx of [background, water]) {
      ctx.canvas.width = round(w*ratio);
      ctx.canvas.height = round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    paper(background,w,h,boxes,(catalog ? .78 : .61)*(w < 640 ? .8 : 1));
    const cols = clamp(round(w/4.8125),72,272), rows = clamp(round(h/6.5),80,260);
    const count = cols*rows;
    if (!grid || grid.cols !== cols || grid.rows !== rows) {
      for (const st of streams) st.cells = project(st,cols,rows);
    }
    const size = 2*round(clamp(Math.sqrt(w*h/(1309*1248))*8,5,10));
    const opacity = (catalog ? 1 : .67)*min(1,w/930+.2);
    const points = [], visited = new Uint8Array(count);
    const byRow = Array.from({length:rows},(_,r) => {
      const y = (r+.5)*h/rows;
      return boxes.filter(b => y >= b[1]-21 && y <= b[3]+21);
    });
    for (const st of streams) for (const {i} of st.cells) {
      if (visited[i]) continue;
      visited[i] = 1;
      const r = floor(i/cols), x = (i%cols+.5)*w/cols, y = (r+.5)*h/rows;
      points.push({i, x:round(x)-size/2, y:round(y)-size/2, alpha:opacity*clearance(byRow[r],x,y,true)});
    }
    grid = { w,h,cols,rows,size,points, power:new Float32Array(count), ink:new Uint8Array(count) };
    draw();
  }

  function draw() {
    if (!grid) return;
    const {w,h,size,points,power,ink} = grid;
    power.fill(0);
    ink.fill(0);
    for (const stream of streams) flow(stream,phase,power,ink);
    water.clearRect(0,0,w,h);
    for (const p of points) {
      const value = ink[p.i];
      if (value < 10) continue;
      water.globalAlpha = p.alpha;
      water.drawImage(atlas,value*16,0,16,16,p.x,p.y,size,size);
    }
  }

  function tick(now) {
    if (!last) last = now;
    const steps = floor((now-last)*FPS/1000);
    if (steps > 0) {
      phase = (phase + min(steps,4)/(LOOP_MS*FPS/1000))%1;
      last += steps*1000/FPS;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    if (!document.hidden && !motion.matches) raf = requestAnimationFrame(tick);
  }
  function schedule() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fit,100);
  }
  window.addEventListener('resize',schedule);
  window.addEventListener('load',schedule,{once:true});
  document.addEventListener('visibilitychange',playback);
  motion.addEventListener('change',playback);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(schedule).observe(document.body);
  document.fonts?.ready.then(schedule);
  fit();
  playback();
})();
