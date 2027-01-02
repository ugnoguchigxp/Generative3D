import { city } from "../../algorithms/grounds/han-market/city";
import { stuffs, type HouseStuff } from "../../algorithms/house/stuffs";
const code = (name: HouseStuff) => stuffs.indexOf(name);
export const noise = /* glsl */ `
float grainHash(vec2 p) {
 vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float mottling(vec2 p){
 vec2 i=floor(p), t=fract(p);
 t=t*t*(3.-2.*t);
 return mix(mix(grainHash(i),grainHash(i+vec2(1,0)),t.x),mix(grainHash(i+vec2(0,1)),grainHash(i+1.),t.x),t.y);
}
float cloudlets(vec2 p){
 return .53*mottling(p)+.27*mottling(p*2.1)+.14*mottling(p*4.2)+.06*mottling(p*8.8);
}
`;
export const varying = `
 varying vec3 vSite,vBase,vType;
 varying vec2 vWood;
`;
export const surface = /* glsl */ `
${noise}
${varying}
uniform sampler2D lettering;
uniform bool signs;
uniform vec3 street;
vec3 shade(out float relief,out float water){
 water=0.;
 vec3 c=vBase;
 vec2 p=vWood;
 float px=max(fwidth(p.x),fwidth(p.y));
 float fine=1.-smoothstep(.003,.028,px);
 int kind=int(vType.x*255.+.5);
 float key=floor(vType.y*255.+.5);
 vec2 w=vSite.xz+vec2(.83,.655)*vSite.y;
 float dust=cloudlets(w*4.);
 float grain=mottling(w*81.);
 relief=0.;
 if(kind==${code("earth")}&&key>=60.){
 vec2 a=vSite.xz;
 float x=abs(a.x), z=abs(a.y);
 float field=cloudlets(a*.192),wash=cloudlets(a*.79),fineDust=cloudlets(a*21.);
 bool endless=street.z>0.;
 float verge=endless?x-98.:max(x-98.,z-82.);
 float lane=abs(x-.76+.078*sin(a.y*.57)+.12*(dust-.5));
 float rut=(1.-smoothstep(.016,.136+px,lane))*smoothstep(.26,.62,field);
 float vergeGrass=smoothstep(3.,11.,verge+field*3.)*smoothstep(3.,6.,x+wash);
 float grass=key==60.?max(vergeGrass,smoothstep(street.x-2.5,street.x+1.8,x+2.6*(field-.5))*smoothstep(1.6,4.3,(endless?z:min(abs(a.y-24.),abs(a.y-48.)))+wash)):vergeGrass;
 float paving=0.;
 if(key==62.)paving=1.-smoothstep(street.x-.43,street.x+.5,min(x,endless?z:abs(a.y+12.)));
 if(key==61.)paving=(1.-smoothstep(.15,1.04,abs(z-10.74)))*step(10.,z);
 if(key==63.)paving=1.-smoothstep(3.87,4.29,x);
 vec2 uv=a/vec2(1.11,endless?street.z/104.:.62);
 uv.x+=.5*mod(floor(uv.y),2.);
 vec2 joint=abs(fract(uv+.5)-.5)*vec2(1.11,.62);
 float seam=1.-smoothstep(.004,.018+px,min(joint.x,joint.y));
 c*=.964+.33*(field-.5)+.33*(wash-.5)+.42*(fineDust-.5)+.22*(grain-.5)-.31*rut;
 vec3 path=vec3(.539,.498,.429)*(.91+.16*grainHash(floor(uv))-.38*seam+.24*(dust-.5)+.13*(grain-.5));
 c=mix(c,path,paving);
 vec3 greens=mix(vec3(.33,.387,.193),vec3(.659,.61,.318),field);
 c=mix(c,greens*(.83+.48*(wash-.5)+.34*fineDust+.38*(grain-.5)),grass);
 c=mix(c,vec3(.61,.64,.54),smoothstep(95.,376.,verge));
 relief=.014*dust+.003*grain+.012*fineDust-.013*seam*paving-.018*rut;
 }else if(kind==${code("earth")}){
  vec2 a=vSite.xz;
  float x=abs(a.x),z=abs(a.y);
  // Two cart tracks split around the dais before they rejoin the other road.
  float curl=1.-smoothstep(5.82,11.8,x);
  float dist=abs(z-6.*curl);
  float rut=abs(dist-.713+.067*sin(.77*x)+.084*(dust-.5));
  float deep=(1.-smoothstep(.016,.123+px,rut))*smoothstep(.18,.65,dust);
  float streetEnd=smoothstep(-street.y-6.,-street.y-3.,a.x);
  deep*=streetEnd;
  float track=(1.-smoothstep(.16,1.83,dist))*streetEnd;
  float wash=cloudlets(w*.71);
  float sand=cloudlets(w*25.);
  float edge=abs(z-street.x+.785);
  // Carts coming through the east gate swing across the loading bridge.
  float lane=abs(a.x-${city.north.toFixed(1)}+.08*sin(a.y*.59));
  float crossRoad=(1.-smoothstep(1.35,3.21,lane+.5*(wash-.5)))*(1.-smoothstep(17.,25.,a.y));
  float turn=abs(a.y-6.44*(1.-smoothstep(89.,105.,a.x)));
  float goods=smoothstep(87.,90.,a.x)*(1.-smoothstep(102.,107.,a.x));
  vec2 wheel=abs(vec2(lane,turn)-.709+.085*(dust-.5));
  vec2 mark=(1.-smoothstep(.014,.135+px,wheel))*vec2(crossRoad,goods);
  deep=max(deep,max(mark.x,mark.y)*smoothstep(.17,.66,wash));
  track=max(track,max(.68*crossRoad,(1.-smoothstep(.08,1.56,turn))*goods));
  float well=length((a-vec2(81.,-6.67))*vec2(.75,1.));
  float spill=(1.-smoothstep(.47,3.68,well+.83*(dust-.5)))*smoothstep(.24,.66,wash);
  float busy=smoothstep(street.y+3.,street.y+5.,a.x)*(1.-smoothstep(107.,110.,a.x));
  float shoulder=smoothstep(3.6,6.3,z+wash)*busy*(1.-crossRoad);
  float path=min(min(abs(a.x-56.),abs(a.x-103.)),min(abs(a.x-81.),abs(a.x-93.)));
  float worn=1.-smoothstep(.31,1.89,path+.46*(dust-.5));
  float drip=(1.-smoothstep(.1,.66,edge))*smoothstep(street.x+4.,street.x+5.,x)*(1.-smoothstep(street.y-5.,street.y-2.,x));
  drip+=busy*(1.-smoothstep(.12,.75,edge))*.84;
  c*=1.+.085*worn*shoulder-.245*shoulder*(1.-worn)-.14*spill;
  float moss=shoulder*(1.-worn)*smoothstep(.49,.715,.52*wash+.35*dust+.13*sand);
  c=mix(c,vec3(.475,.459,.26),moss*.59);
  float damp=smoothstep(.53,.76,.55*wash+.3*dust+.16*sand+.21*drip);
  float grit=smoothstep(.69,.844,sand)*smoothstep(.41,.72,dust);
  float wet=.55*wash+.3*dust+.15*sand+.087*deep+.041*track+.083*drip+.245*spill;
  water=smoothstep(.69,.743+min(.05,px),wet);
  c*=.878+.51*(wash-.5)+.39*(sand-.5)+.37*(dust-.5)+.25*(grain-.5)+.105*track-.42*deep-.18*drip;
  c=mix(c,vec3(.314,.25,.201), .55*damp);
  c*=1.-.31*water;
  c+=grit*.136;
  relief=mix(.021*dust+.004*grain+.012*sand-.011*deep+.008*grit-.006*track,.00042*grain,water);
  vec2 beyond=abs(a)-vec2(${city.x.toFixed(1)},${city.z.toFixed(1)});
  float outside=max(beyond.x,beyond.y);
  if(outside>3.6){
   float edge=outside+wash*1.14+dust*.38;
   float belt=(1.-smoothstep(5.,7.2,edge))*smoothstep(7.9,9.1,z);
   float verge=smoothstep(12.,19.,edge+3.*wash);
   float field=smoothstep(21.,31.,edge);
   float drive=a.x>0.?smoothstep(3.21,5.81,z+wash*.87):1.;
   float cover=max(belt,verge)*drive*(1.-crossRoad);
   vec2 q=mat2(.975,.222,-.222,.975)*a;
   q+=vec2(7.1,11.5)*cloudlets(q*.014);
   q.y+=2.1*sin(q.x*.048);
   float row=floor(q.y/18.);
   vec2 strip=vec2(q.x/(22.+26.*grainHash(vec2(row,.9)))+.618*row,q.y/18.);
   float v=grainHash(floor(strip));
   vec2 joint=abs(fract(strip+.5)-.5);
   float bank=1.-smoothstep(.014,.052,min(joint.x,joint.y));
   vec3 fallow=mix(vec3(.37,.399,.226),vec3(.742,.6,.332),v);
   float furrow=sin(8.*q.y)*.029*(1.-smoothstep(.155,.55,px));
   vec3 crop=mix(vec3(.435,.461,.257),mix(fallow,vec3(.354,.368,.195),bank),field);
   crop*=.72+.31*wash+.24*sand+.36*(dust-.5)+furrow;
   c=mix(c,crop,cover);
   c=mix(c,vec3(.61,.64,.54),smoothstep(87.,315.,outside));
   water*=1.-cover;
  }
 }else if(kind==${code("water")}){
  float ripple=mottling(vSite.xz*vec2(7.,23.));
  c*=.74+.4*ripple;
  water=.83;
  relief=.003*ripple;
 }else if(kind==${code("timber")}){
  float waves=cloudlets(p*vec2(1.32,8.6));
  float fibre=mottling(vec2(p.x*2.38,p.y*78.+6.*waves));
  float v=.76+.284*fibre+.163*waves+.14*(grain-.5);
  c*=mix(.976,v,.43+.57*fine);
  c+=vec3(.046,.046,.04)*smoothstep(.57,.73,waves);
  c*=vec3(.963,1.,1.082)*(.89+.11*smoothstep(.045,.94,vSite.y+.15*dust));
  relief=.00165*fibre+.00045*grain;
 }else if(kind==${code("planks")}){
  vec2 strand=p*vec2(53.,91.);
  float cane=sin(strand.y*3.14+sin(strand.x*3.14)*.8)*fine;
  c*=.92+.14*cane+.23*(dust-.5)+.14*(grain-.5);
  relief=.0022*cane;
 }else if(kind==${code("brick")}){
  vec2 uv=vec2(vSite.x+vSite.z,vSite.y);
  if(fwidth(vSite.y)<.05*px)uv=vSite.xz;
  vec2 ij=uv/vec2(.403,.139);
  ij.x+=.5*mod(floor(ij.y),2.);
  vec2 seam=abs(fract(ij+.5)-.5)*vec2(.403,.139);
  float line=1.-smoothstep(.002,.009+px,min(seam.x,seam.y));
  c*=.99+.19*(dust-.5)+.19*(grain-.5)+(.17*(grainHash(floor(ij))-.5)-.25*line)*(1.-smoothstep(.026,.11,px));
  relief=.0025*grain+.004*dust-.007*line;
 }else if(kind==${code("plaster")}&&key==44.){
  float u=vSite.x+vSite.z;
  float h=vSite.y+.036*cloudlets(vec2(.87*u,.43*vSite.y))+.01*dust;
  float joint=fract(h/.173);
  float wash=cloudlets(vec2(u*3.7,h*.69));
  float streak=cloudlets(vec2(.56*u,h*3.24));
  float seam=(1.-smoothstep(.015,.15+px,joint))*(1.-smoothstep(.018,.13,px));
  c*=.938+.23*(grain-.5)+.14*(dust-.5)+.19*(cloudlets(vec2(.25*u,h*8.))-.5)+.28*(wash-.5)+.24*(streak-.5)-.134*seam;
  c*=.72+.28*smoothstep(.21,1.82,h+.41*wash);
  // Rain darkens the grooves below the parapet. Recent lifts cover eroded patches near the foot.
  float run=cloudlets(vec2(3.4*u+.35*streak,.34*h));
  float down=smoothstep(.48,.78,run)*smoothstep(2.7,6.3,h+1.7*streak);
  float clay=cloudlets(vec2(.62*u,h*1.21));
  float repaired=smoothstep(.59,.66,clay+.18*(dust-.5)+.09*(wash-.5))*(1.-smoothstep(1.65,4.7,h+streak));
  float chip=smoothstep(.635,.75,.31*wash+.33*dust+.36*clay+.08*(grain-.5));
  float feet=1.-smoothstep(.65,1.98,h-.87*(streak-.5)-.43*dust);
  c*=1.-.29*down-.2*chip-.21*feet;
  c=mix(c,c*vec3(1.15,1.11,1.065),repaired);
  c=mix(c,vec3(.31,.295,.171),feet*smoothstep(.39,.74,run)*.66);
  relief=.005*grain+.019*dust+.021*streak-.008*seam-.014*chip+.009*repaired-.008*down;
 }else if(kind==${code("plaster")}){
  float bands=cloudlets(vec2(w.x-w.y,vSite.y*6.2));
  float stains=cloudlets(vec2((w.x-.83*vSite.y+w.y-.655*vSite.y)*7.,vSite.y*1.81));
  float mud=1.-smoothstep(.11,1.13,vSite.y+.27*(stains-.5));
  c*=.795+.24*bands+.15*dust+.145*(grain-.5)-.28*mud;
  c*=1.-.145*smoothstep(.6,.82,stains);
  relief=.006*dust+.0017*grain+.003*bands;
 }else if(kind==${code("ashlar")}){
  vec2 ij=p*vec2(1.44,4.66);
  ij.x+=.5*floor(ij.y);
  vec2 joint=abs(fract(ij+.5)-.5);
  float seam=1.-smoothstep(.008,.017+px,min(joint.x,joint.y*.31));
  c*=.941+.11*grain+.31*(dust-.5)+.19*(grainHash(floor(ij))-.5)-.28*seam;
  relief=.004*dust+.002*grain-.004*seam;
 }else if(kind==${code("clay")}){
  if(key==64.){
 float course=dot(vSite,abs(normalize(cross(dFdx(vSite),dFdy(vSite))).x)>abs(normalize(cross(dFdx(vSite),dFdy(vSite))).z)?vec3(0,0,1):vec3(1,0,0));
 float roll=cos(21.67*course);
 c*=1.+.142*roll*(1.-smoothstep(.025,.18,px));
 relief=.013*roll;
 }
 float row=floor(p.y*3.75);
  float end=1.-smoothstep(.025,.07+px,fract(p.y*3.75));
  c*=.861+.25*dust+.09*grain+.15*(grainHash(vec2(floor(p.x*3.3),row))-.5)-.17*end;
  relief+=.003*dust-.0025*end;
 }else if(kind==${code("cloth")}){
  vec2 q=p*(key==1.?8.:12.);
  float v=abs(fract(q.x+q.y)-.5)+abs(fract(q.x-q.y)-.5);
  float stitch=1.-smoothstep(.028,.088+px,abs(v-.57));
  if(key==17.){float weave=abs(fract(p.y*1.47+.31*abs(sin(p.x*7.65)))-.5);stitch=smoothstep(.31,.45,weave)*.66;}
  float thread=sin(768.*p.y)*sin(768.*p.x);
  c=mix(c,vec3(.98,.803,.56),stitch*(key==3.?.48:.27)*fine);
  c*=.9+.17*dust+.068*thread*fine;
  relief=.00071*thread*fine+.0014*stitch;
 }else if(kind==${code("sign")}){
  vec2 uv=p+.5;
  float ink=signs?texture2D(lettering,(vec2(key,0.)+clamp(uv,.003,.997))/vec2(8.,1.)).r:0.;
  c=mix(vec3(.268,.16,.093),c,ink)*(.85+.29*dust);
  relief=.002*ink;
 }else{
  c*=.912+.207*grain;
  relief=.0019*grain;
 }
 c*=vType.z*(.76+.24*smoothstep(.015,.31,vSite.y));
 return sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.)).rgb;
}
`;
export const bump = /*glsl*/ `
 vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
 vec3 tx=cross(dy,normal),ty=cross(normal,dx);
 float det=dot(dx,tx);
 vec3 tilt=(tx*dFdx(raised)+ty*dFdy(raised))/max(abs(det),1e-7);
 normal=normalize(normal-sign(det)*tilt);
`;
export const glaze = /*glsl*/ `
 ${noise}
 varying vec3 vOriginal,vPaint;
 vec3 glazeAt(out float relief){
  vec2 p=vOriginal.xz+vOriginal.y*vec2(.48,.96);
  float flecks=mottling(p*171.);
  float lines=mottling(vec2(p.x*8.,vOriginal.y*187.));
  relief=.0007*flecks+.0004*lines;
  return sRGBTransferEOTF(vec4(vPaint*(.835+.22*flecks+.155*lines),1.)).rgb;
 }
`;
