// Decorative orthographic views with illustrative, fixed crop positions.
(async () => {
  "use strict";
  const scene = document.querySelector(".probe-scene");
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const hero = scene.parentElement;
  const toggle = hero.querySelector(".probe-toggle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const scans = [
    { ink:"#1575bf", glow:"#15c2b0", sites:[[.68,.41],[.4,.56],[.54,.27],[.65,.67]] },
    { ink:"#6650dc", glow:"#7897ff", sites:[[.36,.58],[.68,.45],[.47,.29],[.62,.62]] }
  ];
  const boxes = [...scene.querySelectorAll(".probe-volume")];
  const tiles = boxes.map(box => box.querySelector("img"));
  try {
    await Promise.all(tiles.map(image => image.decode()));
  } catch {
    return; // Keep the CSS stills if either texture fails.
  }

  let width, height, scale, time = 0, frame = 0, last = 0;
  let paused = reduced.matches, visible = true;
  let aimX = 0, aimY = 0, tiltX = 0, tiltY = 0;
  const { sin, cos, PI } = Math;
  function path(points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  }
  function line(points, color, weight = 1) {
    path(points);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  // Two sheets of drifting samples. Fade toward the title and resource buttons.
  function field() {
    const narrow = width <= 760;
    const step = narrow ? 6 : 8;
    const rows = narrow ? 10 : 16;
    const tint = ctx.createLinearGradient(0, 0, width, 0);
    tint.addColorStop(0, "#12aeaa");
    tint.addColorStop(.49, "#438cd8");
    tint.addColorStop(1, "#8460eb");
    ctx.fillStyle = tint;
    for (const direction of [1, -1]) {
      for (let row = 0; row < rows; row++) {
        const v = row / (rows - 1), phase = direction * time * .34;
        const start = ((time * direction * 10 + row * 1.65) % step) - step;
        for (let x = start; x < width; x += step) {
          const u = x / width;
          const edge = (2 * u - 1) ** 2;
          const wave = sin(11 * u + 4 * v + phase) + .46 * cos(19 * u - 3 * v - phase);
          const band = (v - .5) * (.09 + .23 * edge) + wave * (.02 + .055 * edge);
          const y = direction > 0 ? .014 + edge * .32 + band : .97 - edge * .35 + band;
          const sparkle = .5 + .5 * sin(39 * u - phase * 4 + 2 * v);
          const r = (narrow ? .85 : 1.25) + sparkle * .85;
          ctx.globalAlpha = (.32 + .21 * sparkle) * sin(PI * v) * (direction > 0 ? .38 + .62 * edge : edge);
          ctx.fillRect(x, y * height, r, r);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Each sheet holds the three central planes, then pairs of orthogonal crop views.
  function drawVolume(scan, i) {
    const { x, y, size, ink, glow, sites } = scan;
    const side = i ? 1 : -1;
    const yaw = side * (.48 + .13 * sin(time * .43 + 1.8 * i)) + tiltX * .11;
    const pitch = .36 + .06 * cos(time * .46 + i) - tiltY * .06;
    const lift = .032 * sin(time * .72 + i * 2.3);
    const phase = time / 6.4 + .38 + .22 * i;
    const k = Math.floor(phase) % sites.length;
    const progress = phase % 1;
    const [cx, cy] = sites[k];
    const extend = Math.min(1, progress * 4.5, (1 - progress) * 4.5);
    const pull = extend * extend * (3 - 2 * extend);
    const crop = .33;
    const tile = tiles[i];
    const a = sin(yaw), b = cos(yaw), c = sin(pitch), d = cos(pitch);
    const unit = (u, v, w) => [b * u + a * w, a * c * u + d * v - b * c * w];
    const front = unit(-.5, -.5, -.5);
    const start = unit(cx - .5, cy - .5, -.5);
    const weight = Math.max(.65, size / 150);
    ctx.save();
    ctx.translate(x, y + lift * size);

    // Map all faces with the same camera, including the smaller extracted cube.
    function cube(origin, span, small) {
      function point(u, v, w = 0) {
        const [dx, dy] = unit(u, v, w);
        return [(origin[0] + dx * span) * size, (origin[1] + dy * span) * size];
      }
      function face(o, right, down, region, shade) {
        ctx.save();
        ctx.transform(right[0] - o[0], right[1] - o[1], down[0] - o[0], down[1] - o[1], ...o);
        ctx.drawImage(tile, ...region, 0, 0, 1, 1);
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 1, 1);
        ctx.restore();
      }
      const outer = i ? 1 : 0;
      const A = point(0,0), B = point(1,0), C = point(1,1), D = point(0,1);
      const E = point(0,0,1), F = point(1,0,1), G = point(outer,1,1);
      face(point(outer,0), point(outer,0,1), point(outer,1),
        small ? [160*k,240,80,80] : [240,0,240,240], ink + "44");
      face(A, B, E, small ? [160*k+80,240,80,80] : [480,0,240,240], "#ffffff54");
      face(A, B, D, small ? [(cx-crop/2)*240,(cy-crop/2)*240,crop*240,crop*240] : [0,0,240,240],
        small ? "#ffffff05" : "#ffffff26");

      if (!small) {
        const plane = .5 + .48 * sin(time * .72 + i * 2.3);
        for (let j = 1; j < 4; j++) {
          const v = j / 4;
          line([point(v,1), point(v,0), point(v,0,1)], "#ffffff6b", .75);
          line([point(1-outer,v), point(outer,v), point(outer,v,1)], "#ffffff6b", .75);
          line([point(1-outer,0,v), point(outer,0,v), point(outer,1,v)], "#ffffff6b", .75);
        }
        const section = [point(1-outer,plane),point(outer,plane),point(outer,plane,1)];
        line(section, "#ffffff50", size * .048);
        line(section, "#ffffffdc", weight);
      }
      const silhouette = i ? [A,E,F,G,C,D,A] : [B,F,E,G,D,C,B];
      line(silhouette, "#ffffff", weight * 3);
      line(silhouette, ink + (small ? "bb" : "66"), weight);
      line([D,A,B,C,D], "#fffffff5", weight * 1.35);
      line([point(outer,0),point(outer,0,1)], "#ffffffdf", weight * 1.2);
      return point;
    }

    // A soft footprint and sparse voxels float with the volume.
    ctx.save();
    ctx.scale(size, size * .12);
    const shadow = ctx.createRadialGradient(0, 6.7, 0, 0, 6.7, .84);
    shadow.addColorStop(0, ink + "32");
    shadow.addColorStop(1, ink + "00");
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, 5.8, 2, 1.8);
    ctx.restore();
    ctx.fillStyle = glow;
    for (let j = 1; j <= 54; j++) {
      const t = (time * .083 + j * .619) % 1;
      const dx = sin(j * 75.7) * (.75 + .21 * cos(t * 4 + j));
      const dy = 1 - 2 * t;
      const r = 1 + size * .02 * (.5 + .5 * sin(j * 1.7));
      ctx.globalAlpha = .42 * sin(PI * t);
      ctx.fillRect(size * dx, size * dy, r, r);
    }
    ctx.globalAlpha = 1;
    const point = cube(front, 1, false);
    ctx.globalAlpha = Math.min(1, extend * 3);
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
    const box = corners.map(([u,v]) => point(cx+u*crop/2, cy+v*crop/2));
    path(box);
    ctx.fillStyle = "#ffffff48";
    ctx.fill();
    line([...box,box[0]], ink, weight * 2);
    line([...box,box[0]], "#fffffff0", weight);
    for (const [u,v] of corners) {
      const corner = (p,q) => point(cx+u*p*crop, cy+v*q*crop);
      const bracket = [corner(.24,.5),corner(.5,.5),corner(.5,.24)];
      line(bracket, ink + "9a", weight * 4);
      line(bracket, "#fff", weight * 2.7);
    }
    if (pull > .01) {
      const goal = [-side * .72, .63 + .032 * cos(time + i)];
      const center = start.map((v, j) => v + (goal[j] - v) * pull);
      const span = crop * (1 + .24 * pull);
      const origin = center.map((v, j) => v + front[j] * span);
      ctx.globalAlpha = Math.min(1, pull * 2);
      ctx.setLineDash([3, 3]);
      for (const j of (i ? [0,2] : [1,3])) {
        const [u,v] = corners[j];
        const end = unit(u/2, v/2, .5);
        const segment = [box[j], end.map((p, axis) => size * (center[axis] + p*span))];
        line(segment, "#ffffff", 2.2);
        line(segment, ink, 1.1);
      }
      ctx.setLineDash([]);
      cube(origin, span, true);
    }
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = "round";
    field();
    scans.forEach(drawVolume);
  }
  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    if (!width || !height) return;
    scale = Math.min(devicePixelRatio, 2, 2800 / width);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    boxes.forEach((box, i) => {
      const size = box.offsetWidth;
      Object.assign(scans[i], { x:box.offsetLeft, y:box.offsetTop, size });
    });
    draw();
  }
  function loop(now) {
    if (now - last >= 32) {
      time += Math.min(now - last, 80) / 1000;
      last = now;
      tiltX += (aimX - tiltX) * .08;
      tiltY += (aimY - tiltY) * .08;
      draw();
    }
    frame = requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || paused || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
  function pause(value) {
    paused = value;
    toggle.title = paused ? "Play background animation" : "Pause background animation";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.classList.toggle("paused", paused);
    sync();
  }
  resize();
  canvas.hidden = toggle.hidden = false;
  pause(paused);
  toggle.addEventListener("click", () => pause(!paused));
  reduced.addEventListener("change", () => pause(reduced.matches));
  document.addEventListener("visibilitychange", sync);
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);
  hero.addEventListener("pointermove", event => {
    if (paused || event.pointerType !== "mouse") return;
    aimX = event.clientX / width * 2 - 1;
    aimY = (event.clientY - scene.getBoundingClientRect().top) / height * 2 - 1;
  });
  hero.addEventListener("pointerleave", () => { aimX = aimY = 0; });
})();
