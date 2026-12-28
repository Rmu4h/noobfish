import { cpToWin } from "./rules";

/** One engine line. Values are from the point of view of the side to move. */
export type EngineLine = { win: number; mate: number | null; moves: string[] };
export type SearchOptions = { lines: number; depth: number; ms: number };

export interface Engine {
  search(startFen: string, moves: string[], o: SearchOptions): Promise<EngineLine[]>;
  quit(): void;
}

export function parseInfo(text: string): { index: number; line: EngineLine } | null {
  if (!text.startsWith("info ") || !text.includes(" pv ") || /\b(lower|upper)bound\b/.test(text)) return null;
  const score = text.match(/ score (cp|mate) (-?\d+)/);
  if (!score) return null;
  const value = Number(score[2]);
  const mate = score[1] === "mate" ? value : null;
  return {
    index: Number(text.match(/ multipv (\d+)/)?.[1] ?? 1) - 1,
    line: {
      mate,
      win: mate === null ? cpToWin(value) : mate > 0 ? 100 : 0,
      moves: text.split(" pv ")[1].trim().split(/\s+/),
    },
  };
}

/** Speaks UCI over any transport, so the browser worker and tests share the code. */
export class UciEngine implements Engine {
  private onLine: (line: string) => void = () => {};
  private fail: (e: Error) => void = () => {};
  private failed: Error | null = null;

  constructor(
    private send: (command: string) => void,
    private stop: () => void,
  ) {}

  receive(text: string) {
    for (const line of text.split("\n")) this.onLine(line.trim());
  }

  crash(error: Error) {
    this.failed = error;
    this.fail(error);
  }

  private until<T>(commands: string[], read: (line: string) => T | undefined): Promise<T> {
    return new Promise((resolve, reject) => {
      if (this.failed) return reject(this.failed);
      this.fail = reject;
      this.onLine = (line) => {
        const result = read(line);
        if (result !== undefined) resolve(result);
      };
      commands.forEach(this.send);
    });
  }

  async init() {
    await this.until(["uci"], (l) => (l === "uciok" ? true : undefined));
    await this.until(["setoption name Hash value 32", "ucinewgame", "isready"], (l) =>
      l === "readyok" ? true : undefined,
    );
  }

  search(startFen: string, moves: string[], o: SearchOptions) {
    const lines: EngineLine[] = [];
    return this.until(
      [
        `setoption name MultiPV value ${o.lines}`,
        `position fen ${startFen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`,
        `go depth ${o.depth} movetime ${o.ms}`,
      ],
      (text) => {
        const info = parseInfo(text);
        if (info) lines[info.index] = info.line;
        return text.startsWith("bestmove") ? lines.filter(Boolean) : undefined;
      },
    );
  }

  quit() {
    this.crash(new Error("Engine stopped"));
    this.stop();
  }
}

export async function startBrowserEngine(): Promise<UciEngine> {
  const worker = new Worker("/engine/stockfish-19-lite-single.js");
  const engine = new UciEngine(
    (command) => worker.postMessage(command),
    () => worker.terminate(),
  );
  worker.onmessage = (e) => engine.receive(String(e.data));
  worker.onerror = (e) => engine.crash(new Error(e.message || "The engine could not start"));
  await engine.init();
  return engine;
}
