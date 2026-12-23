clear, close all

COMSOL_path = "/Applications/COMSOL61/Multiphysics/mli";
Model_path = "'~/Library/Mobile Documents/com~apple~CloudDocs/Research/HyperbolicAI'";

config.wl = 450;
config.env_x = 1600;
config.env_y = 1600;
config.pol = [1,0];
config.layer_t = 5;
config.ptle_size = 200;
config.n_sub = 1.5;
config.n_ptle = 1.47;
config.n_Ag = 0.0155;
config.k_Ag = 2.709;
config.n_TiO2 = 2.681;

%%
system("touch "+"~"+"/solution.txt");
system("echo layer FOM T Qsca_t Qsca_b Qabs >> "+"~"+"/solution.txt");

for i = 0:4095
layer = dec2bin(i, 4) - '0';
layer = fliplr(layer);

disp(layer);
tic
[FOM,T,Qsca_t,Qsca_b,Qabs] = MatCom(layer,config,COMSOL_path,Model_path);
toc
disp("FOM = "+FOM);

layerstr = num2str(layer);
layerstr = layerstr(~isspace(layerstr));
system("echo "+layerstr+" "+FOM+" "+T+" "+Qsca_t+" "+Qsca_b+" "+Qabs+" >> "+"~"+"/solution.txt");

end