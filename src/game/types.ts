export type GamePhase =
  | "menu"
  | "intro"
  | "playing"
  | "paused"
  | "player-hit"
  | "level-complete"
  | "game-over"
  | "journey-complete";

export type ThemeName = "day" | "sunset" | "night";
export type TileKind =
  | "grass"
  | "lily"
  | "moving-lily"
  | "sinking-lily"
  | "turtle"
  | "checkpoint"
  | "home";

export interface GridPosition {
  x: number;
  y: number;
}

export interface TileDefinition extends GridPosition {
  kind: TileKind;
  phase?: number;
  flower?: boolean;
}

export interface CollectibleDefinition extends GridPosition {
  kind: "fly" | "golden-fly" | "firefly";
}

export interface HazardDefinition extends GridPosition {
  kind: "fish";
  period: number;
  activeFor: number;
  phase: number;
}

export interface LevelDefinition {
  id: string;
  name: string;
  subtitle: string;
  objective: string;
  theme: ThemeName;
  width: number;
  height: number;
  start: GridPosition;
  tiles: TileDefinition[];
  collectibles: CollectibleDefinition[];
  hazards: HazardDefinition[];
  parTime: number;
}

export interface SaveData {
  version: 1;
  unlockedLevel: number;
  bestScores: Record<string, number>;
  bestTimes: Record<string, number>;
  muted: boolean;
  quality: "auto" | "low" | "high";
}

export interface ScoreInput {
  flies: number;
  goldenFlies: number;
  fireflies: number;
  lives: number;
  elapsedSeconds: number;
  parTime: number;
  cleanJumps: number;
}

export type Direction = "up" | "down" | "left" | "right";

export interface GameSnapshot {
  phase: GamePhase;
  levelIndex: number;
  levelName: string;
  objective: string;
  lives: number;
  flies: number;
  totalFlies: number;
  score: number;
  elapsed: number;
  muted: boolean;
}
