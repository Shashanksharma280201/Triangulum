// Procedural model of the RCO-3000-RPL rugged edge computer.
// Built from the published mechanical drawing: 192 (W) x 227 (D) x 69.5 (H) mm,
// extruded-aluminium chassis with a tapered fin crown, front service panel
// (EDGEBoost bay, USB, removable 2.5" tray) and rear I/O (4x DP, 2x LAN, 3x COM, DIO, DC-in).
// 1 world unit = 100 mm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const MM = 0.01;
const W = 192 * MM, D = 227 * MM, H = 69.5 * MM;
const BODY_TOP = 44 * MM;   // top of the solid shell, fins start here
const FOOT = 4 * MM;        // feet / mounting flange thickness

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createMaterials() {
  return {
    alu: new THREE.MeshPhysicalMaterial({ color: 0x1a1b1f, metalness: 0.9, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
    aluEdge: new THREE.MeshPhysicalMaterial({ color: 0x2a2c31, metalness: 1, roughness: 0.28 }),
    panel: new THREE.MeshStandardMaterial({ color: 0x111215, metalness: 0.6, roughness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: 0.3 }),
    port: new THREE.MeshStandardMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.8 }),
    usbBlue: new THREE.MeshStandardMaterial({ color: 0x1f5fd1, roughness: 0.5 }),
    usbRed: new THREE.MeshStandardMaterial({ color: 0xc8312c, roughness: 0.5 }),
    green: new THREE.MeshStandardMaterial({ color: 0x1f9e4a, roughness: 0.6 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x0d2a22, roughness: 0.7, metalness: 0.2 }),
    chip: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.35, metalness: 0.3 }),
    ihs: new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.22 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a64a, metalness: 1, roughness: 0.3 }),
    led: new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff6a1a, emissiveIntensity: 2.2 }),
    ledGreen: new THREE.MeshStandardMaterial({ color: 0x3cff8a, emissive: 0x3cff8a, emissiveIntensity: 1.6 }),
  };
}

// ---------- chassis ----------
function finGeometry(height, base, tip, depth) {
  const s = new THREE.Shape();
  s.moveTo(-base / 2, 0);
  s.lineTo(base / 2, 0);
  s.lineTo(tip / 2, height - tip / 2);
  s.absarc(0, height - tip / 2, tip / 2, 0, Math.PI, false);
  s.lineTo(-base / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function buildLid(m) {
  // upper shell: solid block from mid height to BODY_TOP, plus the fin crown.
  const lid = new THREE.Group();
  lid.name = 'lid';
  const shellH = BODY_TOP - 24 * MM;
  const shell = new THREE.Mesh(new RoundedBoxGeometry(W - 8 * MM, shellH, D - 6 * MM, 3, 3 * MM), m.alu);
  shell.position.y = 24 * MM + shellH / 2;
  lid.add(shell);

  const finDepth = D - 10 * MM;
  const geos = [];
  const n = 17;
  const pitch = 10.4 * MM;
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2;
    const h = (H - BODY_TOP) * (1 - Math.pow(Math.abs(k) / ((n - 1) / 2), 2.4) * 0.18);
    const g = finGeometry(h, 3.6 * MM, 1.5 * MM, finDepth);
    g.translate(k * pitch, BODY_TOP - 0.2 * MM, 0);
    geos.push(g);
  }
  // shoulder fins: angled outward down the sides, like the drawing's flared crown
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const h = (20 - j * 3.5) * MM;
      const g = finGeometry(h, 3.4 * MM, 1.4 * MM, finDepth);
      g.rotateZ(-side * (0.75 + j * 0.18));
      g.translate(side * (W / 2 - 6 * MM - j * 2.5 * MM), BODY_TOP - (6 + j * 7) * MM, 0);
      geos.push(g);
    }
  }
  const fins = new THREE.Mesh(mergeGeometries(geos), m.alu);
  fins.name = 'fins';
  lid.add(fins);

  // flat machined end caps across the fin roots, front and rear
  for (const z of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(W - 12 * MM, 3 * MM, 2 * MM), m.aluEdge);
    cap.position.set(0, BODY_TOP + 1 * MM, z * (finDepth / 2 - 1 * MM));
    lid.add(cap);
  }
  return lid;
}

function buildBase(m) {
  const base = new THREE.Group();
  base.name = 'base';
  const bh = 24 * MM - FOOT;
  // tray: floor + walls (open top, so the exploded view can show the board)
  const wall = 2.6 * MM;
  const w = W - 8 * MM, d = D - 6 * MM;
  const floor = new THREE.Mesh(new RoundedBoxGeometry(w, 3 * MM, d, 2, 1.5 * MM), m.alu);
  floor.position.y = FOOT + 1.5 * MM;
  base.add(floor);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(wall, bh, d), m.alu);
    side.position.set(s * (w / 2 - wall / 2), FOOT + bh / 2, 0);
    base.add(side);
  }
  // mounting flanges / feet (the drawing's tabs at each corner)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(26 * MM, FOOT, 22 * MM, 2, 1.2 * MM), m.aluEdge);
    foot.position.set(sx * (W / 2 - 13 * MM), FOOT / 2, sz * (D / 2 - 30 * MM));
    base.add(foot);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(2.2 * MM, 2.2 * MM, FOOT * 1.1, 16), m.port);
    hole.position.set(sx * (W / 2 - 6 * MM), FOOT / 2, sz * (D / 2 - 30 * MM));
    base.add(hole);
  }
  return base;
}

// ---------- panel detail helpers ----------
function box(w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  return mesh;
}
function screw(m, x, y, z, r = 2.6 * MM) {
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.2 * MM, 20), m.steel);
  s.rotation.x = Math.PI / 2;
  s.position.set(x, y, z);
  return s;
}
function antenna(m, x, y, z) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2 * MM, 0.9 * MM, 10, 28), m.steel);
  g.add(ring);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(4.2 * MM, 28), m.port);
  cap.position.z = -0.2 * MM;
  g.add(cap);
  g.position.set(x, y, z);
  return g;
}
function usbStack(m, x, y, z, tongue) {
  const g = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const yy = (i - 0.5) * 8 * MM;
    g.add(box(14 * MM, 6.4 * MM, 2 * MM, m.steel, 0, yy, 0));
    g.add(box(12.4 * MM, 4.8 * MM, 2.2 * MM, m.port, 0, yy, 0.2 * MM));
    g.add(box(10.8 * MM, 1.6 * MM, 2.4 * MM, tongue, 0, yy + 0.6 * MM, 0.25 * MM));
  }
  g.position.set(x, y, z);
  return g;
}
function rj45(m, x, y, z) {
  const g = new THREE.Group();
  g.add(box(15 * MM, 13 * MM, 2 * MM, m.steel, 0, 0, 0));
  g.add(box(12 * MM, 9 * MM, 2.3 * MM, m.port, 0, -0.8 * MM, 0.1 * MM));
  g.add(box(2.6 * MM, 1.6 * MM, 2.4 * MM, m.ledGreen, -4.8 * MM, 5 * MM, 0.15 * MM));
  g.add(box(2.6 * MM, 1.6 * MM, 2.4 * MM, m.led, 4.8 * MM, 5 * MM, 0.15 * MM));
  g.position.set(x, y, z);
  return g;
}
function displayPort(m, x, y, z) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = 8 * MM, h = 17 * MM, c = 2.4 * MM;
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - c); s.lineTo(w / 2 - c, h / 2); s.lineTo(-w / 2, h / 2);
  const outer = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.6 * MM, bevelEnabled: false }), m.steel);
  g.add(outer);
  g.add(box(5.6 * MM, 14 * MM, 2 * MM, m.port, -0.2 * MM, 0, 0.4 * MM));
  g.position.set(x, y, z);
  return g;
}
function db9(m, x, y, z) {
  const g = new THREE.Group();
  g.add(box(30 * MM, 12 * MM, 1 * MM, m.steel, 0, 0, 0));
  const s = new THREE.Shape();
  s.moveTo(-9 * MM, 3.6 * MM); s.lineTo(9 * MM, 3.6 * MM); s.lineTo(7.6 * MM, -3.6 * MM); s.lineTo(-7.6 * MM, -3.6 * MM);
  const d = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3 * MM, bevelEnabled: true, bevelSize: 0.6 * MM, bevelThickness: 0.4 * MM, bevelSegments: 2 }), m.steel);
  g.add(d);
  g.add(screw(m, -12.5 * MM, 0, 1.4 * MM, 1.8 * MM));
  g.add(screw(m, 12.5 * MM, 0, 1.4 * MM, 1.8 * MM));
  g.position.set(x, y, z);
  return g;
}
function terminal(m, pins, x, y, z, pitch = 3.5 * MM) {
  const g = new THREE.Group();
  const w = pins * pitch + 2 * MM;
  g.add(box(w, 9 * MM, 6 * MM, m.green, 0, 0, 2 * MM));
  for (let i = 0; i < pins; i++) {
    const px = (i - (pins - 1) / 2) * pitch;
    g.add(box(pitch * 0.62, 3.2 * MM, 1 * MM, m.port, px, 1.8 * MM, 5.1 * MM));
    g.add(screw(m, px, -2 * MM, 5.2 * MM, pitch * 0.32));
  }
  g.position.set(x, y, z);
  return g;
}

function labelTexture(lines) {
  return canvasTexture(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(205,208,214,0.85)';
    g.font = '600 30px "JetBrains Mono", monospace';
    lines.forEach(([txt, x, y, size]) => {
      g.font = `600 ${size || 30}px "JetBrains Mono", monospace`;
      g.fillText(txt, x * w, y * h);
    });
  });
}

// ---------- front panel ----------
function buildFront(m) {
  const g = new THREE.Group();
  g.name = 'front';
  const w = W - 10 * MM, h = BODY_TOP - FOOT - 2 * MM;
  const plate = box(w, h, 2 * MM, m.panel, 0, FOOT + h / 2 + 1 * MM, 0);
  g.add(plate);
  const z = 1.05 * MM;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({
    map: labelTexture([['HDD  PWR  RST', 0.02, 0.62, 22], ['LAN1 ACT  LAN2 ACT  WDT', 0.2, 0.62, 22], ['ATX/AT  PC/CAR', 0.45, 0.25, 22], ['SIM 1/2     SIM 3', 0.52, 0.42, 22]]),
    transparent: true, depthWrite: false,
  }));
  label.position.set(0, FOOT + h * 0.52, z + 0.05 * MM);
  g.add(label);

  // power / reset / LEDs (left cluster)
  g.add(antenna(m, -76 * MM, 10 * MM, z));
  g.add(screw(m, -62 * MM, 10.5 * MM, z, 3.4 * MM));
  g.add(box(2 * MM, 1.4 * MM, 1.2 * MM, m.led, -66 * MM, 16.5 * MM, z));
  g.add(box(2 * MM, 1.4 * MM, 1.2 * MM, m.ledGreen, -61 * MM, 16.5 * MM, z));
  g.add(usbStack(m, -40 * MM, 12 * MM, z, m.usbRed));
  g.add(usbStack(m, -24 * MM, 12 * MM, z, m.usbRed));
  g.add(antenna(m, -6 * MM, 10 * MM, z));
  // EDGEBoost bracket bay (upper-left) is a separate, slidable module
  // removable 2.5" HDD tray (lower right) is a separate, slidable module
  // SIM slots
  g.add(box(14 * MM, 1.6 * MM, 1 * MM, m.port, 22 * MM, 24.5 * MM, z));
  g.add(box(12 * MM, 1.6 * MM, 1 * MM, m.port, 44 * MM, 24.5 * MM, z));
  // D-sub knock-outs
  for (const x of [26, 52]) {
    const k = new THREE.Mesh(new THREE.RingGeometry(5.5 * MM, 6.2 * MM, 40), m.aluEdge);
    k.scale.set(1.8, 0.75, 1);
    k.position.set(x * MM, 33 * MM, z + 0.1 * MM);
    g.add(k);
  }
  return g;
}

function buildTray(m) {
  const g = new THREE.Group();
  g.name = 'tray';
  // drive sled
  g.add(box(74 * MM, 9.5 * MM, 100 * MM, m.panel, 0, 0, -50 * MM));
  const drive = box(70 * MM, 7 * MM, 98 * MM, m.chip, 0, 0, -51 * MM);
  g.add(drive);
  const face = new THREE.Mesh(new RoundedBoxGeometry(76 * MM, 11 * MM, 2.4 * MM, 2, 0.8 * MM), m.steel);
  face.position.z = 1.2 * MM;
  g.add(face);
  g.add(box(20 * MM, 4 * MM, 1 * MM, m.port, 4 * MM, 0, 2.5 * MM));
  g.add(screw(m, -33 * MM, 0, 2.5 * MM, 2 * MM));
  g.position.set(30 * MM, 12 * MM, 0);
  return g;
}

function buildEdgeBoost(m) {
  const g = new THREE.Group();
  g.name = 'edgeboost';
  // module body extending inward
  g.add(box(74 * MM, 14 * MM, 80 * MM, m.pcb, 0, 0, -40 * MM));
  const face = new THREE.Mesh(new RoundedBoxGeometry(78 * MM, 16 * MM, 2 * MM, 2, 1.5 * MM), m.steel);
  face.position.z = 1.1 * MM;
  g.add(face);
  // 4x M12 LAN (the drawing's flagship EDGEBoost option)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 16 * MM;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(6 * MM, 6 * MM, 6 * MM, 6), m.steel);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0, 4 * MM);
    g.add(ring);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(4.2 * MM, 4.2 * MM, 6.2 * MM, 24), m.port);
    inner.rotation.x = Math.PI / 2;
    inner.position.set(x, 0, 4.1 * MM);
    g.add(inner);
  }
  g.add(screw(m, -35 * MM, 0, 2.4 * MM, 2 * MM));
  g.add(screw(m, 35 * MM, 0, 2.4 * MM, 2 * MM));
  g.position.set(-38 * MM, 30 * MM, 0);
  return g;
}

// ---------- rear panel ----------
function buildRear(m) {
  const g = new THREE.Group();
  g.name = 'rear';
  const w = W - 10 * MM, h = BODY_TOP - FOOT - 2 * MM;
  g.add(box(w, h, 2 * MM, m.panel, 0, FOOT + h / 2 + 1 * MM, 0));
  const z = 1.05 * MM;
  g.add(antenna(m, -76 * MM, 34 * MM, z));
  g.add(box(15 * MM, 6 * MM, 1.6 * MM, m.steel, -60 * MM, 26 * MM, z)); // HDMI co-layout
  g.add(box(12 * MM, 4 * MM, 1.8 * MM, m.port, -60 * MM, 26 * MM, z + 0.2 * MM));
  for (let i = 0; i < 3; i++) g.add(displayPort(m, (-40 + i * 13) * MM, 30 * MM, z - 0.4 * MM));
  g.add(usbStack(m, 2 * MM, 30 * MM, z, m.usbRed));
  g.add(rj45(m, 22 * MM, 30 * MM, z));
  g.add(rj45(m, 40 * MM, 30 * MM, z));
  g.add(antenna(m, 56 * MM, 34 * MM, z));
  g.add(antenna(m, 76 * MM, 34 * MM, z));
  g.add(terminal(m, 3, 66 * MM, 24 * MM, z - 1 * MM, 5 * MM)); // DC-IN 9~48V
  g.add(terminal(m, 10, -58 * MM, 13 * MM, z - 1 * MM)); // DIO 8in/8out
  for (const x of [-24, 6, 36]) g.add(db9(m, x * MM, 12 * MM, z));
  g.add(screw(m, 74 * MM, 11 * MM, z, 3 * MM)); // ground screw
  return g;
}

// ---------- internals ----------
function buildInternals(m) {
  const g = new THREE.Group();
  g.name = 'internals';
  const pcbTex = canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#0c2620'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(212,166,74,0.35)'; c.lineWidth = 2;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      let x = rnd() * w, y = rnd() * h;
      c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        if (rnd() > 0.5) x += (rnd() - 0.5) * 300; else y += (rnd() - 0.5) * 300;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = 'rgba(230,230,230,0.5)';
    c.font = '600 26px monospace';
    c.fillText('RCO-3000-RPL  REV 1.0', 40, h - 40);
    c.fillText('Q670E', w * 0.62, h * 0.66);
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(170 * MM, 1.6 * MM, 200 * MM), [m.pcb, m.pcb, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.6, metalness: 0.2 }), m.pcb, m.pcb, m.pcb]);
  pcb.position.y = 0;
  g.add(pcb);

  // LGA1700 CPU with integrated heat spreader
  const cpu = new THREE.Group(); cpu.name = 'cpu';
  cpu.add(box(45 * MM, 1.4 * MM, 37.5 * MM, m.pcb, 0, 1.5 * MM, 0));
  cpu.add(box(36 * MM, 2.4 * MM, 30 * MM, m.ihs, 0, 3.2 * MM, 0));
  cpu.add(box(50 * MM, 1 * MM, 2 * MM, m.steel, 0, 2 * MM, 21 * MM));
  cpu.add(box(50 * MM, 1 * MM, 2 * MM, m.steel, 0, 2 * MM, -21 * MM));
  cpu.position.set(-10 * MM, 0, -10 * MM);
  g.add(cpu);

  // chipset
  g.add(box(18 * MM, 1.6 * MM, 18 * MM, m.chip, 50 * MM, 1.6 * MM, 30 * MM));

  // DDR5 SO-DIMM
  const dimm = new THREE.Group(); dimm.name = 'dimm';
  dimm.add(box(69.6 * MM, 1 * MM, 30 * MM, m.pcb, 0, 0, 0));
  for (let i = 0; i < 4; i++) dimm.add(box(11 * MM, 1.2 * MM, 9 * MM, m.chip, (i - 1.5) * 15 * MM, 1 * MM, 3 * MM));
  dimm.add(box(66 * MM, 0.4 * MM, 3 * MM, m.gold, 0, -0.5 * MM, -13.5 * MM));
  dimm.position.set(52 * MM, 7 * MM, -45 * MM);
  g.add(dimm);

  // M.2 modules
  const m2s = new THREE.Group(); m2s.name = 'm2';
  for (let i = 0; i < 2; i++) {
    const card = new THREE.Group();
    card.add(box(22 * MM, 0.8 * MM, 80 * MM, m.pcb, 0, 0, 0));
    card.add(box(16 * MM, 1.2 * MM, 14 * MM, m.chip, 0, 0.9 * MM, -20 * MM));
    card.add(box(16 * MM, 1.2 * MM, 14 * MM, m.chip, 0, 0.9 * MM, 6 * MM));
    card.add(box(18 * MM, 0.4 * MM, 3 * MM, m.gold, 0, 0, 39 * MM));
    card.position.set((-66 + i * 26) * MM, 4 * MM, 30 * MM);
    m2s.add(card);
  }
  g.add(m2s);

  // capacitors / power stage
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * MM, 2.6 * MM, 7 * MM, 16), m.chip);
    c.position.set((-48 + i * 7) * MM, 4.3 * MM, -48 * MM);
    g.add(c);
  }
  // thermal pad glow over the CPU (shown when lid lifts)
  g.position.y = 9 * MM;
  return g;
}

export function createRCO() {
  const m = createMaterials();
  const root = new THREE.Group();
  root.name = 'RCO-3000-RPL';
  const body = new THREE.Group();
  body.position.y = -H / 2; // centre the unit vertically on its pivot
  root.add(body);

  const base = buildBase(m);
  const lid = buildLid(m);
  const front = buildFront(m);
  front.position.z = D / 2 - 3 * MM;
  const rear = buildRear(m);
  rear.position.z = -(D / 2 - 3 * MM);
  rear.rotation.y = Math.PI;
  const internals = buildInternals(m);
  const tray = buildTray(m);
  tray.position.z += D / 2 - 2 * MM;
  const edge = buildEdgeBoost(m);
  edge.position.z += D / 2 - 2 * MM;

  body.add(base, lid, front, rear, internals, tray, edge);

  const parts = { root, body, lid, base, front, rear, internals, tray, edge, materials: m,
    dimm: internals.getObjectByName('dimm'), m2: internals.getObjectByName('m2'), cpu: internals.getObjectByName('cpu') };

  // rest positions for the explode animation
  const rest = {
    lidY: lid.position.y, frontZ: front.position.z, rearZ: rear.position.z,
    trayZ: tray.position.z, edgeZ: edge.position.z, intY: internals.position.y,
    dimmY: parts.dimm.position.y, m2Y: parts.m2.position.y,
  };

  // e in [0,1]: lid lifts, panels separate, modules slide, memory floats.
  parts.setExplode = (e, slide = e) => {
    const ease = (t) => t * t * (3 - 2 * t);
    const a = ease(Math.min(1, e * 1.25));
    const b = ease(Math.max(0, Math.min(1, (e - 0.2) / 0.8)));
    lid.position.y = rest.lidY + a * 0.7;
    lid.rotation.x = -a * 0.06;
    internals.position.y = rest.intY + b * 0.32;
    front.position.z = rest.frontZ + b * 0.42;
    rear.position.z = rest.rearZ - b * 0.42;
    tray.position.z = rest.trayZ + ease(slide) * 0.6;
    edge.position.z = rest.edgeZ + ease(Math.max(0, slide - 0.15) / 0.85) * 0.55;
    edge.position.y = edge.userData.y0 + b * 0.18;
    parts.dimm.position.y = rest.dimmY + b * 0.26;
    parts.m2.position.y = rest.m2Y + b * 0.14;
  };
  edge.userData.y0 = edge.position.y;

  // anchors for HTML callouts, in body-local coordinates
  parts.anchors = {
    cpu: new THREE.Vector3(-10 * MM, 0.12, -10 * MM),
    dimm: new THREE.Vector3(52 * MM, 0.12, -45 * MM),
    m2: new THREE.Vector3(-53 * MM, 0.1, 30 * MM),
    tray: new THREE.Vector3(30 * MM, 12 * MM, D / 2 + 0.45),
    edge: new THREE.Vector3(-38 * MM, 30 * MM, D / 2 + 0.4),
    fins: new THREE.Vector3(0, H + 0.7, 0),
    lan: new THREE.Vector3(-31 * MM, 30 * MM, -D / 2),
    dp: new THREE.Vector3(27 * MM, 30 * MM, -D / 2),
    com: new THREE.Vector3(-6 * MM, 12 * MM, -D / 2),
    dc: new THREE.Vector3(-66 * MM, 24 * MM, -D / 2),
    dio: new THREE.Vector3(58 * MM, 13 * MM, -D / 2),
  };
  parts.dims = { W, D, H };
  return parts;
}
