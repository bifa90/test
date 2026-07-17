import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

export class AnimalSystem {
  constructor(scene, toonGradient, world) {
    this.scene = scene;
    this.toonGradient = toonGradient;
    this.world = world;
    this.deer = [];
    this.fish = [];
    this.crocodiles = [];
    this.birds = [];
    this.rabbits = [];
    this.foxes = [];
    this.bears = [];
    this.cows = [];
    this.butterflies = [];
    this.chickens = [];
    this.crows = [];
    this.seagulls = [];
    this.donkeys = [];
    this.ostriches = [];
    this.cats = [];
    this.hyenas = [];
    this.wolves = [];
    this.sharks = [];
    this.lions = [];
    this.tigers = [];
    this.giraffes = [];
    this.spawn();
  }

  spawn() {
    this.world.deerSpawns.forEach((s) => this.deer.push(this.makeDeer(s.x, s.z)));
    this.world.fishSpots.forEach((s) => this.fish.push(this.makeFish(s.x, s.z)));
    this.world.crocodileSpawns.forEach((s) => this.crocodiles.push(this.makeCrocodile(s.x, s.z)));
    this.world.birdSpawnPoints.forEach((s) => this.birds.push(this.makeBird(s.x, s.y, s.z)));
    if (this.world.rabbitSpawns) this.world.rabbitSpawns.forEach((s) => this.rabbits.push(this.makeRabbit(s.x, s.z)));
    if (this.world.foxSpawns) this.world.foxSpawns.forEach((s) => this.foxes.push(this.makeFox(s.x, s.z)));
    if (this.world.bearSpawns) this.world.bearSpawns.forEach((s) => this.bears.push(this.makeBear(s.x, s.z)));
    if (this.world.cowSpawns) this.world.cowSpawns.forEach((s) => this.cows.push(this.makeCow(s.x, s.z)));
    if (this.world.butterflySpawns) this.world.butterflySpawns.forEach((s) => this.butterflies.push(this.makeButterfly(s.x, s.y, s.z)));

    for (let i = 0; i < 6; i++) this.chickens.push(this.makeChicken(-35 + Math.random()*10, 25 + Math.random()*10));
    for (let i = 0; i < 3; i++) this.chickens.push(this.makeChicken(340+Math.random()*20, 240+Math.random()*20));
    for (let i = 0; i < 5; i++) this.crows.push(this.makeCrow((Math.random()-0.5)*500, 18+Math.random()*8, (Math.random()-0.5)*500));
    for (let i = 0; i < 6; i++) this.seagulls.push(this.makeSeagull(450+Math.random()*60, 12+Math.random()*6, (Math.random()-0.5)*150));
    for (let i = 0; i < 4; i++) this.donkeys.push(this.makeDonkey(-150+Math.random()*60, 100+Math.random()*60));
    for (let i = 0; i < 4; i++) this.ostriches.push(this.makeOstrich(100+Math.random()*80, 300+Math.random()*80));
    for (let i = 0; i < 4; i++) this.cats.push(this.makeCat(-15+Math.random()*30, -15+Math.random()*30));
    for (let i = 0; i < 4; i++) this.hyenas.push(this.makeHyena(200+Math.random()*80, 350+Math.random()*60));
    for (let i = 0; i < 5; i++) this.wolves.push(this.makeWolf(-200+Math.random()*100, -300+Math.random()*100));
    for (let i = 0; i < 3; i++) this.sharks.push(this.makeShark(300+Math.random()*100, -2, 150+Math.random()*100));
    for (let i = 0; i < 3; i++) this.lions.push(this.makeLion(150+Math.random()*80, 250+Math.random()*80));
    for (let i = 0; i < 3; i++) this.tigers.push(this.makeTiger(-150+Math.random()*60, -80+Math.random()*60));
    for (let i = 0; i < 4; i++) this.giraffes.push(this.makeGiraffe(200+Math.random()*80, 200+Math.random()*80));
  }

  makeDeer(x, z) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshToonMaterial({ color: 0xc48a5a, gradientMap: this.toonGradient });
    const spotMat = new THREE.MeshToonMaterial({ color: 0xf0d8b0, gradientMap: this.toonGradient });
    const antlerMat = new THREE.MeshToonMaterial({ color: 0x8b6240, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.9), bodyMat);
    body.position.y = 0.8; body.castShadow = true; group.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 6), bodyMat);
    neck.position.set(0, 1.05, 0.4); neck.rotation.x = -0.5; group.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.35), bodyMat);
    head.position.set(0, 1.25, 0.6); group.add(head);
    const antlerL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 4), antlerMat);
    antlerL.position.set(-0.12, 1.5, 0.55); antlerL.rotation.z = 0.3; group.add(antlerL);
    const antlerR = antlerL.clone(); antlerR.position.x = 0.12; antlerR.rotation.z = -0.3; group.add(antlerR);
    const legGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.6, 5);
    const legs = [];
    [[-0.15, 0.3, 0.3], [0.15, 0.3, 0.3], [-0.15, 0.3, -0.3], [0.15, 0.3, -0.3]].forEach((p) => {
      const l = new THREE.Mesh(legGeo, bodyMat); l.position.set(...p); group.add(l); legs.push(l);
    });
    const h = getTerrainHeight(x, z);
    group.position.set(x, h, z); this.scene.add(group);
    return { mesh: group, legs, x, z, y: h, rot: Math.random() * Math.PI * 2, state: 'wander', stateTime: 0, speed: 2.5, hp: 1, caught: false, wanderTarget: new THREE.Vector3(x, h, z), type: 'deer' };
  }

  makeFish(x, z) {
    const group = new THREE.Group();
    const colors = [0xff7e7e, 0x7ec0ff, 0xffe07e, 0xb87eff];
    const c = colors[Math.floor(Math.random() * colors.length)];
    const mat = new THREE.MeshToonMaterial({ color: c, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mat);
    body.scale.set(1, 0.7, 1.5); group.add(body);
    group.position.set(x, 0.3, z); group.visible = false; this.scene.add(group);
    return { mesh: group, x, z, rot: 0, type: 'fish', caught: false };
  }

  makeCrocodile(x, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x6a8a4a, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.2, 4, 8), mat);
    body.rotation.z = Math.PI / 2; body.castShadow = true; group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.5), mat);
    head.position.set(0.9, 0.1, 0); group.add(head);
    const h = getTerrainHeight(x, z);
    group.position.set(x, Math.max(h, 0), z); this.scene.add(group);
    return { mesh: group, x, z, y: h, rot: 0, hp: 3, state: 'idle', stateTime: 0, attackCD: 0, type: 'crocodile', maxHp: 3 };
  }

  makeBird(x, y, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), mat);
    body.scale.set(1, 0.9, 1.3); group.add(body);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.4), mat);
    wingL.position.set(-0.45, 0.05, 0); group.add(wingL);
    const wingR = wingL.clone(); wingR.position.x = 0.45; group.add(wingR);
    group.position.set(x, y, z); this.scene.add(group);
    return { mesh: group, x, y, z, rot: Math.random() * Math.PI * 2, speed: 3, wings: [wingL, wingR], type: 'bird' };
  }

  makeRabbit(x, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xf0ead8, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mat);
    body.position.y = 0.3; group.add(body);
    const h = getTerrainHeight(x, z);
    group.position.set(x, h, z); this.scene.add(group);
    return { mesh: group, x, z, y: h, rot: Math.random() * Math.PI * 2, state: 'wander', stateTime: 0, speed: 4, type: 'rabbit' };
  }

  makeFox(x, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xe07030, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.8), mat);
    body.position.y = 0.4; group.add(body);
    const h = getTerrainHeight(x, z);
    group.position.set(x, h, z); this.scene.add(group);
    return { mesh: group, x, z, y: h, rot: Math.random() * Math.PI * 2, state: 'wander', stateTime: 0, speed: 3.5, type: 'fox' };
  }

  makeBear(x, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x7a5230, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), mat);
    body.position.y = 0.8; group.add(body);
    const h = getTerrainHeight(x, z);
    group.position.set(x, h, z); this.scene.add(group);
    return { mesh: group, x, z, y: h, rot: Math.random() * Math.PI * 2, state: 'wander', stateTime: 0, speed: 2, hp: 4, maxHp: 4, type: 'bear' };
  }

  makeCow(x, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xf0f0f0, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 1.3), mat);
    body.position.y = 0.9; group.add(body);
    const h = getTerrainHeight(x, z);
    group.position.set(x, h, z); this.scene.add(group);
    return { mesh: group, x, z, y: h, rot: Math.random() * Math.PI * 2, state: 'graze', stateTime: 0, speed: 1.2, type: 'cow' };
  }

  makeButterfly(x, y, z) {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xff7eb5, transparent: true, opacity: 0.9 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 4), mat);
    group.add(body);
    const wingL = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), mat);
    wingL.position.x = -0.1; group.add(wingL);
    const wingR = wingL.clone(); wingR.position.x = 0.1; group.add(wingR);
    group.position.set(x, y + 1, z); this.scene.add(group);
    return { mesh: group, wings: [wingL, wingR], x, y: y + 1, z, rot: Math.random() * Math.PI * 2, baseY: y + 1, phase: Math.random() * Math.PI * 2, speed: 1.5, type: 'butterfly' };
  }

  makeChicken(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xfff0c0, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mat);
    body.position.y = 0.3; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 1.5, type: 'chicken' };
  }

  makeCrow(x, y, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x2a2a3a, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mat);
    g.add(body); g.position.set(x, y, z); this.scene.add(g);
    return { mesh: g, x, y, z, rot: Math.random()*Math.PI*2, baseY: y, phase: Math.random()*Math.PI*2, speed: 4, type: 'crow' };
  }

  makeSeagull(x, y, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat);
    g.add(body); g.position.set(x, y, z); this.scene.add(g);
    return { mesh: g, x, y, z, rot: Math.random()*Math.PI*2, baseY: y, phase: Math.random()*Math.PI*2, speed: 5, type: 'seagull' };
  }

  makeDonkey(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x9a8a7a, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 1.5), mat);
    body.position.y = 0.9; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 2.5, type: 'donkey' };
  }

  makeOstrich(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x3a3a3a, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mat);
    body.position.y = 1.2; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 3, type: 'ostrich' };
  }

  makeCat(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xff8040, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mat);
    body.position.y = 0.25; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 2, type: 'cat' };
  }

  makeHyena(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xa08868, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 1.1), mat);
    body.position.y = 0.6; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 3, type: 'hyena' };
  }

  makeWolf(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x808890, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.2), mat);
    body.position.y = 0.65; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 3.5, type: 'wolf' };
  }

  makeShark(x, y, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x4a6080, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), mat);
    g.add(body); g.position.set(x, y, z); this.scene.add(g);
    return { mesh: g, x, y, z, rot: Math.random()*Math.PI*2, speed: 3, type: 'shark' };
  }

  makeLion(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xc89858, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 1.3), mat);
    body.position.y = 0.8; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 2.5, type: 'lion' };
  }

  makeTiger(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xe08030, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.3), mat);
    body.position.y = 0.7; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 3, type: 'tiger' };
  }

  makeGiraffe(x, z) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0xe0c060, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 1.3), mat);
    body.position.y = 2.2; g.add(body);
    const h = getTerrainHeight(x, z);
    g.position.set(x, h, z); this.scene.add(g);
    return { mesh: g, x, z, y: h, rot: Math.random()*Math.PI*2, state: 'wander', stateTime: 0, speed: 2, type: 'giraffe' };
  }

  update(dt, player, particles, audio) {
    const CULL_DIST_SQ = 150 * 150, SMALL_CULL_SQ = 60 * 60;
    const smallTypes = ['rabbit', 'chicken', 'cat', 'fox', 'butterfly'];
    const all = [...this.deer, ...this.crocodiles, ...this.rabbits, ...this.foxes, ...this.bears, ...this.cows, ...this.chickens, ...this.donkeys, ...this.ostriches, ...this.cats, ...this.hyenas, ...this.wolves, ...this.lions, ...this.tigers, ...this.giraffes, ...this.birds, ...this.butterflies, ...this.crows, ...this.seagulls, ...this.sharks];

    all.forEach(a => {
      if (!a.mesh) return;
      const dx = a.mesh.position.x - player.position.x, dz = a.mesh.position.z - player.position.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > CULL_DIST_SQ) { a.mesh.visible = false; return; }
      if (smallTypes.includes(a.type) && d2 > SMALL_CULL_SQ) { a.mesh.visible = false; return; }
      a.mesh.visible = true;

      if(a.type === 'bird' || a.type === 'crow' || a.type === 'seagull') {
        a.rot += dt * 0.3;
        a.mesh.position.x += Math.sin(a.rot) * a.speed * dt;
        a.mesh.position.z += Math.cos(a.rot) * a.speed * dt;
      } else if (a.type === 'fish' || a.type === 'shark') {
         // swim logic
      } else {
        a.stateTime += dt;
        if(a.stateTime > 3) { a.rot = Math.random() * Math.PI * 2; a.stateTime = 0; }
        a.mesh.position.x += Math.sin(a.rot) * (a.speed || 1) * dt;
        a.mesh.position.z += Math.cos(a.rot) * (a.speed || 1) * dt;
        const h = getTerrainHeight(a.mesh.position.x, a.mesh.position.z);
        a.mesh.position.y = h;
        a.mesh.rotation.y = a.rot;
      }
    });
  }

  hitCrocodile(croc, particles, audio) {
    croc.hp--; croc.state = 'attack'; audio.sfx('hit');
    if (croc.hp <= 0) { croc.mesh.rotation.z = Math.PI/2; return true; }
    return false;
  }

  catchDeer(deer, particles, audio) {
    deer.caught = true; audio.sfx('ding');
  }
}
