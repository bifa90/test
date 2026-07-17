import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

export class VehicleSystem {
  constructor(scene, toonGradient) {
    this.scene = scene;
    this.toonGradient = toonGradient;
    this.vehicles = [];
    this.activeVehicle = null;
    this.spawn();
  }

  spawn() {
    const car = this.makeCar(0xff7e7e);
    car.position.set(14, getTerrainHeight(14, -4), -4);
    car.userData = { type: 'car', speed: 15 };
    this.scene.add(car); this.vehicles.push(car);
  }

  makeCar(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color, gradientMap: this.toonGradient });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 3), mat);
    body.position.y = 0.5; g.add(body);
    return g;
  }

  nearestVehicle(player) {
    let best = null, bestD = 99;
    this.vehicles.forEach(v => {
      const d = player.position.distanceTo(v.position);
      if(d < bestD) { bestD = d; best = v; }
    });
    return { vehicle: best, distance: bestD };
  }

  tryEnter(player) {
    const near = this.nearestVehicle(player);
    if(near.distance < 3) {
      this.activeVehicle = near.vehicle;
      player.vehicle = near.vehicle;
      return near.vehicle.userData.type;
    }
    return null;
  }

  exit(player) {
    if(!this.activeVehicle) return;
    player.position.copy(this.activeVehicle.position).add(new THREE.Vector3(2, 0, 0));
    player.vehicle = null; this.activeVehicle = null;
  }

  update(dt, controls, cameraYaw, world, particles, audio) {
    if(!this.activeVehicle) return null;
    const speed = this.activeVehicle.userData.speed;
    this.activeVehicle.position.x += controls.moveX * speed * dt;
    this.activeVehicle.position.z -= controls.moveY * speed * dt;
    this.activeVehicle.position.y = getTerrainHeight(this.activeVehicle.position.x, this.activeVehicle.position.z);
    return this.activeVehicle.position;
  }
}
