function R = BarcCom(material, COMSOL_path)
% ArF(193 nm) BARC 다층막의 수직 입사 반사율을 COMSOL로 계산한다.
% 기존 MatCom.m의 BaseModel_Planar를 반도체 문제로 옮긴 것.
%   material(1)이 Si에 붙은 층. 0 = SiO2, 1 = SiN, 층 두께 5 nm
%   빛은 아래쪽 photoresist에서 들어와 위쪽 Si로 간다.
% 주의: COMSOL이 없는 환경에서 작성해 아직 실행해 보지 않았다.
%       run_barc_check.m으로 TMM 값과 먼저 맞춰 볼 것.
    arguments
        material (1,:) double
        COMSOL_path (1,:) char
    end
addpath(COMSOL_path);
try
    mphstart;
end
import com.comsol.model.*
import com.comsol.model.util.*

L = length(material);
t = 5;           % nm, 층 두께
buf = 200;       % nm, resist와 Si 영역 두께. Si 침투 깊이가 약 6 nm라 투과광은 모두 흡수된다
M = L + 2;       % 도메인 수: 1 = resist, 2..L+1 = 층, L+2 = Si

model = ModelUtil.create('Barc');
model.param.set('wl', '193.4[nm]');
model.component.create('comp1', true);
geom = model.component('comp1').geom.create('geom1', 2);
model.component('comp1').mesh.create('mesh1');

% 폭 20 nm: 주기가 파장보다 충분히 작아 0차 반사만 존재한다
h = [buf, repmat(t, 1, L), buf];
y0 = [0, cumsum(h(1:end-1))];
for i = 1:M
    tag = "r" + i;
    geom.create(tag, 'Rectangle');
    geom.feature(tag).set('size', ["20[nm]", h(i)+"[nm]"]);
    geom.feature(tag).set('pos', ["0", y0(i)+"[nm]"]);
end
geom.run;

% 물질 (n, k). optics.py와 같은 값
stack = fliplr(material);            % 아래(resist 쪽)부터의 순서
addMat(model, 'resist', 1, 1.70, 0);
addMat(model, 'sio2', 1 + find(stack == 0), 1.5592, 0);
addMat(model, 'sin', 1 + find(stack == 1), 2.66, 0.24);
addMat(model, 'si', M, 0.9118, 2.6387);

% 경계 번호: 왼쪽 1,3,..,2M-1 / 아래 2 / 위 2M+1 / 오른쪽 2M+2..3M+1
ph = model.component('comp1').physics.create('ewfd', 'ElectromagneticWavesFrequencyDomain', 'geom1');
ph.create('pc1', 'PeriodicCondition', 1);
ph.feature('pc1').selection.set([1:2:2*M-1, 2*M+2:3*M+1]);
ph.feature('pc1').set('PeriodicType', 'Floquet');
ph.feature('pc1').set('Floquet_source', 'FromPeriodicPort');
ports = [2, 2*M+1];
nport = {'1.70', '0.9118'};
for i = 1:2
    p = "port" + i;
    ph.create(p, 'Port', 1);
    ph.feature(p).selection.set(ports(i));
    ph.feature(p).set('PortType', 'Periodic');
    ph.feature(p).set('Eampl', {'0'; '0'; '1'});
    ph.feature(p).set('n', {nport{i}, '0', '0', '0', nport{i}, '0', '0', '0', nport{i}});
end

model.component('comp1').mesh('mesh1').autoMeshSize(2);
model.study.create('std1');
model.study('std1').create('freq', 'Frequency');
model.study('std1').feature('freq').set('plist', 'c_const/wl');
model.study('std1').run();
R = mphglobal(model, 'ewfd.Rtotal', 'dataset', 'dset1');
ModelUtil.remove('Barc');
end

function addMat(model, tag, domains, n, k)
if isempty(domains), return; end
m = model.component('comp1').material.create(tag, 'Common');
m.selection.set(domains);
g = m.propertyGroup.create('RefractiveIndex', 'Refractive index');
n = num2str(n); k = num2str(k);
g.set('n', {n '0' '0' '0' n '0' '0' '0' n});
g.set('ki', {k '0' '0' '0' k '0' '0' '0' k});
end
