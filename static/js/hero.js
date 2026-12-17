(async () => {
  "use strict";
  const scene = document.querySelector(".probe-scene");
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const hero = scene.parentElement;
  const toggle = hero.querySelector(".probe-toggle");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Each monochrome sheet contains 12 stylized sections ordered by depth.
  // The scan path and selection markers are illustrative.
  const tiles = [...scene.querySelectorAll("img")];
  const columns = 4, perSheet = columns * 3, length = tiles.length * perSheet;
  try {
    await Promise.all(tiles.map(image => image.decode()));
  } catch {
    return; // Leave the background gradient if a sheet cannot be decoded.
  }

  let width, height, scale, time = 0, frame = 0, last = 0;
  let paused = reduced.matches, visible = true;
  let aimX = 0, aimY = 0, tiltX = 0, tiltY = 0;
  const { sin, cos, PI } = Math;

  // A continuous viewing path through the stack. Distance compresses both
  // the projected size and spacing of the planes towards the far end.
  function position(u) {
    const z = 1.42 - .84 * u;
    const x = u * (1.42 - .42 * u);
    const bend = .112 * cos(5.9 * x - 1.08 + .23 * sin(time * .21));
    const sway = .036 * sin(8 * x + time * .29);
    const y = .456 - .072 * x + bend + sway;
    const side = Math.min(height * .42, width * .15 + 62) * z;
    return { x:width * x, y:height * y + side * tiltY * .064, side };
  }

  // A twisted sheet of signal lines traces the same curve as the slices.
  function ribbon() {
    const strands = width < 600 ? 18 : 36;
    const segments = Math.ceil(width / 9);
    const sweep = .22 * time + .25 * tiltX;
    const lines = Array.from({length:strands}, () => new Path2D());
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const {x,y,side} = position(u);
      for (let j = 0; j < strands; j++) {
        const v = j / (strands - 1);
        const angle = 8.3 * u - .72 + 1.82 * v + .37 * sin(5 * u + sweep);
        const amplitude = .52 + .08 * sin(11 * u + 4 * v - sweep);
        const dy = side * (amplitude * sin(angle) + .09 * cos(13 * u - 6 * v + sweep));
        lines[j].lineTo(x, y + dy);
      }
    }
    lines.forEach((strand,j) => {
      ctx.strokeStyle = j % 6 ? "#0000003b" : "#00000065";
      ctx.lineWidth = .9;
      ctx.stroke(strand);
      if (j % 6 === 0) {
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.lineDashOffset = 32 * time + j * 19;
        ctx.setLineDash([.1,89 + j]);
        ctx.strokeStyle = "#000b";
        ctx.stroke(strand);
        ctx.setLineDash([]);
      }
    });
  }

  function plane(u, index, distance) {
    const {x,y,side} = position(u);
    const energy = Math.exp(-2.6 * distance ** 2);
    // Keep the adjacent slice from obscuring the focused sampling region.
    const opacity = 1 - .84 * Math.exp(-3.8 * (distance + 1) ** 2);
    const angle = .35 * cos(3 * u + time * .16) + .54;
    const foreshorten = .71 + .08 * cos(4.5 * u + .03) + .04 * tiltX;
    const h = side, w = h * foreshorten;
    ctx.save();
    ctx.translate(x,y);
    ctx.transform(1,.33 * angle,-.10 + .12 * cos(u * 4 + .72),1,0,0);
    ctx.translate(-w/2, -h/2);
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = opacity * (.23 + energy * .64);
    ctx.fillRect(0,0,w,h);
    ctx.globalAlpha = opacity * (.51 + energy * .48);
    const sheet = tiles[Math.floor(index / perSheet)];
    const tile = index % perSheet, size = sheet.naturalWidth / columns;
    ctx.drawImage(sheet, (tile % columns) * size, Math.floor(tile / columns) * size,
      size, size, 0, 0, w, h);
    ctx.globalAlpha = opacity * (.095 + energy * .57);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = .95;
    ctx.strokeRect(0,0,w,h);
    ctx.globalAlpha = opacity * (.44 + energy * .55);
    ctx.beginPath();
    for (const dx of [0,1]) {
      for (const dy of [0,1]) {
        ctx.moveTo(dx * w, dy * h + (dy ? -9 : 9));
        ctx.lineTo(dx * w, dy * h);
        ctx.lineTo(dx * w + (dx ? -7 : 7), dy * h);
      }
    }
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Fine graduations register depth without labels on the artwork.
    ctx.globalAlpha = opacity * (.26 + energy * .48);
    ctx.beginPath();
    for (let j = 1; j < 32; j++) {
      const sy = h * j / 32;
      ctx.moveTo(w,sy);
      ctx.lineTo(w - (j % 4 ? 3 : 7),sy);
    }
    ctx.lineWidth = .7;
    ctx.stroke();
    if (energy > .01) {
      ctx.globalAlpha = energy;
      const scan = h * (.5 - .48 * Math.tanh(2.3 * distance));
      const halo = ctx.createLinearGradient(0,scan - h*.1,0,scan + h*.1);
      halo.addColorStop(0, "#fff0");
      halo.addColorStop(.5, "#fffb");
      halo.addColorStop(1, "#fff0");
      ctx.fillStyle = halo;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = "#0007";
      ctx.fillRect(0,scan,w,.85);
      ctx.globalAlpha = energy * energy;
      const tx = w * (.45 + .13 * sin(index * 3.6));
      const ty = h * (.46 + .09 * sin(index * 2.8));
      ctx.setLineDash([3,4]);
      ctx.beginPath();
      ctx.moveTo(0,ty); ctx.lineTo(w,ty);
      ctx.moveTo(tx,0); ctx.lineTo(tx,h);
      ctx.lineWidth = .8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1.45;
      ctx.strokeRect(tx-w*.13,ty-h*.13,w*.26,h*.26);
      ctx.beginPath();
      ctx.arc(tx,ty,.085*w,0,2*PI);
      ctx.lineWidth = .8;
      ctx.stroke();
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(tx,ty,2.5,0,2*PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function trace(focus) {
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      const {x,y,side} = position(u);
      ctx.lineTo(x, y + side * .42 * sin(7 * u + time * .21));
    }
    ctx.lineWidth = .85;
    ctx.strokeStyle = "#0004";
    ctx.stroke();
    const {x} = position(focus);
    const pulse = ctx.createLinearGradient(x-155,0,x+155,0);
    pulse.addColorStop(0,"#0000");
    pulse.addColorStop(.5,"#000b");
    pulse.addColorStop(1,"#0000");
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pulse;
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    ctx.setLineDash([.1,65]);
    ctx.lineDashOffset = -time * 22;
    ctx.strokeStyle = "#0007";
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function draw() {
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,width,height);
    ribbon();
    const count = Math.max(7, Math.round(width / 112));
    const drift = time * .14 + 1.34 + tiltX * .085;
    const focus = .5 - .48 * cos(time * .32 + .625);
    // Recycle planes beyond the viewport so wrapping keeps the same slice in place.
    for (let i = count + 2; i >= -2; i--) {
      const u = (i + drift % 1) / count;
      const index = ((i + 5 - Math.floor(drift)) % length + length) % length;
      plane(u, index, (u - focus) * count);
    }
    trace(focus);
    // Tint the whole composition once so adjacent planes share one gradient.
    ctx.globalCompositeOperation = "screen";
    const wash = ctx.createLinearGradient(0,0,width,0);
    wash.addColorStop(0, "#4c959d");
    wash.addColorStop(.48, "#608ab0");
    wash.addColorStop(1, "#787eaf");
    ctx.fillStyle = wash;
    ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation = "source-over";
  }
  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    if (!width || !height) return;
    scale = Math.min(devicePixelRatio, 2, 2800 / width);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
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
