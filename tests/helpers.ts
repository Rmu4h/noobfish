import { createRequire } from "node:module";
import { UciEngine } from "@/lib/analysis/engine";

/** The same Stockfish build the site ships, running in Node. */
export async function startNodeEngine() {
  const start = createRequire(import.meta.url)("stockfish");
  const process = start("lite-single", (line: string) => engine.receive(line));
  const engine: UciEngine = new UciEngine(
    (c) => process.processCommand(c),
    () => process.terminate(),
  );
  await engine.init();
  return engine;
}

/** Invented game from the approved design. */
export const SAMPLE_PGN = `[White "NoobFishFan"]
[Black "ReefKnight"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 dxe5 6. Qxg4 Nf6 7. Qg3 Nc6 8. Bb5 Bd6 9. Bxc6+ bxc6 10. Qf3 Nh5 11. d3 a5 12. h4 Rb8 13. Nd1 Nf4 14. Ne3 Ne6 15. h5 O-O 16. Nc4 a4 17. a3 Nd4 18. Qg3 f5 19. hxg6 Nxc2+ 20. Kf1 Nxa1 21. Rh6 f4 22. Qg4 Re8 23. Qh5 Bf8 24. Nxe5 Qxd3+ 25. Kg1 Qe3 26. gxh7+ Kh8 27. Nf7+ Kg7 28. Qg6# 1-0`;
