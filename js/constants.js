export const STAGES = ['관심', '서류 준비', '서류 제출', '인적성', '면접', '합격', '종료'];
export const ACTIVE_STAGES = ['서류 준비', '서류 제출', '인적성', '면접'];
export const COMPANIES = ['삼성전자', 'SK하이닉스', '기타'];

export const COMPETENCIES = ['문제해결', '데이터분석', '팀워크', '소통', '창의성', '리더십', '도전', '책임감'];
export const PRIORITIES = [['1', '1순위 · 필살기'], ['2', '2순위'], ['3', '3순위'], ['4', '4순위'], ['5', '5순위']];

export const PROJECT_TYPES = ['전공 수업', '연구실', '개인 프로젝트', '공모전', '인턴', '동아리·학회'];
export const PROJECT_STATUS = ['예정', '진행', '완료'];

export const LEVELS = [
  { label: '미학습', cls: 'l0' },
  { label: '애매', cls: 'l1' },
  { label: '이해', cls: 'l2' },
];

export function companyLogo(company) {
  if (company === '삼성전자') return { cls: 'samsung', txt: 'SS' };
  if (company === 'SK하이닉스') return { cls: 'sk', txt: 'SK' };
  return { cls: 'etc', txt: (company || '기타').slice(0, 2) };
}

export function stageTone(stage) {
  if (stage === '합격') return 'green';
  if (stage === '종료') return '';
  if (stage === '면접') return 'purple';
  if (stage === '관심') return '';
  return 'blue';
}

export function statusTone(status) {
  return status === '완료' ? 'green' : status === '진행' ? 'blue' : '';
}
