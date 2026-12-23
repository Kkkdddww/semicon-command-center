# DIBL이란? 면접에서 30초 만에 설명하는 법

> 한 줄 답: DIBL은 short channel MOSFET에서 **drain 전압이 source 쪽 장벽을 낮춰**, threshold voltage가 떨어지고 누설 전류가 늘어나는 현상입니다.

"DIBL을 설명해 보세요"는 소자 면접의 단골 주제입니다. 이름을 풀어 말하는 데서 그치지 않으려면 band diagram 한 장을 머릿속에 그릴 수 있어야 합니다. 이 글에서는 그림으로 이해하고, 숫자로 확인하고, 면접 답변까지 만들어 봅니다.

## 1. 전자가 넘어야 하는 언덕

NMOS에서 전자는 source에서 drain으로 갑니다. 그런데 꺼진 상태에서는 그 사이의 p형 body가 언덕처럼 막고 있습니다. 이 언덕이 이름 속의 **barrier**입니다.

원래 이 언덕의 높이는 gate가 정합니다. Gate 전압을 올리면 언덕이 낮아지고, 충분히 낮아지면 전류가 흐릅니다.

## 2. Channel이 짧아지면 drain이 끼어든다

![Long channel과 short channel의 conduction band. 보라색은 V_DS = 0.05 V, 초록색은 1 V](band-diagram.png)

세로축은 전자의 에너지이고, 왼쪽이 source, 오른쪽이 drain입니다. **가운데 언덕 꼭대기**만 비교해 보세요.

- **(a) Long channel (400 nm):** drain 전압을 1 V로 올려도 꼭대기 높이가 그대로입니다.
- **(b) Short channel (80 nm):** drain의 전기장이 가운데까지 닿아 꼭대기가 약 105 meV 낮아집니다.

Gate는 가만히 있는데 drain이 언덕을 깎은 것입니다. 이것이 Drain-Induced Barrier Lowering입니다.

## 3. 105 meV가 왜 문제일까

꺼진 상태의 전류는 열에너지로 언덕을 넘는 전자가 만듭니다. 그 수는 장벽 높이에 지수적으로 달라집니다.

$$I_D \propto e^{-\Phi_B/kT}$$

실온에서는 장벽이 약 60 meV 낮아질 때마다 전류가 10배로 늘어납니다. 105 meV면 이렇게 됩니다.

$$10^{105/60} \approx 56 \text{ 배}$$

장벽은 조금 낮아졌는데 누설 전류는 수십 배가 됩니다. 대기 전력이 중요한 칩에서 DIBL을 꼭 관리하는 이유입니다.

## 4. 실제로는 이렇게 잰다

![DIBL이 있는 소자의 transfer curve와 gate length에 따른 DIBL](transfer-curve.png)

왼쪽 그림처럼 drain 전압만 바꿔 I–V 곡선을 두 번 잽니다. 곡선이 왼쪽으로 밀린 만큼이 threshold voltage의 변화입니다.

$$\text{DIBL} = \frac{V_{T,lin} - V_{T,sat}}{V_{DD} - 0.05\ \text{V}} \quad [\text{mV/V}]$$

$V_{T,lin}$은 낮은 drain 전압(보통 0.05 V)에서, $V_{T,sat}$은 동작 전압에서 잰 값입니다.

**연습:** $V_{T,lin}$ = 0.40 V, $V_{T,sat}$ = 0.305 V, $V_{DD}$ = 1 V라면?

$$\frac{400 - 305}{1 - 0.05} = 100\ \text{mV/V}$$

작을수록 gate가 channel을 잘 잡고 있다는 뜻입니다.

왼쪽 그림에서 off 전류는 56배가 아니라 16배 늘었습니다. 3절은 장벽 높이가 바뀐 만큼을 바로 계산한 값이고, 여기서는 gate 전압 축에서 밀린 정도로 계산하기 때문입니다. 이 소자는 전류를 10배 바꾸는 데 gate 전압이 83 mV 필요해서(subthreshold swing), 약 100 mV 밀리면 10^(100/83) ≈ 16배가 됩니다.

## 5. 어떻게 줄일까

핵심은 하나입니다. **Drain의 전기장이 source 쪽까지 닿지 못하게 막고, gate의 힘을 키우는 것.**

| 방법 | 원리 | 대가 |
|---|---|---|
| Halo 도핑 | 접합 근처의 도핑을 높여 depletion 영역이 퍼지는 것을 막음 | mobility 감소, 접합 누설 증가 |
| 얕은 source/drain | channel 옆을 파고드는 접합 면적 감소 | 저항 증가 |
| 얇은 gate oxide (EOT) | gate가 channel을 더 강하게 제어 | gate 누설 증가. 그래서 high-k 사용 |
| FinFET, GAA | gate가 channel을 여러 면에서 감쌈 | 공정이 복잡함 |

FinFET과 GAA가 나온 큰 이유 중 하나가 바로 이것입니다.

## 6. 면접에서는 이렇게

> DIBL은 channel이 짧아지면서 drain의 전기장이 source 쪽 장벽까지 낮추는 현상입니다. 그 결과 threshold voltage가 낮아지고 off 전류가 지수적으로 늘어납니다. Drain 전압을 바꿔 잰 threshold voltage의 차이로 측정하고 단위는 mV/V입니다. Halo 도핑이나 얇은 EOT로 줄이고, 근본적으로는 FinFET이나 GAA처럼 gate가 channel을 감싸는 구조로 개선합니다.

**이어서 나올 만한 질문**

- **V_T roll-off와 무엇이 다른가요?** Roll-off는 channel **길이**가 줄어 threshold voltage가 낮아지는 것이고, DIBL은 **drain 전압**이 올라 낮아지는 것입니다. 둘 다 gate의 지배력이 약해져 생깁니다.
- **심해지면 어떻게 되나요?** Source와 drain의 depletion 영역이 맞닿아 gate로 끌 수 없는 전류가 흐릅니다. 이것을 punch-through라고 합니다.

## 정리

1. DIBL은 drain이 source 쪽 장벽을 낮추는 short channel effect입니다.
2. 장벽이 60 meV 낮아질 때마다 누설 전류는 약 10배 늘어납니다.
3. 해결 방향은 언제나 "gate가 channel을 더 꽉 잡게 하는 것"입니다.

---

*그림의 값은 특정 조건(channel 도핑 5×10¹⁷ cm⁻³, oxide 두께 3 nm)을 가정한 계산 결과이며, 실제 소자의 값은 구조와 공정에 따라 다릅니다.*
