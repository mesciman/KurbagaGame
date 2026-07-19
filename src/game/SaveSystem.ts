import { DEFAULT_SAVE, parseSaveData } from "./logic";
import type { SaveData } from "./types";

const STORAGE_KEY = "mino-pond-save-v1";

export class SaveSystem {
  data: SaveData;

  constructor() {
    try {
      this.data = parseSaveData(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      this.data = { ...DEFAULT_SAVE };
    }
  }

  setMuted(muted: boolean) {
    this.data.muted = muted;
    this.persist();
  }

  complete(levelId: string, levelIndex: number, score: number, time: number) {
    this.data.unlockedLevel = Math.max(
      this.data.unlockedLevel,
      Math.min(2, levelIndex + 1),
    );
    this.data.bestScores[levelId] = Math.max(
      score,
      this.data.bestScores[levelId] ?? 0,
    );
    const previous = this.data.bestTimes[levelId];
    this.data.bestTimes[levelId] =
      previous === undefined ? time : Math.min(previous, time);
    this.persist();
  }

  private persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Oyun, kapalı veya dolu depolamada da çalışmaya devam eder.
    }
  }
}
