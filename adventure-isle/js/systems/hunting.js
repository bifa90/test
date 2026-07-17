import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

export class HuntingSystem {
  constructor(scene, toonGradient, animals, particles, audio, camera, world) {
    this.scene = scene;
    this.toonGradient = toonGradient;
    this.animals = animals;
    this.particles = particles;
    this.audio = audio;
    this.camera = camera;
    this.world = world;
    this.mode = 'none';
    this.fishingActive = false;
    this.fishingProgress = 0;
    this.fishMarker = 0.5;
    this.fishTarget = 0.3;
    this.fishDir = 1;
    this.makeArrowMesh();
  }

  makeArrowMesh() {
    const mat = new THREE.MeshToonMaterial({ color: 0x8b4226, gradientMap: this.toonGradient });
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5), mat);
    shaft.rotation.x = Math.PI / 2; group.add(shaft);
    group.visible = false; this.scene.add(group);
    this.arrowMesh = group;
  }

  toggleBow(player) {
    if (this.mode === 'bow') { this.mode = 'none'; player.removeBow(); return false; }
    this.mode = 'bow'; player.buildBow(); this.audio.sfx('swing'); return true;
  }

  shootArrow(player) {
    if (this.mode !== 'bow') return null;
    this.audio.sfx('bow');
    const ray = this.camera.getAimRay();
    let hit = null;
    const all = [...this.animals.deer, ...this.animals.crocodiles, ...this.animals.bears, ...this.animals.wolves, ...this.animals.lions, ...this.animals.tigers, ...this.animals.hyenas, ...this.animals.foxes, ...this.animals.rabbits];
    
    for(const a of all) {
      if(a.caught || a.hp <= 0 || !a.mesh.visible) continue;
      const dist = a.mesh.position.distanceTo(ray.origin);
      if(dist < 50) { hit = { type: a.type, target: a, point: a.mesh.position.clone() }; break; }
    }

    if (hit) {
      if (hit.type === 'deer') { this.animals.catchDeer(hit.target, this.particles, this.audio); return { resource: 'meat', amount: 3, animal: 'deer' }; }
      if (hit.type === 'croc') { const killed = this.animals.hitCrocodile(hit.target, this.particles, this.audio); if (killed) return { resource: 'meat', amount: 5, animal: 'croc' }; }
      hit.target.caught = true; hit.target.mesh.visible = false; return { resource: 'meat', amount: 2, animal: hit.type };
    }
    return null;
  }

  startFishing(player) {
    this.mode = 'fishing'; this.fishingActive = true; this.fishingProgress = 0;
    document.getElementById('fishing-minigame')?.classList.remove('hidden'); return true;
  }

  fishingTap() {
    if (!this.fishingActive) return;
    if (Math.abs(this.fishMarker - this.fishTarget) < 0.12) this.fishingProgress += 0.1;
    else this.fishingProgress -= 0.05;
    if (this.fishingProgress >= 1) return this.catchFish();
  }

  catchFish() {
    this.fishingActive = false; this.mode = 'none';
    document.getElementById('fishing-minigame')?.classList.add('hidden');
    return { resource: 'fish', amount: 2 };
  }

  update(dt, player) {
    if (this.fishingActive) {
      this.fishTarget += this.fishDir * dt * 0.5;
      if (this.fishTarget > 0.9 || this.fishTarget < 0.1) this.fishDir *= -1;
      const marker = document.getElementById('fish-marker'), target = document.getElementById('fish-target'), fill = document.getElementById('fish-fill');
      if (marker) marker.style.left = (this.fishMarker * 100) + '%';
      if (target) target.style.left = (this.fishTarget * 100 - 7.5) + '%';
      if (fill) fill.style.width = (this.fishingProgress * 100) + '%';
      this.fishingProgress = Math.max(0, this.fishingProgress - dt * 0.1);
    }
  }
}
