"""Train the computer player by letting it play against itself.

    pip install numpy scikit-learn
    python training/train.py --size 5      (or --size 10)

Writes training/model<size>.json and prints how it does against the player in the app now.
No joblib is needed: the app reads the tree from JSON.
"""
import argparse, json, random
from pathlib import Path
import numpy as np
from sklearn.tree import DecisionTreeRegressor

SRC = Path(__file__).parent.parent / "mobile/src"
APP_MODELS = {5: SRC / "model5.json", 10: SRC / "model10.json"}
BOXES, TOUCH = [], []

def set_size(n):
    h = n * (n - 1)
    BOXES[:] = [[r*(n-1)+c, (r+1)*(n-1)+c, h+r*n+c, h+r*n+c+1] for r in range(n-1) for c in range(n-1)]
    TOUCH[:] = [[k for k, b in enumerate(BOXES) if i in b] for i in range(2*h)]

def predict(model, row):
    node = 0
    while model["left"][node] != -1:
        go_left = row[model["feature"][node]] <= model["threshold"][node]
        node = model["left" if go_left else "right"][node]
    return model["value"][node]

def features(board, count, line, mine, theirs):
    """The same numbers that computer.js builds."""
    after = board.copy()
    after[line] = 1
    sides, gained = [0]*5, 0
    for n in range(len(BOXES)):
        total = count[n] + (n in TOUCH[line])
        sides[total] += 1
        gained += count[n] == 3 and total == 4
    return after + sides[:4] + [mine + gained, theirs]

def play_game(players):
    """players = two (model, random_rate) pairs; no model means rules plus chance."""
    board, count, score, turn, samples = [0]*len(TOUCH), [0]*len(BOXES), [0, 0], 0, []
    while 0 in board:
        model, rate = players[turn]
        free = [i for i, drawn in enumerate(board) if not drawn]
        finishing = [i for i in free if any(count[n] == 3 for n in TOUCH[i])]
        safe = [i for i in free if all(count[n] != 2 for n in TOUCH[i])]
        choices = finishing or safe or free
        if not finishing and random.random() < rate:
            line = random.choice(free)
        elif model is None:
            line = random.choice(choices)
        else:
            line = max(choices, key=lambda i: predict(model, features(board, count, i, score[turn], score[1-turn])))
        samples.append((np.array(features(board, count, line, score[turn], score[1-turn]), dtype=np.int8), turn))
        board[line] = 1
        gained = 0
        for n in TOUCH[line]:
            count[n] += 1
            gained += count[n] == 4
        score[turn] += gained
        if not gained:
            turn = 1 - turn
    return score, samples

def export(tree):
    t = tree.tree_
    return {"left": t.children_left.tolist(), "right": t.children_right.tolist(),
            "feature": t.feature.tolist(), "threshold": t.threshold.tolist(),
            "value": [round(v, 3) for v in t.value[:, 0, 0].tolist()]}

def train(player, games, depth):
    X, y = [], []
    for _ in range(games):
        score, samples = play_game([(player, 0.2), (player, 0.2)])
        for row, turn in samples:
            X.append(row)
            y.append(score[turn] - score[1-turn])  # how did the mover end up?
    tree = DecisionTreeRegressor(max_depth=depth, min_samples_leaf=50, random_state=0)
    return export(tree.fit(np.stack(X), y))

def compare(new, old, games):
    wins = draws = 0
    for g in range(games):
        seat = g % 2  # take turns going first
        players = [(old, 0.1), (old, 0.1)]
        players[seat] = (new, 0.1)
        score, _ = play_game(players)
        wins += score[seat] > score[1-seat]
        draws += score[seat] == score[1-seat]
    print(f"New vs current: {wins} wins, {draws} draws, {games-wins-draws} losses")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--size", type=int, choices=[5, 10], default=10)
    p.add_argument("--games", type=int, help="default: 20000 for size 5, 5000 for size 10")
    p.add_argument("--depth", type=int, default=10)
    p.add_argument("--test-games", type=int, default=400)
    a = p.parse_args()
    random.seed(0)
    set_size(a.size)
    path = APP_MODELS[a.size]
    old = json.loads(path.read_text()) if path.exists() else None
    new = train(old, a.games or (20000 if a.size == 5 else 5000), a.depth)
    out = Path(__file__).parent / f"model{a.size}.json"
    out.write_text(json.dumps(new))
    compare(new, old, a.test_games)
    print(f"Saved {out}. If it wins clearly, copy it to {path}")
