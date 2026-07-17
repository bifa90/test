import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

const PLAYER_HEIGHT = 1.4;
const PLAYER_RADIUS = 0.4;
const WALK_SPEED = 3.0;
const RUN_SPEED = 6.0;
const JUMP_FORCE = 7.5;
const GRAVITY = -18;

export class Player {
  constructor(scene, toonGradient) {
    this.scene = scene;
    this.toonGradient = toonGradient;
    this.position = new THREE.Vector3(0, 2, -6);
    this.velocity = new THREE.Vector3();
    this.rotation = 0;
    this.facing = 0;
    this.onGround = true;
    this.isMoving = false;
    this.isRunning = false;
    this.animTime = 0;
    this.vehicle = null;
    this.bowEquipped = false;
    this.fishingMode = false;
    this.invincible = 0;
    this.mesh = this.build();
    scene.add(this.mesh);
  }

  build() {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffd9b3, gradientMap: this.toonGradient });
    const shirtMat = new THREE.MeshToonMaterial({ color: 0x6ec0e8, gradientMap: this.toonGradient });
    const pantsMat = new THREE.MeshToonMaterial({ color: 0x4a6a9a, gradientMap: this.toonGradient });
    const hairMat = new THREE.MeshToonMaterial({ color: 0x4a2a1a, gradientMap: this.toonGradient });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2a2a3a });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const beltMat = new THREE.MeshToonMaterial({ color: 0x3a2a1a, gradientMap: this.toonGradient });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), skinMat);
    head.position.y = 1.15;
    head.castShadow = true;
    group.add(head);
    this.head = head;

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
    hair.position.y = 1.18;
    group.add(hair);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), hairMat);
    tuft.position.set(0, 1.58, 0.18);
    tuft.rotation.x = -0.3;
    tuft.rotation.z = 0.2;
    group.add(tuft);

    const sideHairL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 0.1), hairMat);
    sideHairL.position.set(-0.42, 1.15, 0.05);
    sideHairL.rotation.z = 0.2;
    group.add(sideHairL);

    const sideHairR = sideHairL.clone();
    sideHairR.position.x = 0.42;
    sideHairR.rotation.z = -0.2;
    group.add(sideHairR);

    const browMat = new THREE.MeshBasicMaterial({ color: 0x3a2a1a });
    const browGeo = new THREE.BoxGeometry(0.12, 0.025, 0.04);
    const browL = new THREE.Mesh(browGeo, browMat);
    browL.position.set(-0.16, 1.28, 0.4);
    browL.rotation.z = 0.1;
    group.add(browL);

    const browR = browL.clone();
    browR.position.x = 0.16;
    browR.rotation.z = -0.1;
    group.add(browR);

    const eyeWhiteGeo = new THREE.SphereGeometry(0.15, 12, 12);
    const eyeL = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
    eyeL.position.set(-0.16, 1.17, 0.36);
    eyeL.scale.set(1, 1.25, 0.55);
    group.add(eyeL);

    const eyeR = eyeL.clone();
    eyeR.position.x = 0.16;
    group.add(eyeR);
    this.eyes = [eyeL, eyeR];

    const pupilGeo = new THREE.SphereGeometry(0.09, 10, 10);
    const pupilL = new THREE.Mesh(pupilGeo, eyeMat);
    pupilL.position.set(-0.16, 1.18, 0.46);
    group.add(pupilL);

    const pupilR = pupilL.clone();
    pupilR.position.x = 0.16;
    group.add(pupilR);
    this.pupils = [pupilL, pupilR];

    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const shineL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), shineMat);
    shineL.position.set(-0.14, 1.22, 0.52);
    group.add(shineL);

    const shineR = shineL.clone();
    shineR.position.x = 0.18;
    group.add(shineR);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 5), skinMat);
    nose.position.set(0, 1.08, 0.46);
    nose.rotation.x = Math.PI / 2;
    group.add(nose);

    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xffb8c8, transparent: true, opacity: 0.65 });
    const cheekGeo = new THREE.CircleGeometry(0.09, 10);
    const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
    cheekL.position.set(-0.29, 1.04, 0.32);
    cheekL.rotation.y = 0.4;
    group.add(cheekL);

    const cheekR = cheekL.clone();
    cheekR.position.x = 0.29;
    group.add(cheekR);

    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 10, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a4a4a }));
    mouth.position.set(0, 0.95, 0.43);
    mouth.rotation.z = Math.PI;
    group.add(mouth);

    const earGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.44, 1.12, 0);
    earL.scale.set(0.6, 1, 0.4);
    group.add(earL);

    const earR = earL.clone();
    earR.position.x = 0.44;
    group.add(earR);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 8), skinMat);
    neck.position.y = 0.85;
    group.add(neck);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.42), shirtMat);
    body.position.y = 0.55;
    body.castShadow = true;
    group.add(body);
    this.body = body;

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 10), shirtMat);
    collar.position.y = 0.83;
    collar.rotation.x = Math.PI / 2;
    group.add(collar);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.44), beltMat);
    belt.position.y = 0.32;
    group.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0xffe060 }));
    buckle.position.set(0, 0.32, 0.22);
    group.add(buckle);

    const armGeo = new THREE.CapsuleGeometry(0.1, 0.35, 6, 8);
    const armL = new THREE.Mesh(armGeo, shirtMat);
    armL.position.set(-0.38, 0.65, 0);
    armL.castShadow = true;
    group.add(armL);

    const armR = armL.clone();
    armR.position.x = 0.38;
    group.add(armR);
    this.arms = [armL, armR];

    const handGeo = new THREE.SphereGeometry(0.12, 10, 10);
    const handL = new THREE.Mesh(handGeo, skinMat);
    handL.position.set(-0.38, 0.42, 0);
    group.add(handL);

    const handR = handL.clone();
    handR.position.x = 0.38;
    group.add(handR);
    this.hands = [handL, handR];

    const legGeo = new THREE.CapsuleGeometry(0.13, 0.3, 6, 8);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.16, 0.2, 0);
    legL.castShadow = true;
    group.add(legL);

    const legR = legL.clone();
    legR.position.x = 0.16;
    group.add(legR);
    this.legs = [legL, legR];

    const shoeMat = new THREE.MeshToonMaterial({ color: 0x3a2a2a, gradientMap: this.toonGradient });
    const soleMat = new THREE.MeshToonMaterial({ color: 0x1a1a1a, gradientMap: this.toonGradient });
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), shoeMat);
    shoeL.position.set(-0.16, 0.06, 0.05);
    group.add(shoeL);

    const soleL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.36), soleMat);
    soleL.position.set(-0.16, -0.01, 0.05);
    group.add(soleL);

    const shoeR = shoeL.clone();
    shoeR.position.x = 0.16;
    group.add(shoeR);

    const soleR = soleL.clone();
    soleR.position.x = 0.16;
    group.add(soleR);
    this.shoes = [shoeL, shoeR];

    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1a1a2a, side: THREE.BackSide });
    const outlineBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.67, 0.49), outlineMat);
    outlineBody.position.y = 0.55;
    group.add(outlineBody);

    const outlineHead = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 16), outlineMat);
    outlineHead.position.y = 1.15;
    group.add(outlineHead);
    this.outlineMeshes = [outlineBody, outlineHead];

    group.position.copy(this.position);
    return group;
  }

  buildBow() {
    if (this.bowMesh) return;
    const bowGroup = new THREE.Group();
    const bowMat = new THREE.MeshToonMaterial({ color: 0x8b4226, gradientMap: this.toonGradient });
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 12, Math.PI), bowMat);
    curve.rotation.z = Math.PI / 2;
    bowGroup.add(curve);
    const string = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.78, 0.01), stringMat);
    bowGroup.add(string);
    bowGroup.position.set(0.4, 0.7, 0.3);
    bowGroup.rotation.y = Math.PI / 2;
    this.bowMesh = bowGroup;
    this.mesh.add(bowGroup);
  }

  removeBow() {
    if (this.bowMesh) {
      this.mesh.remove(this.bowMesh);
      this.bowMesh = null;
    }
  }

  update(dt, input, world, cameraYaw) {
    if (this.vehicle) return;
    const moveX = input.moveX;
    const moveY = input.moveY;
    const mag = Math.sqrt(moveX * moveX + moveY * moveY);
    this.isMoving = mag > 0.1;
    this.isRunning = input.running && this.isMoving;

    if (this.isMoving) {
      const cos = Math.cos(cameraYaw);
      const sin = Math.sin(cameraYaw);
      const worldX = moveX * cos - moveY * sin;
      const worldZ = -moveX * sin - moveY * cos;
      const len = Math.sqrt(worldX * worldX + worldZ * worldZ) || 1;
      const speed = this.isRunning ? RUN_SPEED : WALK_SPEED;
      this.velocity.x = (worldX / len) * speed * Math.min(mag, 1);
      this.velocity.z = (worldZ / len) * speed * Math.min(mag, 1);
      this.facing = Math.atan2(worldX, worldZ);
    } else {
      this.velocity.x *= 0.6;
      this.velocity.z *= 0.6;
    }

    if (input.jump && this.onGround) {
      this.velocity.y = JUMP_FORCE;
      this.onGround = false;
      return 'jump';
    }
    this.velocity.y += GRAVITY * dt;

    const newPos = this.position.clone();
    newPos.x += this.velocity.x * dt;
    newPos.z += this.velocity.z * dt;

    const dist = Math.sqrt(newPos.x * newPos.x + newPos.z * newPos.z);
    if (dist > 560) {
      const scale = 560 / dist;
      newPos.x *= scale;
      newPos.z *= scale;
    }

    const col = world.checkCollision(newPos, PLAYER_RADIUS);
    if (col) {
      const tryX = this.position.clone(); tryX.x = newPos.x;
      if (!world.checkCollision(tryX, PLAYER_RADIUS)) { newPos.z = this.position.z; }
      else {
        const tryZ = this.position.clone(); tryZ.z = newPos.z;
        if (!world.checkCollision(tryZ, PLAYER_RADIUS)) { newPos.x = this.position.x; }
        else { newPos.x = this.position.x; newPos.z = this.position.z; }
      }
    }

    this.position.x = newPos.x;
    this.position.z = newPos.z;
    this.position.y += this.velocity.y * dt;
    const groundH = getTerrainHeight(this.position.x, this.position.z);
    if (this.position.y <= groundH) {
      this.position.y = groundH;
      this.velocity.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    this.mesh.position.copy(this.position);
    let diff = this.facing - this.rotation;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.rotation += diff * Math.min(1, dt * 12);
    this.mesh.rotation.y = this.rotation;

    this.animate(dt);
    if (this.invincible > 0) this.invincible -= dt;
    return null;
  }

  animate(dt) {
    if (this.isMoving) {
      this.animTime += dt * (this.isRunning ? 14 : 9);
      const swing = Math.sin(this.animTime);
      this.arms[0].rotation.x = swing * 0.6;
      this.arms[1].rotation.x = -swing * 0.6;
      this.legs[0].rotation.x = -swing * 0.6;
      this.legs[1].rotation.x = swing * 0.6;
      this.shoes[0].rotation.x = -swing * 0.6;
      this.shoes[1].rotation.x = swing * 0.6;
      this.head.position.y = 1.15 + Math.abs(Math.sin(this.animTime)) * 0.04;
    } else {
      this.animTime += dt * 2;
      this.arms[0].rotation.x *= 0.8;
      this.arms[1].rotation.x *= 0.8;
      this.legs[0].rotation.x *= 0.8;
      this.legs[1].rotation.x *= 0.8;
      this.head.position.y = 1.15 + Math.sin(this.animTime) * 0.02;
    }
    if (!this.onGround) {
      this.arms[0].rotation.x = -1.2;
      this.arms[1].rotation.x = -1.2;
      this.legs[0].rotation.x = 0.4;
      this.legs[1].rotation.x = -0.4;
    }
  }

  getHeadPosition() {
    return new THREE.Vector3(this.position.x, this.position.y + 2.2, this.position.z);
  }

  respawn(x, z) {
    this.position.set(x, getTerrainHeight(x, z) + 0.1, z);
    this.velocity.set(0, 0, 0);
    this.mesh.position.copy(this.position);
  }
}

const WATER_LEVEL_REF = 0;
