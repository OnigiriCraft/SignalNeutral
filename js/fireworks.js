export class FireworksController {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.rockets = [];
    this.sparks = [];
    this.palette = ["#ffd166", "#ff5e7e", "#7dd3fc", "#4ade80", "#f9a8d4", "#fde047"];
    this.autoTimer = 0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawn(customX = null) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const startX = customX ?? (w * (0.15 + Math.random() * 0.7));
    const targetY = h * (0.14 + Math.random() * 0.34);
    const color = this.palette[Math.floor(Math.random() * this.palette.length)];
    this.rockets.push({
      x: startX,
      y: h + 10,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -7.5 - Math.random() * 3.2,
      targetY,
      color
    });
  }

  burstAt(x, y, color) {
    const count = 44;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
      const speed = 1.6 + Math.random() * 4.4;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.014,
        gravity: 0.065,
        radius: 1.8 + Math.random() * 2.1,
        color: Math.random() < 0.2 ? "#ffffff" : color
      });
    }
  }

  step(dt, isAutoCelebrating) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);

    if (isAutoCelebrating) {
      this.autoTimer += dt;
      if (this.autoTimer >= 950) {
        this.autoTimer = 0;
        this.spawn();
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.11;
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      this.ctx.fillStyle = r.color;
      this.ctx.fill();
      this.ctx.restore();
      if (r.y <= r.targetY || r.vy >= 0) {
        this.burstAt(r.x, r.y, r.color);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.985;
      s.vy = s.vy * 0.985 + s.gravity;
      s.alpha -= s.decay;
      if (s.alpha <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, s.alpha);
      this.ctx.beginPath();
      this.ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = s.color;
      this.ctx.fill();
      this.ctx.restore();
    }
  }
}
