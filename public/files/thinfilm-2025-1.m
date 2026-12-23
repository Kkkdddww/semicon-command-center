function [FOM,T,Qsca_t,Qsca_b,Qabs] = MatCom(material,config,COMSOL_path,Model_path)
    arguments
        material (1,:) double
        config (1,1) struct
        COMSOL_path (1,:) char
        Model_path (1,:) char
    end

addpath(COMSOL_path);

%% Comsol Start
% [~,cmdout] = system('lsof -i :2036');
% if cmdout == ""
%     parfeval(@() system('pwsh -Command "comsol server"'), 0);
%     pause('on'); pause(2);
% end
try
    mphstart;
end

import com.comsol.model.*;
import com.comsol.model.util.*;

layer_num = length(material);
wl = config.wl;
env_x = config.env_x;
env_y = config.env_y;
pol = config.pol;
layer_t = config.layer_t;
ptle_size = config.ptle_size;

%% Planar
model = BaseModel_Planar(config,Model_path);

Px = pol(1)/sum(pol.^2);
Pz = pol(2)/sum(pol.^2);
model.param().set('env_y',env_y+"[nm]");
model.param().set('wl',wl+"[nm]");
model.param().set('Px',Px);
model.param().set('Pz',Pz);

Mlayer = [];
Dlayer = [];
for i = length(material):-1:1
    d = layer_t*i+env_y/2;
    rtag = "r"+(i+2);

    model.component('comp1').geom('geom1').feature.create(rtag, 'Rectangle');
    model.component('comp1').geom('geom1').feature(rtag).set('size', ["env_x",d+"[nm]"]);
    model.component('comp1').geom('geom1').run();
end
for i = length(material):-1:1
    if material(i) == 0
        Mlayer = [Mlayer, 1+i];
    else
        Dlayer = [Dlayer, 1+i];
    end
end
model.component('comp1').material('mat3').selection().set(Mlayer);
model.component('comp1').material('mat4').selection().set(Dlayer);

model.component('comp1').mesh().run();
model.study('std1').run();

T = mphglobal(model,'ewfd.Ttotal','dataset','dset1');
%R = mphglobal(model,'ewfd2.Rtotal','dataset','dset1');
mphsave(model,"~/Library/Mobile Documents/com~apple~CloudDocs/Research/HyperbolicAI/out_planar_Model2.mph");

%% Hemicylinder
model = BaseModel_Hemicylinder(config,Model_path);

Px = pol(1)/sum(pol.^2);
Pz = pol(2)/sum(pol.^2);
model.param().set('env_x',env_x+"[nm]");
model.param().set('env_y',env_y+"[nm]");
model.param().set('wl',wl+"[nm]");
model.param().set('Px',Px);
model.param().set('Pz',Pz);

Mlayer = [];
Dlayer = [];
for i = length(material):-1:1
    r = i*layer_t+ptle_size/2;
    ctag = "c"+(i+1);

    model.component('comp1').geom('geom1').feature.create(ctag, 'Circle');
    model.component('comp1').geom('geom1').feature(ctag).set('r', r+"[nm]");
    model.component("comp1").geom("geom1").feature(ctag).set("angle", 180);
    model.component("comp1").geom("geom1").feature(ctag).set("pos", ["env_x/2","env_y/2"]);
    model.component('comp1').geom('geom1').run();
end
for i = length(material):-1:1
    if material(i) == 0
        Mlayer = [Mlayer, 9+length(material)-i];
    else
        Dlayer = [Dlayer, 9+length(material)-i];
    end
end
model.component('comp1').material('mat3').selection().set(Mlayer);
model.component('comp1').material('mat4').selection().set(Dlayer);

model.component("comp1").cpl("intop4").selection().set(9:9+length(material));
model.component('comp1').physics('ewfd2').feature('wee2').selection.set(9:9+length(material));

model.component('comp1').mesh().run();
model.study('std1').run();

Csca_t = mphglobal(model,'Csca_t','dataset','dset1');
Csca_b = mphglobal(model,'Csca_b','dataset','dset1');
Cabs = mphglobal(model,'Cabs','dataset','dset1');
d = (ptle_size/2+layer_t*length(material))*2*1e-9;
Qsca_t = Csca_t/d;
Qsca_b = Csca_b/d;
Qsca = Qsca_t + Qsca_b;
Qabs = Cabs/d;
mphsave(model,"~/Library/Mobile Documents/com~apple~CloudDocs/Research/HyperbolicAI/out_Hemicylinder_Model2.mph");

%% FOM and Program End
disp("T = "+T); disp("Qsca_t = "+Qsca_t); disp("Qsca_b = "+Qsca_b); disp("Qabs = "+Qabs);
FOM = T + Qabs/(Qabs+Qsca) + Qsca_b/Qsca;
%ModelUtil.disconnect;

end

%% Planar Base Model
function out = BaseModel_Planar(config,Model_path)
%
% BaseModel_Planar.m
%
% Model exported on Jul 28 2025, 17:28 by COMSOL 6.1.0.282.

import com.comsol.model.*
import com.comsol.model.util.*

model = ModelUtil.create('Model');

model.modelPath(Model_path);

model.label('BaseModel_Planar.mph');

model.param.set('env_x', '200[nm]');
model.param.set('env_y', '1600[nm]');
model.param.set('wl', '450[nm]');
model.param.set('n_air', '1');
model.param.set('Px', '1');
model.param.set('Pz', '0');
model.param.set('n_sub', config.n_sub);
model.param.set('n_Ag', config.n_Ag);
model.param.set('k_Ag', config.k_Ag);
model.param.set('n_TiO2', config.n_TiO2);

model.component.create('comp1', true);

model.component('comp1').geom.create('geom1', 2);

model.component('comp1').mesh.create('mesh1');

model.component('comp1').geom('geom1').create('r1', 'Rectangle');
model.component('comp1').geom('geom1').feature('r1').set('layerleft', true);
model.component('comp1').geom('geom1').feature('r1').set('layerright', true);
model.component('comp1').geom('geom1').feature('r1').set('layertop', true);
model.component('comp1').geom('geom1').feature('r1').set('size', {'env_x' 'env_y'});
model.component('comp1').geom('geom1').create('r2', 'Rectangle');
model.component('comp1').geom('geom1').feature('r2').set('size', {'env_x' 'env_y/2'});
model.component('comp1').geom('geom1').run;

model.component('comp1').material.create('mat1', 'Common');
model.component('comp1').material.create('mat2', 'Common');
model.component('comp1').material.create('mat3', 'Common');
model.component('comp1').material.create('mat4', 'Common');
model.component('comp1').material('mat1').selection.set([2]);
model.component('comp1').material('mat1').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat2').selection.set([1]);
model.component('comp1').material('mat2').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat3').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat4').propertyGroup.create('RefractiveIndex', 'Refractive index');

model.component('comp1').physics.create('ewfd', 'ElectromagneticWavesFrequencyDomain', 'geom1');
model.component('comp1').physics('ewfd').create('pc1', 'PeriodicCondition', 1);
model.component('comp1').physics('ewfd').feature('pc1').selection.set([1 3 6 7]);
model.component('comp1').physics('ewfd').create('port1', 'Port', 1);
model.component('comp1').physics('ewfd').feature('port1').selection.set([2]);
model.component('comp1').physics('ewfd').create('port2', 'Port', 1);
model.component('comp1').physics('ewfd').feature('port2').selection.set([5]);

model.component('comp1').mesh('mesh1').autoMeshSize(2);

model.component('comp1').view('view1').axis.set('xmin', -9.230769819623674E-7);
model.component('comp1').view('view1').axis.set('xmax', 1.1230769132453133E-6);
model.component('comp1').view('view1').axis.set('ymin', -8.000000661922968E-8);
model.component('comp1').view('view1').axis.set('ymax', 1.6799999684735667E-6);

model.component('comp1').material('mat1').label('air');
model.component('comp1').material('mat1').propertyGroup('RefractiveIndex').set('n', {'n_air' '0' '0' '0' 'n_air' '0' '0' '0' 'n_air'});
model.component('comp1').material('mat2').label('substrate');
model.component('comp1').material('mat2').propertyGroup('RefractiveIndex').set('n', {'n_sub' '0' '0' '0' 'n_sub' '0' '0' '0' 'n_sub'});
model.component('comp1').material('mat3').label('Ag');
model.component('comp1').material('mat3').propertyGroup('RefractiveIndex').set('n', {'n_Ag' '0' '0' '0' 'n_Ag' '0' '0' '0' 'n_Ag'});
model.component('comp1').material('mat3').propertyGroup('RefractiveIndex').set('ki', {'k_Ag' '0' '0' '0' 'k_Ag' '0' '0' '0' 'k_Ag'});
model.component('comp1').material('mat4').label('TiO2');
model.component('comp1').material('mat4').propertyGroup('RefractiveIndex').set('n', {'n_TiO2' '0' '0' '0' 'n_TiO2' '0' '0' '0' 'n_TiO2'});

model.component('comp1').physics('ewfd').feature('pc1').set('PeriodicType', 'Floquet');
model.component('comp1').physics('ewfd').feature('pc1').set('Floquet_source', 'FromPeriodicPort');
model.component('comp1').physics('ewfd').feature('port1').set('PortType', 'Periodic');
model.component('comp1').physics('ewfd').feature('port1').set('Eampl', {'Px'; '0'; 'Pz'});
model.component("comp1").physics("ewfd").feature("port1").set('n',{'n_sub', '0', '0', '0', 'n_sub', '0', '0', '0', 'n_sub'});
model.component('comp1').physics('ewfd').feature('port2').set('PortType', 'Periodic');
model.component('comp1').physics('ewfd').feature('port2').set('E0', {'Px'; '0'; 'Pz'});
model.component('comp1').physics('ewfd').feature('port2').set('Eampl', {'Px'; '0'; 'Pz'});
model.component("comp1").physics("ewfd").feature("port2").set('n',{'n_air', '0', '0', '0', 'n_air', '0', '0', '0', 'n_air'});

model.study.create('std1');
model.study('std1').create('freq', 'Frequency');

model.result.numerical.create('gev1', 'EvalGlobal');
model.result.numerical.create('gev2', 'EvalGlobal');
model.result.numerical('gev1').set('probetag', 'none');
model.result.numerical('gev2').set('probetag', 'none');

model.study('std1').feature('freq').set('plist', 'c_const/wl');

model.result.numerical('gev1').set('expr', {'ewfd.Rtotal' 'ewfd.Ttotal'});
model.result.numerical('gev1').set('unit', {'' ''});
model.result.numerical('gev1').set('descr', {'' ''});

out = model;
%mphsave(model,"~/Library/Mobile Documents/com~apple~CloudDocs/Research/HyperbolicAI/out_Planar_Model2.mph");
end

%% Hemicylinder Base Model

function out = BaseModel_Hemicylinder(config,Model_path)
%
% BaseModel_Hemicylinder_.m
%
% Model exported on Jul 30 2025, 17:46 by COMSOL 6.1.0.282.

import com.comsol.model.*
import com.comsol.model.util.*

model = ModelUtil.create('Model');

model.modelPath(Model_path);

model.label('BaseModel_Hemicylinder.mph');

model.param.set('env_x', '3500[nm]');
model.param.set('env_y', '3500[nm]');
model.param.set('wl', '450[nm]');
model.param.set('n_air', '1');
model.param.set('pml_t', 'wl/2');
model.param.set('Px', '1');
model.param.set('Pz', '0');
model.param.set('n_sub', config.n_sub);
model.param.set('n_Ag', config.n_Ag);
model.param.set('k_Ag', config.k_Ag);
model.param.set('n_TiO2', config.n_TiO2);
model.param.set('n_ptle', config.n_ptle);

model.component.create('comp1', true);

model.component('comp1').geom.create('geom1', 2);

model.component('comp1').mesh.create('mesh1');

model.component('comp1').geom('geom1').create('r1', 'Rectangle');
model.component('comp1').geom('geom1').feature('r1').set('layername', {'Layer 1'});
model.component('comp1').geom('geom1').feature('r1').setIndex('layer', 'pml_t', 0);
model.component('comp1').geom('geom1').feature('r1').set('layerleft', true);
model.component('comp1').geom('geom1').feature('r1').set('layerright', true);
model.component('comp1').geom('geom1').feature('r1').set('layertop', true);
model.component('comp1').geom('geom1').feature('r1').set('size', {'env_x' 'env_y'});
model.component('comp1').geom('geom1').create('r2', 'Rectangle');
model.component('comp1').geom('geom1').feature('r2').set('size', {'env_x' 'env_y/2'});
model.component('comp1').geom('geom1').create('c1', 'Circle');
model.component('comp1').geom('geom1').feature('c1').set('pos', {'env_x/2' 'env_y/2'});
model.component('comp1').geom('geom1').feature('c1').set('r', config.ptle_size/2+"[nm]");
model.component('comp1').geom('geom1').feature('c1').set('angle', 180);
model.component('comp1').geom('geom1').run;

model.component('comp1').selection.create('sel1', 'Explicit');
model.component('comp1').selection('sel1').set([1 2 3 4 5 8 10 11 12 13]);
model.component('comp1').selection('sel1').label('PML');

model.component('comp1').variable.create('var1');
model.component('comp1').variable('var1').set('I0', '1[W/m]/env_x');
model.component('comp1').variable('var1').set('Csca_t', 'inttop(ewfd.nrelPoav)/I0');
model.component('comp1').variable('var1').set('Csca_b', 'intbottom(ewfd.nrelPoav)/I0');
model.component('comp1').variable('var1').set('Cabs', 'intvol(ewfd.Qh)/I0');
model.component('comp1').variable.create('var2');
model.component('comp1').variable('var2').set('ewfd2.Ex', '0');
model.component('comp1').variable('var2').set('ewfd2.Ey', '0');
model.component('comp1').variable('var2').set('ewfd2.Ez', '0');
model.component('comp1').variable('var2').selection.geom('geom1', 2);
model.component('comp1').variable('var2').selection.set([1 2 3 4 5 8 10 11 12 13]);

model.component('comp1').material.create('mat1', 'Common');
model.component('comp1').material.create('mat2', 'Common');
model.component('comp1').material.create('mat3', 'Common');
model.component('comp1').material.create('mat4', 'Common');
model.component('comp1').material.create('mat5', 'Common');
model.component('comp1').material('mat1').selection.set([3 4 7 8 9 12 13]);
model.component('comp1').material('mat1').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat2').selection.set([1 2 5 6 10 11]);
model.component('comp1').material('mat2').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat3').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat4').propertyGroup.create('RefractiveIndex', 'Refractive index');
model.component('comp1').material('mat5').selection.set([9]);
model.component('comp1').material('mat5').propertyGroup.create('RefractiveIndex', 'Refractive index');

model.component('comp1').cpl.create('intop1', 'Integration');
model.component('comp1').cpl.create('intop3', 'Integration');
model.component('comp1').cpl.create('intop4', 'Integration');
model.component('comp1').cpl('intop1').selection.geom('geom1', 1);
model.component('comp1').cpl('intop1').selection.set([14 17 26]);
model.component('comp1').cpl('intop3').selection.geom('geom1', 1);
model.component('comp1').cpl('intop3').selection.set([12 13 24]);
model.component('comp1').cpl('intop4').selection.set([9]);

model.component('comp1').coordSystem.create('pml1', 'PML');
model.component('comp1').coordSystem('pml1').selection.named('sel1');

model.component('comp1').physics.create('ewfd2', 'ElectromagneticWavesFrequencyDomain', 'geom1');
model.component('comp1').physics('ewfd2').identifier('ewfd2');
model.component('comp1').physics('ewfd2').field('electricfield').field('E2');
model.component('comp1').physics('ewfd2').field('electricfield').component({'E2x' 'E2y' 'E2z'});
model.component('comp1').physics('ewfd2').selection.set([6 7 9]);
model.component('comp1').physics('ewfd2').create('pc1', 'PeriodicCondition', 1);
model.component('comp1').physics('ewfd2').feature('pc1').selection.set([12 14 24 26]);
model.component('comp1').physics('ewfd2').create('port1', 'Port', 1);
model.component('comp1').physics('ewfd2').feature('port1').selection.set([13]);
model.component('comp1').physics('ewfd2').create('port2', 'Port', 1);
model.component('comp1').physics('ewfd2').feature('port2').selection.set([17]);
model.component('comp1').physics('ewfd2').create('wee2', 'WaveEquationElectric', 2);
model.component('comp1').physics('ewfd2').feature('wee2').selection.set([9]);
model.component('comp1').physics.create('ewfd', 'ElectromagneticWavesFrequencyDomain', 'geom1');

model.component('comp1').mesh('mesh1').autoMeshSize(2);

model.component('comp1').view('view1').axis.set('xmin', -2.2307693825496244E-7);
model.component('comp1').view('view1').axis.set('xmax', 1.8230770137961372E-6);
model.component('comp1').view('view1').axis.set('ymin', -8.000000661922968E-8);
model.component('comp1').view('view1').axis.set('ymax', 1.6799999684735667E-6);

model.component('comp1').material('mat1').label('air');
model.component('comp1').material('mat1').propertyGroup('RefractiveIndex').set('n', {'n_air' '0' '0' '0' 'n_air' '0' '0' '0' 'n_air'});
model.component('comp1').material('mat2').label('substrate');
model.component('comp1').material('mat2').propertyGroup('RefractiveIndex').set('n', {'n_sub' '0' '0' '0' 'n_sub' '0' '0' '0' 'n_sub'});
model.component('comp1').material('mat3').label('Ag');
model.component('comp1').material('mat3').propertyGroup('RefractiveIndex').set('n', {'n_Ag' '0' '0' '0' 'n_Ag' '0' '0' '0' 'n_Ag'});
model.component('comp1').material('mat3').propertyGroup('RefractiveIndex').set('ki', {'k_Ag' '0' '0' '0' 'k_Ag' '0' '0' '0' 'k_Ag'});
model.component('comp1').material('mat4').label('TiO2');
model.component('comp1').material('mat4').propertyGroup('RefractiveIndex').set('n', {'n_TiO2' '0' '0' '0' 'n_TiO2' '0' '0' '0' 'n_TiO2'});
model.component('comp1').material('mat5').label('particle');
model.component('comp1').material('mat5').propertyGroup('RefractiveIndex').set('n', {'n_ptle' '0' '0' '0' 'n_ptle' '0' '0' '0' 'n_ptle'});

model.component('comp1').cpl('intop1').label('Surface_Top');
model.component('comp1').cpl('intop1').set('opname', 'inttop');
model.component('comp1').cpl('intop3').label('Surface_Bottom');
model.component('comp1').cpl('intop3').set('opname', 'intbottom');
model.component('comp1').cpl('intop4').label('Volume');
model.component('comp1').cpl('intop4').set('opname', 'intvol');

model.component('comp1').coordSystem('pml1').set('wavelengthSource', 'ewfd');

model.component('comp1').physics('ewfd2').prop('BackgroundField').set('Eb', {'Px*exp(i*2*pi/wl*y)'; '0'; 'Pz*exp(i*2*pi/wl*y)'});
model.component('comp1').physics('ewfd2').feature('pc1').set('PeriodicType', 'Floquet');
model.component('comp1').physics('ewfd2').feature('pc1').set('Floquet_source', 'FromPeriodicPort');
model.component('comp1').physics('ewfd2').feature('port1').set('PortType', 'Periodic');
model.component('comp1').physics('ewfd2').feature('port1').set('Eampl', {'Px'; '0'; 'Pz'});
model.component("comp1").physics("ewfd2").feature("port1").set('n',{'n_sub', '0', '0', '0', 'n_sub', '0', '0', '0', 'n_sub'});
model.component('comp1').physics('ewfd2').feature('port2').set('PortType', 'Periodic');
model.component('comp1').physics('ewfd2').feature('port2').set('E0', {'Px'; '0'; 'Pz'});
model.component('comp1').physics('ewfd2').feature('port2').set('Eampl', {'Px'; '0'; 'Pz'});
model.component("comp1").physics("ewfd2").feature("port2").set('n',{'n_air', '0', '0', '0', 'n_air', '0', '0', '0', 'n_air'});
model.component('comp1').physics('ewfd2').feature('wee2').set('n_mat', 'userdef');
model.component('comp1').physics('ewfd2').feature('wee2').set('n', {'n_air'; '0'; '0'; '0'; 'n_air'; '0'; '0'; '0'; 'n_air'});
model.component('comp1').physics('ewfd2').feature('wee2').set('ki_mat', 'userdef');
model.component('comp1').physics('ewfd').prop('BackgroundField').set('SolveFor', 'scatteredField');
model.component('comp1').physics('ewfd').prop('BackgroundField').set('Eb', {'ewfd2.Ex'; 'ewfd2.Ey'; 'ewfd2.Ez'});

model.study.create('std1');
model.study('std1').create('freq', 'Frequency');
model.study('std1').create('freq2', 'Frequency');
model.study('std1').feature('freq').set('activate', {'ewfd2' 'on' 'ewfd' 'off' 'frame:spatial1' 'on' 'frame:material1' 'on'});
model.study('std1').feature('freq2').set('activate', {'ewfd2' 'off' 'ewfd' 'on' 'frame:spatial1' 'on' 'frame:material1' 'on'});

model.result.numerical.create('gev1', 'EvalGlobal');
model.result.numerical.create('gev2', 'EvalGlobal');
model.result.numerical('gev1').set('probetag', 'none');
model.result.numerical('gev2').set('probetag', 'none');

model.study('std1').feature('freq').set('plist', 'c_const/wl');
model.study('std1').feature('freq2').set('plist', 'c_const/wl');

model.result.numerical('gev1').set('expr', {'Csca_t' 'Csca_b'});
model.result.numerical('gev1').set('unit', {'' ''});
model.result.numerical('gev1').set('descr', {'' ''});
model.result.numerical('gev2').set('expr', {'ewfd2.Rtotal' 'ewfd2.Ttotal'});
model.result.numerical('gev2').set('unit', {'' ''});
model.result.numerical('gev2').set('descr', {'' ''});

out = model;
end
