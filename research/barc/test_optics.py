"""독립 구현(tmm 패키지)과 비교하고 에너지 보존을 확인한다: python test_optics.py"""
import numpy as np
import tmm
import optics as o

rng = np.random.default_rng(0)
worst = 0
for _ in range(100):
    b = rng.integers(0, 2, 12)
    s = rng.uniform(0, o.NA)
    p = rng.uniform(.95, 1.05)
    n = [o.N_RESIST] + [o.N_SIN.conjugate() if x else o.N_SIO2 for x in b[::-1]] + [o.N_SI.conjugate()]
    d = [np.inf] + [o.LAYER_T * p] * 12 + [np.inf]
    ref = tmm.coh_tmm("s", n, d, np.arcsin(s / o.N_RESIST.real), o.WL)["R"]
    worst = max(worst, abs(ref - o.reflectance(b, sin_air=[s], process=[p])[0, 0]))
assert worst < 1e-10, worst
R = o.reflectance(o.all_structures(12))
assert (R >= 0).all() and (R <= 1).all()
print(f"tmm 패키지와 최대 차이 {worst:.1e}, 4,096개 구조 모두 0 <= R <= 1")
