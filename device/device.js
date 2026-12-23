// Local, on-demand model of Prafull's four-FSR prototype. Y is up, Z faces the player.
// Dimensions are proportional to the photos. The parts share a surface, not a base.
import * as T from "./vendor/three.module.min.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const tau = Math.PI * 2;
const ink = "#242427",
  brass = "#c69a57",
  solder = "#b0b8b8";
const colors = ["#247bc7", "#de6920", "#8650ab", "#bd385c"];
const resting = 0.202,
  pressed = 0.157;
const tailLength = (i) => [2.487, 2.01, 1.955, 2.38][i];
const pads = [
  [-3.81, 1.99, -0.24],
  [-1.32, 1.47, -0.11],
  [1.23, 1.42, 0.17],
  [3.84, 1.9, 0.27],
];

function surface(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Fiber, folds and printed lettering are drawn locally, with no photo or font fetch.
function kraft() {
  let seed = 87;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return surface(1536, 600, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    for (let y = 0; y < h; ++y) {
      const seam = Math.sin(y / 28) * 1.4 + Math.sin(y / 7) * 0.4;
      for (let x = 0; x < w; ++x) {
        const i = (y * w + x) * 4;
        const n = seam + (random() + random() - 1) * 36 + 2 * Math.cos(x / 5.2);
        data.data[i] = 210 + n;
        data.data[i + 1] = 159 + n;
        data.data[i + 2] = 100 + n;
        data.data[i + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
    for (let i = 0; i < 11000; ++i) {
      const x = w * random(),
        y = h * random();
      ctx.lineWidth = 0.2 + 1.8 * random();
      ctx.strokeStyle = random() < 0.45 ? "rgba(85,47,22,.14)" : "rgba(255,244,187,.21)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + random() * 13 - 6, y + random() * 16 - 8);
      ctx.stroke();
    }
    // Hand-marked keys sit on the cardboard, below each round membrane.
    const letters = [
      "M-20 24 Q-15 8 -1 -26 L20 23 M-13 5 L12 4",
      "M13 -19 Q6 -29 -9 -21 Q-28 -5 1 0 Q28 5 10 21 Q-3 31 -17 19",
      "M-15 -21 L-15 24 Q19 26 16 -4 Q15 -25 -15 -23",
      "M-13 24 L-14 -23 L16 -25 M-13 -1 L9 -2",
    ];
    pads.forEach(([x, z], i) => {
      ctx.save();
      ctx.translate(w * (0.5 + x / 11.2), h * (0.5 + (z + 1.22 - 1.75) / 4.35));
      ctx.rotate([-0.11, 0.05, -0.04, 0.065][i]);
      ctx.scale(1.15, 1.15);
      ctx.strokeStyle = "rgba(52,31,18,.87)";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 9.8;
      ctx.stroke(new Path2D(letters[i]));
      ctx.restore();
    });
  });
}

function socketBoard() {
  return surface(2048, 640, (ctx, w, h) => {
    ctx.fillStyle = "#fcfaf1";
    ctx.fillRect(0, 0, w, h);
    ctx.font = "20px monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < 63; i++) {
      const x = 63 + i * 31;
      for (const y of [39, 70, 149, 180, 211, 242, 273, 367, 398, 429, 460, 491, 570, 601]) {
        if ((y < 100 || y > 530) && ((i + 1) % 6 === 0 || i > 59)) continue;
        ctx.fillStyle = "#d6d3c0";
        ctx.fillRect(x - 11, y - 11, 22, 22);
        ctx.fillStyle = "#faf9e7";
        ctx.fillRect(x - 11, y + 7, 22, 4);
        ctx.fillStyle = "#4a4c49";
        ctx.fillRect(x - 7, y - 7, 14, 14);
      }
      if (i === 0 || (i + 1) % 5 === 0) {
        ctx.fillStyle = "#696760";
        ctx.fillText(i + 1, x, 129);
        ctx.fillText(i + 1, x, 525);
      }
    }
    for (const y of [14, 95, 545, 626]) {
      ctx.fillStyle = y === 14 || y === 545 ? "#d54b39" : "#428ac6";
      ctx.fillRect(50, y - 2, 1942, 4);
      [25, w - 25].forEach((x) => ctx.fillText(y === 14 || y === 545 ? "+" : "−", x, y + 6));
    }
    ctx.fillStyle = "#bebcac";
    ctx.fillRect(0, 303, w, 34);
    ctx.fillStyle = "#938e81";
    ctx.fillRect(0, 303, w, 11);
  });
}

function pcbInk() {
  return surface(768, 640, (ctx, w, h) => {
    ctx.fillStyle = "#192222";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#35413e";
    ctx.lineWidth = 3;
    for (let i = 0; i < 11; i++) {
      const x = 180 + i * 35;
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 90 + i * 10);
      ctx.lineTo(x + 120, 210 + i * 10);
      ctx.lineTo(x + 120, 327);
      ctx.stroke();
    }
    ctx.fillStyle = "#f5f0da";
    ctx.textAlign = "center";
    ctx.font = "bold 52px monospace";
    ctx.fillText("UNO", 485, 257);
    ctx.font = "22px monospace";
    ctx.fillText("R3", 560, 257);
    ctx.font = "bold 17px monospace";
    ctx.fillText("POWER", 348, 509);
    ctx.fillText("ANALOG IN", 608, 509);
    ctx.fillText("DIGITAL", 393, 130);
    for (let i = 0; i < 14; i++) {
      ctx.fillText(
        i < 8 ? ["IO", "RS", "3V", "5V", "G", "G", "G", "Vi"][i] : "A" + (i - 8),
        211 + 34 * i,
        544,
      );
      ctx.fillText(13 - i, 211 + 34 * i, 106);
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#c0bb9b";
      ctx.beginPath();
      ctx.arc(66 + (i % 2) * 33, 265 + 32 * Math.floor(i / 2), 10, 0, tau);
      ctx.fill();
    }
  });
}

function build() {
  const assembly = new T.Group(),
    switches = [];
  const standard = (color, roughness = 0.6, metalness = 0.035, opts = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...opts });
  const plastics = new Map();
  const plastic = (color) => {
    if (!plastics.has(color)) plastics.set(color, standard(color, 0.34));
    return plastics.get(color);
  };
  const metal = standard(solder, 0.3, 0.43),
    gold = standard(brass, 0.34, 0.31);
  function add(parent, geom, material, x, y, z, shadow = true) {
    const mesh = new T.Mesh(geom, typeof material === "string" ? plastic(material) : material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }
  function group(parent, x, y, z, angle = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    g.rotation.y = angle;
    return g;
  }
  const box = (p, x, y, z, w, h, d, m, r = 0) =>
    add(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
  const disk = (p, x, y, z, r, h, m, steps = 48) =>
    add(p, new T.CylinderGeometry(r, r, h, steps), m, x, y, z);
  function flat(p, x, y, z, w, d, mat, receives = true) {
    const plane = add(p, new T.PlaneGeometry(w, d), mat, x, y, z, false);
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = receives;
    return plane;
  }
  function wire(parent, points, color, r = 0.042) {
    const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return add(
      parent,
      new T.TubeGeometry(curve, Math.max(12, points.length * 9), r, 10, false),
      color,
      0,
      0,
      0,
    );
  }
  const shadowTexture = surface(128, 128, (ctx) => {
    const shade = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
    shade.addColorStop(0, "#fff");
    shade.addColorStop(0.57, "#ffffffb8");
    shade.addColorStop(1, "#ffffff00");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
  });
  function occlusion(p, x, y, z, w, d, opacity) {
    flat(
      p,
      x,
      y,
      z,
      w,
      d,
      new T.MeshBasicMaterial({
        color: "#381f0b",
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity,
      }),
      false,
    );
  }
  // The exposed corrugation along the edge is held between two kraft liners.
  const board = group(assembly, 0, 0, 1.75);
  occlusion(board, 0.09, 0.003, 0.117, 12.7, 5.68, 0.185);
  for (const x of [-3.75, 0, 3.75]) occlusion(board, x, 0.005, 0.05, 5.765, 5.14, 0.247);
  box(board, 0, 0.105, 0, 11.14, 0.146, 4.29, "#784725");
  box(board, 0, 0.027, 0, 11.21, 0.05, 4.36, "#bc8650", 0.019);
  box(board, 0, 0.193, 0, 11.21, 0.057, 4.36, "#d8a269", 0.018);
  const flutes = surface(1024, 32, (ctx, w, h) => {
    ctx.fillStyle = "#6b4328";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#d0a274";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < w; i++) ctx.lineTo(i, h / 2 + Math.sin((i * tau) / 21) * 14);
    ctx.stroke();
  });
  const flutePanel = standard("white", 0.86, 0, { map: flutes });
  add(board, new T.PlaneGeometry(11.14, 0.14), flutePanel, 0, 0.11, 2.148);
  for (const side of [-1, 1]) {
    const edge = add(board, new T.PlaneGeometry(4.29, 0.124), flutePanel, 5.574 * side, 0.11, 0);
    edge.rotation.y = (side * Math.PI) / 2;
  }
  const kraftMap = kraft();
  flat(
    board,
    0,
    0.223,
    0,
    11.18,
    4.335,
    standard("#ffffff", 0.89, 0, { map: kraftMap, bumpMap: kraftMap, bumpScale: 0.015 }),
  );
  const meshMap = surface(384, 384, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, h, w, 0);
    ["#fce8b9", "#daab65", "#fce5a2", "#c8a05b", "#e9c787"].forEach((stop, i) =>
      gradient.addColorStop(i / 4, stop),
    );
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = "#6e4d24";
    for (let i = -260; i <= 260; i += 11) {
      for (let j = -260; j <= 260; j += 11) {
        ctx.beginPath();
        ctx.arc(i, j, 3.65, 0, tau);
        ctx.fill();
      }
    }
  });
  const tapeMap = surface(512, 224, (ctx, w, h) => {
    ctx.fillStyle = "#fff1d3";
    ctx.beginPath();
    ctx.moveTo(10, 0);
    for (let i = 0; i < w - 20; i += 7) ctx.lineTo(10 + i, Math.sin(i * 0.41) * 2 + 3);
    for (let j = 0; j < h; j += 11) ctx.lineTo(w - 7 + Math.sin(j * 0.22) * 5, j);
    ctx.lineTo(w - 7, h - 2);
    ctx.lineTo(8, h - 3);
    for (let j = h; j >= 0; j -= 8) ctx.lineTo(8 + Math.cos(j * 0.33) * 6, j);
    ctx.fill();
    ctx.strokeStyle = "rgba(151,128,88,.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(177,148,108,.42)";
    for (const x of [164, 324]) ctx.fillRect(x, 3, 9, h - 6);
    ctx.fillStyle = "rgba(255,255,255,.93)";
    for (const x of [153, 351]) ctx.fillRect(x, 3, 13, h - 6);
  });
  const tape = standard("#fff7df", 0.26, 0, {
    map: tapeMap,
    transparent: true,
    opacity: 0.396,
    depthWrite: false,
  });
  const foil = standard("#f4ce8b", 0.33, 0.28);
  const silk = standard("#ffffff", 0.34, 0.19, { map: meshMap });
  pads.forEach(([x, z, angle], i) => {
    const part = group(assembly, x, 0.225, z, angle);
    occlusion(part, 0.04, 0.004, 0.046, 2.16, 2.16, 0.59);
    // Flexible strips and separate conductive tracks, held by translucent tape.
    const length = tailLength(i);
    box(part, 0, 0.043, -length / 2, 0.466, 0.064, length, "#77926f", 0.026);
    for (const dx of [-0.105, 0.105]) {
      box(part, dx, 0.081, -length / 2, 0.102, 0.014, length, foil);
      box(part, dx, 0.119, -length, 0.19, 0.208, 0.51, ink, 0.019);
      box(part, dx, 0.121, -length + 0.27, 0.125, 0.12, 0.12, metal);
    }
    // Raised center follows the circuit tail, ends fall back onto the paper.
    const strip = new T.PlaneGeometry(1.55, 0.635, 24, 1);
    const vertex = strip.attributes.position;
    for (let k = 0; k < vertex.count; k++) {
      const x = Math.abs(vertex.getX(k));
      vertex.setZ(k, x > 0.397 ? 0.009 : x < 0.25 ? 0.095 : 0.095 - (x - 0.25) * 0.59);
    }
    strip.computeVertexNormals();
    const band = add(part, strip, tape, 0, 0.004, -1.28, false);
    band.rotation.x = -Math.PI / 2;
    band.rotation.z = [0.12, -0.06, 0.09, -0.09][i];
    disk(part, 0, 0.089, 0, 0.822, 0.145, "#35302b");
    disk(part, 0, 0.162, 0, 0.78, 0.04, "#191b1a");
    const membrane = group(part, 0, resting, 0);
    const halo = standard(colors[i], 0.34, 0.07, { emissive: colors[i], emissiveIntensity: 0.15 });
    const rim = add(membrane, new T.TorusGeometry(0.707, 0.058, 10, 64), halo, 0, 0.017, 0);
    rim.rotation.x = Math.PI / 2;
    disk(membrane, 0, 0.028, 0, 0.65, 0.078, "#1d1d1b");
    disk(membrane, 0, 0.079, 0, 0.602, 0.038, gold);
    const grille = add(membrane, new T.CircleGeometry(0.56, 64), silk, 0, 0.101, 0);
    grille.rotation.x = -Math.PI / 2;
    const bezel = add(membrane, new T.TorusGeometry(0.572, 0.028, 10, 64), foil, 0, 0.104, 0);
    bezel.rotation.x = Math.PI / 2;
    switches.push({ membrane, halo, grille });
  });

  // A 63-column solderless breadboard with central groove and printed buses.
  const bread = group(assembly, 1.66, 0, -2.742);
  occlusion(bread, 0.15, 0.004, 0.23, 8.83, 4.01, 0.25);
  for (const x of [-2.36, 0, 2.36]) occlusion(bread, x, 0.006, 0.08, 4.35, 3.13, 0.25);
  box(bread, 0, 0.247, 0, 7.425, 0.491, 2.37, "#e0e0d3", 0.064);
  box(bread, 0, 0.502, 0, 7.396, 0.099, 2.342, "#fcfbf5", 0.042);
  flat(bread, 0, 0.553, 0, 7.32, 2.26, standard("#fffefa", 0.58, 0.025, { map: socketBoard() }));
  for (let i = -1; i < 2; i++) {
    box(bread, i * 2.65, 0.31, 1.181, 0.231, 0.351, 0.099, "#e9e8d7", 0.016);
    for (const z of [-0.76, 0.76]) box(bread, -3.73, 0.25, z, 0.14, 0.305, 0.182, "#ece9df", 0.024);
  }
  for (const z of [-0.746, 0.766]) {
    box(bread, 0, 0.553, z, 7.33, 0.011, 0.015, "#b6b4a8");
  }
  const lead = (x, z, color) => {
    box(bread, x, 0.68, z, 0.128, 0.293, 0.129, ink, 0.02);
    box(bread, x, 0.816, z, 0.092, 0.04, 0.09, color);
  };
  const pairs = [
    [colors[0], ink],
    [colors[1], "#f6ca20"],
    [colors[2], "#c53756"],
    [ink, "#f2e3bc"],
  ];
  const taps = [-1.452, -0.57, 0.423, 1.3];
  // Paired jumpers. Each pair follows an independent spline to its own FSR.
  pads.forEach(([x, z, angle], i) => {
    for (let j = 0; j < 2; j++) {
      const dx = j ? 0.105 : -0.105;
      const d = tailLength(i) + 0.2;
      const sx = x + dx * Math.cos(angle) - d * Math.sin(angle);
      const sz = z - dx * Math.sin(angle) - d * Math.cos(angle);
      const bx = 1.66 + taps[i] + 0.113 * j,
        bz = -2.42 - j * 0.112;
      const apex = [1.6, 1.31, 1.53, 1.28][i] - 0.08 * j;
      const drift = [-0.323, -0.18, 0.36, 0.74][i] + j * 0.149;
      const color = pairs[i][j];
      lead(bx - 1.66, bz + 2.742, color);
      wire(
        assembly,
        [
          [sx, 0.344, sz],
          [sx - 0.217 * Math.sin(angle), 0.435, sz - 0.205],
          [sx + drift, 0.9 - j * 0.12, sz - 0.546],
          [(bx + sx) / 2 + drift, apex - 0.07, (bz + sz) / 2 - j * 0.131],
          [bx + drift * 0.62, apex, bz + 0.123 - j * 0.086],
          [bx, 0.844, bz],
          [bx, 0.752, bz],
        ],
        color,
        0.045,
      );
    }
    const x0 = taps[i],
      x1 = x0 + 0.332;
    wire(
      bread,
      [
        [x0, 0.55, 0.54],
        [x0, 0.82, 0.61],
        [x0 + 0.112, 0.975, 0.91],
        [x1, 0.82, 0.99],
        [x1, 0.55, 0.99],
      ],
      "#d63930",
      0.033,
    );
    wire(
      bread,
      [
        [x1, 0.55, 0.135],
        [x1, 0.71, 0.09],
        [x1, 0.72, -0.42],
        [x1, 0.55, -0.54],
      ],
      metal,
      0.018,
    );
    const resistor = disk(bread, x1, 0.72, -0.15, 0.071, 0.33, "#56a3b6", 12);
    resistor.rotation.x = Math.PI / 2;
    for (let c = 0; c < 4; ++c)
      disk(
        bread,
        x1,
        0.72,
        -0.27 + c * 0.075,
        0.074,
        0.024,
        [brass, "#512f19", ink, "#991921"][c],
        12,
      ).rotation.x = Math.PI / 2;
  });

  // Uno-style PCB with socketed DIP, mounting holes, USB shell and pin headers.
  const pcb = group(assembly, -3.974, 0, -2.665, -0.089);
  occlusion(pcb, 0.17, 0.004, 0.2, 4.23, 3.87, 0.32);
  occlusion(pcb, 0, 0.006, 0.07, 4.3, 3.22, 0.4);
  const boardColor = "#1c2d29";
  box(pcb, 0, 0.116, 0, 3.05, 0.117, 2.545, boardColor, 0.035);
  flat(pcb, 0, 0.176, 0, 3.027, 2.53, standard("#ffffff", 0.59, 0.03, { map: pcbInk() }));
  for (const x of [-1.368, 1.378])
    for (const z of [-1.108, 1.106]) {
      disk(pcb, x, 0.182, z, 0.09, 0.025, gold, 20);
      disk(pcb, x, 0.193, z, 0.059, 0.026, "#0c100e", 20);
    }
  for (const z of [-0.998, 1]) {
    box(pcb, 0.192, 0.38, z, 1.93, 0.379, 0.16, "#232423", 0.016);
    for (let i = 0; i < 14; ++i) {
      box(pcb, -0.681 + i * 0.135, 0.572, z, 0.074, 0.007, 0.077, "#080807");
      box(pcb, -0.681 + i * 0.135, 0.221, z + 0.101 * Math.sign(z), 0.045, 0.06, 0.079, metal);
    }
  }
  for (let i = 0; i < 14; i++) {
    for (const dz of [-0.205, 0.205])
      box(pcb, -0.38 + 0.105 * i, 0.258, 0.446 + dz, 0.051, 0.128, 0.151, metal);
  }
  box(pcb, 0.299, 0.319, 0.45, 1.61, 0.248, 0.398, "#161717", 0.047);
  box(pcb, 0.298, 0.431, 0.45, 1.47, 0.044, 0.325, "#272624", 0.019);
  disk(pcb, -0.332, 0.453, 0.45, 0.04, 0.012, "#090a09", 16);
  const usb = standard("#c0c2b6", 0.25, 0.5);
  box(pcb, -1.257, 0.452, -0.413, 0.875, 0.561, 0.585, usb, 0.064);
  box(pcb, -1.695, 0.453, -0.413, 0.036, 0.406, 0.455, "#343738", 0.013);
  box(pcb, -1.706, 0.42, -0.413, 0.037, 0.155, 0.278, "#ebeada", 0.012);
  box(pcb, -1.17, 0.408, 0.863, 0.756, 0.459, 0.437, "#1b1b19", 0.04);
  disk(pcb, -1.548, 0.477, 0.863, 0.18, 0.212, "#141413", 24).rotation.z = Math.PI / 2;
  disk(pcb, -1.66, 0.477, 0.863, 0.132, 0.017, "#050503", 24).rotation.z = Math.PI / 2;
  disk(pcb, -1.672, 0.477, 0.863, 0.044, 0.019, metal, 16).rotation.z = Math.PI / 2;
  for (const z of [0.219, 0.524]) {
    disk(pcb, -0.762, 0.376, z, 0.139, 0.362, ink, 24);
    disk(pcb, -0.762, 0.56, z, 0.128, 0.032, metal, 24);
  }
  box(pcb, -1.05, 0.323, -0.979, 0.292, 0.256, 0.279, metal, 0.022);
  disk(pcb, -1.05, 0.489, -0.979, 0.084, 0.128, "#ce302b", 16);
  box(pcb, -0.407, 0.276, -0.475, 0.315, 0.194, 0.333, ink, 0.029).rotation.y = -0.73;
  box(pcb, -0.019, 0.261, -0.572, 0.369, 0.143, 0.149, metal, 0.046);
  for (let i = 0; i < 5; ++i) {
    box(pcb, 1.258, 0.212, -0.558 + 0.113 * i, 0.162, 0.073, 0.06, metal);
    box(pcb, 1.258, 0.263, -0.558 + 0.113 * i, 0.104, 0.036, 0.06, i === 1 ? "#f9b623" : ink);
  }
  box(pcb, -1.046, 0.217, 0.038, 0.26, 0.084, 0.099, metal);
  box(pcb, -1.046, 0.281, 0.038, 0.15, 0.062, 0.096, new T.MeshBasicMaterial({ color: "#adfb6c" }));
  connectHeaders();
  function connectHeaders() {
    // Analog + power leads. Endpoints follow the same local transform as the board.
    pcb.updateMatrix();
    const signal = ["#e54532", "#191b1b", "#d33029", "#edbd24", "#cf4d58", "#355ab6"];
    for (let i = 0; i < 6; i++) {
      const px = [-0.276, -0.007, 0.398, 0.533, 0.668, 0.803][i];
      box(pcb, px, 0.698, 1, 0.121, 0.351, 0.126, ink, 0.013);
      const source = new T.Vector3(px, 0.823, 1).applyMatrix4(pcb.matrix);
      const bx = [-1.451, -1.32, ...taps.map((x) => x + 1.435)][i];
      const bz = i < 2 ? -1.74 - i * 0.107 : -3.17;
      const mid = (source.x + bx) / 2;
      const peak = 1.15 + i * 0.115;
      lead(bx - 1.66, bz + 2.742, signal[i]);
      wire(
        assembly,
        [
          source.toArray(),
          [source.x, 1.033, source.z],
          [source.x + 0.403, peak, source.z + 0.238 - i * 0.09],
          [mid, peak + 0.124, -1.292 - i * 0.35],
          [bx - 0.168, peak - 0.112, bz],
          [bx, 0.817, bz],
          [bx, 0.728, bz],
        ],
        signal[i],
        0.043,
      );
    }
  }
  return { assembly, switches };
}

// Merge repeated rigid parts (pin headers, jumpers, etc.) by material. Keep
// moving membranes separate and leave transparent pieces sortable by depth.
function batch(assembly, switches) {
  const parts = new Map();
  assembly.updateMatrixWorld(true);
  function visit(node) {
    if (switches.some((s) => s.membrane === node)) return;
    if (node.isMesh && node.castShadow && !node.material.map && !node.material.transparent) {
      if (!parts.has(node.material)) parts.set(node.material, []);
      parts.get(node.material).push(node);
    }
    node.children.forEach(visit);
  }
  visit(assembly);
  for (const [material, meshes] of parts) {
    if (meshes.length < 2) continue;
    const total = meshes.reduce(
      (n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count),
      0,
    );
    const merged = new T.BufferGeometry();
    const data = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3) };
    let start = 0;
    for (const mesh of meshes) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      g.applyMatrix4(mesh.matrixWorld);
      for (const attr of ["position", "normal"]) data[attr].set(g.attributes[attr].array, start);
      start += g.attributes.position.array.length;
      g.dispose();
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    for (const key in data) merged.setAttribute(key, new T.BufferAttribute(data[key], 3));
    const joint = new T.Mesh(merged, material);
    joint.castShadow = true;
    joint.receiveShadow = true;
    assembly.add(joint);
  }
}

export async function mount(
  root,
  { onPad, onPadDown, onPadUp, reduced = false, enabled = [false, false, false, false] } = {},
) {
  const canvas = document.createElement("canvas");
  const options = { alpha: true, antialias: true, powerPreference: "low-power" };
  const context = canvas.getContext("webgl2", options);
  if (!context) throw new Error("No WebGL 2 context");
  const renderer = new T.WebGLRenderer({ canvas, context, ...options });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // The light and chassis stay put. Redraw the depth map only on state changes.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-7, 7, 5, -5, 0.1, 70);
  const { assembly, switches } = build();
  batch(assembly, switches);
  scene.add(assembly);
  const light = new T.DirectionalLight("#ffefda", 2.25);
  light.position.set(-5.2, 9.3, -3.9);
  light.castShadow = true;
  light.shadow.mapSize.set(1536, 1536);
  Object.assign(light.shadow.camera, { left: -7.7, right: 7.7, top: 7.7, bottom: -7.7, far: 40 });
  light.shadow.normalBias = 0.012;
  light.shadow.bias = -0.00015;
  scene.add(light, new T.HemisphereLight("#fffdf8", "#e6dacf", 1.14));
  const fill = new T.DirectionalLight("#dfeaff", 0.86);
  fill.position.set(4, 6, 8);
  scene.add(fill);
  const rimLight = new T.DirectionalLight("#fffcf6", 0.19);
  rimLight.position.set(1.46, 8, -7.15);
  scene.add(rimLight);
  const catcher = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({
      color: "#4c2f12",
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  catcher.rotation.x = -Math.PI / 2;
  catcher.receiveShadow = true;
  scene.add(catcher);

  const homeYaw = -0.14,
    homePitch = 0.875,
    pivot = new T.Vector3(0, 0.25, 0);
  const holds = new Map();
  let yaw = homeYaw,
    pitch = homePitch,
    width = 0,
    height = 0,
    frame = 0,
    drag = null,
    disposed = false;
  let target = Array.from(enabled, Boolean);
  function render() {
    if (!width || !height || disposed) return;
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch) * 20, Math.sin(pitch) * 20, Math.cos(yaw) * Math.cos(pitch) * 20)
      .add(pivot);
    camera.lookAt(pivot);
    renderer.render(scene, camera);
  }
  function fit() {
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    // Fixed orthographic volume for the full orbit. Only resizing changes scale.
    const aspect = width / height;
    const h = Math.max(5.14, 7.12 / aspect);
    Object.assign(camera, { left: -h * aspect, right: h * aspect, top: h, bottom: -h });
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.25, 1920 / Math.max(width, height)));
    renderer.setSize(width, height, false);
    render();
  }
  function switchLights() {
    let animating = false,
      travel = false;
    for (let i = 0; i < 4; i++) {
      const item = switches[i];
      const end = target[i] ? pressed : resting;
      const delta = end - item.membrane.position.y;
      if (delta !== 0) travel = true;
      if (!reduced && Math.abs(delta) > 0.002) {
        item.membrane.position.y += delta * 0.42;
        animating = true;
      } else item.membrane.position.y = end;
      item.halo.color.set(colors[i]).multiplyScalar(target[i] ? 1 : 0.45);
      item.halo.emissiveIntensity = target[i] ? 0.68 : 0;
      item.grille.material.color.set(target[i] ? "#ffffff" : "#e7dac5");
    }
    if (!animating && travel) renderer.shadowMap.needsUpdate = true;
    render();
    frame = animating ? requestAnimationFrame(switchLights) : 0;
  }
  // Different keys need independent attenuation and sub-millimetre travel.
  switches.forEach((item, i) => {
    item.grille.material = item.grille.material.clone();
    item.membrane.position.y = target[i] ? pressed : resting;
  });

  const point = new T.Vector3();
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    let best = -1,
      dist = Infinity;
    const radius = Math.max(22, (width / (camera.right - camera.left)) * 1.08);
    switches.forEach(({ grille }, i) => {
      grille.getWorldPosition(point).project(camera);
      const dx = ((point.x + 1) * width) / 2 - x;
      const dy = ((1 - point.y) * height) / 2 - y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  }
  function down(e) {
    if (e.button !== 0 || holds.has(e.pointerId)) return;
    const pad = hit(e);
    // Each contact owns its pad through release, even if a finger drifts.
    if (pad >= 0 && onPadDown?.(pad, e.pointerId) === true) {
      holds.set(e.pointerId, pad);
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (drag || holds.size || !e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, pad, moved: false };
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (holds.has(e.pointerId)) return;
    if (!drag) {
      if (e.pointerType === "mouse") canvas.style.cursor = hit(e) >= 0 ? "pointer" : "grab";
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    canvas.style.cursor = "grabbing";
    yaw = T.MathUtils.clamp(drag.yaw - (dx / width) * 1.15, -0.385, 0.385);
    if (e.pointerType !== "touch") pitch = T.MathUtils.clamp(drag.pitch + (dy / height) * 0.85, 0.5, 0.97);
    if (!frame) frame = requestAnimationFrame(switchLights);
  }
  function up(e) {
    const id = e.pointerId;
    if (holds.has(id)) {
      const held = holds.get(id);
      holds.delete(id);
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      onPadUp?.(held, id);
      return;
    }
    if (drag?.id !== e.pointerId) return;
    const { moved, pad } = drag;
    drag = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    const released = e.type === "pointerup" ? hit(e) : -1;
    canvas.style.cursor = released >= 0 ? "pointer" : "grab";
    if (!moved && pad >= 0 && pad === released) onPad?.(pad);
  }
  function cancelContacts() {
    if (drag) up({ pointerId: drag.id, type: "pointercancel" });
    for (const pointerId of holds.keys()) up({ pointerId, type: "pointercancel" });
  }
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom;user-select:none;-webkit-touch-callout:none;cursor:grab";
  canvas.setAttribute("aria-hidden", "true");
  const restore = () => {
    renderer.shadowMap.needsUpdate = true;
    fit();
  };
  const listeners = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
    webglcontextrestored: restore,
  };
  for (const key in listeners) canvas.addEventListener(key, listeners[key]);
  window.addEventListener("blur", cancelContacts);
  root.append(canvas);
  const resize = new ResizeObserver(fit);
  resize.observe(root);
  switchLights();
  fit();
  return {
    setEnabled(values) {
      target = Array.from(values, Boolean);
      renderer.shadowMap.needsUpdate = true;
      if (!frame && !disposed) switchLights();
    },
    reset() {
      yaw = homeYaw;
      pitch = homePitch;
      render();
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", cancelContacts);
      cancelContacts();
      for (const key in listeners) canvas.removeEventListener(key, listeners[key]);
      const resources = new Set();
      scene.traverse((obj) => {
        if (obj.geometry) resources.add(obj.geometry);
        if (obj.material) {
          resources.add(obj.material);
          if (obj.material.map) resources.add(obj.material.map);
        }
      });
      resources.forEach((v) => v.dispose());
      light.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
