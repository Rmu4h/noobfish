// Stockfish (GPL-3) is shipped unmodified as separate files next to the site.
import { cpSync, mkdirSync } from "node:fs";

mkdirSync("public/engine", { recursive: true });
for (const ext of ["js", "wasm"]) {
  const name = `stockfish-19-lite-single.${ext}`;
  cpSync(`node_modules/stockfish/bin/${name}`, `public/engine/${name}`);
}
