/* ============================================================
   النواة الرئيسية - Main Game Engine
   جزيرة المغامرة - لعبة عالم مفتوح بأسلوب أنمي كيوت
   تدير: المشهد، الإضاءة، دورة الليل/النهار، الحلقة الرئيسية،
   التفاعلات (دخول المباني، حوار NPCs، المتجر)، ربط الأنظمة
   ============================================================ */

import * as THREE from 'three';
import { World, getTerrainHeight, POIS } from './systems/world.js';
import { Player } from './systems/player.js';
import { CameraSystem } from './systems/camera.js';
import { ControlsSystem } from './systems/controls.js';
import { VehicleSystem } from './systems/vehicles.js';
import { AnimalSystem } from './systems/animals.js';
import { HuntingSystem } from './systems/hunting.js';
import { AudioSystem } from './systems/audio.js';
import { ParticleSystem } from './systems/particles.js';
import { SaveSystem } from './systems/save.js';
import { QuestSystem } from './systems/quests.js';
import { HUDSystem } from '../ui/hud.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.resources = { meat: 0, fish: 0, coin: 50 };
    this.timeOfDay = 0.35;   // 0..1 (0=منتصف الليل، 0.5=الظهيرة)
    this.dayLength = 300;    // 5 دقائق لدورة كاملة (ليل + نهار)
    this.deerCaught = 0;
    this.crocsDefeated = 0;
    this.insideHouse = null;
    this.paused = false;
    this.shopOpen = false;
    this.stats = { fps: 0, frameCount: 0, lastFpsTime: 0 };
    this.init();
  }

  async init() {
    const hud = new HUDSystem();
    this.hud = hud;
    hud.showLoading(10, 'إعداد المحرك...');
    try {
      await this._initImpl();
    } catch (e) {
      console.error(e);
      hud.showLoading(0, 'خطأ: ' + (e.message || e));
      const ls = document.getElementById('loading-text');
      if (ls) ls.innerHTML = '❌ ' + (e.stack || e.message || e);
    }
  }

  async _initImpl() {
    const hud = this.hud;
    // ===== العارض (Renderer) =====
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: window.devicePixelRatio < 2,
        powerPreference: 'high-performance',
        stencil: false
      });
    } catch (e) {
      hud.showLoading(0, 'فشل تهيئة WebGL');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    hud.showLoading(25, 'بناء العالم...');
    // ===== المشهد والكاميرا =====
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
    this.camera.position.set(0, 8, 12);

    // ===== الإضاءة =====
    this.setupLighting();
    this.setupPostProcessing();

    hud.showLoading(40, 'زراعة الأشجار...');
    // ===== بناء الأنظمة =====
    this.world = new World(this.scene);
    this.particles = new ParticleSystem(this.scene);
    this.audio = new AudioSystem();

    hud.showLoading(55, 'تجهيز الشخصية...');
    this.player = new Player(this.scene, this.world.toonGradient);
    this.cameraSystem = new CameraSystem(this.camera);
    this.cameraSystem.setTarget(this.player.position);

    hud.showLoading(70, 'إطلاق الحيوانات...');
    this.animals = new AnimalSystem(this.scene, this.world.toonGradient, this.world);
    this.vehicles = new VehicleSystem(this.scene, this.world.toonGradient);
    this.hunting = new HuntingSystem(this.scene, this.world.toonGradient, this.animals, this.particles, this.audio, this.cameraSystem, this.world);

    hud.showLoading(85, 'تحميل التحكم...');
    this.controls = new ControlsSystem();
    this.save = new SaveSystem();
    this.quests = new QuestSystem();

    this.loadGame();
    hud.showLoading(95, 'اللمسات الأخيرة...');

    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.onResize(), 100));
    this.setupUI();

    hud.showLoading(100, 'استعد للمغامرة!');
    setTimeout(() => {
      hud.hideLoading();
      hud.showHUD();
      this.quests.render();
      this.hud.toast('مرحباً بك في جزيرة المغامرة! 🏝️', 3000);
      const startAudio = () => {
        this.audio.init();
        this.audio.resume();
        document.removeEventListener('pointerdown', startAudio);
        document.removeEventListener('touchstart', startAudio);
      };
      document.addEventListener('pointerdown', startAudio);
      document.addEventListener('touchstart', startAudio);
      this.lastTime = performance.now();
      this.loop();
    }, 400);
  }

  setupLighting() {
    this.ambient = new THREE.AmbientLight(0xffffff, 0.35);
    this.scene.add(this.ambient);
    this.hemi = new THREE.HemisphereLight(0xaee3ff, 0x6a8a4a, 0.6);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff3d0, 1.4);
    this.sun.position.set(40, 60, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -30;
    this.sun.shadow.camera.right = 30;
    this.sun.shadow.camera.top = 30;
    this.sun.shadow.camera.bottom = -30;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 120;
    this.sun.shadow.bias = -0.001;
    this.scene.add(this.sun);
    this.sunTarget = new THREE.Object3D();
    this.scene.add(this.sunTarget);
    this.sun.target = this.sunTarget;
    this.rimLight = new THREE.DirectionalLight(0xffe8c0, 0.4);
    this.rimLight.position.set(-30, 20, -40);
    this.scene.add(this.rimLight);
    this.moon = new THREE.DirectionalLight(0x90a0e0, 0);
    this.moon.position.set(-30, 50, -20);
    this.scene.add(this.moon);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
  }

  setupPostProcessing() {
    this.outlineEnabled = true;
    this.bloomEnabled = true;
  }

  updateOutlineObjects() { return; }

  updateDayNight(dt) {
    this.timeOfDay += dt / this.dayLength;
    if (this.timeOfDay >= 1) this.timeOfDay -= 1;
    const sunAngle = (this.timeOfDay - 0.25) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);
    this.sun.position.set(sunX * 60, sunY * 60, 20);
    this.sunTarget.position.copy(this.player.position);
    const dayFactor = Math.max(0, sunY);
    this.sun.intensity = dayFactor * 1.0;
    this.moon.intensity = (1 - dayFactor) * 0.3;
    const skyDay = new THREE.Color(0xaee3ff);
    const skySunset = new THREE.Color(0xffc090);
    const skyNight = new THREE.Color(0x303060);
    let skyColor;
    if (dayFactor > 0.3) {
      skyColor = skyDay;
    } else if (dayFactor > 0) {
      skyColor = skyDay.clone().lerp(skySunset, 1 - dayFactor / 0.3);
    } else {
      const sunsetFactor = Math.max(0, 1 - Math.abs(sunY) * 3);
      skyColor = skyNight.clone().lerp(skySunset, sunsetFactor * 0.5);
    }
    this.scene.background = skyColor;
    if (this.scene.fog) this.scene.fog.color = skyColor;
    this.ambient.intensity = 0.3 + dayFactor * 0.35;
    this.hemi.intensity = 0.25 + dayFactor * 0.35;
    this.hemi.color = skyColor;
    const hours = Math.floor(this.timeOfDay * 24);
    const mins = Math.floor((this.timeOfDay * 24 - hours) * 60);
    const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    this.hud.setTime(timeStr, dayFactor < 0.15);
    this.world.updateWindowGlow(1 - dayFactor);
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const now = performance.now();
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1;
    if (!this.paused) {
      this.update(dt);
    }
    this.render();
    this.stats.frameCount++;
    if (now - this.stats.lastFpsTime > 1000) {
      this.stats.fps = this.stats.frameCount;
      this.stats.frameCount = 0;
      this.stats.lastFpsTime = now;
    }
  }

  update(dt) {
    const camDelta = this.controls.consumeCameraDelta();
    this.cameraSystem.handleDrag(camDelta.dx, camDelta.dy);
    let activePos = this.player.position;
    if (this.insideHouse) {
      this.player.mesh.visible = false;
    } else if (this.vehicles.activeVehicle) {
      const vpos = this.vehicles.update(dt, this.controls, this.cameraSystem.yaw, this.world, this.particles, this.audio);
      if (vpos) {
        this.player.position.copy(vpos);
        activePos = vpos;
      }
    } else {
      const input = {
        moveX: this.controls.moveX,
        moveY: this.controls.moveY,
        running: this.controls.running,
        jump: this.controls.consumeJump()
      };
      const actionResult = this.player.update(dt, input, this.world, this.cameraSystem.yaw);
      if (actionResult === 'jump') {
        this.audio.sfx('jump');
        this.particles.trail(this.player.position, 'dust');
      }
    }
    if (this.controls.consumeAction()) this.handleActionButton();
    if (this.controls.consumeHunt()) this.handleHuntButton();
    this.cameraSystem.setTarget(activePos);
    this.cameraSystem.update(dt);
    this.animals.update(dt, this.player, this.particles, this.audio);
    this.hunting.update(dt, this.player);
    this.particles.update(dt);
    if (!this._waterSkip) this.world.updateWater(this.timeOfDay * Math.PI * 2);
    this._waterSkip = !this._waterSkip;
    this.world.updateClouds(dt);
    this._lodCounter = (this._lodCounter || 0) + 1;
    if (this._lodCounter % 5 === 0) this.world.updateLOD(this.player.position);
    this.updateDayNight(dt);
    this.updateAmbientAudio();
    this.updateInteractions();

    const poisToCheck = [
      { id: 'reach_village', x: 130, z: 110, r: 25 },
      { id: 'reach_cave', x: -200, z: -150, r: 20 },
      { id: 'reach_temple', x: 280, z: -200, r: 25 },
      { id: 'reach_ruins', x: 240, z: 180, r: 25 },
      { id: 'reach_waterfall', x: -260, z: 30, r: 22 }
    ];
    for (const p of poisToCheck) {
      if (this._poisChecked && this._poisChecked[p.id]) continue;
      const d = Math.sqrt((this.player.position.x - p.x)**2 + (this.player.position.z - p.z)**2);
      if (d < p.r) {
        this.quests.notify(p.id);
        if(!this._poisChecked) this._poisChecked = {};
        this._poisChecked[p.id] = true;
      }
    }
    this._mmCounter = (this._mmCounter || 0) + 1;
    if (this._mmCounter % 3 === 0) {
      this.updateMinimap();
      this.updateOutlineObjects();
    }
    if (this.player.isRunning && this.player.onGround && !this.vehicles.activeVehicle && Math.random() < 0.3) {
      this.particles.trail(this.player.position, 'speed', this.player.velocity);
    }
    this.save.setPendingSave({
      playerX: this.player.position.x,
      playerY: this.player.position.y,
      playerZ: this.player.position.z,
      playerRot: this.player.rotation,
      resources: this.resources,
      inVehicle: this.vehicles.activeVehicle ? this.vehicles.activeVehicle.userData.type : null,
      bowEquipped: this.hunting.mode === 'bow',
      timeOfDay: this.timeOfDay,
      deerCaught: this.deerCaught,
      crocsDefeated: this.crocsDefeated
    });
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  updateAmbientAudio() {
    if (!this.audio.enabled) return;
    const p = this.player.position;
    const lakeD = Math.sqrt((p.x - 35)**2 + (p.z - 28)**2);
    const seaD = Math.sqrt(p.x*p.x + p.z*p.z);
    if (lakeD < 12 || (seaD > 70)) {
      this.audio.setAmbient('water');
    } else if (Math.sqrt(p.x*p.x + p.z*p.z) < 16) {
      this.audio.setAmbient('town');
    } else if (this.world.trees.some(t => Math.sqrt((t.x - p.x)**2 + (t.z - p.z)**2) < 6)) {
      this.audio.setAmbient('forest');
    } else {
      this.audio.setAmbient('meadow');
    }
  }

  updateInteractions() {
    if (this.vehicles.activeVehicle) {
      this.hud.showInteract('نزول (زر تفاعل)');
      this.hud.setActionLabel('نزول');
      return;
    }
    if (this.insideHouse) {
      this.hud.showInteract('خروج');
      this.hud.setActionLabel('خروج');
      return;
    }
    const near = this.vehicles.nearestVehicle(this.player);
    if (near && near.distance < 3) {
      const names = { car: 'سيارة', horse: 'حصان', cart: 'عربة' };
      this.hud.showInteract(`ركوب ${names[near.vehicle.userData.type]}`);
      this.hud.setActionLabel('ركوب');
      this._interactType = 'vehicle';
      return;
    }
    for (const b of this.world.enterableBuildings) {
      const d = Math.sqrt((b.x - this.player.position.x)**2 + (b.z - this.player.position.z)**2);
      if (d < 4) {
        this.hud.showInteract('دخول البيت');
        this.hud.setActionLabel('دخول');
        this._interactType = 'house';
        this._interactTarget = b;
        return;
      }
    }
    const shopD = Math.sqrt((this.world.shopPosition.x - this.player.position.x)**2 + (this.world.shopPosition.z - this.player.position.z)**2);
    if (shopD < 4) {
      this.hud.showInteract('فتح المتجر');
      this.hud.setActionLabel('متجر');
      this._interactType = 'shop';
      return;
    }
    for (const npc of this.world.npcPositions) {
      const d = Math.sqrt((npc.x - this.player.position.x)**2 + (npc.z - this.player.position.z)**2);
      if (d < 3) {
        this.hud.showInteract(`تحدث مع ${npc.name}`);
        this.hud.setActionLabel('حوار');
        this._interactType = 'npc';
        this._interactTarget = npc;
        return;
      }
    }
    const lakeD = Math.sqrt((this.player.position.x - 35)**2 + (this.player.position.z - 28)**2);
    if (lakeD < 14 && lakeD > 6) {
      this.hud.showInteract('صيد السمك');
      this.hud.setHuntLabel('صيد');
      this._interactType = 'fish';
      this.hud.hideInteract();
      return;
    }
    this._interactType = null;
    this.hud.hideInteract();
    this.hud.setActionLabel('تفاعل');
    if (this.hunting.mode === 'bow') {
      this.hud.setHuntLabel('رمي');
    } else if (lakeD < 14) {
      this.hud.setHuntLabel('صيد');
    } else {
      this.hud.setHuntLabel('قوس');
    }
  }

  handleActionButton() {
    if (this.vehicles.activeVehicle) {
      this.vehicles.exit(this.player);
      this.player.mesh.visible = true;
      this.hud.toast('نزلت من المركبة');
      this.audio.sfx('exit');
      return;
    }
    if (this.insideHouse) {
      this.exitHouse();
      return;
    }
    if (this._interactType === 'vehicle') {
      const type = this.vehicles.tryEnter(this.player);
      if (type) {
        const names = { car: 'السيارة', horse: 'الحصان', cart: 'العربة' };
        this.hud.toast(`ركبت ${names[type]}! 🐴`);
        this.audio.sfx('enter');
        if (type === 'horse') this.quests.notify('ride_horse');
        this.quests.notify('unique_ride', type);
      }
      return;
    }
    if (this._interactType === 'house') {
      this.enterHouse(this._interactTarget);
      return;
    }
    if (this._interactType === 'shop') {
      this.openShop();
      return;
    }
    if (this._interactType === 'npc') {
      this.talkToNPC(this._interactTarget);
      return;
    }
  }

  handleHuntButton() {
    if (this.hunting.fishingActive) {
      const result = this.hunting.fishingTap();
      if (result && result.resource) {
        this.addResource(result.resource, result.amount);
        this.hud.toast(`+${result.amount} سمكة 🐟`);
        this.quests.notify('fish');
      }
      return;
    }
    const lakeD = Math.sqrt((this.player.position.x - 35)**2 + (this.player.position.z - 28)**2);
    if (lakeD < 14 && lakeD > 6 && this.hunting.mode !== 'bow') {
      if (this.hunting.startFishing(this.player)) {
        this.hud.toast('ابدأ الضغط عند مرور المؤشر على الهدف!');
      }
      return;
    }
    if (this.hunting.mode === 'bow') {
      const result = this.hunting.shootArrow(this.player);
      if (result && result.resource) {
        this.addResource(result.resource, result.amount);
        if (result.animal === 'deer') {
          this.deerCaught++;
          this.hud.toast(`+${result.amount} لحوم 🍖 صيد موفق!`);
          this.quests.notify('deer');
        } else if (result.animal === 'croc') {
          this.crocsDefeated++;
          this.hud.toast(`+${result.amount} لحوم 🐊 هزيمة التمساح!`);
          this.quests.notify('croc');
        }
      }
    } else {
      this.hunting.toggleBow(this.player);
      const inBowMode = this.hunting.mode === 'bow';
      this.hud.toast(inBowMode ? 'وضع القوس: صوّب وارمِ' : 'تم إخفاء القوس');
      this.hud.setHuntLabel(inBowMode ? 'رمي' : 'صيد');
      document.getElementById('crosshair').classList.toggle('hidden', !inBowMode);
      document.getElementById('bow-close').classList.toggle('hidden', !inBowMode);
    }
  }

  enterHouse(building) {
    this.insideHouse = building;
    this.player.mesh.visible = false;
    this.hud.showDialogue(`دخلت ${building.name}. منزل دافئ ومريح!`, building.name, 3000);
    this.audio.sfx('enter');
    this.hud.toast('اضغط تفاعل للخروج');
  }

  exitHouse() {
    this.insideHouse = null;
    this.player.mesh.visible = true;
    this.audio.sfx('exit');
    this.hud.hideDialogue();
    this.hud.toast('خرجت من البيت');
  }

  talkToNPC(npc) {
    const dialogues = {
      'المزارع سالم': ['الحقول تزدهر هذا الموسم! 🌾', 'بيعني بعض اللحوم إذا اصطدت غزالاً.'],
      'الجارة ليلى': ['سمعت أصوات غزلان قرب التلال! 🦌', 'احذر من التماسيح قرب البحيرة.'],
      'التاجر راشد': ['عندي صفقات جيدة على الأسماك!', 'العملات تتدفق مع الصيد الجيد.'],
      'صياد السمك': ['البحيرة مليئة بالأسماك الملونة! 🐟', 'استخدم صنارتك قرب الماء.'],
      'راعي الغنم': ['الأحصنة تحب أن تُركب في المرج. 🐴', 'الجو جميل اليوم، أليس كذلك؟']
    };
    const lines = dialogues[npc.name] || ['مرحباً يا صديقي!'];
    const line = lines[Math.floor(Math.random() * lines.length)];
    this.hud.showDialogue(line, npc.name, 4000);
    this.audio.sfx('pop');
  }

  openShop() {
    this.shopOpen = true;
    document.getElementById('shop-menu').classList.remove('hidden');
    this.paused = true;
    this.audio.sfx('coin');
  }

  closeShop() {
    this.shopOpen = false;
    document.getElementById('shop-menu').classList.add('hidden');
    this.paused = false;
  }

  openTravel() {
    const list = document.getElementById('travel-list');
    const icons = { town: '🏠', village: '🏘️', mountain: '⛰️', cave: '🕳️', ruins: '🏛️', waterfall: '💦', temple: '⛩️', lake: '🌊' };
    const html = POIS.map(p => {
      const alwaysOpen = ['town', 'village', 'lake', 'mountain'];
      const isTown = alwaysOpen.includes(p.type);
      const questId = this._poiQuestId(p.type);
      const unlocked = isTown || (this._poisChecked && this._poisChecked[questId]);
      const cost = p.type === 'town' ? 0 : 10;
      const icon = icons[p.type] || '📍';
      const lockedCls = unlocked ? '' : ' locked';
      const costText = p.type === 'town' ? 'مجاني' : (unlocked ? `${cost} 🪙` : '🔒 مقفل');
      return `<div class="travel-item${lockedCls}" data-x="${p.x}" data-z="${p.z}" data-cost="${cost}" data-unlocked="${unlocked ? 1 : 0}">
        <span class="t-name">${icon} ${p.name}</span>
        <span class="t-cost">${costText}</span>
      </div>`;
    }).join('');
    list.innerHTML = html;
    list.querySelectorAll('.travel-item').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.unlocked !== '1') {
          this.hud.toast('اكتشف هذا المعلم أولاً للانتقال إليه');
          return;
        }
        const cost = parseInt(el.dataset.cost);
        if (this.resources.coin < cost) {
          this.hud.toast('عملات غير كافية للانتقال');
          return;
        }
        this.resources.coin -= cost;
        this.hud.setResources(this.resources.meat, this.resources.fish, this.resources.coin);
        const x = parseFloat(el.dataset.x), z = parseFloat(el.dataset.z);
        this.player.respawn(x + 5, z + 5);
        this.closeTravel();
        document.getElementById('pause-menu').classList.add('hidden');
        this.paused = false;
        this.hud.toast(`انتقلت إلى الموقع الجديد 🗺️`);
        this.audio.sfx('ding');
      });
    });
    document.getElementById('travel-menu').classList.remove('hidden');
    this.paused = true;
  }

  closeTravel() {
    document.getElementById('travel-menu').classList.add('hidden');
    this.paused = false;
  }

  _poiQuestId(type) {
    const map = { village: 'reach_village', cave: 'reach_cave', temple: 'reach_temple', ruins: 'reach_ruins', waterfall: 'reach_waterfall' };
    return map[type] || type;
  }

  sell(type, amount, price) {
    if (this.resources[type] >= amount) {
      this.resources[type] -= amount;
      this.resources.coin += price;
      this.hud.setResources(this.resources.meat, this.resources.fish, this.resources.coin);
      this.hud.toast(`بعت ${amount} ${type === 'meat' ? 'لحوم' : 'أسماك'} +${price} 🪙`);
      this.audio.sfx('coin');
      this.quests.notify('sell');
    } else {
      this.hud.toast('لا يوجد مخزون كافٍ');
    }
  }

  buy(type, price) {
    if (this.resources.coin >= price) {
      this.resources.coin -= price;
      this.resources[type] = (this.resources[type] || 0) + 1;
      this.hud.setResources(this.resources.meat, this.resources.fish, this.resources.coin);
      this.hud.toast(`اشتريت 1 ${type === 'meat' ? 'لحم' : ''} -${price} 🪙`);
      this.audio.sfx('coin');
    } else {
      this.hud.toast('عملات غير كافية');
    }
  }

  addResource(type, amount) {
    this.resources[type] = (this.resources[type] || 0) + amount;
    this.hud.setResources(this.resources.meat, this.resources.fish, this.resources.coin);
  }

  setupUI() {
    document.getElementById('menu-btn').addEventListener('click', () => this.togglePause());
    document.getElementById('opt-music').addEventListener('change', (e) => {
      this.audio.setMusicEnabled(e.target.checked);
    });
    document.getElementById('opt-ambient').addEventListener('change', (e) => {
      this.audio.setAmbientEnabled(e.target.checked);
    });
    const qBtn = document.getElementById('quest-toggle');
    const qPanel = document.getElementById('quest-panel');
    const qClose = document.getElementById('quest-close');
    const toggleQuests = () => {
      const hidden = qPanel.classList.contains('hidden');
      if (hidden) {
        this.quests.render();
        qPanel.classList.remove('hidden');
        this.paused = true;
      } else {
        qPanel.classList.add('hidden');
        this.paused = false;
      }
    };
    if(qBtn) qBtn.addEventListener('click', toggleQuests);
    if(qClose) qClose.addEventListener('click', toggleQuests);
    this._toggleQuests = toggleQuests;

    document.getElementById('cam-toggle').addEventListener('click', () => {
      const name = this.cameraSystem.cycleLevel();
      this.hud.toast(`الكاميرا: ${name} 📷`, 1500);
    });
    document.getElementById('bow-close').addEventListener('click', () => {
      if (this.hunting.mode === 'bow') {
        this.hunting.toggleBow(this.player);
        this.hud.setHuntLabel('صيد');
        document.getElementById('crosshair').classList.add('hidden');
        document.getElementById('bow-close').classList.add('hidden');
        this.hud.toast('تم إخفاء القوس');
      }
    });
    const minimap = document.getElementById('minimap');
    if (minimap) {
      minimap.style.pointerEvents = 'auto';
      minimap.style.cursor = 'pointer';
      minimap.addEventListener('click', () => {
        this._minimapExpanded = !this._minimapExpanded;
        if (this._minimapExpanded) {
          minimap.style.width = 'min(85vw, 320px)';
          minimap.style.height = 'min(85vw, 320px)';
          minimap.style.zIndex = '30';
        } else {
          minimap.style.width = '130px';
          minimap.style.height = '130px';
          minimap.style.zIndex = '8';
        }
        this.updateMinimap();
      });
    }
    document.getElementById('menu-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('menu-save').addEventListener('click', () => {
      const ok = this.save.save({
        playerX: this.player.position.x,
        playerY: this.player.position.y,
        playerZ: this.player.position.z,
        playerRot: this.player.rotation,
        resources: this.resources,
        inVehicle: null,
        bowEquipped: false,
        timeOfDay: this.timeOfDay,
        deerCaught: this.deerCaught,
        crocsDefeated: this.crocsDefeated
      });
      this.hud.toast(ok ? 'تم الحفظ ✓' : 'فشل الحفظ');
    });
    document.getElementById('menu-shop').addEventListener('click', () => {
      document.getElementById('pause-menu').classList.add('hidden');
      this.openShop();
    });
    document.getElementById('menu-reset').addEventListener('click', () => {
      if (confirm('هل تريد إعادة تعيين تقدم اللعبة؟')) {
        this.save.reset();
        location.reload();
      }
    });
    document.getElementById('menu-travel').addEventListener('click', () => {
      document.getElementById('pause-menu').classList.add('hidden');
      this.openTravel();
    });
    document.getElementById('travel-close').addEventListener('click', () => this.closeTravel());
    document.getElementById('shop-close').addEventListener('click', () => this.closeShop());
    document.querySelectorAll('.shop-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sell = btn.dataset.sell;
        const buy = btn.dataset.buy;
        if (sell === 'meat') this.sell('meat', 5, 10);
        else if (sell === 'fish') this.sell('fish', 5, 15);
        else if (buy === 'meat') this.buy('meat', 5);
        this.hud.updateMenuStats(this.resources.meat, this.resources.fish, this.resources.coin);
      });
    });
  }

  togglePause() {
    this.paused = !this.paused;
    const menu = document.getElementById('pause-menu');
    if (this.paused) {
      menu.classList.remove('hidden');
      this.hud.updateMenuStats(this.resources.meat, this.resources.fish, this.resources.coin);
    } else {
      menu.classList.add('hidden');
    }
  }

  loadGame() {
    const data = this.save.load();
    if (!data) return;
    if (data.player) {
      this.player.respawn(data.player.x, data.player.z);
      this.player.rotation = data.player.rot || 0;
    }
    if (data.resources) {
      this.resources = data.resources;
      this.hud.setResources(this.resources.meat || 0, this.resources.fish || 0, this.resources.coin || 50);
    }
    if (data.timeOfDay) this.timeOfDay = data.timeOfDay;
    if (data.deerCaught) this.deerCaught = data.deerCaught;
    if (data.crocsDefeated) this.crocsDefeated = data.crocsDefeated;
    this.hud.toast('تم استئناف تقدمك السابق ✓', 2500);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  updateMinimap() {
    const canvas = document.getElementById('minimap');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2;
    const radius = W / 2 - 2;
    const expanded = this._minimapExpanded || false;
    const scale = expanded ? (radius / 580) : (radius / 120);
    const offX = expanded ? cx : cx - this.player.position.x * scale;
    const offY = expanded ? cy : cy - this.player.position.z * scale;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#3a90c0';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#8ec060';
    ctx.beginPath();
    ctx.arc(offX, offY, 580 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a6a3a';
    ctx.beginPath();
    ctx.ellipse(offX + (-100) * scale, offY + (-75) * scale, 70 * scale, 55 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d9a3e';
    ctx.beginPath();
    ctx.ellipse(offX + 120 * scale, offY + 85 * scale, 65 * scale, 55 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0c890';
    ctx.beginPath();
    ctx.ellipse(offX + 0 * scale, offY + 380 * scale, 200 * scale, 120 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8f0';
    ctx.beginPath();
    ctx.ellipse(offX + 0 * scale, offY + (-350) * scale, 200 * scale, 120 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath();
    ctx.arc(offX + (-130) * scale, offY + 90 * scale, 60 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(offX + 150 * scale, offY + (-100) * scale, 40 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4c08a';
    ctx.fillRect(offX + (-50) * scale, offY + 15 * scale, 25 * scale, 25 * scale);
    ctx.strokeStyle = '#f0e0a8';
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.arc(offX, offY, 570 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3a98c8';
    for (const L of [{x:90,z:75,r:28},{x:-120,z:-60,r:18},{x:40,z:-140,r:15},{x:200,z:-180,r:22},{x:-220,z:150,r:20}]) {
      ctx.beginPath();
      ctx.arc(offX + L.x * scale, offY + L.z * scale, L.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3a98c8';
    ctx.lineWidth = Math.max(2, 7 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const rp = [{x:-250,z:-50},{x:-180,z:-20},{x:-120,z:-10},{x:-60,z:20},{x:0,z:30},{x:50,z:50},{x:100,z:70},{x:150,z:100},{x:220,z:140}];
    ctx.moveTo(offX + rp[0].x * scale, offY + rp[0].z * scale);
    for (let i = 1; i < rp.length; i++) ctx.lineTo(offX + rp[i].x * scale, offY + rp[i].z * scale);
    ctx.stroke();

    for (const poi of POIS) {
      const px = offX + poi.x * scale;
      const py = offY + poi.z * scale;
      if (!expanded) {
        const d = Math.sqrt((poi.x - this.player.position.x)**2 + (poi.z - this.player.position.z)**2);
        if (d > 120) continue;
      }
      const c = '#' + poi.color.toString(16).padStart(6, '0');
      ctx.fillStyle = c;
      if (poi.type === 'town' || poi.type === 'village') {
        ctx.fillRect(px - 3, py - 3, 6, 6);
      } else if (poi.type === 'mountain') {
        ctx.beginPath();
        ctx.moveTo(px, py - 4);
        ctx.lineTo(px + 4, py + 3);
        ctx.lineTo(px - 4, py + 3);
        ctx.closePath();
        ctx.fill();
      } else if (poi.type === 'lake') {
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = expanded ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = expanded ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    const px = expanded ? (cx + this.player.position.x * scale) : cx;
    const py = expanded ? (cy + this.player.position.z * scale) : cy;
    const ang = Math.PI - this.player.rotation;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = '#ff2020';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

window.addEventListener('load', () => {
  window.game = new Game();
});
