/** Two scales of daylight, a reflected wet walk and a continuous texture across path junctions. */
import { stuffs } from "../../algorithms/house/stuffs";
import { HALF } from "../../algorithms/american-city/street";
import {
	avenue,
	kerb,
	junction,
	street,
	walk,
} from "../../algorithms/urban-park/land";
import { skin } from "../../parts/grounds/built";
import { lampsGlsl } from "../../parts/grounds/lamps";
import { masonryGlsl } from "../../parts/masonry/glsl";
import { asphaltGlsl } from "../../parts/paths/asphalt";
import { surfaceGlsl } from "../../parts/paths/surfaces";
import { shadowGlsl, type ShadowMap } from "../../parts/sun-shadows";
import { lighting } from "../open-light";

export const wide: ShadowMap = {
	size: 3072,
	half: 402,
	away: 683,
	far: 1400,
	soft: 0.316,
	lift: 0.179,
	bias: 0.146,
};
const farther = shadowGlsl(wide, 6).replace(
	/\b(uShadowStrength|uShadowMap|uShadowMatrix|sunDisc|onShadowMap|shadowThere|shadowAt)\b/g,
	"$1Park",
);
const light = /* glsl */ `
${lighting}
${farther}
${lampsGlsl}
float castAt(vec3 p,vec3 n){
 float near_=shadowAt(p,n);
 float broad=shadowAtPark(p,n);
 float distant=smoothstep(14.,27.,length(cameraPosition.xz-p.xz));
 return mix(near_,broad,distant);
}
vec3 colourAt(vec3 at,vec3 n,vec3 base){
 vec3 bounce=uSunColour*uSunStrength*max(0.,uSunDir.y)*.086*(1.-n.y);
 return base*(litWith(n,castAt(at,n))+bounce+lampsOn(at,n));
}
vec4 finalColour(vec3 p,vec3 rgb){
 vec3 ray=cameraPosition-p;
 return vec4(fogged(rgb,length(ray),normalize(ray)),1.);
}
`;
const wet = /* glsl */ `
uniform mat4 uStreetView;
uniform sampler2D uStreet;
vec3 wetAt(vec3 p,vec3 rgb,float gloss){
 if(uWet<.01||gloss<.01)return rgb;
 vec4 clip=uStreetView*vec4(p,1.);
 vec2 uv=clip.xy/clip.w;
 float drop=noise2(p.xz*21.+uClock*1.7)-.5;
 vec3 mirror=texture2D(uStreet,clamp(uv+vec2(drop*.008,drop*.039),.002,.998)).rgb;
 float glare=pow(1.-clamp(normalize(cameraPosition-p).y,0.,1.),3.);
 float patch_=smoothstep(.36,.62,fbm2(p.xz*.81));
 return mix(rgb*.79,mirror,clamp((.09+glare*.41+patch_*.24)*gloss*uWet,0.,.77));
}
`;
export const outside = /* glsl */ `
${light}
${masonryGlsl}
uniform vec2 uExtent;
varying vec3 vWorld,vNormal,vTint;
varying vec2 vGrain;
flat varying vec2 vStuff;
${skin}
void main(){
 int kind=int(vStuff.x);
 vec3 n=normalize(vNormal);
 vec3 view=normalize(cameraPosition-vWorld);
 float px=max(1e-4,max(fwidth(vGrain.x),fwidth(vGrain.y)));
 Skin s=skinOf(kind,vGrain,vTint,vStuff.y,px,view,n);
 vec3 face=reliefNormal(n,dFdx(vWorld),dFdy(vWorld),dFdx(s.relief),dFdy(s.relief),.8);
 if(kind==${stuffs.indexOf("leaves")}){
 float dots=noise2(vGrain*31.);
 s.colour*=.66+.59*dots;
 if(vTint.g>vTint.r)s.colour=mix(s.colour,vec3(.44,.275,.115),.42*uAutumn+.48*uBare);
 }
 vec3 colour=colourAt(vWorld,face,s.colour);
 // Open sky and light reflected from the sunlit pavement on the shaded shop fronts.
 float across=smoothstep(14.,19.,vWorld.z-uExtent.y);
 float edgeLight=(.25+.75*abs(n.z))*(1.-smoothstep(12.,35.,vWorld.y));
 colour+=s.colour*across*edgeLight*(uSkyAmbient*.37+uSunColour*uSunStrength*max(0.,uSunDir.y)*.27);
 colour=weathered(colour,n,view,vec3(.59),s.lies);
 gl_FragColor=finalColour(vWorld,colour+s.own);
}`;
export const soilVertex = /* glsl */ `
attribute vec4 aLand;
varying vec4 field;
varying vec3 at,n;
void main(){
 field=aLand;
 at=position;
 n=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;
export const soil = /* glsl */ `
${light}
${wet}
uniform vec4 uLawn;
varying vec4 field;
varying vec3 at,n;
void main(){
 vec2 p=at.xz;
 float px=max(.001,length(fwidth(p))*.47);
 float close_=1.-smoothstep(.014,.119,px);
 float details=(noise2(p*50.)-.5)*close_;
 float blade=(noise2(p*vec2(130.,62.))-.5)*close_;
 float drift=fbm2(p*.083);
 float grass_=fbm2(p*1.9);
 vec3 green=mix(vec3(.187,.315,.114),vec3(.496,.573,.271),drift);
 green*=.84+.33*grass_+.56*blade+.31*details;
 float lawn=1.-smoothstep(.86,1.04,length((p-uLawn.xy)/uLawn.zw));
 float swath=sin(.64*p.x+.34*p.y+.45*drift);
 green*=1.+lawn*(.052*swath+.033);
 green=mix(green,vec3(.423,.343,.206)*(.7+.51*drift+details*.39),uAutumn*.31+uBare*.73);
 float root=1.-smoothstep(.56,1.82,field.w+grass_*.61);
 vec3 dirt=vec3(.332,.259,.164)*(.78+.42*grass_+details*.26);
 float edge=field.x+(grass_-.48)*.298+details*.06;
 float beaten=1.-smoothstep(-px-.06,px+.071,edge);
 vec3 ground=mix(green,dirt,max(root,.75*(1.-smoothstep(.032,.473,edge))));
 float grit=noise2(p*23.88);
 vec3 gravel=mix(vec3(.704,.631,.514),vec3(.458,.361,.249),field.y);
 gravel*=.81+.22*drift+.096*grass_+close_*(.215*(grit-.5)+.22*details);
 float border=1.-smoothstep(.048,.071+px,abs(field.x));
 gravel=mix(gravel,vec3(.357,.331,.291),border*.68);
 ground=mix(ground,gravel,beaten);
 float shore=field.z;
 vec3 mud=mix(vec3(.21,.226,.147),vec3(.38,.316,.214),smoothstep(-1.,1.,shore));
 ground=mix(mud*(.78+.39*grass_+.18*details),ground,smoothstep(.16,2.22,shore+.38*grass_));
 vec3 normal_=normalize(n);
 vec3 colour=colourAt(at,normal_,ground);
 colour=wetAt(at,colour,beaten*.68);
 gl_FragColor=finalColour(at,colour);
}`;
export const roadVertex = /* glsl */ `
varying vec3 at;
void main(){ at=position;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.); }`;
export const road = /* glsl */ `
${light}
${wet}
${surfaceGlsl}
${asphaltGlsl}
varying vec3 at;
uniform vec2 uExtent;
void main(){
 vec2 edge=abs(at.xz)-uExtent;
 if(max(edge.x,edge.y)<0.)discard;
 vec2 off=vec2(at.x,edge.y-${(street / 2).toFixed(1)});
 if(edge.x>edge.y)off=vec2(at.z,edge.x-${(street / 2).toFixed(1)});
 lookFrom(off);
 float width=${(street / 2 - walk).toFixed(2)};
 // The street opposite the park stops at its curb. The pedestrian crossing stays at x = 0.
 float side=at.x-(${junction.toFixed(1)});
 if(at.z>uExtent.y+${(street - walk).toFixed(2)}&&abs(side)<${(avenue / 2 - kerb).toFixed(2)}){
  off=vec2(at.z-uExtent.y-${street.toFixed(1)}-2.,side);
  width=${(avenue / 2 - kerb).toFixed(2)};
  lookFrom(off);
 }
 float s=off.x,t=abs(off.y);
 float crossing=band(abs(s),-1.,${HALF},ds)*step(t,width);
 float stripe=band(fract(off.y/.88),.135,.78,du);
 float centre=band(abs(t-.144),-.21,.065,du)*smoothstep(3.,4.,abs(s));
 float white=band(abs(t-3.22),-.11,.067,du)*step(.42,fract(s/6.))*step(6.,abs(s));
 float stop=band(abs(s),3.19,3.56,ds)*step(t,width)*step(.23,t)*step(0.,off.x*off.y);
 white=max(white,max(stop,stripe*crossing));
 vec3 mark=centre>0.?vec3(.86,.646,.192):vec3(.938,.91,.85);
 vec3 tar=asphaltAt(off,1.58+3.22*step(3.22,t),1.,white,centre,mark).colour;
 if(t>width-.35&&t<=width)tar=gutterAt(off,width-.35,1.).colour;
 if(t>width)tar=vec3(.517,.501,.476)*(.94+.13*noise2(off*6.)-.21*joints(s,1.74,.012,ds)-.19*joints(t,1.6,.012,du));
 vec3 colour=colourAt(at,vec3(0.,1.,0.),tar);
 gl_FragColor=finalColour(at,wetAt(at,colour,1.));
}`;
export const groveVertex = /* glsl */ `
attribute vec3 aTint;
varying vec3 at,n,paint;
varying float openAir,glow;
void main(){
 at=(instanceMatrix*vec4(position,1.)).xyz;
 n=mat3(instanceMatrix)*normal;
 paint=aTint*(.78+.46*fract(instanceMatrix[3].x*.53));
 openAir=position.y;glow=0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;
export const treetops = /* glsl */ `
${light}
varying vec3 at,n,paint;
varying float openAir,glow;
void main(){
 vec3 leaf=mix(paint,vec3(.613,.365,.129),uAutumn*.82);
 vec3 colour=colourAt(at,normalize(n),mix(leaf,vec3(.268,.231,.18),uBare*.85));
 gl_FragColor=finalColour(at,colour*(.72+.5*openAir)*(.8+.3*noise2(at.xz*5.)));
}`;
