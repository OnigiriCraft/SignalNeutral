import { getNextNewYear } from "./countdown.js";

export class SignalController {
  constructor(getSettings) {
    this.getSettings = getSettings;
    this.recycleTimerIds = [];
    this.recycleOverride = null;
  }

  isVertical(now = new Date()) {
    const sig = this.getSettings().signal;
    if (sig.seasonalOrientation) {
      const month = now.getMonth() + 1;
      return month >= 11 || month <= 4;
    }
    return Boolean(sig.verticalSignal);
  }

  getStandardCycle(now = new Date()) {
    const sig = this.getSettings().signal;
    const rSec = Math.max(1, Number(sig.vehToRedSec) || 5);
    const ySec = Math.max(1, Number(sig.vehToYellowSec) || 6);
    const gSec = Math.max(1, Number(sig.vehToGreenSec) || 10);
    const total = rSec + ySec + gSec;
    const pos = Math.floor(now.getTime() / 1000) % total;

    if (pos < gSec) return "green";
    if (pos < gSec + ySec) return "yellow";
    return "red";
  }

  computeState(now = new Date()) {
    if (this.recycleOverride) {
      return {
        aspect: this.recycleOverride.mode,
        phaseLabel: this.recycleOverride.label,
        detail: "リサイクルテスト再生中"
      };
    }

    const sig = this.getSettings().signal;
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const { targetDate } = getNextNewYear(now);
    const isBeforeNewYear = now < targetDate;

    if (isBeforeNewYear) {
      if (sig.preNewYearBlink) {
        return {
          aspect: "blink_yellow",
          phaseLabel: "お正月前（黄色点滅）",
          detail: "正月前の黄色点滅制御状態が有効です（元旦になると青信号へ切り替わります）。"
        };
      }
      return {
        aspect: this.getStandardCycle(now),
        phaseLabel: "お正月前（通常サイクル）",
        detail: "黄色点滅制御オフのため、設定秒数サイクルで動作中です。"
      };
    }

    if (month === 1 && day >= 1 && day <= 3) {
      if (day === 3) {
        return {
          aspect: "yellow",
          phaseLabel: "お正月（1/3 黄色状態）",
          detail: "1月3日までの黄色状態です。1月4日以降は黄色点滅へ切り替わります。"
        };
      }
      return {
        aspect: this.getStandardCycle(now),
        phaseLabel: `お正月（1/${day} 稼働中）`,
        detail: `お正月期間中（赤:${sig.vehToRedSec}s / 黄:${sig.vehToYellowSec}s / 青:${sig.vehToGreenSec}s サイクル）`
      };
    }

    if (month === 1 && day >= 4) {
      return {
        aspect: "blink_yellow",
        phaseLabel: "1月4日以降（黄色点滅）",
        detail: "1月4日以降のため黄色点滅で運用中です。"
      };
    }

    return {
      aspect: "blink_yellow",
      phaseLabel: "待機中（黄色点滅）",
      detail: "黄色点滅状態です。"
    };
  }

  stopRecycleTest() {
    this.recycleTimerIds.forEach((id) => clearTimeout(id));
    this.recycleTimerIds = [];
    this.recycleOverride = null;
    const statusEl = document.getElementById("recycleTestStatus");
    if (statusEl) statusEl.textContent = "リサイクルテストを停止しました。";
  }

  runRecycleTest() {
    this.stopRecycleTest();
    const statusEl = document.getElementById("recycleTestStatus");
    const setStep = (mode, text) => {
      this.recycleOverride = { mode, label: `テスト: ${text}` };
      if (statusEl) statusEl.textContent = `再生中 → ${text}`;
      this.render(performance.now());
    };

    setStep("blink_yellow", "① 黄色点滅（1秒後に青信号へ）");
    this.recycleTimerIds.push(setTimeout(() => setStep("green", "② 青信号（6秒後に黄色へ）"), 1000));
    this.recycleTimerIds.push(setTimeout(() => setStep("yellow", "③ 黄色信号（5秒後に赤色へ）"), 7000));
    this.recycleTimerIds.push(setTimeout(() => setStep("red", "④ 赤色信号（10秒後に青色へ）"), 12000));
    this.recycleTimerIds.push(setTimeout(() => setStep("green", "⑤ 青色信号 → 1/3まで黄色状態へ移行"), 22000));
    this.recycleTimerIds.push(setTimeout(() => setStep("yellow", "⑥ 1/3まで黄色状態 → 1/4以降へ移行"), 25000));
    this.recycleTimerIds.push(setTimeout(() => {
      setStep("blink_yellow", "⑦ 1/4以降：黄色点滅へ復帰（テスト完了）");
      this.recycleTimerIds.push(setTimeout(() => {
        this.recycleOverride = null;
        if (statusEl) statusEl.textContent = "リサイクルテスト完了（通常状態へ戻りました）。";
      }, 2500));
    }, 28000));
  }

  render(nowMs = performance.now()) {
    const sig = this.getSettings().signal;
    const section = document.getElementById("signalSection");
    section.classList.toggle("hidden", !sig.showSignal);
    if (!sig.showSignal) return;

    const now = new Date();
    const state = this.computeState(now);
    const vertical = this.isVertical(now);

    document.getElementById("signalModeTag").textContent = state.phaseLabel;
    document.getElementById("signalDetailText").textContent = state.detail;

    const typeLabels = {
      retrofit: "レトロフィット（LED電球）",
      bulb: "電球",
      led_early: "LED初期",
      led_mid: "LED中期",
      led_late: "LED後期"
    };
    const ledShapeLabels = {
      split: "LED・分離型",
      thin_all_in_one: "LED・一体型（薄っぺらい型）",
      kyosan_all_in_one: "LED・一体型（京三製作所）"
    };
    const bulbShapeLabels = {
      split: "電球・分離型",
      integrated: "電球・一体型（分かれていない）"
    };

    document.getElementById("signalMetaOrientation").textContent = `${vertical ? "縦型" : "横型"} / ${typeLabels[sig.signalType] || sig.signalType}`;
    document.getElementById("signalMetaShape").textContent = sig.signalType === "bulb"
      ? (bulbShapeLabels[sig.bulbShape] || sig.bulbShape)
      : (ledShapeLabels[sig.ledShape] || sig.ledShape);

    const isRedOn = state.aspect === "red";
    const isYellowSolidOn = state.aspect === "yellow";
    const isYellowBlinkPhase = state.aspect === "blink_yellow" && ((Math.floor(nowMs / 500) % 2) === 0);
    const isGreenOn = state.aspect === "green";

    const isBulb = sig.signalType === "bulb";
    const activeShape = isBulb ? sig.bulbShape : sig.ledShape;
    const isSplit = activeShape === "split";
    const isThin = !isBulb && sig.ledShape === "thin_all_in_one";
    const isKyosan = !isBulb && sig.ledShape === "kyosan_all_in_one";

    const lampSizeClass = isThin ? "w-9 h-9" : "w-11 h-11";
    const housingPadding = isThin ? "p-2" : "p-3";
    const flexDir = vertical ? "flex-col" : "flex-row";

    const makeLampHtml = (color, active, blinkPhase) => {
      const colorMap = {
        red: active ? "bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.85)] border-rose-200" : "bg-rose-950/70 border-rose-900/60 opacity-45",
        yellow: (active || blinkPhase)
          ? "bg-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.9)] border-amber-100 opacity-100"
          : "bg-amber-950/70 border-amber-900/60 opacity-30",
        green: active ? "bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.85)] border-emerald-100" : "bg-emerald-950/70 border-emerald-900/60 opacity-45"
      };
      const lensPattern = sig.signalType === "retrofit"
        ? "ring-2 ring-inset ring-white/35"
        : sig.signalType === "led_early"
          ? "border-dashed"
          : sig.signalType === "led_late"
            ? "ring-1 ring-inset ring-black/30"
            : "";
      return `<span class="inline-block rounded-full border-2 ${lampSizeClass} ${colorMap[color]} ${lensPattern} transition-opacity duration-75"></span>`;
    };

    const mount = document.getElementById("vehSignalMount");
    if (isSplit) {
      mount.innerHTML = `
        <div class="flex ${flexDir} items-center gap-2.5">
          <div class="rounded-2xl bg-zinc-900 border-2 border-zinc-700 ${housingPadding} shadow-md">
            ${makeLampHtml("red", isRedOn, false)}
          </div>
          <div class="rounded-2xl bg-zinc-900 border-2 border-zinc-700 ${housingPadding} shadow-md">
            ${makeLampHtml("yellow", isYellowSolidOn, isYellowBlinkPhase)}
          </div>
          <div class="rounded-2xl bg-zinc-900 border-2 border-zinc-700 ${housingPadding} shadow-md">
            ${makeLampHtml("green", isGreenOn, false)}
          </div>
        </div>
      `;
    } else {
      const extraFrame = isThin
        ? "rounded-xl border border-zinc-600 bg-zinc-950/90"
        : isKyosan
          ? "rounded-2xl border-2 border-zinc-600 bg-zinc-900 shadow-lg"
          : "rounded-2xl border-2 border-zinc-700 bg-zinc-900 shadow-lg";
      mount.innerHTML = `
        <div class="flex ${flexDir} items-center gap-3 ${housingPadding} ${extraFrame}">
          ${makeLampHtml("red", isRedOn, false)}
          ${makeLampHtml("yellow", isYellowSolidOn, isYellowBlinkPhase)}
          ${makeLampHtml("green", isGreenOn, false)}
        </div>
      `;
    }

    const pedMount = document.getElementById("pedSignalMount");
    pedMount.classList.toggle("hidden", !sig.usePedSignal);
    pedMount.classList.toggle("flex", Boolean(sig.usePedSignal));
    if (sig.usePedSignal) {
      const pRedSec = Math.max(1, Number(sig.pedToRedSec) || 6);
      const pGreenSec = Math.max(1, Number(sig.pedToGreenSec) || 8);
      const pCycle = pRedSec + pGreenSec;
      const pPos = Math.floor(now.getTime() / 1000) % pCycle;
      const pedWalk = state.aspect === "green" && pPos >= pRedSec;

      const pedRed = document.getElementById("pedRedLamp");
      const pedGreen = document.getElementById("pedGreenLamp");
      pedRed.className = `w-5 h-5 rounded-full border ${!pedWalk ? "bg-rose-500 border-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.85)]" : "bg-rose-950 border-rose-800/50 opacity-45"}`;
      pedGreen.className = `w-5 h-5 rounded-full border ${pedWalk ? "bg-emerald-400 border-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.85)]" : "bg-emerald-950 border-emerald-800/50 opacity-45"}`;
    }
  }
}
