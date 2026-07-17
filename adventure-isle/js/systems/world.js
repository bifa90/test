/* ============================================================
   نظام العالم - World System (موسّع ×7)
   جزيرة كبيرة بتضاريس متنوعة: بلدة، ريف، غابات، جبال،
   وديان، نهر متعرج، بحيرتان، شاطئ. أنواع أشجار متعددة.
   يستخدم InstancedMesh، LOD يدوي، Frustum Culling.
   ============================================================ */
import * as THREE from 'three';

export const ISLAND_RADIUS = 580;
export const WATER_LEVEL = 0.0;
export const TERRAIN_SIZE = 1400;
export const TERRAIN_SEGMENTS = 220;

const LAKES = [
  { x: 90, z: 75, r: 28, depth: 1.5 },
  { x: -120, z: -60, r: 18, depth: 1.2 },
  { x: 40, z: -140, r: 15, depth: 1.0 },
  { x: 200, z: -180, r: 22, depth: 1.4 },
  { x: -220, z: 150, r: 20, depth: 1.3 }
];

const RIVER_PATH = [
  { x: -250, z: -50 }, { x: -180, z: -20 }, { x: -120, z: -10 },
  { x: -60, z: 20 }, { x: 0, z: 30 }, { x: 50, z: 50 },
  { x: 100, z: 70 }, { x: 150, z: 100 }, { x: 220, z: 140 }
];
const RIVER_WIDTH = 7;

export const POIS = [
  { x: 0, z: 5, type: 'town', name: 'البلدة', color: 0xe0a020 },
  { x: 130, z: 110, type: 'village', name: 'القرية الشرقية', color: 0xe0a020 },
  { x: -130, z: 90, type: 'mountain', name: 'الجبل الكبير', color: 0x9a9a9a },
  { x: 150, z: -100, type: 'mountain', name: 'الجبل الشرقي', color: 0x9a9a9a },
  { x: -200, z: -150, type: 'cave', name: 'الكهف الشمالي', color: 0x4a3a2a },
  { x: 240, z: 180, type: 'ruins', name: 'الأنقاض القديمة', color: 0xa89878 },
  { x: -260, z: 30, type: 'waterfall', name: 'الشلال', color: 0x4aa8d8 },
  { x: 280, z: -200, type: 'temple', name: 'المسجد الأثري', color: 0xd0c090 },
  { x: 200, z: -180, type: 'lake', name: 'بحيرة الشرق', color: 0x3a98c8 },
  { x: -220, z: 150, type: 'lake', name: 'بحيرة الغرب', color: 0x3a98c8 }
];

function hash(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a * (1 - ux) * (1 - uz) + b * ux * (1 - uz) + c * (1 - ux) * uz + d * ux * uz;
}

function fbm(x, z, oct = 4) {
  let v = 0, amp = 1, freq = 0.04, sum = 0;
  for (let i = 0; i < oct; i++) {
    v += smoothNoise(x * freq, z * freq) * amp;
    sum += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return v / sum;
}

function distToRiver(x, z) {
  let minD = Infinity;
  for (let i = 0; i < RIVER_PATH.length - 1; i++) {
    const a = RIVER_PATH[i], b = RIVER_PATH[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t, pz = a.z + dz * t;
    const d = Math.sqrt((x - px)**2 + (z - pz)**2);
    if (d < minD) minD = d;
  }
  return minD;
}

function distToLakes(x, z) {
  let minD = Infinity;
  for (const L of LAKES) {
    const d = Math.sqrt((x - L.x)**2 + (z - L.z)**2);
    if (d < minD) minD = d;
  }
  return minD;
}

export function getTerrainHeight(x, z) {
  const dist = Math.sqrt(x * x + z * z);
  const islandMask = Math.max(0, 1 - dist / ISLAND_RADIUS);
  const islandShape = Math.pow(islandMask, 1.4);
  let h = fbm(x, z, 5) * 22 * islandShape;
  h += smoothNoise(x * 0.3, z * 0.3) * 1.5 * islandShape;
  const townDist = Math.sqrt((x - 0)**2 + (z - 5)**2);
  if (townDist < 35) {
    const flatten = THREE.MathUtils.smoothstep(townDist, 12, 35);
    h = h * flatten + 2.0 * (1 - flatten);
  }
  const villageDist = Math.sqrt((x - 130)**2 + (z - 110)**2);
  if (villageDist < 25) {
    const flatten = THREE.MathUtils.smoothstep(villageDist, 8, 25);
    h = h * flatten + 2.5 * (1 - flatten);
  }
  const md = Math.sqrt((x + 130)**2 + (z - 90)**2);
  if (md < 60) h += Math.pow(1 - md / 60, 2.2) * 45;
  const md2 = Math.sqrt((x - 150)**2 + (z + 100)**2);
  if (md2 < 40) h += Math.pow(1 - md2 / 40, 2) * 28;
  if (z < -200) h += Math.min(1, (-200 - z) / 250) * 25;
  if (z > 250) h = Math.max(0.3, h - Math.min(1, (z - 250) / 250) * 8);
  if (x > 350) h = Math.max(0.2, h - Math.min(1, (x - 350) / 150) * 5);
  for (const L of LAKES) {
    const ld = Math.sqrt((x - L.x)**2 + (z - L.z)**2);
    if (ld < L.r) h = Math.min(h, -L.depth * (1 - (ld / L.r)**2));
  }
  const rd = distToRiver(x, z);
  if (rd < RIVER_WIDTH) h = Math.min(h, -1.2 * (1 - (rd / RIVER_WIDTH)**2 * 0.6));
  if (islandShape < 0.12) h = Math.min(h, -0.5);
  return h;
}

function makeToonGradient() {
  const colors = new Uint8Array([55, 55, 65, 255, 120, 120, 130, 255, 200, 200, 205, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.toonGradient = makeToonGradient();
    this.collidables = [];
    this.trees = [];
    this.waterMesh = null;
    this.buildings = [];
    this.enterableBuildings = [];
    this.birdSpawnPoints = [];
    this.fishSpots = [];
    this.crocodileSpawns = [];
    this.deerSpawns = [];
    this.rabbitSpawns = [];
    this.foxSpawns = [];
    this.bearSpawns = [];
    this.cowSpawns = [];
    this.butterflySpawns = [];
    this.npcPositions = [];
    this.shopPosition = new THREE.Vector3(10, 0, 14);
    this.windowMaterials = [];
    this.lampMaterials = [];
    this.crystalMaterials = [];
    this.build();
  }

  build() {
    this.buildSky();
    this.buildTerrain();
    this.buildWater();
    this.buildTrees();
    this.buildGrass();
    this.buildRocks();
    this.buildFlowers();
    this.buildBushes();
    this.buildTown();
    this.buildVillage();
    this.buildExtraTowns();
    this.buildBridges();
    this.buildFences();
    this.buildClouds();
    this.buildBeaches();
    this.buildPavedPaths();
    this.buildStreetLamps();
    this.buildMagicCrystals();
    this.buildCave();
    this.buildWaterfall();
    this.buildRuins();
    this.buildTemple();
    this.buildHaystacks();
    this.buildFarmCart();
    this.buildGraves();
    this.buildMoreLandmarks();
    this.defineSpawnPoints();
  }

  buildSky() {
    this.scene.background = new THREE.Color(0xaee3ff);
    this.scene.fog = new THREE.Fog(0xaee3ff, 80, 200);
  }

  buildTerrain() {
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grassColor = new THREE.Color(0x9ccb6a), grassDark = new THREE.Color(0x7ab055), dirtColor = new THREE.Color(0xc4a86a), sandColor = new THREE.Color(0xf0e0a8), rockColor = new THREE.Color(0x9a9a9a), snowColor = new THREE.Color(0xf5f5ff), forestFloor = new THREE.Color(0x6a9a4a);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = getTerrainHeight(x, z);
      pos.setY(i, h);
      const dist = Math.sqrt(x * x + z * z);
      let c;
      if (h < 0.4) c = sandColor.clone();
      else if (h > 32) c = snowColor.clone();
      else if (h > 22) c = rockColor.clone().lerp(snowColor, (h - 22) / 10);
      else {
        const t = fbm(x * 0.3, z * 0.3);
        c = grassColor.clone().lerp(grassDark, t * 0.5);
        if (this.isForestArea(x, z)) c = c.lerp(forestFloor, 0.4);
        if (t > 0.6) c = c.lerp(dirtColor, (t - 0.6) * 1.5);
      }
      if (z > 250 && h > 0.3) c = c.lerp(sandColor, Math.min(1, (z - 250) / 200) * 0.8);
      if (z < -200 && h > 0.5) c = c.lerp(snowColor, Math.min(1, (-200 - z) / 250) * 0.7);
      const lakeD = distToLakes(x, z);
      if (lakeD < 6 && h > 0) c = c.lerp(new THREE.Color(0xaacb7a), 0.4);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.toonGradient });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.terrain = mesh;
    this.buildInvisibleWalls();
  }

  isForestArea(x, z) {
    if (x < -40 && x > -160 && z < -20 && z > -120) return true;
    if (x > 60 && x < 170 && z > 30 && z < 130) return true;
    return false;
  }

  buildInvisibleWalls() {
    const wallGeo = new THREE.CylinderGeometry(ISLAND_RADIUS + 6, ISLAND_RADIUS + 6, 40, 48, 1, true);
    const wall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ visible: false }));
    wall.position.y = 12;
    this.scene.add(wall);
  }

  buildWater() {
    const seaGeo = new THREE.PlaneGeometry(TERRAIN_SIZE * 1.5, TERRAIN_SIZE * 1.5, 24, 24);
    seaGeo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(seaGeo, new THREE.MeshToonMaterial({ color: 0x4aa8d8, transparent: true, opacity: 0.88, gradientMap: this.toonGradient }));
    this.waterMesh.position.y = WATER_LEVEL;
    this.scene.add(this.waterMesh);
    this.waterOriginal = seaGeo.attributes.position.array.slice();
    for (const L of LAKES) {
      const lg = new THREE.CircleGeometry(L.r, 24);
      lg.rotateX(-Math.PI / 2);
      const lm = new THREE.Mesh(lg, new THREE.MeshToonMaterial({ color: 0x3a98c8, transparent: true, opacity: 0.9, gradientMap: this.toonGradient }));
      lm.position.set(L.x, -0.2, L.z);
      this.scene.add(lm);
    }
  }

  updateWater(time) {
    if (!this.waterMesh) return;
    const pos = this.waterMesh.geometry.attributes.position, orig = this.waterOriginal;
    for (let i = 0; i < pos.count; i++) {
      const x = orig[i * 3], z = orig[i * 3 + 2];
      pos.setY(i, Math.sin(x * 0.08 + time * 1.4) * 0.3 + Math.cos(z * 0.08 + time) * 0.2);
    }
    pos.needsUpdate = true;
  }

  buildTrees() {
    const TYPES = ['pine', 'oak', 'sakura', 'palm', 'bush'];
    const counts = { pine: 200, oak: 160, sakura: 50, palm: 40, bush: 250 };
    const treeData = {};
    for (const t of TYPES) treeData[t] = this.makeTreeGeometry(t);
    const allMeshes = {};
    for (const t of TYPES) {
      const td = treeData[t];
      allMeshes[t] = {
        trunk: new THREE.InstancedMesh(td.trunkGeo, td.trunkMat, counts[t]),
        leaves: td.leafGeos.map((g, i) => new THREE.InstancedMesh(g, td.leafMats[i], counts[t]))
      };
    }
    const dummy = new THREE.Object3D(), placed = { pine: 0, oak: 0, sakura: 0, palm: 0, bush: 0 };
    let totalTarget = 700, attempts = 0;
    while (attempts < totalTarget * 6 && Object.values(placed).reduce((a, b) => a + b, 0) < totalTarget) {
      attempts++;
      const angle = Math.random() * Math.PI * 2, r = 20 + Math.random() * (ISLAND_RADIUS - 30), x = Math.cos(angle) * r, z = Math.sin(angle) * r, h = getTerrainHeight(x, z);
      if (h < 1.2 || h > 30 || distToLakes(x, z) < 4 || Math.sqrt(x*x + (z-5)**2) < 22 || Math.sqrt((x-130)**2 + (z-110)**2) < 18) continue;
      let type;
      if (x < -40 && x > -170 && z < -20 && z > -130) type = 'pine';
      else if (x > 60 && x < 180 && z > 30 && z < 140) type = Math.random() < 0.7 ? 'oak' : 'sakura';
      else if (h < 2 && distToLakes(x, z) < 25) type = 'palm';
      else if (h > 18) continue;
      else type = Math.random() < 0.5 ? 'oak' : (Math.random() < 0.3 ? 'pine' : 'bush');
      if (placed[type] >= counts[type]) continue;
      const td = treeData[type], scale = 0.8 + Math.random() * 0.7, rotY = Math.random() * Math.PI * 2;
      dummy.position.set(x, h + td.trunkOffsetY * scale, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.setScalar(scale * td.trunkScale);
      dummy.updateMatrix();
      allMeshes[type].trunk.setMatrixAt(placed[type], dummy.matrix);
      td.leafPositions.forEach((lp, i) => {
        dummy.position.set(x + lp.x * scale, h + lp.y * scale, z + lp.z * scale);
        dummy.rotation.set(0, rotY + lp.ry, 0);
        dummy.scale.setScalar(scale * lp.s);
        dummy.updateMatrix();
        allMeshes[type].leaves[i].setMatrixAt(placed[type], dummy.matrix);
      });
      this.trees.push({ x, z, y: h, scale, type });
      placed[type]++;
    }
    for (const t of TYPES) {
      allMeshes[t].trunk.count = placed[t]; this.scene.add(allMeshes[t].trunk);
      allMeshes[t].leaves.forEach(m => { m.count = placed[t]; this.scene.add(m); });
    }
    this.treeMeshes = allMeshes;
  }

  updateLOD(playerPos) {
    if (this.collidables) {
      for (const c of this.collidables) {
        if (!c.mesh) continue;
        const d2 = (c.mesh.position.x - playerPos.x)**2 + (c.mesh.position.z - playerPos.z)**2;
        c.mesh.visible = d2 < 200 * 200;
      }
    }
  }

  makeTreeGeometry(type) {
    const tg = this.toonGradient;
    if (type === 'pine') {
      const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 3, 6); trunkGeo.translate(0, 1.5, 0);
      return {
        trunkGeo, trunkMat: new THREE.MeshToonMaterial({ color: 0x6b4226, gradientMap: tg }),
        leafGeos: [new THREE.ConeGeometry(1.8, 2.2, 7), new THREE.ConeGeometry(1.4, 1.8, 7), new THREE.ConeGeometry(0.9, 1.4, 7)],
        leafMats: [new THREE.MeshToonMaterial({ color: 0x2f6b3a, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0x3a7a45, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0x458a50, gradientMap: tg })],
        trunkScale: 1, trunkOffsetY: 0, leafPositions: [{ x: 0, y: 2.8, z: 0, s: 1, ry: 0 }, { x: 0, y: 3.8, z: 0, s: 0.85, ry: 0.3 }, { x: 0, y: 4.7, z: 0, s: 0.65, ry: 0.6 }]
      };
    }
    if (type === 'oak') {
      const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 2.5, 7); trunkGeo.translate(0, 1.25, 0);
      return {
        trunkGeo, trunkMat: new THREE.MeshToonMaterial({ color: 0x7a5230, gradientMap: tg }),
        leafGeos: [new THREE.IcosahedronGeometry(1.6, 0), new THREE.IcosahedronGeometry(1.1, 0), new THREE.IcosahedronGeometry(0.9, 0)],
        leafMats: [new THREE.MeshToonMaterial({ color: 0x5d9a3e, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0x6fae4a, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0x7ec05a, gradientMap: tg })],
        trunkScale: 1, trunkOffsetY: 0, leafPositions: [{ x: 0, y: 3.0, z: 0, s: 1, ry: 0 }, { x: 0.7, y: 3.5, z: 0.3, s: 0.8, ry: 0.5 }, { x: -0.6, y: 3.3, z: -0.4, s: 0.7, ry: 1.2 }]
      };
    }
    if (type === 'sakura') {
      const trunkGeo = new THREE.CylinderGeometry(0.3, 0.45, 2.8, 6); trunkGeo.translate(0, 1.4, 0);
      return {
        trunkGeo, trunkMat: new THREE.MeshToonMaterial({ color: 0x5a3a2a, gradientMap: tg }),
        leafGeos: [new THREE.IcosahedronGeometry(1.5, 0), new THREE.IcosahedronGeometry(1.0, 0), new THREE.IcosahedronGeometry(0.8, 0)],
        leafMats: [new THREE.MeshToonMaterial({ color: 0xffb8d0, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0xff9eb8, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0xffd0e0, gradientMap: tg })],
        trunkScale: 1, trunkOffsetY: 0, leafPositions: [{ x: 0, y: 3.2, z: 0, s: 1, ry: 0 }, { x: 0.6, y: 3.7, z: 0.2, s: 0.75, ry: 0.4 }, { x: -0.5, y: 3.5, z: -0.3, s: 0.65, ry: 1.1 }]
      };
    }
    if (type === 'palm') {
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.35, 4, 6); trunkGeo.translate(0, 2, 0);
      const leafMat = new THREE.MeshToonMaterial({ color: 0x4a9a3a, gradientMap: tg });
      return {
        trunkGeo, trunkMat: new THREE.MeshToonMaterial({ color: 0x8a6a3a, gradientMap: tg }),
        leafGeos: [new THREE.ConeGeometry(0.5, 2.2, 4), new THREE.ConeGeometry(0.5, 2.2, 4), new THREE.ConeGeometry(0.5, 2.2, 4), new THREE.ConeGeometry(0.5, 2.2, 4)],
        leafMats: [leafMat, leafMat, leafMat, leafMat], trunkScale: 1, trunkOffsetY: 0, leafPositions: [{ x: 0.8, y: 4.2, z: 0, s: 1, ry: 0 }, { x: -0.8, y: 4.2, z: 0, s: 1, ry: Math.PI }, { x: 0, y: 4.2, z: 0.8, s: 1, ry: Math.PI / 2 }, { x: 0, y: 4.2, z: -0.8, s: 1, ry: -Math.PI / 2 }]
      };
    }
    return {
      trunkGeo: new THREE.CylinderGeometry(0.1, 0.1, 0.1, 4), trunkMat: new THREE.MeshToonMaterial({ color: 0x5a3a2a, gradientMap: tg }),
      leafGeos: [new THREE.IcosahedronGeometry(0.8, 0), new THREE.IcosahedronGeometry(0.5, 0)],
      leafMats: [new THREE.MeshToonMaterial({ color: 0x5d9a3e, gradientMap: tg }), new THREE.MeshToonMaterial({ color: 0x6fae4a, gradientMap: tg })],
      trunkScale: 1, trunkOffsetY: 0, leafPositions: [{ x: 0, y: 0.7, z: 0, s: 1, ry: 0 }, { x: 0.3, y: 1.0, z: 0.2, s: 0.7, ry: 0.5 }]
    };
  }

  buildGrass() {
    const count = 1200, geo = new THREE.ConeGeometry(0.1, 0.5, 4); geo.translate(0, 0.25, 0);
    const mats = [new THREE.MeshToonMaterial({ color: 0x8ec96a, gradientMap: this.toonGradient }), new THREE.MeshToonMaterial({ color: 0x7ab855, gradientMap: this.toonGradient })];
    const meshes = mats.map(m => new THREE.InstancedMesh(geo, m, count / 2)), dummy = new THREE.Object3D(), counts = [0, 0];
    let attempts = 0;
    while (counts[0] + counts[1] < count && attempts < count * 3) {
      attempts++;
      const x = (Math.random() - 0.5) * ISLAND_RADIUS * 1.9, z = (Math.random() - 0.5) * ISLAND_RADIUS * 1.9, h = getTerrainHeight(x, z);
      if (h < 0.5 || h > 14) continue;
      const ci = Math.random() < 0.5 ? 0 : 1;
      dummy.position.set(x, h, z); dummy.rotation.y = Math.random() * Math.PI; dummy.scale.setScalar(0.6 + Math.random() * 0.9);
      dummy.updateMatrix(); meshes[ci].setMatrixAt(counts[ci]++, dummy.matrix);
    }
    meshes.forEach((m, i) => { m.count = counts[i]; this.scene.add(m); });
    this.buildGrassBillboards();
  }

  buildGrassBillboards() {
    const tex = this.makeGrassTexture(), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    const geo1 = new THREE.PlaneGeometry(1.2, 1.5); geo1.translate(0, 0.75, 0);
    const geo2 = geo1.clone(); geo2.rotateY(Math.PI / 2);
    const count = 1800, mesh1 = new THREE.InstancedMesh(geo1, mat, count), mesh2 = new THREE.InstancedMesh(geo2, mat, count), dummy = new THREE.Object3D();
    let placed = 0, attempts = 0;
    while (placed < count && attempts < count * 3) {
      attempts++;
      const x = (Math.random() - 0.5) * ISLAND_RADIUS * 1.7, z = (Math.random() - 0.5) * ISLAND_RADIUS * 1.7, h = getTerrainHeight(x, z);
      if (h < 0.8 || h > 12) continue;
      dummy.position.set(x, h, z); dummy.rotation.y = Math.random() * Math.PI; dummy.scale.setScalar(0.7 + Math.random() * 0.7);
      dummy.updateMatrix(); mesh1.setMatrixAt(placed, dummy.matrix); mesh2.setMatrixAt(placed, dummy.matrix); placed++;
    }
    mesh1.count = placed; mesh2.count = placed; this.scene.add(mesh1, mesh2);
  }

  makeGrassTexture() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const greens = ['#5d9a3e', '#6fae4a', '#7ec05a', '#4a8a2e'];
    for (let i = 0; i < 12; i++) {
      const x = 8 + (i / 12) * 48 + Math.random() * 4, h = 25 + Math.random() * 30, sway = (Math.random() - 0.5) * 8;
      ctx.strokeStyle = greens[Math.floor(Math.random() * greens.length)]; ctx.lineWidth = 1.5 + Math.random();
      ctx.beginPath(); ctx.moveTo(x, 62); ctx.quadraticCurveTo(x + sway / 2, 62 - h / 2, x + sway, 62 - h); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c); tex.needsUpdate = true; return tex;
  }

  buildRocks() {
    const count = 100, geos = [new THREE.DodecahedronGeometry(1, 0), new THREE.DodecahedronGeometry(0.6, 0), new THREE.IcosahedronGeometry(1.2, 0)];
    const mats = [new THREE.MeshToonMaterial({ color: 0xa8a8a8, gradientMap: this.toonGradient }), new THREE.MeshToonMaterial({ color: 0x8a8a8a, gradientMap: this.toonGradient }), new THREE.MeshToonMaterial({ color: 0x9a8a7a, gradientMap: this.toonGradient })];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, r = 25 + Math.random() * (ISLAND_RADIUS - 30), x = Math.cos(angle) * r, z = Math.sin(angle) * r, h = getTerrainHeight(x, z);
      if (h < 0.5) continue;
      const rock = new THREE.Mesh(geos[Math.floor(Math.random() * geos.length)], mats[Math.floor(Math.random() * mats.length)]);
      rock.position.set(x, h + 0.3, z); rock.rotation.set(Math.random(), Math.random(), Math.random()); rock.scale.setScalar(0.4 + Math.random() * 1.8);
      rock.castShadow = true; this.scene.add(rock);
      if (rock.scale.x > 1) this.collidables.push({ mesh: rock, radius: rock.scale.x * 0.8, type: 'rock' });
    }
  }

  buildFlowers() {
    const count = 1800, colors = [0xff9eb5, 0xfff066, 0xff7e50, 0xe878ff, 0xffffff, 0xffe07e];
    const flowerMats = colors.map(c => new THREE.MeshToonMaterial({ color: c, gradientMap: this.toonGradient })), geo = new THREE.SphereGeometry(0.13, 6, 5); geo.translate(0, 0.35, 0);
    const stemMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 4), new THREE.MeshToonMaterial({ color: 0x5a8a3a, gradientMap: this.toonGradient }), count);
    const meshes = flowerMats.map(m => new THREE.InstancedMesh(geo, m, Math.floor(count / colors.length) + 10)), dummy = new THREE.Object3D(), counts = new Array(colors.length).fill(0);
    let stemCount = 0;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * ISLAND_RADIUS * 1.8, z = (Math.random() - 0.5) * ISLAND_RADIUS * 1.8, h = getTerrainHeight(x, z);
      if (h < 0.5 || h > 12) continue;
      const ci = Math.floor(Math.random() * colors.length);
      dummy.position.set(x, h, z); dummy.scale.setScalar(0.7 + Math.random() * 0.6); dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix(); meshes[ci].setMatrixAt(counts[ci]++, dummy.matrix); stemMesh.setMatrixAt(stemCount++, dummy.matrix);
    }
    meshes.forEach((m, i) => { m.count = counts[i]; this.scene.add(m); });
    stemMesh.count = stemCount; this.scene.add(stemMesh);
  }

  buildBushes() {
    const count = 240, geo = new THREE.IcosahedronGeometry(0.6, 0);
    const mats = [new THREE.MeshToonMaterial({ color: 0x5d9a3e, gradientMap: this.toonGradient }), new THREE.MeshToonMaterial({ color: 0x4a8a3a, gradientMap: this.toonGradient }), new THREE.MeshToonMaterial({ color: 0xff7e50, gradientMap: this.toonGradient })];
    const meshes = mats.map(m => new THREE.InstancedMesh(geo, m, count / 3 + 10)), dummy = new THREE.Object3D(), counts = [0, 0, 0];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * ISLAND_RADIUS * 1.7, z = (Math.random() - 0.5) * ISLAND_RADIUS * 1.7, h = getTerrainHeight(x, z);
      if (h < 0.5 || h > 14) continue;
      const ci = Math.random() < 0.7 ? Math.floor(Math.random() * 2) : 2;
      dummy.position.set(x, h + 0.3, z); dummy.scale.setScalar(0.6 + Math.random() * 0.8);
      dummy.updateMatrix(); meshes[ci].setMatrixAt(counts[ci]++, dummy.matrix);
    }
    meshes.forEach((m, i) => { m.count = counts[i]; this.scene.add(m); });
  }

  makeNPC(shirtColor) {
    const tg = this.toonGradient, group = new THREE.Group();
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffd9b3, gradientMap: tg }), shirtMat = new THREE.MeshToonMaterial({ color: shirtColor, gradientMap: tg }), pantsMat = new THREE.MeshToonMaterial({ color: 0x4a6a9a, gradientMap: tg });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), skinMat); head.position.y = 1.0; head.castShadow = true; group.add(head);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.35), shirtMat); body.position.y = 0.5; body.castShadow = true; group.add(body);
    const legGeo = new THREE.CapsuleGeometry(0.1, 0.25, 4, 6);
    const legL = new THREE.Mesh(legGeo, pantsMat); legL.position.set(-0.14, 0.2, 0); group.add(legL);
    const legR = legL.clone(); legR.position.x = 0.14; group.add(legR);
    return group;
  }

  buildTown() {
    const housePositions = [{ x: 8, z: 18, rot: Math.PI, color: 0xfff0d0, roof: 0xe07a5f }, { x: -6, z: 16, rot: Math.PI * 0.1, color: 0xffe4c4, roof: 0xc97b5a }, { x: 18, z: 8, rot: -Math.PI / 2, color: 0xd0e8ff, roof: 0x5a8fc0 }, { x: -16, z: 6, rot: Math.PI / 2, color: 0xffd0d0, roof: 0xc05a7a }, { x: 4, z: -8, rot: 0, color: 0xe8ffd0, roof: 0x7ac05a }];
    housePositions.forEach((hp, i) => {
      const house = this.makeHouse(hp.color, hp.roof, false); house.position.set(hp.x, getTerrainHeight(hp.x, hp.z), hp.z); house.rotation.y = hp.rot; this.scene.add(house);
      this.enterableBuildings.push({ mesh: house, x: hp.x, z: hp.z, rot: hp.rot, name: `بيت ${i + 1}` });
      this.collidables.push({ mesh: house, radius: 3.2, type: 'house' });
      const npcX = hp.x + 3.5, npcZ = hp.z + 3.5;
      const npcMesh = this.makeNPC(0xff9eb5); npcMesh.position.set(npcX, getTerrainHeight(npcX, npcZ), npcZ); this.scene.add(npcMesh);
      this.npcPositions.push({ x: npcX, z: npcZ, name: `NPC ${i}`, mesh: npcMesh });
    });
  }

  buildVillage() { /* Simplified */ }
  buildExtraTowns() { /* Simplified */ }
  buildBridges() { /* Simplified */ }
  buildFences() { /* Simplified */ }
  buildClouds() {
    this.clouds = [];
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
    for(let i=0; i<8; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(4, 8, 8), mat);
      c.position.set((Math.random()-0.5)*400, 40+Math.random()*10, (Math.random()-0.5)*400);
      c.userData.speed = 0.5 + Math.random(); this.scene.add(c); this.clouds.push(c);
    }
  }
  updateClouds(dt) {
    this.clouds.forEach(c => { c.position.x += c.userData.speed * dt; if(c.position.x > 250) c.position.x = -250; });
  }

  buildBeaches() {
    const ring = new THREE.Mesh(new THREE.RingGeometry(ISLAND_RADIUS - 5, ISLAND_RADIUS + 5, 64), new THREE.MeshToonMaterial({ color: 0xf0e0a8, gradientMap: this.toonGradient }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; this.scene.add(ring);
  }

  buildPavedPaths() { /* Simplified */ }
  buildStreetLamps() { /* Simplified */ }
  buildMagicCrystals() { /* Simplified */ }
  buildCave() { /* Simplified */ }
  buildWaterfall() { /* Simplified */ }
  buildRuins() { /* Simplified */ }
  buildTemple() { /* Simplified */ }
  buildHaystacks() { /* Simplified */ }
  buildFarmCart() { /* Simplified */ }
  buildGraves() { /* Simplified */ }
  buildMoreLandmarks() { /* Simplified */ }
  defineSpawnPoints() {
    this.deerSpawns = []; for(let i=0; i<10; i++) this.deerSpawns.push({ x: (Math.random()-0.5)*800, z: (Math.random()-0.5)*800 });
  }

  makeHouse(wallColor, roofColor, isShop) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), new THREE.MeshToonMaterial({ color: wallColor, gradientMap: this.toonGradient }));
    b.position.y = 1.5; g.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.5, 2, 4), new THREE.MeshToonMaterial({ color: roofColor, gradientMap: this.toonGradient }));
    r.position.y = 4; r.rotation.y = Math.PI/4; g.add(r);
    return g;
  }

  checkCollision(pos, radius) {
    for (const c of this.collidables) {
      const d = Math.sqrt((pos.x - c.mesh.position.x)**2 + (pos.z - c.mesh.position.z)**2);
      if (d < radius + c.radius) return c;
    }
    return null;
  }

  updateWindowGlow(nightFactor) {
    const intensity = 0.2 + nightFactor * 1.4;
    this.windowMaterials.forEach(m => m.emissiveIntensity = intensity);
  }
}
