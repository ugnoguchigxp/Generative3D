/** Light over the whole building, including the courts that are only seen from above. */
import { stuffs } from "../../algorithms/house/stuffs";
import { pentagonPlan } from "../../algorithms/landmark/washington";
import { common, groundNoise, landLight } from "../../parts/climate/glsl";
import { skin } from "../../parts/grounds/built";
import { lampsGlsl } from "../../parts/grounds/lamps";
import { masonryGlsl } from "../../parts/masonry/glsl";
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";

export const sunlight = (map: ShadowMap) =>
	[common, groundNoise, shadowGlsl(map, 9), landLight].join("\n");

const faces = /* glsl */ `
varying vec3 vWorld,vNormal,vTint;
varying vec2 vGrain;
flat varying vec2 vStuff;
uniform float uScale;
`;

export const exterior = (light: string) => /* glsl */ `
${light}
${masonryGlsl}
${lampsGlsl}
${faces}
${skin}
void main(){
 vec3 ray=cameraPosition-vWorld, view=normalize(ray);
 vec3 face=normalize(vNormal);
 float px=max(1e-4,max(fwidth(vGrain.x),fwidth(vGrain.y)));
 int material=int(vStuff.x);
 Skin s=skinOf(material,vGrain,vTint,vStuff.y,px,view,face);
 vec3 n=reliefNormal(face,dFdx(vWorld),dFdy(vWorld),dFdx(s.relief),dFdy(s.relief),.77);
 float shade=shadowAt(vWorld,face);
 vec3 bounce=uSunColour*uSunStrength*max(uSunDir.y,0.)*(.115+.157*max(-face.z,0.))*(1.-face.y);
 vec3 light=litWith(n,shade)+bounce+lampsOn(vWorld,n);
 vec3 p=vWorld/uScale;
 if(material==${stuffs.indexOf("cloth")}){
  s.colour=vTint;
  light=vec3(.36)+.53*light;
 }else if(material==${stuffs.indexOf("leaves")}){
  float blade=noise2(vGrain*21.);
  s.colour*=.75+.44*blade;
 }else if(material==${stuffs.indexOf("water")}){
  float jet=noise2(11.*p.xz+vec2(p.y*8.+uClock*5.,0.));
  if(vTint.r>.75){
   if(jet<.26)discard;
   s.own+=vTint*(.17+.62*jet);
  }
 }else{
  // Soft pools of warm light below the cornice. Windows have their own illumination.
  float rise=smoothstep(.3,5.,p.y)*(1.-smoothstep(12.,24.,p.y));
  float aim=.63+.37*cos(dot(p.xz,vec2(face.z,-face.x))*1.28);
  light+=vec3(.87,.765,.58)*uNight*uNight*(.12+.412*rise*aim)*(1.-.76*abs(n.y));
  if(material==${stuffs.indexOf("glass")})s.own*=.75;
  if(material==${stuffs.indexOf("ashlar")}){
   vec2 seam=abs(fract(vGrain/vec2(1.4,.73))-.5);
   s.colour*=1.-.17*smoothstep(.473,.5,max(seam.x,seam.y))*distinct(1.,px);
  }
 }
 vec3 colour=s.colour*light+s.own;
 colour+=uSunColour*uSunStrength*pow(max(dot(n,normalize(view+uSunDir)),0.),64.)*s.gloss*(1.-shade*uShadowStrength);
 gl_FragColor=vec4(fogged(colour,length(ray),view),1.);
}`;

// Distance to the nearest edge of each drive, positive on the lawn.
const courts = /* glsl */ `
 float across=-1.e5,along=0.;
 int side=0;
 for(int i=0;i<5;i++){
  float a=float(i)*1.2566370614;
  vec2 v=vec2(sin(a),cos(a));
  float d=dot(v,p);
  if(d>across){across=d;side=i;along=abs(dot(vec2(v.y,-v.x),p));}
 }
 float edge=across-${pentagonPlan.apothem};
 float path=min(abs(edge-10.)-3.6,max(edge-15.,along-23.));
 if(edge<0.){
  path=min(min(abs(across-35.)-2.1,abs(across-53.)-2.),min(along,abs(along-.72654*across))-1.65);
  path=min(path,length(p)-8.);
  if(across>57.)path=-1.;
 }else{
  path=min(path,min(max(1.-edge,edge-4.),max(along-5.,edge-38.*uGarden)));
 }
 // Two stretches of hardstanding, bounded by the approaches. Keep the rows in the local frame of each side.
 bool plaza=side==0||side==3;
 float bay=plaza?max(max(28.-along,along-163.),abs(edge/uGarden-96.)-44.):300.;
 float access=plaza?max(along-32.,abs(edge/uGarden-97.)-5.):300.;
 float drive=min(min(bay,access),min(abs(edge-33.*uGarden)-7.,max(along-7.,39.*uGarden-edge)));
 float lanes=min(abs(edge-33.*uGarden),max(along,38.*uGarden-edge));
 float wear=step(.29,fract((across+along)/7.1));
 float line=band(lanes-.11,px)*wear+.65*band(abs(drive+.45)-.14,px);
 if(bay<0.){
 float row=abs(mod(edge/uGarden-96.,17.)-8.5);
 line+=.52*band(max(row-5.4,abs(mod(along,2.8)-1.4)-.12),px)+.47*band(row-.15,px);
 }
 if(abs(edge-33.*uGarden)<5.7&&abs(along-13.)<2.6)line+=.79*band(abs(mod(edge,1.4)-.7)-.38,px);
 
`;
const lawns = /* glsl */ `
 vec2 q=p-vec2(0.,26.+16.*uGarden);
 float north=length(q/vec2(1.52,1.))-(16.*uGarden+1.);
 float path=min(abs(north)-3.16,length(q)-6.35);
 path=min(path,max(abs(p.x)-9.,abs(p.y-20.5)-4.));
 path=min(path,max(abs(p.x)-27.,abs(p.y-17.8)-1.18));
 float walk=abs(length(vec2(p.x*.67,p.y+10.))-15.8)-1.9;
 if(p.y<0.)path=min(walk,max(abs(p.x)-18.,abs(p.y+19.)-6.6));
 float drive=abs(p.y-65.-14.*uGarden)-5.1;
 float line=.65*band(abs(drive+.55)-.09,px);
`;

export const lawn = (light: string, pentagon: boolean) => /* glsl */ `
${light}
${lampsGlsl}
${faces}
uniform float uGarden;
float band(float d,float px){return 1.-smoothstep(-px,px,d);}
void main(){
 vec2 p=vWorld.xz/uScale;
 vec3 ray=cameraPosition-vWorld;
 float px=max(length(fwidth(p))*.43,.004);
 ${pentagon ? courts : lawns}
 float patch_=fbm2(p*.138);
 float mown=.041*sin((p.x+.22*p.y)*1.73)*(1.-smoothstep(.4,1.6,px));
 float fleck=(noise2(p*54.)-.5)*(1.-smoothstep(.01,.16,px));
 vec3 c=mix(vec3(.206,.286,.16),vec3(.426,.515,.258),patch_)*(.94+mown+.6*fleck+.134*noise2(p*1.72));
 vec2 edge_=abs(fract(p*.63)-.5);
 float joint=smoothstep(.47,.5,max(edge_.x,edge_.y))*(1.-smoothstep(.02,.22,px));
 vec3 gravel=vec3(.723,.685,.611)*(.86+.19*patch_-.14*joint+.21*fleck);
 c=mix(c,gravel,band(path,px));
 vec3 pavement=mix(vec3(.269,.284,.283)*(.86+.28*patch_+.3*fleck),vec3(.84,.803,.667),line);
 c=mix(c,pavement,band(drive,px));
 vec3 n=normalize(vNormal);
 vec3 seen=c*(litWith(n,shadowAt(vWorld,n))+lampsOn(vWorld,n));
 gl_FragColor=vec4(fogged(seen,length(ray),normalize(ray)),1.);
}`;
