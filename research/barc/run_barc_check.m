% COMSOL 결과가 Python TMM과 맞는지 먼저 확인한다 (수직 입사, 두께 오차 없음).
% 세 구조 모두 차이가 0.1 %p 이내면 BarcCom을 실제 계산에 써도 된다.
clear
COMSOL_path = "/Applications/COMSOL61/Multiphysics/mli";   % 자기 PC 경로로 수정

cases = {'0000000000000000', '1111111111111111', '1110000111110101'};
tmm = [59.1238, 1.5273, 0.4025];                               % optics.py로 계산한 값(%)
for i = 1:3
    R = 100 * BarcCom(cases{i} - '0', COMSOL_path);
    fprintf('%s  COMSOL %.4f%%  TMM %.4f%%  차이 %.4f\n', cases{i}, R, tmm(i), abs(R - tmm(i)));
end
