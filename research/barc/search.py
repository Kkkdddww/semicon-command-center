"""능동 학습 탐색 비교. 정답(전수 계산)을 알고 있어 탐색 성능을 정확히 잴 수 있다.

  python search.py 16 --seeds 12 --budget 300
방법
  random     무작위 (기준선)
  original   기존 thinfilm 방식: FM 예측 1위를 고르고, 이미 계산한 구조면 무작위로 대체
  unvisited  아직 계산하지 않은 구조 중에서 FM 예측 1위를 선택
  log        unvisited + FM이 FOM 대신 log(FOM)을 학습
"""
import os
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import argparse
import json
from multiprocessing import Pool
import numpy as np
import optics

METHODS = ["random", "original", "unvisited", "log"]
N_INIT = 25


def fit_fm(X, y, rng, k=8, epochs=500, lr=0.05):
    """Factorization Machine. 기존과 같은 k, epoch, lr, Adam, 80/20 분할, 검증 최저 시점 선택."""
    y = (y - y.mean()) / y.std()
    p = rng.permutation(len(y))
    v, t = p[:len(y) // 5], p[len(y) // 5:]
    Xt, yt, Xv, yv = X[t], y[t], X[v], y[v]
    n = X.shape[1]
    # 파라미터를 한 배열에 둔다: [V (n x k) | w (n x 1)], 편향은 b
    W = np.hstack([rng.normal(size=(n, k)) * 0.1, np.zeros((n, 1))])
    b, m, s, mb, sb = 0.0, np.zeros_like(W), np.zeros_like(W), 0.0, 0.0

    def predict(X, W, b):
        P = X @ W[:, :k]
        return b + X @ (W[:, k] - 0.5 * (W[:, :k] ** 2).sum(1)) + 0.5 * (P ** 2).sum(1), P
    best = (np.inf, W, b)
    for e in range(1, epochs + 1):
        pred, P = predict(Xt, W, b)
        r = 2 * (pred - yt) / len(yt)
        Xr = Xt.T @ r
        g = np.hstack([Xt.T @ (r[:, None] * P) - W[:, :k] * Xr[:, None], Xr[:, None]])
        gb = r.sum()
        m, s = .9 * m + .1 * g, .999 * s + .001 * g * g
        mb, sb = .9 * mb + .1 * gb, .999 * sb + .001 * gb * gb
        c1, c2 = 1 - .9 ** e, 1 - .999 ** e
        W = W - lr * (m / c1) / (np.sqrt(s / c2) + 1e-8)
        b = b - lr * (mb / c1) / (np.sqrt(sb / c2) + 1e-8)
        loss = ((predict(Xv, W, b)[0] - yv) ** 2).mean()
        if loss < best[0]:
            best = (loss, W, b)
    return lambda Z: predict(Z, best[1], best[2])[0]


def run(job):
    method, seed, budget = job
    rng = np.random.default_rng(seed)
    N = len(Y)
    seen = np.zeros(N, bool)
    order = list(rng.choice(N, N_INIT, replace=False))   # 같은 seed면 초기 데이터도 같다
    seen[order] = True
    n_random = 0
    for _ in range(budget - N_INIT):
        pick = None
        if method != "random":
            y = np.log(Y[order]) if method == "log" else Y[order]
            pred = fit_fm(X[order], y, rng)(X)
            if method != "original":
                pred[seen] = np.inf
            pick = int(pred.argmin())
        if pick is None or seen[pick]:
            pick = int(rng.choice(np.flatnonzero(~seen)))
            n_random += 1
        seen[pick] = True
        order.append(pick)
    best = np.minimum.accumulate(Y[order])
    hit = np.flatnonzero(best <= Y.min() + 1e-12)
    return dict(method=method, seed=seed, best=best.tolist(), n_random=n_random,
                found_at=int(hit[0]) + 1 if len(hit) else None,
                rank=int((Y < best[-1]).sum()) + 1)


def init(n):
    global X, Y
    X = optics.all_structures(n).astype(np.float32)
    Y = optics.fom(X)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("n", type=int)
    a.add_argument("--seeds", type=int, default=12)
    a.add_argument("--budget", type=int, default=300)
    a = a.parse_args()
    init(a.n)
    with Pool(os.cpu_count(), init, (a.n,)) as pool:
        res = pool.map(run, [(m, s, a.budget) for s in range(a.seeds) for m in METHODS], chunksize=1)
    i = int(Y.argmin())
    out = dict(n=a.n, budget=a.budget, seeds=a.seeds, optimum=float(Y[i]), bits=X[i].astype(int).tolist(),
               stack=optics.describe(X[i]), runs=res)
    os.makedirs("results", exist_ok=True)
    json.dump(out, open(f"results/search_{a.n}.json", "w"))
    print(f"{a.n}층, 후보 {len(Y):,}개, 예산 {a.budget}회, 정답 {Y[i]:.3f}%")
    for m in METHODS:
        r = [x for x in res if x["method"] == m]
        f = [x["found_at"] for x in r if x["found_at"]]
        print(f"  {m:10s} 정답 발견 {len(f)}/{len(r)}  최종 FOM 중앙값 {np.median([x['best'][-1] for x in r]):.3f}%"
              f"  순위 중앙값 {np.median([x['rank'] for x in r]):.0f}  무작위 대체 {np.mean([x['n_random'] for x in r]):.0f}회"
              f"  발견 시점 {sorted(f)}")
