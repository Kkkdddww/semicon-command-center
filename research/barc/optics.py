"""ArF(193 nm) lithography용 BARC/hardmask 다층막의 반사율 계산 (TMM).

구조: photoresist(입사 매질) / 층 n ... 층 1 / Si wafer
비트: 0 = SiO2, 1 = SiN. 비트 1번(배열 index 0)이 Si에 붙은 층이다.
기존 thinfilm 프로젝트의 0/1 층 표현을 그대로 쓰고 물질, 파장, FOM만 바꿨다.
"""
import numpy as np

WL = 193.4                    # nm, ArF excimer
NA = 1.35                     # immersion scanner
N_SI = 0.9118 - 2.6387j       # Franta 25C (refractiveindex.info)
N_SIO2 = 1.5592 + 0j          # Franta thin film (refractiveindex.info)
N_SIN = 2.66 - 0.24j          # 대표값. 증착 조건마다 다르므로 ellipsometry 실측값으로 교체할 것
N_RESIST = 1.70 + 0j          # 대표값. 흡수는 무시
LAYER_T = 5.0                 # nm

# FOM을 평균 낼 조건: resist 안의 입사각 5개 x 두께 오차 3개
SIN_AIR = np.linspace(0, NA, 5)
PROCESS = np.array([0.95, 1.0, 1.05])


def reflectance(bits, layer_t=LAYER_T, sin_air=SIN_AIR, process=PROCESS):
    """(구조 수, 조건 수) 배열로 s-편광 반사율을 돌려준다."""
    bits = np.atleast_2d(bits).astype(np.int8)
    beta, scale = (a.ravel() for a in np.meshgrid(sin_air, process, indexing="ij"))
    # 표면에 나란한 파수 beta는 모든 층에서 같다. 흡수층은 Im(q) < 0 인 근을 쓴다.
    def q(n):
        v = np.sqrt(n ** 2 - beta ** 2 + 0j)
        return np.where(v.imag > 0, -v, v)
    q_mat = np.stack([q(N_SIO2), q(N_SIN)])
    ph = 2 * np.pi / WL * q_mat * layer_t * scale
    cos, isin = np.cos(ph), 1j * np.sin(ph)
    # Si에서 위로 올라가며 (E, H)를 전달한다
    E = np.ones((len(bits), beta.size), complex)
    H = np.broadcast_to(q(N_SI), E.shape).copy()
    for j in range(bits.shape[1]):
        b = bits[:, j]
        E, H = cos[b] * E + isin[b] / q_mat[b] * H, isin[b] * q_mat[b] * E + cos[b] * H
    q0 = q(N_RESIST)
    return np.abs((q0 * E - H) / (q0 * E + H)) ** 2


def fom(bits, layer_t=LAYER_T, chunk=1 << 15):
    """각도와 두께 오차에 걸친 평균 반사율(%). 낮을수록 좋다."""
    bits = np.atleast_2d(bits)
    return np.concatenate([100 * reflectance(bits[i:i + chunk], layer_t).mean(1)
                           for i in range(0, len(bits), chunk)])


def all_structures(n):
    return ((np.arange(1 << n)[:, None] >> np.arange(n)) & 1).astype(np.int8)


def describe(bits, layer_t=LAYER_T):
    """Si 쪽부터 같은 물질끼리 묶는다. 예: 'SiN 20 / SiO2 10'"""
    out = []
    for b in bits:
        name = "SiN" if b else "SiO2"
        if out and out[-1][0] == name:
            out[-1][1] += layer_t
        else:
            out.append([name, layer_t])
    return " / ".join(f"{m} {t:g}" for m, t in out)
