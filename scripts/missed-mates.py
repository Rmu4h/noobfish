"""
Counts how often players on Lichess miss a mate in one. Writes the two files that /learn/missed-mate-in-one shows:
public/data/missed-mates-2026-12.csv (by rating) and public/data/missed-mates-details-2026-12.csv (by piece and by clock).

Input: the same slices, and the same blitz and rapid games with a computer analysis, as scripts/missed-chances.py.
Run: pip install zstandard chess; python3 scripts/missed-mates.py slices public/data

The engine's scores are not used: every legal move is tried on the board.
"""
import sys, glob, csv, collections, importlib.util, os, chess
from multiprocessing import Pool
spec = importlib.util.spec_from_file_location("chances", os.path.join(os.path.dirname(os.path.abspath(__file__)), "missed-chances.py"))
chances = importlib.util.module_from_spec(spec); spec.loader.exec_module(chances)
PIECES = {chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop", chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king"}
CLOCK = ((10, "under 10 seconds"), (30, "10 to 29 seconds"), (60, "30 to 59 seconds"), (180, "1 to 3 minutes"), (1e9, "3 minutes and up"))
def seconds(note):
    if "%clk " not in note: return None
    h, m, s = note.split("%clk ")[1].split("]")[0].split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)
def read(path):
    total = 0; players = []; moves = []
    for g in chances.games(path):
        if "[%eval" not in g: continue
        h = dict(chances.HEAD.findall(g))
        kind = next((k for k in ("UltraBullet", "Bullet", "Blitz", "Rapid", "Classical") if k in h["Event"]), None)
        if kind not in ("Blitz", "Rapid") or "BOT" in (h.get("WhiteTitle"), h.get("BlackTitle")): continue
        total += 1
        board = chess.Board(); found = ([], []); left = [None, None]
        for no, dots, san, note in chances.TOKEN.findall(g.split("\n\n", 1)[1]):
            san = san.rstrip("?!"); me = 0 if board.turn else 1; mates = set()
            for m in board.legal_moves:
                if board.gives_check(m):
                    board.push(m)
                    if board.is_checkmate(): mates.add(m)
                    board.pop()
            if mates:
                missed = "#" not in san
                found[me].append(missed)
                with_ = {board.piece_type_at(m.from_square) for m in mates}
                moves.append((PIECES[with_.pop()] if len(with_) == 1 else "more than one piece", left[me], missed))
            left[me] = seconds(note)
            board.push_san(san)
        score = {"1-0": 1, "0-1": 0, "1/2-1/2": .5}[h["Result"]]
        for me, elo in ((0, h["WhiteElo"]), (1, h["BlackElo"])):
            if found[me]: players.append((kind, chances.band(int(elo)), len(found[me]), sum(found[me]), score if me == 0 else 1 - score))
    return total, players, moves
if __name__ == "__main__":
    with Pool(4) as pool: results = pool.map(read, sorted(glob.glob(sys.argv[1] + "/*.bin")), 1)
    print("games", sum(r[0] for r in results))
    table = collections.defaultdict(collections.Counter); details = collections.defaultdict(lambda: [0, 0])
    for _, players, moves in results:
        for kind, band, mates, missed, score in players:
            t = table[kind, band]; t["players"] += 1; t["mates"] += mates; t["missed"] += missed
            if missed: t["players_missed"] += 1; t[{1: "won", .5: "drew", 0: "lost"}[score]] += 1
        for piece, left, missed in moves:
            for key in (("piece", piece), ("clock", "unknown" if left is None else next(n for limit, n in CLOCK if left < limit))):
                details[key][0] += 1; details[key][1] += missed
    names = ("players", "mates", "missed", "players_missed", "won", "drew", "lost")
    with open(sys.argv[2] + "/missed-mates-2026-12.csv", "w", newline="") as f:
        out = csv.writer(f, lineterminator="\n"); out.writerow(["time_control", "rating", *names])
        for kind in ("Blitz", "Rapid"):
            for b in range(600, 2401, 200):
                out.writerow([kind, "under 800" if b == 600 else "2400 and up" if b == 2400 else f"{b}-{b + 199}", *(table[kind, b][n] for n in names)])
    with open(sys.argv[2] + "/missed-mates-details-2026-12.csv", "w", newline="") as f:
        out = csv.writer(f, lineterminator="\n"); out.writerow(["group", "name", "mates", "missed"])
        for key, v in sorted(details.items()): out.writerow([*key, *v])
