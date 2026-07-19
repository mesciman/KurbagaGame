"use client";

import { useEffect, useRef } from "react";
import type { PondGame } from "../src/game/PondGame";

export function GameClient() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let game: PondGame | undefined;
    let cancelled = false;
    void import("../src/game/PondGame").then(({ PondGame: Game }) => {
      if (!cancelled && rootRef.current) game = new Game(rootRef.current);
    });
    return () => {
      cancelled = true;
      game?.destroy();
    };
  }, []);

  return <main ref={rootRef} className="game-root" data-testid="game-root" />;
}
