"""
Counts how often players on Lichess let an opponent's big mistake go. Writes public/data/missed-chances-2026-12.csv,
which /learn/missed-chances-by-rating shows.

Input: 40 slices of 10,000,000 bytes, evenly spread over the December 2026 file of database.lichess.org (CC0):
  U=https://database.lichess.org/standard/lichess_db_standard_rated_2026-12.pgn.zst; S=35529498347
  for i in $(seq 0 39); do o=$((S/40*i + S/80)); curl -r $o-$((o+9999999)) -o slices/$(printf %02d $i).bin $U; done
Run: pip install zstandard; python3 scripts/missed-chances.py slices public/data/missed-chances-2026-12.csv

The rules are those of lib/analysis/rules.ts: the opponent's move gives 15 points of winning chance or more (a chance),
and the reply loses 15 or more (missed).
"""
import sys, re, math, glob, csv, collections, zstandard
from multiprocessing import Pool
MAGIC = b"\x28\xb5\x2f\xfd"
TOKEN = re.compile(r"(\d+)\.(\.\.)? (\S+) \{ ([^}]*)\}")
EVAL = re.compile(r"%eval ([^\]]+)\]")
HEAD = re.compile(r'^\[(\w+) "([^"]*)"\]', re.M)
POINTS = 15
def win(e):
    if e[0] == "#": return 0.0 if e[1] == "-" else 100.0
    return 50 + 50 * (2 / (1 + math.exp(-0.368208 * float(e))) - 1)
def games(path):
    d = open(path, "rb").read(); i = d.find(MAGIC)
    while i >= 0:                       # the slice starts in the middle of a frame; try each start
        o = zstandard.ZstdDecompressor().decompressobj(); out = []; rest = d[i:]; ok = True
        while rest:
            try: out.append(o.decompress(rest))
            except zstandard.ZstdError: ok = bool(out); break
            if not o.eof: break
            rest = o.unused_data; o = zstandard.ZstdDecompressor().decompressobj()
        if ok: break
        i = d.find(MAGIC, i + 1)
    parts = b"".join(out).decode("utf8", "replace").split("\n\n[Event ")
    for p in parts[1:-1]: yield "[Event " + p      # first and last may be cut
def read(path):
    rows = []; seen = analysed = 0
    for g in games(path):
        seen += 1
        if "[%eval" not in g: continue
        h = dict(HEAD.findall(g)); ev = h["Event"]
        kind = next((k for k in ("UltraBullet", "Bullet", "Blitz", "Rapid", "Classical") if k in ev), None)
        if not kind or "BOT" in (h.get("WhiteTitle"), h.get("BlackTitle")): continue
        analysed += 1
        body = g.split("\n\n", 1)[1]
        wins = [win("0.15")]; sans = []   # Lichess's value for the starting position
        for no, dots, san, note in TOKEN.findall(body):
            e = EVAL.search(note)
            if "#" in san: w = 0.0 if dots else 100.0   # its own evaluation, "#0", has no sign
            elif e: w = win(e[1])
            else: break
            wins.append(w); sans.append(san)
        side = ([0, 0, 0], [0, 0, 0])   # White and Black: moves, chances, missed
        for i in range(len(sans)):
            me = i % 2
            side[me][0] += 1
            if i < 1: continue
            earlier, before, after = (w if me == 0 else 100 - w for w in wins[i-1:i+2])
            if before - earlier >= POINTS:
                side[me][1] += 1
                side[me][2] += before - after >= POINTS
        rows += [(kind, int(h["WhiteElo"]), *side[0]), (kind, int(h["BlackElo"]), *side[1])]
    return path, seen, analysed, rows
def band(rating): return min(2400, max(600, rating // 200 * 200))
if __name__ == "__main__":
    with Pool(4) as pool: results = pool.map(read, sorted(glob.glob(sys.argv[1] + "/*.bin")), 1)
    print("games", sum(r[1] for r in results), "with evaluations", sum(r[2] for r in results))
    table = collections.defaultdict(lambda: [0, 0, 0, 0])
    for _, _, _, rows in results:
        for kind, rating, moves, chances, missed in rows:
            t = table[kind, band(rating)]
            t[0] += 1; t[1] += moves; t[2] += chances; t[3] += missed
    with open(sys.argv[2], "w", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["time_control", "rating", "players", "moves", "chances", "missed"])
        for kind in ("Bullet", "Blitz", "Rapid", "Classical"):
            for b in range(600, 2401, 200):
                name = "under 800" if b == 600 else "2400 and up" if b == 2400 else f"{b}-{b + 199}"
                out.writerow([kind, name, *table[kind, b][:4]])
