// The hand-drawn jar from github.com/elijahcroft/DesktopTerrarium. No pictures: every line is drawn by this code.
// rng.js
// Seeded randomness. Every wobble in the scene comes from here, so a given
// seed always draws the identical terrarium - the art is reproducible, which
// is what lets us treat "hand-drawn" as a pure function of state.
window.T = window.T || {};

T.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

T.hash = function (s) {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
// ink.js
// Hand-inked stroke primitives.
//
// The trick to "drawn, not vectored" is drawing every line more than once with
// slightly different jitter, so the two passes disagree a little the way a real
// pen does on a second go. Endpoints get less jitter than midpoints, otherwise
// shapes visibly come unstitched at the corners.
window.T = window.T || {};

T.ink = (function () {
  function jitter(pts, amt, rand) {
    const last = pts.length - 1;
    return pts.map(([x, y], i) => {
      const k = i === 0 || i === last ? amt * 0.35 : amt;
      return [x + (rand() * 2 - 1) * k, y + (rand() * 2 - 1) * k];
    });
  }

  // Catmull-Rom through the points, emitted as beziers.
  function trace(ctx, pts, close) {
    if (pts.length < 2) return;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1],
      );
    }
    if (close) ctx.closePath();
  }

  function stroke(ctx, pts, o = {}) {
    const {
      color = "#3a322b",
      width = 1.3,
      amt = 0.9,
      passes = 2,
      alpha = 0.8,
      seed = 1,
      close = false,
    } = o;
    const rand = T.rng(seed);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    for (let p = 0; p < passes; p++) {
      ctx.globalAlpha = alpha * (p ? 0.45 : 1);
      ctx.lineWidth = width * (p ? 0.75 : 1);
      ctx.beginPath();
      trace(ctx, jitter(pts, amt * (p ? 1.6 : 1), rand), close);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Deliberately offset from wherever the outline lands. Fills that register
  // perfectly with their outlines read as vector art; a slipped fill reads as
  // colour laid down before the ink went on top.
  function fill(ctx, pts, o = {}) {
    const {
      color = "#8aa46a",
      alpha = 0.5,
      seed = 2,
      dx = 1.2,
      dy = -1.4,
      amt = 1.4,
    } = o;
    const rand = T.rng(seed);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.translate(dx, dy);
    ctx.beginPath();
    trace(ctx, jitter(pts, amt, rand), true);
    ctx.fill();
    ctx.restore();
  }

  return { stroke, fill, trace, jitter };
})();
// paper.js
// Paper grain and watercolour washes - the two passes that do most of the work
// of making flat canvas fills look like pigment sitting on a surface.
window.T = window.T || {};

T.paper = (function () {
  let grain = null;

  // Built once and reused; regenerating noise per frame is both slow and
  // visibly crawly.
  function makeGrain(w, h, seed = 7) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    const rand = T.rng(seed);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rand() * 2 - 1) * 34;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function grainOverlay(ctx, w, h, alpha = 0.055) {
    if (!grain || grain.width !== w || grain.height !== h) grain = makeGrain(w, h);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = alpha;
    ctx.drawImage(grain, 0, 0);
    ctx.restore();
  }

  // A wobbly blob with a soft centre. Several overlapping, slightly offset
  // copies at low alpha give the blotchy edge pooling that reads as watercolour.
  function wash(ctx, x, y, r, color, o = {}) {
    const { seed = 3, layers = 3, alpha = 0.16, squash = 1 } = o;
    const rand = T.rng(seed);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    for (let l = 0; l < layers; l++) {
      const rr = r * (0.72 + rand() * 0.4);
      const cx = x + (rand() * 2 - 1) * r * 0.22;
      const cy = y + (rand() * 2 - 1) * r * 0.18;
      const pts = [];
      const n = 11;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = rr * (0.78 + rand() * 0.44);
        pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * squash]);
      }
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      T.ink.trace(ctx, pts, true);
      ctx.fill();
    }
    ctx.restore();
  }

  return { grainOverlay, wash, makeGrain };
})();
// palette.js
// The main art-direction knob. Phase 3 will interpolate these by hour and
// season; for now `at()` always returns the default daylight mix.
window.T = window.T || {};

T.palette = (function () {
  const base = {
    paper: "#efe6d6",
    paperEdge: "#e2d5be",
    ink: "#3f362d",
    inkSoft: "#6b6052",
    soil: "#6b4f36",
    soilWash: "#7a5a3c",
    soilDeep: "#4a3524",
    soilLight: "#9c7d5c",
    pebble: "#a2917c",
    moss: "#87a35c",
    mossDeep: "#5f7d3e",
    leaf: "#8fae6a",
    leafDeep: "#6d8f52",
    leafLight: "#a9c384",
    stem: "#7d9a5c",
    glass: "#cfe0dc",
    light: "#ffe6b8",
    shell: "#c9a273",
  };

  function at() {
    return base;
  }

  return { at, base };
})();
// plant.js
// Grows a plant skeleton from a seed and a growth value in [0, 1].
//
// This is the piece that makes "grows as you work" affordable: growth is a
// continuous number, so there are no in-between frames to draw. Returns plain
// point arrays; nothing here knows how to paint.
window.T = window.T || {};

T.plant = (function () {
  const ease = (t) => 1 - Math.pow(1 - t, 2.2);

  // Leaf silhouettes, as half-width along the midrib. Keeping them to one
  // function each is what lets a plant pick a species without the outline
  // builder knowing there is more than one kind of leaf.
  const SHAPES = {
    round: (t) => Math.pow(Math.sin(Math.PI * t), 0.55),
    lance: (t) => Math.pow(Math.sin(Math.PI * t), 1.25) * (0.6 + 0.4 * (1 - t)),
    lobed: (t) => Math.pow(Math.sin(Math.PI * t), 0.7) * (1 + 0.26 * Math.cos(t * Math.PI * 5)),
    needle: (t) => Math.pow(Math.sin(Math.PI * t), 1.6) * (0.5 + 0.5 * (1 - t)),
  };

  // A species, drawn once per seed. Two terrariums should not grow the same
  // plant, and the difference has to be structural - leaf shape, how leaves sit
  // on the stem, how much it branches - not just a different set of wobbles.
  function traits(rand) {
    const kinds = Object.keys(SHAPES);
    const kind = kinds[Math.floor(rand() * kinds.length)];
    const fine = kind === "needle";
    return {
      shape: SHAPES[kind],
      // Fine-leaved plants carry many small leaves; broadleaf ones carry few
      // big ones. Density and size have to move together or it reads as noise.
      leafCount: fine ? 9 + rand() * 6 : 3 + rand() * 4,
      leafLen: fine ? 12 + rand() * 7 : 17 + rand() * 12,
      widRatio: fine ? 0.13 + rand() * 0.07 : 0.27 + rand() * 0.16,
      curl: 0.25 + rand() * 0.6,
      splay: 0.5 + rand() * 0.5,
      lean: 0.5 + rand() * 0.9,
      bushiness: 1.1 + rand() * 2.2,
      // Paired leaves rather than alternating ones. Cheap, and it changes the
      // whole rhythm of the plant.
      opposite: rand() > 0.6,
    };
  }

  function leafOutline(x, y, angle, len, wid, curl, shape, rand) {
    const up = [];
    const down = [];
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Midrib bends away from the attachment angle as it runs out.
      const a = angle + curl * t * t;
      const mx = x + Math.cos(a) * len * t;
      const my = y + Math.sin(a) * len * t;
      const w = wid * shape(t) * (0.9 + rand() * 0.2);
      const px = Math.cos(a + Math.PI / 2) * w;
      const py = Math.sin(a + Math.PI / 2) * w;
      up.push([mx + px, my + py]);
      down.push([mx - px, my - py]);
    }
    return up.concat(down.reverse());
  }

  // `maxW` is the half-width of the glass at the soil. A leaning species has to
  // stay inside it: a leaf sliced off flat by the jar's clip is the one failure
  // that reads as a bug rather than as a plant pressed against the glass.
  function grow(seed, growth, base, maxH, maxW) {
    const rand = T.rng(T.hash(seed));
    const tr = traits(rand);
    const g = Math.max(0, Math.min(1, growth));
    const e = ease(g);
    const size = Math.max(0.6, Math.min(1.15, maxW / 100));
    const stems = [];
    const leaves = [];

    const count = Math.min(3, 1 + Math.floor(g * tr.bushiness));
    for (let s = 0; s < count; s++) {
      // Later stems are younger, so they trail the main one.
      const share = s === 0 ? 1 : 0.55 + rand() * 0.25;
      const h = maxH * e * share;
      if (h < 6) continue;

      const lean = ((rand() * 2 - 1) * 0.5 + (s - (count - 1) / 2) * 0.75) * tr.lean;
      const x0 = base[0] + (s - (count - 1) / 2) * 11 + (rand() * 2 - 1) * 4;
      // Cap the sweep so the tip lands within reach however hard it leans.
      const sweep = Math.min(42, (maxW * 0.36) / Math.max(0.2, Math.abs(lean)));
      const pts = [];
      const segs = 9;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        // Sweeps out as it rises rather than going straight up - a vertical
        // line reads as a stick, a curve reads as something growing.
        pts.push([
          x0 + Math.sin(t * 1.9) * lean * sweep + Math.sin(t * 5.2) * 1.6,
          base[1] - h * t,
        ]);
      }
      stems.push({ pts, width: 1.5 - s * 0.25 });

      const nLeaves = Math.max(2, Math.round((2 + g * tr.leafCount) * share));
      const nodes = tr.opposite ? Math.ceil(nLeaves / 2) : nLeaves;
      for (let i = 0; i < nLeaves; i++) {
        // Leaves start partway up. Alternating species step one node per leaf;
        // opposite ones put two on the same node.
        const node = tr.opposite ? Math.floor(i / 2) : i;
        const t = 0.2 + (node / Math.max(1, nodes)) * 0.75;
        const idx = Math.min(segs, Math.round(t * segs));
        const [ax, ay] = pts[idx];
        const side = i % 2 ? 1 : -1;
        // Young leaves near the tip stay small and tightly furled.
        const openness = Math.min(1, (1 - t) * 1.4 + g * 0.5);
        const len =
          (tr.leafLen + rand() * 8) * size * (0.5 + openness * 0.7) * (0.6 + e * 0.6);
        const wid = len * (tr.widRatio + rand() * 0.08);
        // Lower leaves splay outward, upper ones angle up toward the light.
        const droopUp = (1 - t) * 0.5;
        const angle =
          -Math.PI / 2 + side * (tr.splay + rand() * 0.5 - droopUp) + lean * 0.35;
        leaves.push({
          outline: leafOutline(ax, ay, angle, len, wid, side * tr.curl, tr.shape, rand),
          tone: rand(),
          t,
        });
      }
    }

    // Back-to-front so lower leaves sit behind the ones above them.
    leaves.sort((a, b) => b.t - a.t);
    return { stems, leaves };
  }

  return { grow };
})();
// glass.js
// The jar, the soil it sits on, and the light falling through it.
window.T = window.T || {};

T.glass = (function () {
  // A rounded apothecary jar: lipped rim, narrow neck, shoulders, belly.
  function jarOutline(cx, top, bottom, halfW) {
    const h = bottom - top;
    const neck = halfW * 0.46;
    const baseRx = halfW * 0.78;
    const profile = [
      [neck * 1.12, 0.0], // lip
      [neck * 1.12, 0.028],
      [neck, 0.05],
      [neck * 1.04, 0.12],
      [halfW * 0.88, 0.21],
      [halfW, 0.36],
      [halfW, 0.64],
      [halfW * 0.95, 0.85],
      [halfW * 0.9, 0.93],
      // Ends where the base ellipse starts, and at a shallow enough angle that
      // the join reads as a rounded corner rather than a clipped one.
      [baseRx, 1],
    ];
    const right = profile.map(([w, t]) => [cx + w, top + h * t]);
    const left = profile.map(([w, t]) => [cx - w, top + h * t]).reverse();

    // Shallow ellipses for the opening and the base, so the jar reads as a
    // volume rather than a flat silhouette.
    const arc = (y, rx, ry, from, to) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = from + ((to - from) * i) / 12;
        pts.push([cx + Math.cos(a) * rx, y + Math.sin(a) * ry]);
      }
      return pts;
    };

    const base = arc(bottom, baseRx, halfW * 0.15, 0, Math.PI);

    return {
      right,
      left,
      // The silhouette closes along the front of the base ellipse, not straight
      // across it. Anything clipped to the jar - the soil especially - then
      // fills the rounded floor instead of stopping on a chord above it.
      all: right.concat(base, left),
      rim: arc(top, neck * 1.12, neck * 0.3, 0, Math.PI * 2),
      rimFront: arc(top, neck * 1.12, neck * 0.3, 0, Math.PI),
      base,
      neck,
    };
  }

  function soilLine(cx, y, halfW, seed) {
    const rand = T.rng(seed);
    const pts = [];
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = cx - halfW + halfW * 2 * t;
      // Mound in the middle, settled at the edges.
      const mound = Math.sin(Math.PI * t) * 8;
      pts.push([x, y - mound + (rand() * 2 - 1) * 1.8]);
    }
    return pts;
  }

  // Light and haze inside the glass. Called with the jar already clipped.
  function interior(ctx, box, pal, seed) {
    const { cx, top, halfW, soilY } = box;
    T.paper.wash(ctx, cx - halfW * 0.5, top + 46, halfW * 1.6, pal.light, {
      seed: seed + 11,
      alpha: 0.34,
      layers: 3,
    });
    T.paper.wash(ctx, cx + halfW * 0.3, soilY - 60, halfW * 1.2, pal.glass, {
      seed: seed + 12,
      alpha: 0.2,
      layers: 2,
    });
  }

  // Called with the jar clipped, so the soil can overshoot and still land
  // inside the glass exactly.
  function drawSoil(ctx, box, pal, seed) {
    const { cx, bottom, halfW, soilY } = box;
    const line = soilLine(cx, soilY, halfW * 1.1, seed + 3);
    const body = line.concat([
      [cx + halfW * 1.1, bottom + 20],
      [cx - halfW * 1.1, bottom + 20],
    ]);

    T.ink.fill(ctx, body, {
      color: pal.soil,
      alpha: 0.62,
      seed: seed + 5,
      dx: 0.6,
      dy: 1.4,
      amt: 1.8,
    });

    // Everything below is clipped to the soil mass, so grit and mottling can be
    // scattered loosely without spilling onto the glass.
    ctx.save();
    ctx.beginPath();
    T.ink.trace(ctx, body, true);
    ctx.clip();

    // Depth: lighter where it was just turned over, darker as it settles.
    T.paper.wash(ctx, cx, soilY + 8, halfW * 1.0, pal.soilLight, {
      seed: seed + 4,
      alpha: 0.26,
      layers: 2,
      squash: 0.45,
    });
    T.paper.wash(ctx, cx, bottom + 4, halfW * 1.2, pal.soilDeep, {
      seed: seed + 15,
      alpha: 0.34,
      layers: 3,
      squash: 0.5,
    });

    // Grit. A scatter of small dark and light specks does more for "this is
    // soil" than any amount of smooth shading.
    const grit = T.rng(seed + 77);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 130; i++) {
      const x = cx - halfW + grit() * halfW * 2;
      const y = soilY - 4 + grit() * (bottom - soilY + 14);
      ctx.fillStyle = grit() > 0.55 ? pal.soilDeep : pal.soilLight;
      ctx.beginPath();
      ctx.arc(x, y, 0.4 + grit() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // A few pebbles bedded into the surface.
    for (let i = 0; i < 6; i++) {
      const t = 0.1 + grit() * 0.8;
      const px = cx - halfW * 0.95 + halfW * 1.9 * t;
      const py = soilY - Math.sin(Math.PI * t) * 7 + 3 + grit() * 14;
      const r = 2.4 + grit() * 3.4;
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const kr = r * (0.75 + grit() * 0.5);
        pts.push([px + Math.cos(a) * kr, py + Math.sin(a) * kr * 0.7]);
      }
      T.ink.fill(ctx, pts, {
        color: pal.pebble,
        alpha: 0.55,
        seed: seed + 90 + i,
        dx: 0.4,
        dy: -0.4,
        amt: 0.6,
      });
      T.ink.stroke(ctx, pts, {
        color: pal.ink,
        width: 0.8,
        amt: 0.4,
        seed: seed + 96 + i,
        alpha: 0.4,
        close: true,
        passes: 1,
      });
    }
    ctx.restore();

    // Kept soft on purpose: a crisp dark line here reads as a container of dirt
    // rather than soil the plant is growing out of.
    T.ink.stroke(ctx, line, {
      color: pal.ink,
      width: 1.1,
      amt: 1.7,
      seed: seed + 6,
      alpha: 0.5,
    });

    drawMoss(ctx, box, pal, seed);
  }

  // Moss needs actual silhouette to read as moss - a green wash on its own just
  // looks like a stain on the soil.
  function drawMoss(ctx, box, pal, seed) {
    const { cx, halfW, soilY } = box;
    const rand = T.rng(seed + 21);
    for (let i = 0; i < 7; i++) {
      const t = 0.08 + rand() * 0.84;
      const x = cx - halfW + halfW * 2 * t;
      const y = soilY - Math.sin(Math.PI * t) * 8 - 1;
      const spread = 5 + rand() * 5;

      T.paper.wash(ctx, x, y - 1, spread * 1.4, pal.moss, {
        seed: seed + 30 + i,
        alpha: 0.4,
        layers: 2,
        squash: 0.4,
      });

      // Dense, short and barely leaning. Tall leaning flicks read as grass;
      // moss is a low cushion, so the height stays under a few pixels.
      ctx.save();
      ctx.lineCap = "round";
      for (let k = 0; k < 18; k++) {
        const tx = x + (rand() * 2 - 1) * spread;
        // Shorter toward the edges of the clump, so it domes.
        const edge = 1 - Math.abs(tx - x) / spread;
        const h = (1.2 + rand() * 2.4) * (0.5 + edge * 0.7);
        const lean = (rand() * 2 - 1) * 0.7;
        ctx.globalAlpha = 0.3 + rand() * 0.3;
        ctx.strokeStyle = rand() > 0.6 ? pal.mossDeep : pal.moss;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(tx, y + 1);
        ctx.quadraticCurveTo(tx + lean * 0.5, y - h * 0.6, tx + lean, y - h);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawGlass(ctx, jar, pal, seed, box) {
    T.ink.stroke(ctx, jar.right, {
      color: pal.ink,
      width: 1.6,
      amt: 0.7,
      seed: seed + 7,
      alpha: 0.72,
    });
    T.ink.stroke(ctx, jar.left, {
      color: pal.ink,
      width: 1.6,
      amt: 0.7,
      seed: seed + 8,
      alpha: 0.72,
    });
    // Rim: full ellipse faint, front half solid - that reads as an opening.
    T.ink.stroke(ctx, jar.rim, {
      color: pal.ink,
      width: 1,
      amt: 0.5,
      seed: seed + 9,
      alpha: 0.34,
      close: true,
      passes: 1,
    });
    T.ink.stroke(ctx, jar.rimFront, {
      color: pal.ink,
      width: 1.5,
      amt: 0.6,
      seed: seed + 10,
      alpha: 0.7,
    });
    T.ink.stroke(ctx, jar.base, {
      color: pal.ink,
      width: 1.5,
      amt: 0.7,
      seed: seed + 13,
      alpha: 0.62,
    });

    // A highlight down the left shoulder and a few condensation beads.
    const { cx, top, halfW } = box;
    const rand = T.rng(seed + 55);
    T.ink.stroke(
      ctx,
      [
        [cx - halfW * 0.66, top + 40],
        [cx - halfW * 0.78, top + 66],
        [cx - halfW * 0.8, top + 96],
      ],
      { color: "#ffffff", width: 2.6, amt: 0.5, seed: seed + 14, alpha: 0.5, passes: 1 },
    );
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = pal.glass;
    for (let i = 0; i < 14; i++) {
      const x = cx + (rand() * 2 - 1) * halfW * 0.9;
      const y = top + 30 + rand() * (box.soilY - top - 40);
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return { interior, drawSoil, drawGlass, jarOutline };
})();
// scene.js
// Composes the passes and owns the canvas.
window.T = window.T || {};

T.scene = (function () {
  let canvas, ctx, W, H, dpr;
  let state = { seed: "terrarium", plants: [{ seed: "terrarium-0", growth: 0.55 }] };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function paperCard(pal) {
    ctx.save();
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, W, H);
    // Warm the edges slightly so the card doesn't look like a flat rectangle.
    const g = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.2, W / 2, H * 0.5, H * 0.8);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(1, pal.paperEdge);
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // One plant, fills then outlines, called before the soil so the soil buries
  // the stem bases.
  function drawPlant(plant, pal, seed) {
    for (const leaf of plant.leaves) {
      // Three tones rather than two, weighted so lit leaves are the exception -
      // a uniform green canopy is the main thing that reads as machine-made.
      const tone =
        leaf.tone > 0.78 ? pal.leafLight : leaf.tone > 0.42 ? pal.leaf : pal.leafDeep;
      T.ink.fill(ctx, leaf.outline, {
        color: tone,
        alpha: 0.42 + leaf.tone * 0.18,
        seed: seed + Math.round(leaf.tone * 900),
        dx: 1.3,
        dy: -1.5,
        amt: 1.5,
      });
    }
    for (const stem of plant.stems) {
      T.ink.stroke(ctx, stem.pts, {
        color: pal.stem,
        width: stem.width + 1.2,
        amt: 0.7,
        seed: seed + 41,
        alpha: 0.55,
        passes: 1,
      });
    }
    for (const leaf of plant.leaves) {
      T.ink.stroke(ctx, leaf.outline, {
        color: pal.ink,
        width: 1,
        amt: 0.85,
        seed: seed + Math.round(leaf.tone * 700),
        alpha: 0.6,
        close: true,
      });
    }
    for (const stem of plant.stems) {
      T.ink.stroke(ctx, stem.pts, {
        color: pal.ink,
        width: stem.width,
        amt: 0.8,
        seed: seed + 42,
        alpha: 0.72,
      });
    }
  }

  function draw() {
    const pal = T.palette.at();
    const seed = T.hash(state.seed) % 10000;

    ctx.clearRect(0, 0, W, H);
    paperCard(pal);

    const box = {
      cx: W / 2,
      top: H * 0.13,
      bottom: H * 0.87,
      halfW: Math.min(W * 0.31, 100),
    };
    box.soilY = box.bottom - (box.bottom - box.top) * 0.19;
    const jar = T.glass.jarOutline(box.cx, box.top, box.bottom, box.halfW);

    // Everything inside the glass is clipped to it, so washes and soil can
    // overshoot freely and still land exactly against the silhouette.
    ctx.save();
    ctx.beginPath();
    T.ink.trace(ctx, jar.all, true);
    ctx.clip();

    T.glass.interior(ctx, box, pal, seed);

    // A crowded jar gets shorter plants, so three of them still clear the
    // shoulder of the glass.
    const n = state.plants.length;
    const spread = box.halfW * 0.45;
    const maxH = (box.soilY - box.top) * 0.84 * (1 - 0.12 * (n - 1));
    // Sideways room each plant gets to itself: less of it once they share the jar.
    const maxW = box.halfW * (n > 1 ? 0.52 : 0.86);

    // Tallest first, so a sprout sits in front of what it grew up beside.
    const ordered = state.plants
      .map((p, i) => ({ ...p, x: box.cx + (n > 1 ? ((i / (n - 1)) * 2 - 1) * spread : 0) }))
      .sort((a, b) => b.growth - a.growth);

    for (const p of ordered) {
      const plant = T.plant.grow(p.seed, p.growth, [p.x, box.soilY - 2], maxH, maxW);
      drawPlant(plant, pal, T.hash(p.seed) % 10000);
    }

    T.glass.drawSoil(ctx, box, pal, seed);
    ctx.restore();

    T.glass.drawGlass(ctx, jar, pal, seed, box);
    T.paper.grainOverlay(ctx, W, H);
  }

  function init(el) {
    canvas = el;
    ctx = canvas.getContext("2d");
    resize();
    draw();
    window.addEventListener("resize", () => {
      if (canvas.clientWidth === W) return; // a phone's address bar sliding away is not a new size
      resize();
      draw();
    });
  }

  function set(next) {
    Object.assign(state, next);
    draw();
  }

  return { init, set, draw, get state() { return state; } };
})();
// On this site it grows as you read, and it remembers how big it got.
{
  const jar = document.getElementById('jar');
  if (jar) {
    Object.assign(T.palette.base, { paper: '#ffd9a8', paperEdge: '#ffc98c' });
    let grown = 0.1;
    try { grown = Math.max(grown, +localStorage.getItem('jar') || 0); } catch {}
    const plants = () => [{ seed: 'reader-2', growth: grown }, { seed: 'reader-5', growth: Math.max(0.05, grown * 1.25 - 0.4) }];
    let drawn = 0, started = false, near = false;
    const show = () => {
      if (!near) return;
      if (!started) { started = true; drawn = grown; Object.assign(T.scene.state, { seed: 'elijah', plants: plants() }); T.scene.init(jar); }
      if (Math.abs(grown - drawn) > 0.012) { drawn = grown; T.scene.set({ seed: 'elijah', plants: plants() }); }
    };
    // It grows when the page pauses, not on every step of the scroll.
    const grow = () => {
      const page = document.documentElement, next = Math.min(1, 0.1 + scrollY / Math.max(1, page.scrollHeight - innerHeight) * 1.15);
      if (next > grown + 0.004 && jar.clientWidth) { grown = next; try { localStorage.setItem('jar', grown.toFixed(3)); } catch {} }
      show();
    };
    let idle = 0;
    addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(grow, 140); }, { passive: true });
    grow();
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) whenStill(show); }, { rootMargin: '300px' }).observe(jar);
  }
}
