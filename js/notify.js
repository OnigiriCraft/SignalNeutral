export class NotifyController {
  constructor(getSettings, permPillEl, permStatusEl) {
    this.getSettings = getSettings;
    this.permPillEl = permPillEl;
    this.permStatusEl = permStatusEl;
    this.pendingAction = null;
    this.bindDialog();
  }

  bindDialog() {
    const dialog = document.getElementById("inAppNotifyDialog");
    document.getElementById("inAppNotifyCancelBtn").addEventListener("click", () => {
      this.pendingAction = null;
      dialog.classList.add("hidden");
      dialog.classList.remove("flex");
      this.permStatusEl.textContent = "内蔵通知ダイアログでキャンセルされました。";
    });

    document.getElementById("inAppNotifyConfirmBtn").addEventListener("click", () => {
      const action = this.pendingAction;
      this.pendingAction = null;
      dialog.classList.add("hidden");
      dialog.classList.remove("flex");
      if (typeof action === "function") action();
    });
  }

  executeActual(title, body) {
    if (!("Notification" in window)) {
      this.permStatusEl.textContent = "このブラウザはWeb通知（Notification API）に未対応です。";
      return;
    }
    if (Notification.permission === "granted") {
      new Notification(title, { body });
      this.refreshUI();
      return;
    }
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") {
        new Notification(title, { body });
      }
      this.refreshUI();
    });
  }

  trigger(title, body, isRequestOnly = false) {
    const policy = this.getSettings().privacy.notifyPolicy;

    if (policy === "always_deny") {
      this.permStatusEl.textContent = "通知権限が「常に拒否」に設定されているため、内蔵ダイアログを表示せず通知を拒否しました。";
      this.refreshUI();
      return;
    }

    if (policy === "always_allow") {
      this.executeActual(title, isRequestOnly ? "通知が許可されました。" : body);
      return;
    }

    const dialog = document.getElementById("inAppNotifyDialog");
    const msg = document.getElementById("inAppNotifyMessage");
    msg.textContent = `「${title}」の通知を実行します。ブラウザの通知許可・表示を続行しますか？（現在のポリシー：常に確認）`;
    this.pendingAction = () => {
      this.executeActual(title, isRequestOnly ? "通知が許可されました。" : body);
    };
    dialog.classList.remove("hidden");
    dialog.classList.add("flex");
  }

  refreshUI() {
    const policy = this.getSettings().privacy.notifyPolicy;
    if (policy === "always_deny") {
      this.permPillEl.textContent = "常に拒否";
      this.permStatusEl.textContent = "プライバシー権限「常に拒否」が有効です（内蔵ダイアログ非表示・通知拒否）。";
      return;
    }
    if (!("Notification" in window)) {
      this.permPillEl.textContent = "非対応";
      this.permStatusEl.textContent = "このブラウザはNotification APIに未対応です。";
      return;
    }
    const perm = Notification.permission;
    if (perm === "granted") {
      this.permPillEl.textContent = "許可済み";
      this.permStatusEl.textContent = `ブラウザ通知は許可済みです（ポリシー：${policy === "always_allow" ? "常に許可" : "常に確認"}）。`;
    } else if (perm === "denied") {
      this.permPillEl.textContent = "ブロック中";
      this.permStatusEl.textContent = "ブラウザ側で通知がブロックされています。";
    } else {
      this.permPillEl.textContent = "未設定";
      this.permStatusEl.textContent = `通知は未許可です（ポリシー：${policy === "always_allow" ? "常に許可" : "常に確認"}）。`;
    }
  }
}
