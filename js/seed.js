import { uid } from './util.js';

const chapters = (titles) => titles.map((title) => ({ id: uid(), title, level: 0, reads: 0, note: '' }));

// 처음 실행할 때만 쓰이는 기본 데이터입니다. 이후 데이터는 브라우저(localStorage)에만 저장됩니다.
export function seed() {
  return {
    version: 1,
    profile: {
      name: '강동우',
      headline: '물리로 이해하고,\n데이터로 증명해요.',
      school: '경희대학교',
      major: '응용물리학과',
      double: '전자공학 (복수전공)',
      targets: ['삼성전자 DS', 'SK하이닉스'],
      goal: '공정기술 · 양산기술',
    },
    applications: [],
    experiences: [],
    projects: [],
    subjects: [
      {
        id: uid(), name: '물리전자공학 1 · PN',
        chapters: chapters([
          'Electronic properties of Si', 'Energy band', 'Doping', 'Drift current', 'Diffusion current',
          'Recombination and generation', 'Minority carrier diffusion eq.', 'PN junction', 'Biased PN junction',
          'Ideal diode analysis', 'Reverse bias diode', '실제 diode current', 'Narrow base', 'PN capacitance', 'Metal-semi contact',
        ]),
      },
      {
        id: uid(), name: '물리전자공학 2 · MOSFET',
        chapters: chapters([
          'MOS capacitor', 'MOS mode: 축적', 'MOS mode: 공핍', 'MOS mode: 문턱', 'MOS mode: 반전', 'MOS C-V 특성',
          'MOS 비이상 효과', 'MOSFET 기초', 'MOSFET I-V', 'MOSFET 누설 전류', 'SCE: CLM', 'SCE: 포화 속도',
          'SCE: Vt roll-off', 'SCE: DIBL', 'SCE: Hot carrier',
        ]),
      },
      {
        id: uid(), name: '반도체 8대 공정',
        chapters: chapters(['웨이퍼 제조', '산화', '포토', '식각', '증착 · 이온주입', '금속 배선', 'EDS', '패키징']),
      },
      {
        id: uid(), name: '고체물리',
        chapters: chapters(['결정 구조', '역격자', '포논', '자유전자 모델', '에너지 밴드', '반도체 결정']),
      },
    ],
    sessions: [],
    answers: {},
    customQuestions: [],
    reading: {},
    files: [],
    resume: null,
    blog: { own: [], meta: {} },
    imported: [],
    todos: [
      { id: uid(), text: '설정에서 목표 직무 확인하기', done: false },
      { id: uid(), text: '첫 프로젝트 기록하기', done: false },
      { id: uid(), text: '물리전자 1 챕터 이해도 체크하기', done: false },
    ],
  };
}
