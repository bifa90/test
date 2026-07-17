export class QuestSystem {
  constructor() {
    this.quests = [
      { id: 'first_deer', title: 'اصطد غزالاً', target: 1, type: 'deer', reward: 20, progress: 0, done: false },
      { id: 'fisher', title: 'اصطد 5 أسماك', target: 5, type: 'fish', reward: 25, progress: 0, done: false },
      { id: 'explorer', title: 'استكشف القرية الشرقية', target: 1, type: 'reach_village', reward: 30, progress: 0, done: false },
      { id: 'hunter', title: 'اصطد 3 غزلان', target: 3, type: 'deer', reward: 40, progress: 0, done: false },
      { id: 'rider', title: 'اركب حصاناً', target: 1, type: 'ride_horse', reward: 15, progress: 0, done: false },
      { id: 'crocodile_hunter', title: 'اهزم تمساحاً', target: 1, type: 'croc', reward: 35, progress: 0, done: false },
      { id: 'merchant', title: 'بِع موارد في المتجر', target: 1, type: 'sell', reward: 20, progress: 0, done: false },
      { id: 'cowboy', title: 'اركب 3 مركبات مختلفة', target: 3, type: 'unique_ride', reward: 50, progress: 0, done: false, ridden: new Set() },
      { id: 'cave_explorer', title: 'اكتشف الكهف الشمالي', target: 1, type: 'reach_cave', reward: 40, progress: 0, done: false },
      { id: 'temple_explorer', title: 'اعثر على المسجد الأثري', target: 1, type: 'reach_temple', reward: 60, progress: 0, done: false },
      { id: 'ruins_explorer', title: 'استكشف الأنقاض القديمة', target: 1, type: 'reach_ruins', reward: 45, progress: 0, done: false },
      { id: 'waterfall_explorer', title: 'زر الشلال الخفي', target: 1, type: 'reach_waterfall', reward: 35, progress: 0, done: false }
    ];
    this.listEl = document.getElementById('quest-list');
  }

  notify(eventType, data) {
    for (const q of this.quests) {
      if (q.done) continue;
      if (q.type === eventType) {
        if (eventType === 'unique_ride') {
          if (!q.ridden.has(data)) {
            q.ridden.add(data);
            q.progress = q.ridden.size;
          }
        } else {
          q.progress = Math.min(q.target, q.progress + 1);
        }
        if (q.progress >= q.target) {
          q.done = true;
          this.onComplete(q);
        }
      }
      if (q.type === 'reach_village' && !q.done) {
        const px = data?.x || 0, pz = data?.z || 0;
        if (Math.sqrt((px - 130)**2 + (pz - 110)**2) < 25) {
          q.progress = 1;
          q.done = true;
          this.onComplete(q);
        }
      }
    }
    this.render();
  }

  onComplete(q) {
    if (window.game) {
      window.game.resources.coin += q.reward;
      window.game.hud.setResources(window.game.resources.meat, window.game.resources.fish, window.game.resources.coin);
      window.game.hud.toast(`✅ مهمة مكتملة: ${q.title} (+${q.reward} 🪙)`, 3000);
      window.game.audio.sfx('ding');
    }
  }

  render() {
    if (this.listEl) {
      const html = this.quests.map(q => {
        const doneCls = q.done ? ' done' : '';
        const prog = q.done ? '✓' : `${q.progress}/${q.target}`;
        return `<div class="quest-item${doneCls}"><div><div class="q-title">${q.title}</div><div class="quest-reward">+${q.reward} 🪙</div></div><span class="q-progress">${prog}</span></div>`;
      }).join('');
      this.listEl.innerHTML = html;
    }
    const remaining = this.quests.filter(q => !q.done).length;
    const btn = document.getElementById('quest-toggle');
    if (btn) {
      let badge = btn.querySelector('.quest-badge');
      if (remaining > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'quest-badge';
          btn.appendChild(badge);
        }
        badge.textContent = remaining;
      } else if (badge) {
        badge.remove();
      }
    }
  }

  serialize() {
    return this.quests.map(q => ({ id: q.id, progress: q.progress, done: q.done, ridden: q.ridden ? [...q.ridden] : undefined }));
  }

  deserialize(data) {
    if (!data) return;
    data.forEach((qd, i) => {
      const quest = this.quests.find(q => q.id === qd.id);
      if (quest) {
        quest.progress = qd.progress;
        quest.done = qd.done;
        if (qd.ridden) quest.ridden = new Set(qd.ridden);
      }
    });
    this.render();
  }
}
