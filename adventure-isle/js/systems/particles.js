import * as THREE from 'three';

const PARTICLE_TYPES = {
  star: { geometry: 'star', color: 0xfff3a0, size: 0.4, life: 0.8, gravity: -2 },
  heart: { geometry: 'heart', color: 0xff9eb5, size: 0.35, life: 1.0, gravity: 1.5 },
  dust: { geometry: 'sphere', color: 0xffffff, size: 0.25, life: 0.6, gravity: -1 },
  speed: { geometry: 'streak', color: 0xffffff, size: 0.6, life: 0.3, gravity: 0 },
  sparkle: { geometry: 'sphere', color: 0xffffff, size: 0.3, life: 0.5, gravity: 0 },
  leaf: { geometry: 'leaf', color: 0x8ed98e, size: 0.3, life: 1.5, gravity: 0.5 },
  splash: { geometry: 'sphere', color: 0x8ec6e8, size: 0.2, life: 0.5, gravity: 3 }
};

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.active = [];
    this.materials = {};
    this.geometries = {};
    this.maxActive = 200;
    this.initCache();
  }

  initCache() {
    for (const key in PARTICLE_TYPES) {
      const cfg = PARTICLE_TYPES[key];
      if (key === 'star') this.geometries[key] = new THREE.OctahedronGeometry(cfg.size, 0);
      else if (key === 'streak') this.geometries[key] = new THREE.BoxGeometry(cfg.size * 2, cfg.size * 0.15, cfg.size * 0.15);
      else this.geometries[key] = new THREE.SphereGeometry(cfg.size, 6, 6);
      this.materials[key] = new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 1, depthWrite: false });
    }
  }

  acquire(type) {
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].userData.type === type) return this.pool.splice(i, 1)[0];
    }
    const cfg = PARTICLE_TYPES[type];
    const mesh = new THREE.Mesh(this.geometries[type], this.materials[type].clone());
    mesh.userData = { type, cfg, velocity: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0, maxLife: 0 };
    return mesh;
  }

  burst(position, type, count = 8) {
    for (let i = 0; i < count; i++) {
      const p = this.acquire(type);
      p.position.copy(position);
      p.visible = true;
      p.userData.velocity.set((Math.random()-0.5)*4, Math.random()*2+1, (Math.random()-0.5)*4);
      p.userData.life = p.userData.cfg.life;
      p.userData.maxLife = p.userData.life;
      this.scene.add(p);
      this.active.push(p);
    }
  }

  trail(position, type) {
    const p = this.acquire(type);
    p.position.copy(position); p.visible = true;
    p.userData.velocity.set(0, 0.5, 0);
    p.userData.life = p.userData.cfg.life;
    p.userData.maxLife = p.userData.life;
    this.scene.add(p); this.active.push(p);
  }

  flash(position) {
    const p = this.acquire('sparkle');
    p.position.copy(position); p.visible = true;
    p.userData.life = 0.3; p.userData.maxLife = 0.3;
    this.scene.add(p); this.active.push(p);
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.userData.life -= dt;
      if (p.userData.life <= 0) {
        p.visible = false; this.scene.remove(p);
        this.active.splice(i, 1); this.pool.push(p); continue;
      }
      p.userData.velocity.y += p.userData.cfg.gravity * dt;
      p.position.addScaledVector(p.userData.velocity, dt);
      p.material.opacity = p.userData.life / p.userData.maxLife;
    }
  }
}
