import { describe, expect, it } from "vitest";
import { LEVELS } from "../src/game/levels";
import {
  calculateScore,
  isInsideLevel,
  isLevelComplete,
  isSafeTile,
  isValidTarget,
  loseLife,
  movePosition,
  parseSaveData,
  selectCheckpoint,
  tileAt,
} from "../src/game/logic";

describe("harita ve hareket", () => {
  const level = LEVELS[0];

  it("harita sınırlarını doğru denetler", () => {
    expect(isInsideLevel(level, { x: 0, y: 0 })).toBe(true);
    expect(isInsideLevel(level, { x: 4, y: 9 })).toBe(true);
    expect(isInsideLevel(level, { x: 5, y: 2 })).toBe(false);
    expect(isInsideLevel(level, { x: 0, y: 10 })).toBe(false);
  });

  it("hedef kare ve yön dönüşümünü doğrular", () => {
    expect(movePosition({ x: 0, y: 2 }, "up")).toEqual({ x: 0, y: 3 });
    expect(movePosition({ x: 0, y: 2 }, "left")).toEqual({ x: -1, y: 2 });
    expect(isValidTarget(level, { x: -4, y: 6 })).toBe(true);
    expect(isValidTarget(level, { x: -5, y: 6 })).toBe(false);
  });

  it("su ve güvenli kareleri ayırt eder", () => {
    expect(isSafeTile(tileAt(level, { x: 0, y: 1 }))).toBe(true);
    expect(isSafeTile(tileAt(level, { x: 4, y: 5 }))).toBe(false);
  });
});

describe("ilerleme kuralları", () => {
  it("canı sıfırın altına düşürmez", () => {
    expect(loseLife(3)).toBe(2);
    expect(loseLife(0)).toBe(0);
  });

  it("ulaşılan en ileri kontrol noktasını seçer", () => {
    expect(
      selectCheckpoint(
        [
          { x: 0, y: 4 },
          { x: 1, y: 8 },
        ],
        { x: 2, y: 6 },
        { x: 0, y: 0 },
      ),
    ).toEqual({ x: 0, y: 4 });
  });

  it("yuva karesinde bölümü tamamlar", () => {
    expect(isLevelComplete(tileAt(LEVELS[0], { x: 0, y: 9 }))).toBe(true);
    expect(isLevelComplete(tileAt(LEVELS[0], { x: 0, y: 8 }))).toBe(false);
  });

  it("skoru toplananlar, can, süre ve seri ile hesaplar", () => {
    const strongRun = calculateScore({
      flies: 3,
      goldenFlies: 1,
      fireflies: 2,
      lives: 3,
      elapsedSeconds: 40,
      parTime: 60,
      cleanJumps: 14,
    });
    const weakRun = calculateScore({
      flies: 1,
      goldenFlies: 0,
      fireflies: 0,
      lives: 1,
      elapsedSeconds: 80,
      parTime: 60,
      cleanJumps: 1,
    });
    expect(strongRun).toBeGreaterThan(weakRun);
    expect(strongRun).toBe(2040);
  });
});

describe("kayıt güvenliği", () => {
  it("bozuk kayıt verisinde güvenli varsayılanlara döner", () => {
    expect(parseSaveData("{bozuk").unlockedLevel).toBe(0);
    expect(parseSaveData(null).muted).toBe(false);
  });

  it("yalnızca geçerli alanları kabul eder", () => {
    const save = parseSaveData(
      JSON.stringify({
        version: 1,
        unlockedLevel: 2.8,
        bestScores: { "calm-pond": 920, broken: "yüksek" },
        bestTimes: { "calm-pond": 44.3 },
        muted: true,
        quality: "high",
      }),
    );
    expect(save.unlockedLevel).toBe(2);
    expect(save.bestScores).toEqual({ "calm-pond": 920 });
    expect(save.bestTimes["calm-pond"]).toBe(44.3);
    expect(save.muted).toBe(true);
  });
});

describe("bölüm verisi", () => {
  it("üç oynanabilir ve yuvalı bölüm sunar", () => {
    expect(LEVELS).toHaveLength(3);
    LEVELS.forEach((level) => {
      expect(level.tiles.some((tile) => tile.kind === "home")).toBe(true);
      expect(level.collectibles.length).toBeGreaterThanOrEqual(3);
    });
  });

  it("her bölümde başlangıçtan yuvaya güvenli bir rota vardır", () => {
    LEVELS.forEach((level) => {
      const safe = new Set(level.tiles.map((tile) => `${tile.x}:${tile.y}`));
      const homes = new Set(
        level.tiles
          .filter((tile) => tile.kind === "home")
          .map((tile) => `${tile.x}:${tile.y}`),
      );
      const queue = [{ ...level.start }];
      const visited = new Set([`${level.start.x}:${level.start.y}`]);
      let reachedHome = false;
      while (queue.length > 0 && !reachedHome) {
        const current = queue.shift();
        if (!current) break;
        const key = `${current.x}:${current.y}`;
        if (homes.has(key)) reachedHome = true;
        (["up", "down", "left", "right"] as const).forEach((direction) => {
          const next = movePosition(current, direction);
          const nextKey = `${next.x}:${next.y}`;
          if (safe.has(nextKey) && !visited.has(nextKey)) {
            visited.add(nextKey);
            queue.push(next);
          }
        });
      }
      expect(reachedHome, `${level.name} rotası`).toBe(true);
    });
  });
});
