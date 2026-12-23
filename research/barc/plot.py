"""results/*.json으로 그래프를 그린다: python plot.py"""
import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

plt.rcParams.update({"font.family": ["WenQuanYi Zen Hei", "Malgun Gothic", "AppleGothic", "NanumGothic"],
                     "axes.unicode_minus": False, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.edgecolor": "#cccccc", "text.color": "#191919", "axes.labelcolor": "#666666",
                     "xtick.color": "#666666", "ytick.color": "#666666", "font.size": 10})
STYLE = {"random": ("무작위", "#9c9c9c"), "original": ("기존 방식", "#257de0"),
         "unvisited": ("중복 제외", "#f47230"), "log": ("중복 제외 + log", "#00b894")}

fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), dpi=200)
for ax, n in zip(axes, (12, 16)):
    d = json.load(open(f"results/search_{n}.json"))
    for m, (name, c) in STYLE.items():
        B = np.array([r["best"] for r in d["runs"] if r["method"] == m])
        x = np.arange(1, B.shape[1] + 1)
        ax.plot(x[24:], np.median(B, 0)[24:], color=c, lw=2, label=name)
    ax.axhline(d["optimum"], color="#191919", lw=1, ls=(0, (4, 3)))
    ax.annotate(f"전수 계산 정답 {d['optimum']:.2f}%", (25, d["optimum"]), (0, -6), textcoords="offset points", va="top", fontsize=9)
    ax.set_title(f"{n}층 (후보 {2**n:,}개)", loc="left", fontsize=11)
    ax.set_xlabel("계산한 구조 수")
    top = ax.get_ylim()[1]
    ax.set_ylim(d["optimum"] - .12 * (top - d["optimum"]), top)
    ax.grid(axis="y", color="#eeeeee")
    ax.set_axisbelow(True)
axes[0].set_ylabel("그때까지 찾은 최저 평균 반사율 (%)")
axes[1].legend(frameon=False, labelcolor="#666666")
fig.suptitle(f"탐색 방법 비교: seed {d['seeds']}개의 중앙값", x=.01, ha="left", fontsize=12)
fig.tight_layout()
fig.savefig("results/search.png")
