import type {
  Direction,
  GridPosition,
  LevelDefinition,
  SaveData,
  ScoreInput,
  TileDefinition,
} from "./types";

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  unlockedLevel: 0,
  bestScores: {},
  bestTimes: {},
  muted: false,
  quality: "auto",
};

export function positionKey(position: GridPosition) {
  return `${position.x}:${position.y}`;
}

export function isInsideLevel(level: LevelDefinition, position: GridPosition) {
  const half = Math.floor(level.width / 2);
  return (
    position.x >= -half &&
    position.x <= half &&
    position.y >= 0 &&
    position.y < level.height
  );
}

export function movePosition(
  position: GridPosition,
  direction: Direction,
): GridPosition {
  if (direction === "up") return { x: position.x, y: position.y + 1 };
  if (direction === "down") return { x: position.x, y: position.y - 1 };
  if (direction === "left") return { x: position.x - 1, y: position.y };
  return { x: position.x + 1, y: position.y };
}

export function tileAt(
  level: LevelDefinition,
  position: GridPosition,
): TileDefinition | undefined {
  return level.tiles.find(
    (tile) => tile.x === position.x && tile.y === position.y,
  );
}

export function isValidTarget(
  level: LevelDefinition,
  position: GridPosition,
) {
  return isInsideLevel(level, position);
}

export function isSafeTile(tile: TileDefinition | undefined) {
  return Boolean(tile);
}

export function isLevelComplete(tile: TileDefinition | undefined) {
  return tile?.kind === "home";
}

export function selectCheckpoint(
  checkpoints: GridPosition[],
  current: GridPosition,
  fallback: GridPosition,
) {
  const reached = checkpoints
    .filter((checkpoint) => checkpoint.y <= current.y)
    .sort((a, b) => b.y - a.y);
  return reached[0] ?? fallback;
}

export function loseLife(lives: number) {
  return Math.max(0, lives - 1);
}

export function calculateScore(input: ScoreInput) {
  const collectibleScore =
    input.flies * 100 + input.goldenFlies * 350 + input.fireflies * 60;
  const lifeBonus = input.lives * 250;
  const timeBonus = Math.max(
    0,
    Math.round((input.parTime - input.elapsedSeconds) * 12),
  );
  const streakBonus = Math.min(input.cleanJumps, 20) * 20;
  return collectibleScore + lifeBonus + timeBonus + streakBonus;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function numericRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]),
    ),
  );
}

export function parseSaveData(raw: string | null): SaveData {
  if (!raw) return { ...DEFAULT_SAVE };
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.version !== 1) return { ...DEFAULT_SAVE };
    const quality =
      value.quality === "low" || value.quality === "high"
        ? value.quality
        : "auto";
    return {
      version: 1,
      unlockedLevel:
        typeof value.unlockedLevel === "number"
          ? Math.max(0, Math.floor(value.unlockedLevel))
          : 0,
      bestScores: numericRecord(value.bestScores),
      bestTimes: numericRecord(value.bestTimes),
      muted: typeof value.muted === "boolean" ? value.muted : false,
      quality,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}
