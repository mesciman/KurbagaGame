import type { Direction, GameSnapshot } from "../game/types";

export interface UIActions {
  start: () => void;
  toggleMute: () => void;
  togglePause: () => void;
  restart: () => void;
  nextLevel: () => void;
  move: (direction: Direction) => void;
}

export class UIController {
  private readonly hearts: HTMLElement;
  private readonly flyCount: HTMLElement;
  private readonly score: HTMLElement;
  private readonly level: HTMLElement;
  private readonly mission: HTMLElement;
  private readonly live: HTMLElement;
  private readonly menu: HTMLElement;
  private readonly status: HTMLElement;
  private readonly statusEyebrow: HTMLElement;
  private readonly statusTitle: HTMLElement;
  private readonly statusText: HTMLElement;
  private readonly statusPrimary: HTMLButtonElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly soundButtons: HTMLButtonElement[];

  constructor(
    private readonly root: HTMLElement,
    private readonly actions: UIActions,
  ) {
    root.innerHTML = `
      <div class="game-stage" data-testid="game-stage" aria-label="Kurbağanın Eve Dönüşü 3D oyun alanı">
        <div class="canvas-host" data-canvas-host></div>
        <div class="vignette" aria-hidden="true"></div>
        <header class="hud" data-hud>
          <div class="hud-chip hearts" data-hearts aria-label="Kalan can">♥ ♥ ♥</div>
          <div class="level-chip">
            <span data-level>1 · Sakin Gölet</span>
            <span class="mission" data-mission>Yuvaya ulaş</span>
          </div>
          <div class="hud-right">
            <div class="hud-chip" title="Toplanan sinek"><span aria-hidden="true">✦</span> <strong data-flies>0/3</strong></div>
            <div class="hud-chip score-chip"><span>SKOR</span><strong data-score>0000</strong></div>
            <button class="icon-button" type="button" data-pause aria-label="Oyunu duraklat">Ⅱ</button>
            <button class="icon-button" type="button" data-sound aria-label="Sesi kapat">♪</button>
          </div>
        </header>
        <section class="menu-screen" data-menu aria-labelledby="game-title">
          <div class="menu-card">
            <div class="brand-mark" aria-hidden="true"><span>●</span><i></i></div>
            <p class="eyebrow">Mino’nun gölet macerası</p>
            <h1 id="game-title">Kurbağanın<br><em>Eve Dönüşü</em></h1>
            <p class="menu-copy">Nilüferden nilüfere sıçra, çıtır sinekleri yakala ve ay ışığı doğmadan Mino’yu yuvasına ulaştır.</p>
            <button class="primary-button" type="button" data-start data-testid="start-game">
              <span>OYNA</span><b aria-hidden="true">→</b>
            </button>
            <div class="menu-footer">
              <button class="text-button" type="button" data-sound>♪ Ses açık</button>
              <span class="desktop-hint"><kbd>WASD</kbd> veya <kbd>↑↓←→</kbd></span>
              <span class="mobile-hint">Oynamak için kaydır</span>
            </div>
          </div>
          <div class="menu-flower flower-a" aria-hidden="true">✿</div>
          <div class="menu-flower flower-b" aria-hidden="true">✦</div>
        </section>
        <section class="status-screen" data-status hidden aria-live="polite">
          <div class="status-card">
            <p class="eyebrow" data-status-eyebrow>MOLA ZAMANI</p>
            <h2 data-status-title>Gölet bekler</h2>
            <p data-status-text>Hazır olduğunda kaldığın yerden devam et.</p>
            <div class="status-actions">
              <button class="primary-button compact" type="button" data-status-primary>DEVAM ET</button>
              <button class="secondary-button" type="button" data-restart>Yeniden başlat</button>
            </div>
          </div>
        </section>
        <div class="controls" aria-label="Hareket kontrolleri">
          <button type="button" data-direction="up" aria-label="Yukarı zıpla">▲</button>
          <button type="button" data-direction="left" aria-label="Sola zıpla">◀</button>
          <button type="button" data-direction="down" aria-label="Aşağı zıpla">▼</button>
          <button type="button" data-direction="right" aria-label="Sağa zıpla">▶</button>
        </div>
        <div class="intro-banner" data-intro aria-live="polite">
          <span>1. BÖLÜM</span><strong>Sakin Gölet</strong><small>İlk sıçrayışlar</small>
        </div>
        <div class="sr-only" aria-live="polite" data-live></div>
      </div>
    `;

    this.hearts = this.require("[data-hearts]");
    this.flyCount = this.require("[data-flies]");
    this.score = this.require("[data-score]");
    this.level = this.require("[data-level]");
    this.mission = this.require("[data-mission]");
    this.live = this.require("[data-live]");
    this.menu = this.require("[data-menu]");
    this.status = this.require("[data-status]");
    this.statusEyebrow = this.require("[data-status-eyebrow]");
    this.statusTitle = this.require("[data-status-title]");
    this.statusText = this.require("[data-status-text]");
    this.statusPrimary = this.require("[data-status-primary]") as HTMLButtonElement;
    this.pauseButton = this.require("[data-pause]") as HTMLButtonElement;
    this.soundButtons = Array.from(
      root.querySelectorAll<HTMLButtonElement>("[data-sound]"),
    );

    this.bind("[data-start]", actions.start);
    this.bind("[data-pause]", actions.togglePause);
    this.bind("[data-restart]", actions.restart);
    this.soundButtons.forEach((button) =>
      button.addEventListener("click", actions.toggleMute),
    );
    root.querySelectorAll<HTMLButtonElement>("[data-direction]").forEach((button) =>
      button.addEventListener("click", () =>
        actions.move(button.dataset.direction as Direction),
      ),
    );
  }

  get canvasHost() {
    return this.require("[data-canvas-host]");
  }

  update(snapshot: GameSnapshot) {
    this.hearts.textContent =
      "♥ ".repeat(snapshot.lives).trim() +
      `${snapshot.lives < 3 ? ` ${"♡ ".repeat(3 - snapshot.lives).trim()}` : ""}`;
    this.flyCount.textContent = `${snapshot.flies}/${snapshot.totalFlies}`;
    this.score.textContent = snapshot.score.toString().padStart(4, "0");
    this.level.textContent = `${snapshot.levelIndex + 1} · ${snapshot.levelName}`;
    this.mission.textContent = snapshot.objective;
    this.soundButtons.forEach((button) => {
      button.textContent = snapshot.muted ? "♩ Ses kapalı" : "♪ Ses açık";
      button.setAttribute("aria-label", snapshot.muted ? "Sesi aç" : "Sesi kapat");
      if (button.classList.contains("icon-button")) {
        button.textContent = snapshot.muted ? "♩" : "♪";
      }
    });
    this.pauseButton.hidden =
      snapshot.phase === "menu" || snapshot.phase === "journey-complete";
  }

  showMenu(visible: boolean) {
    this.menu.toggleAttribute("hidden", !visible);
    this.require("[data-hud]").toggleAttribute("hidden", visible);
  }

  showIntro(index: number, name: string, subtitle: string) {
    const banner = this.require("[data-intro]");
    const span = banner.querySelector("span");
    const strong = banner.querySelector("strong");
    const small = banner.querySelector("small");
    if (span) span.textContent = `${index + 1}. BÖLÜM`;
    if (strong) strong.textContent = name;
    if (small) small.textContent = subtitle;
    banner.classList.remove("show");
    requestAnimationFrame(() => banner.classList.add("show"));
    window.setTimeout(() => banner.classList.remove("show"), 2100);
  }

  showStatus(
    kind: "paused" | "complete" | "game-over" | "journey-complete",
    detail = "",
  ) {
    const content = {
      paused: [
        "MOLA ZAMANI",
        "Gölet bekler",
        "Hazır olduğunda kaldığın yerden devam et.",
        "DEVAM ET",
      ],
      complete: [
        "KIYIYA BİR ADIM DAHA",
        "Harika sıçrayış!",
        detail,
        "SONRAKİ BÖLÜM",
      ],
      "game-over": [
        "SU BİRAZ SERİNDİ",
        "Bir daha deneyelim",
        "Mino hazır; bu kez nilüferleri gözünden kaçırma.",
        "YENİDEN DENE",
      ],
      "journey-complete": [
        "MİNO EVDE!",
        "Ay ışığında yuva",
        detail,
        "BAŞTAN OYNA",
      ],
    }[kind];
    [this.statusEyebrow.textContent, this.statusTitle.textContent, this.statusText.textContent] =
      content;
    this.statusPrimary.textContent = content[3];
    this.statusPrimary.onclick =
      kind === "paused"
        ? this.actions.togglePause
        : kind === "complete"
          ? this.actions.nextLevel
          : this.actions.restart;
    this.status.toggleAttribute("hidden", false);
    this.statusPrimary.focus();
  }

  hideStatus() {
    this.status.toggleAttribute("hidden", true);
  }

  announce(message: string) {
    this.live.textContent = message;
  }

  private require(selector: string) {
    const element = this.root.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`UI öğesi bulunamadı: ${selector}`);
    return element;
  }

  private bind(selector: string, handler: () => void) {
    this.require(selector).addEventListener("click", handler);
  }
}
