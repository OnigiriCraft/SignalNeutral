import { CountdownController, getNextNewYear } from "./countdown.js";
import { SignalController } from "./signal.js";
import { FireworksController } from "./fireworks.js";
import { NotifyController } from "./notify.js";

window.onerror = function (message, source, lineno, colno, error) {
    function renderErr() {
      var id = "winOnErrorBox";
      var box = document.getElementById(id);
      if (!box) {
        box = document.createElement("div");
        box.id = id;
        box.style.cssText = [
          "position:fixed",
          "bottom:12px",
          "left:12px",
          "right:12px",
          "z-index:2147483647",
          "background:#450a0a",
          "color:#ffe4e6",
          "border:2px solid #fb7185",
          "border-radius:12px",
          "padding:12px",
          "font-family:monospace",
          "font-size:11px",
          "white-space:pre-wrap",
          "word-break:break-all",
          "box-shadow:0 10px 30px rgba(0,0,0,0.7)"
        ].join(";");
        (document.body || document.documentElement).appendChild(box);
      }
      var stack = (error && error.stack) ? "\n" + error.stack : "";
      box.textContent =
        "window.onerror: " + message + "\n" +
        (source || "") + ":" + (lineno || 0) + ":" + (colno || 0) +
        stack;
    }

    if (document.body) {
      renderErr();
    } else {
      window.addEventListener("DOMContentLoaded", renderErr, { once: true });
    }
    return false;
  };

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    var detail = (reason && reason.stack) ? reason.stack : String(reason);
    window.onerror("Unhandled Promise Rejection: " + detail, location.href, 0, 0, reason || null);
  });

const STORAGE_KEY = "signal_neutral_settings_v1";

const DEFAULT_SETTINGS = {
  activeCategory: "appearance",
  appearance: {
    theme: "dark",
    modernUi: true,
    font: "system",
    externalFontUrl: "",
    externalFontFamily: "",
    jumboUi: false,
    wpfUi: false,
    customChromeCss: ""
  },
  signal: {
    showSignal: true,
    preNewYearBlink: true,
    vehToRedSec: 5,
    vehToYellowSec: 6,
    vehToGreenSec: 10,
    usePedSignal: true,
    pedToRedSec: 6,
    pedToGreenSec: 8,
    verticalSignal: false,
    seasonalOrientation: false,
    signalType: "led_mid",
    ledShape: "split",
    bulbShape: "split"
  },
  privacy: {
    notifyPolicy: "always_ask"
  }
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw);
    return {
      activeCategory: parsed.activeCategory || "appearance",
      appearance: { ...DEFAULT_SETTINGS.appearance, ...(parsed.appearance || {}) },
      signal: { ...DEFAULT_SETTINGS.signal, ...(parsed.signal || {}) },
      privacy: { ...DEFAULT_SETTINGS.privacy, ...(parsed.privacy || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

let settings = loadSettings();

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

function setupPwa() {
  const pwaBadge = document.getElementById("pwaStatusBadge");
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(() => {
      if (pwaBadge) pwaBadge.textContent = "PWA: SW登録済";
    }).catch(() => {
      if (pwaBadge) pwaBadge.textContent = "PWA: 制限下";
    });
  } else if (pwaBadge) {
    pwaBadge.textContent = "PWA: 未対応";
  }
}

function setupWindowControlsOverlay() {
  const wcoBadge = document.getElementById("wcoBadge");
  const wco = navigator.windowControlsOverlay;
  if (!wco) {
    if (wcoBadge) wcoBadge.textContent = "WCO: 未対応";
    return;
  }

  const updateWcoLayout = () => {
    const visible = Boolean(wco.visible);
    const rect = wco.getTitlebarAreaRect();
    if (visible && rect) {
      const leftInset = Math.max(0, Math.round(rect.x));
      const rightInset = Math.max(0, Math.round(window.innerWidth - (rect.x + rect.width)));
      const height = Math.max(40, Math.round(rect.height));
      document.documentElement.style.setProperty("--wco-left", `${leftInset}px`);
      document.documentElement.style.setProperty("--wco-right", `${rightInset}px`);
      document.documentElement.style.setProperty("--wco-height", `${height}px`);
      if (wcoBadge) wcoBadge.textContent = `WCO: 有効 (${Math.round(rect.width)}px)`;
    } else {
      document.documentElement.style.setProperty("--wco-left", "0px");
      document.documentElement.style.setProperty("--wco-right", "0px");
      document.documentElement.style.setProperty("--wco-height", "56px");
      if (wcoBadge) wcoBadge.textContent = "WCO: オーバーレイ非表示";
    }
  };

  updateWcoLayout();
  wco.addEventListener("geometrychange", updateWcoLayout);
  window.addEventListener("resize", updateWcoLayout);
}

function applyExternalFont(persist = true) {
  const url = (settings.appearance.externalFontUrl || "").trim();
  const family = (settings.appearance.externalFontFamily || "").trim();
  const linkEl = document.getElementById("dynamicFontLink");
  if (url && /^https?:\/\//i.test(url)) {
    linkEl.href = url;
  }
  if (family) {
    document.documentElement.style.setProperty("--app-font", family);
  }
  if (persist) saveSettings();
}

function applyAppearanceSettings() {
  const app = settings.appearance;
  const body = document.body;

  let resolvedTheme = app.theme;
  if (resolvedTheme === "system") {
    resolvedTheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  if (resolvedTheme === "light") {
    body.classList.remove("bg-slate-950", "text-slate-100");
    body.classList.add("bg-slate-100", "text-slate-900");
  } else {
    body.classList.remove("bg-slate-100", "text-slate-900");
    body.classList.add("bg-slate-950", "text-slate-100");
  }

  body.classList.remove("font-preset-system", "font-preset-aerial", "font-preset-train");
  const extBox = document.getElementById("externalFontBox");
  if (app.font === "aerial") {
    body.classList.add("font-preset-aerial");
    document.documentElement.style.setProperty("--app-font", '"Aerial", "Arial", "Hiragino Sans", "Meiryo", sans-serif');
    extBox.classList.add("hidden");
  } else if (app.font === "train") {
    body.classList.add("font-preset-train");
    document.documentElement.style.setProperty("--app-font", '"Train One", system-ui, sans-serif');
    extBox.classList.add("hidden");
  } else if (app.font === "external") {
    extBox.classList.remove("hidden");
    applyExternalFont(false);
  } else {
    body.classList.add("font-preset-system");
    document.documentElement.style.setProperty("--app-font", 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Meiryo", sans-serif');
    extBox.classList.add("hidden");
  }

  body.classList.toggle("ui-modern", Boolean(app.modernUi));
  body.classList.toggle("ui-jumbo", Boolean(app.jumboUi));
  body.classList.toggle("ui-wpf", Boolean(app.wpfUi));

  document.getElementById("customChromeStyle").textContent = app.customChromeCss || "";
}

function syncSettingsControls() {
  document.querySelectorAll(".cat-tab").forEach((tab) => {
    const selected = tab.dataset.cat === settings.activeCategory;
    tab.classList.toggle("bg-amber-400/20", selected);
    tab.classList.toggle("text-amber-200", selected);
    tab.classList.toggle("border", selected);
    tab.classList.toggle("border-amber-300/35", selected);
    tab.classList.toggle("text-slate-300", !selected);
  });

  document.querySelectorAll(".settings-pane").forEach((pane) => {
    pane.classList.toggle("hidden", pane.dataset.pane !== settings.activeCategory);
  });

  document.getElementById("optTheme").value = settings.appearance.theme;
  document.getElementById("optModernUi").checked = Boolean(settings.appearance.modernUi);
  document.getElementById("optFont").value = settings.appearance.font;
  document.getElementById("optExternalFontUrl").value = settings.appearance.externalFontUrl || "";
  document.getElementById("optExternalFontFamily").value = settings.appearance.externalFontFamily || "";
  document.getElementById("optJumboUi").checked = Boolean(settings.appearance.jumboUi);
  document.getElementById("optWpfUi").checked = Boolean(settings.appearance.wpfUi);
  document.getElementById("optCustomChromeCss").value = settings.appearance.customChromeCss || "";

  document.getElementById("optShowSignal").checked = Boolean(settings.signal.showSignal);
  document.getElementById("optPreNewYearBlink").checked = Boolean(settings.signal.preNewYearBlink);
  document.getElementById("optVehToRedSec").value = settings.signal.vehToRedSec;
  document.getElementById("optVehToYellowSec").value = settings.signal.vehToYellowSec;
  document.getElementById("optVehToGreenSec").value = settings.signal.vehToGreenSec;
  document.getElementById("optUsePedSignal").checked = Boolean(settings.signal.usePedSignal);
  document.getElementById("optPedToRedSec").value = settings.signal.pedToRedSec;
  document.getElementById("optPedToGreenSec").value = settings.signal.pedToGreenSec;
  document.getElementById("optVerticalSignal").checked = Boolean(settings.signal.verticalSignal);
  document.getElementById("optSeasonalOrientation").checked = Boolean(settings.signal.seasonalOrientation);
  document.getElementById("optSignalType").value = settings.signal.signalType;
  document.getElementById("optLedShape").value = settings.signal.ledShape;
  document.getElementById("optBulbShape").value = settings.signal.bulbShape;

  document.querySelectorAll('input[name="optNotifyPolicy"]').forEach((radio) => {
    radio.checked = radio.value === settings.privacy.notifyPolicy;
  });
}

const notifyCtrl = new NotifyController(
  () => settings,
  document.getElementById("permPill"),
  document.getElementById("permStatus")
);

const countdownCtrl = new CountdownController(
  {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
    boxDays: document.getElementById("boxDays"),
    boxHours: document.getElementById("boxHours"),
    boxMinutes: document.getElementById("boxMinutes"),
    boxSeconds: document.getElementById("boxSeconds"),
    headline: document.getElementById("headline"),
    targetInfo: document.getElementById("targetInfo"),
    yearBadge: document.getElementById("yearBadge"),
    progressPercent: document.getElementById("progressPercent"),
    progressFill: document.getElementById("progressFill"),
    banner: document.getElementById("celebrationBanner")
  },
  (year) => {
    notifyCtrl.trigger(
      `🎍 ${year}年 お正月！`,
      `${year}年の元旦になりました！あけましておめでとうございます！`
    );
  }
);

const signalCtrl = new SignalController(() => settings);
const fireworksCtrl = new FireworksController(document.getElementById("fireworksCanvas"));

function bindEvents() {
  const settingsModal = document.getElementById("settingsModal");
  const openSettingsBtn = document.getElementById("openSettingsBtn");
  const closeSettingsBtn = document.getElementById("closeSettingsBtn");
  const resetSettingsBtn = document.getElementById("resetSettingsBtn");

  openSettingsBtn.addEventListener("click", () => {
    syncSettingsControls();
    settingsModal.classList.remove("hidden");
    settingsModal.classList.add("flex");
  });

  closeSettingsBtn.addEventListener("click", () => {
    settingsModal.classList.add("hidden");
    settingsModal.classList.remove("flex");
  });

  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) {
      settingsModal.classList.add("hidden");
      settingsModal.classList.remove("flex");
    }
  });

  resetSettingsBtn.addEventListener("click", () => {
    signalCtrl.stopRecycleTest();
    settings = structuredClone(DEFAULT_SETTINGS);
    saveSettings();
    applyAppearanceSettings();
    syncSettingsControls();
    notifyCtrl.refreshUI();
    signalCtrl.render(performance.now());
  });

  document.querySelectorAll(".cat-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      settings.activeCategory = tab.dataset.cat;
      saveSettings();
      syncSettingsControls();
    });
  });

  document.getElementById("optTheme").addEventListener("change", (e) => {
    settings.appearance.theme = e.target.value;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("optModernUi").addEventListener("change", (e) => {
    settings.appearance.modernUi = e.target.checked;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("optFont").addEventListener("change", (e) => {
    settings.appearance.font = e.target.value;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("optExternalFontUrl").addEventListener("input", (e) => {
    settings.appearance.externalFontUrl = e.target.value;
    saveSettings();
  });

  document.getElementById("optExternalFontFamily").addEventListener("input", (e) => {
    settings.appearance.externalFontFamily = e.target.value;
    saveSettings();
  });

  document.getElementById("applyExternalFontBtn").addEventListener("click", () => applyExternalFont(true));

  document.getElementById("optJumboUi").addEventListener("change", (e) => {
    settings.appearance.jumboUi = e.target.checked;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("optWpfUi").addEventListener("change", (e) => {
    settings.appearance.wpfUi = e.target.checked;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("applyChromeBtn").addEventListener("click", () => {
    settings.appearance.customChromeCss = document.getElementById("optCustomChromeCss").value;
    saveSettings();
    applyAppearanceSettings();
  });

  document.getElementById("clearChromeBtn").addEventListener("click", () => {
    settings.appearance.customChromeCss = "";
    document.getElementById("optCustomChromeCss").value = "";
    saveSettings();
    applyAppearanceSettings();
  });

  [
    ["optShowSignal", "showSignal"],
    ["optPreNewYearBlink", "preNewYearBlink"],
    ["optUsePedSignal", "usePedSignal"],
    ["optVerticalSignal", "verticalSignal"],
    ["optSeasonalOrientation", "seasonalOrientation"]
  ].forEach(([id, key]) => {
    document.getElementById(id).addEventListener("change", (e) => {
      settings.signal[key] = e.target.checked;
      saveSettings();
      signalCtrl.render(performance.now());
    });
  });

  [
    ["optVehToRedSec", "vehToRedSec"],
    ["optVehToYellowSec", "vehToYellowSec"],
    ["optVehToGreenSec", "vehToGreenSec"],
    ["optPedToRedSec", "pedToRedSec"],
    ["optPedToGreenSec", "pedToGreenSec"]
  ].forEach(([id, key]) => {
    document.getElementById(id).addEventListener("change", (e) => {
      settings.signal[key] = Math.max(1, Number(e.target.value) || 1);
      e.target.value = settings.signal[key];
      saveSettings();
      signalCtrl.render(performance.now());
    });
  });

  [
    ["optSignalType", "signalType"],
    ["optLedShape", "ledShape"],
    ["optBulbShape", "bulbShape"]
  ].forEach(([id, key]) => {
    document.getElementById(id).addEventListener("change", (e) => {
      settings.signal[key] = e.target.value;
      saveSettings();
      signalCtrl.render(performance.now());
    });
  });

  document.getElementById("runRecycleTestBtn").addEventListener("click", () => signalCtrl.runRecycleTest());
  document.getElementById("stopRecycleTestBtn").addEventListener("click", () => signalCtrl.stopRecycleTest());

  document.querySelectorAll(".report-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.reportType;
      const nowStr = new Date().toLocaleString("ja-JP");
      const template = [
        `【シグナルニュートラル / ${kind}】`,
        `発生日時: ${nowStr}`,
        `ユーザーエージェント: ${navigator.userAgent}`,
        `信号機設定: ${JSON.stringify(settings.signal)}`,
        `外観設定: theme=${settings.appearance.theme}, font=${settings.appearance.font}, wpfUi=${settings.appearance.wpfUi}, jumboUi=${settings.appearance.jumboUi}`,
        `詳細・再現手順:`
      ].join("
");
      document.getElementById("reportOutputLabel").textContent = `報告レポート内容（${kind}）`;
      document.getElementById("reportOutputText").value = template;
    });
  });

  document.getElementById("copyReportBtn").addEventListener("click", async () => {
    const txt = document.getElementById("reportOutputText").value;
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {}
  });

  document.querySelectorAll('input[name="optNotifyPolicy"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      if (e.target.checked) {
        settings.privacy.notifyPolicy = e.target.value;
        saveSettings();
        notifyCtrl.refreshUI();
      }
    });
  });

  document.getElementById("requestNotifyBtn").addEventListener("click", () => {
    notifyCtrl.trigger("シグナルニュートラル通知", "通知の許可リクエストを実行します。", true);
  });

  document.getElementById("testNotifyBtn").addEventListener("click", () => {
    const { targetYear } = getNextNewYear();
    notifyCtrl.trigger(
      "シグナルニュートラル 通知テスト",
      `${targetYear}年のお正月カウントダウン通知は正常に動作しています。`
    );
  });

  document.getElementById("launchFireworkBtn").addEventListener("click", () => {
    fireworksCtrl.spawn();
    setTimeout(() => fireworksCtrl.spawn(), 180);
  });

  window.addEventListener("resize", () => fireworksCtrl.resize());
}

let lastFrameTime = performance.now();
let lastClockCheckTime = 0;

function mainFrameLoop(nowMs) {
  const dt = Math.min(100, nowMs - lastFrameTime);
  lastFrameTime = nowMs;

  if (nowMs - lastClockCheckTime >= 80) {
    lastClockCheckTime = nowMs;
    countdownCtrl.update(nowMs);
    signalCtrl.render(nowMs);
  }

  countdownCtrl.applyAnimations(nowMs);
  fireworksCtrl.step(dt, countdownCtrl.isNewYearDayNow);
  requestAnimationFrame(mainFrameLoop);
}

fireworksCtrl.resize();
setupPwa();
setupWindowControlsOverlay();
applyAppearanceSettings();
syncSettingsControls();
bindEvents();
notifyCtrl.refreshUI();
countdownCtrl.update(performance.now());
signalCtrl.render(performance.now());
requestAnimationFrame(mainFrameLoop);
