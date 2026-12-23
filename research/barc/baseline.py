"""비교 기준: 두께를 1 nm 단위로 자유롭게 고른 단순한 2층, 3층 막 (총 두께 80 nm 이하)."""
import itertools
import json
import os
import numpy as np
import optics as o


def fom_thick(mats, T, process=o.PROCESS):
    """mats: Si 쪽부터 0/1, T: (구조 수, 층 수) 두께 nm. 평균 반사율(%)과 최악 조건 반사율(%)"""
    beta, scale = (a.ravel() for a in np.meshgrid(o.SIN_AIR, process, indexing="ij"))
    q = lambda n: (lambda v: np.where(v.imag > 0, -v, v))(np.sqrt(n ** 2 - beta ** 2 + 0j))
    E, H = np.ones((len(T), beta.size), complex), np.broadcast_to(q(o.N_SI), (len(T), beta.size))
    for j, m in enumerate(mats):
        qm = q(o.N_SIN if m else o.N_SIO2)
        ph = 2 * np.pi / o.WL * qm * scale * T[:, j:j + 1]
        E, H = np.cos(ph) * E + 1j * np.sin(ph) / qm * H, 1j * np.sin(ph) * qm * E + np.cos(ph) * H
    q0 = q(o.N_RESIST)
    R = 100 * np.abs((q0 * E - H) / (q0 * E + H)) ** 2
    return R.mean(1), R.max(1)


if __name__ == "__main__":
    # 0/1 층 계산과 같은 값이 나오는지 확인
    assert abs(fom_thick([1, 0], np.array([[50., 10.]]))[0][0] - o.fom([1] * 10 + [0] * 2)[0]) < 1e-9
    out = {"bare_si": float(o.fom(np.zeros((1, 0)))[0])}
    for k in (1, 2, 3):
        T = np.array([t for t in itertools.product(range(1, 81), repeat=k) if sum(t) <= 80], float)
        best = None
        for first in (0, 1):
            mats = [(first + j) % 2 for j in range(k)]
            f, w = fom_thick(mats, T)
            i = int(f.argmin())
            if best is None or f[i] < best["fom"]:
                best = dict(fom=float(f[i]), worst=float(w[i]),
                            stack=" / ".join(f"{'SiN' if m else 'SiO2'} {t:g}" for m, t in zip(mats, T[i])))
        out[f"film{k}"] = best
    X = o.all_structures(16)
    y = o.fom(X)
    i = int(y.argmin())
    out["grid16"] = dict(fom=float(y[i]), worst=float(100 * o.reflectance(X[i]).max()), stack=o.describe(X[i]))
    # 대표값으로 둔 SiN 상수가 달라지면 결과가 얼마나 흔들리는가
    base = o.N_SIN
    out["sin_sensitivity"] = {}
    for dn, dk in [(-.1, 0), (.1, 0), (0, -.08), (0, .08)]:
        o.N_SIN = base + dn - 1j * dk
        z = o.fom(X)
        out["sin_sensitivity"][f"n{dn:+g} k{dk:+g}"] = dict(same_stack=float(z[i]), new_best=float(z.min()),
                                                              new_stack=o.describe(X[z.argmin()]))
    o.N_SIN = base
    os.makedirs("results", exist_ok=True)
    json.dump(out, open("results/baseline.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))
