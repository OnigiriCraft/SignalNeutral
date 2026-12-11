export function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function getNextNewYear(now = new Date()) {
  const year = now.getFullYear();
  const thisYearJan1 = new Date(year, 0, 1, 0, 0, 0, 0);
  if (now < thisYearJan1) {
    return {
      targetYear: year,
      startDate: new Date(year - 1, 0, 1, 0, 0, 0, 0),
      targetDate: thisYearJan1
    };
  }
  return {
    targetYear: year + 1,
    startDate: thisYearJan1,
    targetDate: new Date(year + 1, 0, 1, 0, 0, 0, 0)
  };
}

export class CountdownController {
  constructor(elements, onNewYearTrigger) {
    this.el = elements;
    this.onNewYearTrigger = onNewYearTrigger;
    this.notifiedYear = null;
    this.isNewYearDayNow = false;
    this.isFinalTenSecondsNow = false;
    this.preTickState = {
      days: { active: false, startMs: 0 },
      hours: { active: false, startMs: 0 },
      minutes: { active: false, startMs: 0 },
      seconds: { active: false, startMs: 0 }
    };
  }

  triggerPreTick(unit, nowMs) {
    const st = this.preTickState[unit];
    if (!st.active) {
      st.active = true;
      st.startMs = nowMs;
    }
  }

  update(nowMs = performance.now()) {
    const now = new Date();
    const { targetYear, startDate, targetDate } = getNextNewYear(now);
    const totalSpanMs = targetDate.getTime() - startDate.getTime();
    const elapsedMs = now.getTime() - startDate.getTime();
    const diffMs = targetDate.getTime() - now.getTime();

    this.el.yearBadge.textContent = `${targetYear} SIGNAL NEUTRAL`;
    this.el.targetInfo.textContent = `目標: ${targetYear}年1月1日 00:00:00`;

    const clampedRatio = Math.min(100, Math.max(0, (elapsedMs / totalSpanMs) * 100));
    this.el.progressPercent.textContent = `${clampedRatio.toFixed(1)}%`;
    this.el.progressFill.style.width = `${clampedRatio.toFixed(2)}%`;

    this.isNewYearDayNow = now.getMonth() === 0 && now.getDate() === 1;
    if (this.isNewYearDayNow) {
      this.el.banner.classList.remove("hidden");
      this.el.headline.textContent = `${now.getFullYear()}年 お正月！`;
      if (this.notifiedYear !== now.getFullYear()) {
        this.notifiedYear = now.getFullYear();
        if (typeof this.onNewYearTrigger === "function") {
          this.onNewYearTrigger(now.getFullYear());
        }
      }
    } else {
      this.el.banner.classList.add("hidden");
      this.el.headline.textContent = `${targetYear}年のお正月まであと…`;
    }

    const safeDiff = Math.max(0, diffMs);
    const totalSeconds = Math.floor(safeDiff / 1000);
    const remainderMs = safeDiff % 1000;
    const nearNextSecond = safeDiff > 0 && remainderMs <= 250;

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    this.el.days.textContent = String(days).padStart(2, "0");
    this.el.hours.textContent = pad2(hours);
    this.el.minutes.textContent = pad2(minutes);
    this.el.seconds.textContent = pad2(seconds);

    if (nearNextSecond) {
      this.triggerPreTick("seconds", nowMs);
      if (seconds === 0) this.triggerPreTick("minutes", nowMs);
      if (seconds === 0 && minutes === 0) this.triggerPreTick("hours", nowMs);
      if (seconds === 0 && minutes === 0 && hours === 0) this.triggerPreTick("days", nowMs);
    }

    this.isFinalTenSecondsNow = safeDiff > 0 && safeDiff <= 10000;
  }

  applyAnimations(nowMs) {
    const boxMap = {
      days: this.el.boxDays,
      hours: this.el.boxHours,
      minutes: this.el.boxMinutes,
      seconds: this.el.boxSeconds
    };
    const numMap = {
      days: this.el.days,
      hours: this.el.hours,
      minutes: this.el.minutes,
      seconds: this.el.seconds
    };

    const pulseScale = this.isFinalTenSecondsNow
      ? (1 + 0.06 * Math.sin((nowMs / 1000) * Math.PI * 2))
      : 1;

    Object.keys(this.preTickState).forEach((unit) => {
      const st = this.preTickState[unit];
      const box = boxMap[unit];
      const numEl = numMap[unit];

      let preScale = 1;
      let preY = 0;
      let isPreNow = false;

      if (st.active) {
        const elapsed = nowMs - st.startMs;
        const duration = 250;
        if (elapsed < duration) {
          isPreNow = true;
          const t = elapsed / duration;
          if (t < 0.65) {
            const p = t / 0.65;
            preScale = 1 + 0.04 * p;
            preY = -3 * p;
          } else {
            const p = (t - 0.65) / 0.35;
            preScale = 1.04 - 0.06 * p;
            preY = -3 + 4 * p;
          }
        } else {
          st.active = false;
        }
      }

      box.style.transform = `translate3d(0, ${preY.toFixed(2)}px, 0) scale(${preScale.toFixed(4)})`;
      box.style.borderColor = isPreNow
        ? "rgba(251, 191, 36, 0.85)"
        : this.isFinalTenSecondsNow
          ? "rgba(244, 63, 94, 0.7)"
          : "";

      numEl.style.transform = `scale(${pulseScale.toFixed(4)})`;
      numEl.style.color = isPreNow
        ? "#fcd34d"
        : this.isFinalTenSecondsNow
          ? "#fb7185"
          : "";
    });
  }
}
