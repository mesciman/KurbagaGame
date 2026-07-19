import type { Direction } from "../game/types";

export interface InputCallbacks {
  onMove: (direction: Direction) => void;
  onPause: () => void;
  onRestart: () => void;
}

export class InputManager {
  private touchStart: { x: number; y: number } | null = null;
  private readonly keyHandler = (event: KeyboardEvent) => {
    const mapping: Record<string, Direction | undefined> = {
      ArrowUp: "up",
      w: "up",
      W: "up",
      ArrowDown: "down",
      s: "down",
      S: "down",
      ArrowLeft: "left",
      a: "left",
      A: "left",
      ArrowRight: "right",
      d: "right",
      D: "right",
    };
    const direction = mapping[event.key];
    if (direction) {
      event.preventDefault();
      this.callbacks.onMove(direction);
    } else if (event.key === "Escape") {
      event.preventDefault();
      this.callbacks.onPause();
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      this.callbacks.onRestart();
    }
  };

  private readonly pointerDown = (event: PointerEvent) => {
    this.touchStart = { x: event.clientX, y: event.clientY };
  };

  private readonly pointerUp = (event: PointerEvent) => {
    if (!this.touchStart) return;
    const dx = event.clientX - this.touchStart.x;
    const dy = event.clientY - this.touchStart.y;
    this.touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 32) return;
    this.callbacks.onMove(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up",
    );
  };

  constructor(
    private readonly element: HTMLElement,
    private readonly callbacks: InputCallbacks,
  ) {
    window.addEventListener("keydown", this.keyHandler, { passive: false });
    element.addEventListener("pointerdown", this.pointerDown);
    element.addEventListener("pointerup", this.pointerUp);
  }

  destroy() {
    window.removeEventListener("keydown", this.keyHandler);
    this.element.removeEventListener("pointerdown", this.pointerDown);
    this.element.removeEventListener("pointerup", this.pointerUp);
  }
}
