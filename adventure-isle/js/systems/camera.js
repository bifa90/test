import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

export class CameraSystem {
  constructor(camera) {
    this.camera = camera;
    this.target = new THREE.Vector3();
    this.camLevels = [
      { distance: 5, height: 2.5, name: 'قريب' },
      { distance: 9, height: 3.5, name: 'متوسط' },
      { distance: 14, height: 5.0, name: 'بعيد' }
    ];
    this.level = 2;
    this.distance = this.camLevels[this.level].distance;
    this.height = this.camLevels[this.level].height;
    this.minDistance = 4;
    this.maxDistance = 20;
    this.yaw = 0;
    this.pitch = 0.35;
    this.minPitch = -0.5;
    this.maxPitch = 1.4;
    this.sensitivity = 0.005;
    this.smoothTarget = new THREE.Vector3();
    this.smoothPos = new THREE.Vector3();
    this.shake = 0;
    this.shakeOffset = new THREE.Vector3();
  }

  cycleLevel() {
    this.level = (this.level + 1) % this.camLevels.length;
    const lv = this.camLevels[this.level];
    this.distance = lv.distance;
    this.height = lv.height;
    return lv.name;
  }

  setTarget(pos) {
    this.target.copy(pos);
    if (!this.smoothTarget.lengthSq()) this.smoothTarget.copy(pos);
  }

  handleDrag(dx, dy) {
    this.yaw -= dx * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * this.sensitivity, this.minPitch, this.maxPitch);
  }

  handleZoom(delta) {
    this.distance = THREE.MathUtils.clamp(this.distance + delta, this.minDistance, this.maxDistance);
  }

  addShake(amount) {
    this.shake = Math.min(this.shake + amount, 0.6);
  }

  update(dt) {
    this.smoothTarget.lerp(this.target, Math.min(1, dt * 8));
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    const offsetX = Math.sin(this.yaw) * cosP * this.distance;
    const offsetZ = Math.cos(this.yaw) * cosP * this.distance;
    const offsetY = sinP * this.distance + this.height;
    const desired = new THREE.Vector3(
      this.smoothTarget.x + offsetX,
      this.smoothTarget.y + offsetY,
      this.smoothTarget.z + offsetZ
    );
    const groundH = getTerrainHeight(desired.x, desired.z);
    if (desired.y < groundH + 1.5) desired.y = groundH + 1.5;
    this.smoothPos.lerp(desired, Math.min(1, dt * 10));
    if (this.shake > 0) {
      this.shakeOffset.set((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.85;
      if (this.shake < 0.01) this.shake = 0;
    } else {
      this.shakeOffset.set(0, 0, 0);
    }
    this.camera.position.copy(this.smoothPos).add(this.shakeOffset);
    this.camera.lookAt(this.smoothTarget.x, this.smoothTarget.y + 1.2, this.smoothTarget.z);
  }

  getForward() {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  getRight() {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
  }

  getAimRay() {
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    return { origin, dir };
  }
}
