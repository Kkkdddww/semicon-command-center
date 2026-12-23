// 내 PC(localhost)에서는 편집할 수 있고, 배포된 사이트는 public/의 내용을 읽기만 합니다.
// 내 PC에서 주소 뒤에 ?public=1을 붙이면 방문자가 보는 화면을 미리 볼 수 있습니다.
export const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const VISITOR = !LOCAL || new URLSearchParams(location.search).has('public');
