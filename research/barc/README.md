# BARC: 능동 학습으로 설계하는 ArF 반사 방지막

기존 「AI로 찾은 다층 박막 구조」(Ag/TiO2, 450 nm 광산란)의 방법을 반도체 공정 문제로 옮긴 확장판입니다.

## 문제

ArF(193 nm) immersion lithography에서는 Si에서 반사된 빛이 photoresist 안에 standing wave를 만들어 선폭(CD)을 흔듭니다. resist 아래에 까는 반사 방지막(BARC/hardmask)의 층 배열을 골라 반사율을 낮춥니다.

| | 기존 | 확장 |
|---|---|---|
| 물질 (0/1) | Ag / TiO2 | SiO2 / SiN |
| 파장 | 450 nm | 193.4 nm |
| FOM | 투과 + 흡수 비율 + 후방 산란 비율 | 평균 반사율 (입사각 5개 x 두께 오차 -5, 0, +5%) |
| 계산 | COMSOL | TMM으로 전수 계산, COMSOL은 검증용 |
| 정답 확인 | 없음 | 4,096개와 65,536개 전수 계산 |

빛은 s-편광, NA 1.35까지, 층 하나는 5 nm입니다.

## 결과

| 구조 (Si 쪽부터, nm) | 평균 반사율 | 최악 조건 |
|---|---|---|
| 막 없음 | 61.0% | |
| SiN 50 (단일막 최적) | 3.87% | 17.2% |
| SiN 54 / SiO2 19 / SiN 5 (3층 최적, 1 nm 단위) | 1.41% | 3.4% |
| SiN 15 / SiO2 20 / SiN 25 / SiO2 5 / SiN 5 / SiO2 5 / SiN 5 (16비트 최적) | **0.68%** | 2.3% |

총 두께는 모두 80 nm 이하입니다. 16비트 최적 구조는 증착을 7번 해야 하므로, 3번으로 끝나는 3층 막보다 공정이 복잡합니다.

![탐색 방법 비교](results/search.png)

정답을 찾은 횟수 (seed 12개, 초기 데이터 25개 포함):

| 방법 | 12층, 250회 | 16층, 300회 |
|---|---|---|
| 무작위 | 0/12 | 1/12 |
| 기존 방식 (중복이면 무작위) | 7/12 | 6/12 |
| 중복 제외 | 10/12 | 10/12 |
| 중복 제외 + log(FOM) | 10/12 | 9/12 |

- 기존 방식은 16층에서 275번 중 평균 128번을 무작위 탐색에 썼습니다. 이미 계산한 구조를 후보에서 빼면 이 낭비가 없어집니다.
- log 변환은 뚜렷한 이득이 없었습니다.
- seed가 12개뿐이라 기존 방식과 중복 제외의 차이는 경향으로만 봐야 합니다.

## 한계

- SiN(2.66, 0.24)과 resist(1.70) 상수는 대표값입니다. SiN의 k가 0.16이면 같은 구조의 반사율이 2.03%로 오릅니다. 실제 막의 ellipsometry 값으로 바꿔야 합니다.
- Si와 SiO2는 refractiveindex.info의 Franta 데이터입니다.
- resist 흡수, p-편광, 표면 거칠기, 패턴 구조는 넣지 않았습니다.
- `BarcCom.m`은 COMSOL에서 아직 실행해 보지 않았습니다.

## 실행

```bash
pip install numpy matplotlib tmm
python test_optics.py                          # 물리 계산 검증
python baseline.py                             # 단순한 막과 비교, SiN 상수 민감도
python search.py 12 --seeds 12 --budget 250    # 4코어에서 각각 몇 분
python search.py 16 --seeds 12 --budget 300
python plot.py
```

COMSOL 확인: `run_barc_check.m`에서 경로를 고치고 실행합니다.

## 다음 단계

1. COMSOL에서 `run_barc_check.m`을 돌려 TMM과 맞는지 확인
2. 평면 막 대신 fin이나 line/space 패턴이 있는 구조로 확장. TMM으로 풀 수 없어 COMSOL과 능동 학습이 꼭 필요해지는 문제
