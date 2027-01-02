import { stuffs } from "../../algorithms/house/stuffs";
export const stone = /* glsl */ `
varying vec3 vWorld,vTint,vNormal;
flat varying vec2 vStuff;
uniform float uLevel;
void main(){
 vec3 p=vWorld, n=normalize(vNormal),eye=cameraPosition-p,v=normalize(eye);
 vec2 uv=p.xz+vec2(.583,.774)*p.y;
 float grain=noise2(uv*72.),mottle=fbm2(uv*4.1);
 float metal=float(int(vStuff.x)==${stuffs.indexOf("iron")});
 float stonework=float(int(vStuff.x)==${stuffs.indexOf("ashlar")});
 float paved=float(int(vStuff.x)==${stuffs.indexOf("paving")});
 vec2 tiles=mix(vec2(p.x+p.z,p.y*2.8),p.xz*1.51,paved);
 tiles.x+=.5*mod(floor(tiles.y),2.);
 vec2 edge=abs(fract(tiles+.5)-.5)/max(fwidth(tiles),vec2(.0001));
 float joint=min(edge.x,edge.y);
 float line=1.-smoothstep(.18,1.1,joint);
 float wet=1.-smoothstep(-.04,.033,p.y-uLevel-.034*mottle);
 vec3 tint=vTint*(.775+.37*mottle+.128*(grain-.5))*(1.-(.19*stonework+.31*paved)*line);
 tint=mix(tint,tint*vec3(.65,.735,.734),wet);
 tint=mix(tint,tint*vec3(.46,.66,.61),metal*smoothstep(.46,.77,mottle));
 float occ=shadowAt(p,n);
 vec3 fill=uSunColour*uSunStrength*max(0.,uSunDir.y)*.16+uSkyAmbient*.19;
 vec3 lamp=uNight*vec3(.94,.681,.384)*(.32+.63*max(0.,-n.y)+.23*abs(n.z));
 vec3 rgb=tint*(litWith(n,occ)+fill+lamp);
 vec3 h=normalize(v+uSunDir);
 float gloss=pow(max(0.,dot(n,h)),28.)*(1.-occ);
 rgb+=(.055+metal*.35+wet*.14)*gloss*uSunColour*uSunStrength;
 rgb+=metal*.23*pow(1.-min(abs(dot(n,v)),1.),3.)*uSkyAmbient;
 rgb+=uNight*metal*step(.5,vStuff.y)*vec3(1.,.62,.29);
 gl_FragColor=vec4(fogged(rgb,length(eye),v),1.);
}`;
export const surfaceVertex = /* glsl */ `
varying vec3 p;
void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const pond = /* glsl */ `
varying vec3 p;
uniform sampler2D uReflection;
uniform mat4 uReflectView;
uniform float uLevel,uReflecting,uLake;
void main(){
 vec3 eye=cameraPosition-p,v=normalize(eye);
 vec2 k=p.xz*mix(3.5,.63,uLake);
 float a=noise2(k+uClock*vec2(.46,.83));
 float b=noise2(k*2.3+vec2(uClock*.7,-uClock*.37));
 float c=noise2(k*5.13-a+uClock*.86);
 vec2 d=vec2(a+.38*c-.69,b-.5);
 vec3 n=normalize(vec3(d.x*.181,1.,d.y*.21));
 vec3 ray=reflect(-v,n);
 float occ=shadowAt(p,vec3(0.,1.,0.));
 vec3 light=litWith(n,occ);
 vec3 reflected=skyAt(vec3(ray.x,abs(ray.y),ray.z));
 if(uReflecting>.5&&abs(p.y-uLevel)<.001){
 vec4 clip=uReflectView*vec4(p,1.);
 vec2 uv=clip.xy/clip.w;
 vec3 sceneColour=texture2D(uReflection,clamp(uv+d*vec2(.027,.064),.002,.998),.43).rgb;
 reflected=mix(sceneColour,reflected,.098);
 }
 float fresnel=pow(1.-clamp(dot(v,n),.0,1.),3.);
 float rays=1.-smoothstep(.015,.091,abs(a-.68*b+.16*c-.28));
 vec3 bed=mix(vec3(.096,.357,.332),vec3(.051,.146,.178),uLake);
 vec3 under=bed*(.89+.14*b+.23*rays)*light;
 vec3 rgb=mix(under,reflected,.29+.53*fresnel);
 rgb+=vec3(.132,.331,.347)*uNight*(1.-.84*uLake)*(.7+.35*b);
 rgb+=pow(max(0.,dot(ray,uSunDir)),216.)*uSunColour*uSunStrength*(1.-occ);
 gl_FragColor=vec4(fogged(rgb,length(eye),v),.89+.11*max(fresnel,uLake));
}`;
// Height and launch time are sampled from a clock, including when seeking backwards.
const choreography = /* glsl */ `
uniform float uRhythm,uStop;
float headAt(float launch,float phase){
 if(launch>uStop)return 0.;
 if(uRhythm<.5)return 1.;
 float wave=.5+.5*cos(launch*1.94-12.56637*phase);
 if(uRhythm<1.5){
 float t=mod(launch+1.,14.);
 float curtain=smoothstep(7.,8.,t);
 return mix(.25+.75*wave,1.,curtain)*smoothstep(0.,1.2,t)*(1.-smoothstep(9.7,10.4,t));
 }
 return smoothstep(.09,.81,wave);
}`;
export const flowVertex = /* glsl */ `
uniform float uClock;
${choreography}
attribute vec4 aTime;
attribute vec3 aShape;
varying vec4 moment;
varying vec3 p,n;
varying float force;
void main(){
 moment=aTime;
 // A parcel of water retains the pressure it left the mouth with.
 force=headAt(uClock-aTime.x,aTime.z);
 vec3 pos=position;
 if(uClock-aTime.x<=uStop)pos.y-=aShape.x*(1.-force);
 pos.xz+=aShape.yz*sin(aTime.z*43.+aTime.x*11.-uClock*5.);
 n=mat3(modelMatrix)*normal;
 p=(modelMatrix*vec4(pos,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const stream = /* glsl */ `
varying vec4 moment;
varying vec3 p,n;
varying float force;
void main(){
 if(force<.025) discard;
 vec3 eye=cameraPosition-p,v=normalize(eye);
 float fall=moment.y,age=moment.x-uClock;
 float sheet=1.-step(.5,moment.w),plume=step(1.5,moment.w);
 float curtain=1.-step(-1.5,moment.w);
 float film=1.-step(-.5,moment.w)-curtain;
 float along=mix(dot(p.xz,vec2(.69,.72)),moment.z*3.,film);
 float bands=noise2(vec2(along*37.+moment.z*13.,age*5.6));
 float drop=noise2(vec2(along*71.+p.y*2.,age*22.+moment.z*37.));
 float s=abs(dot(normalize(n),v));
 float edge=pow(1.-clamp(s,0.,1.),2.);
 float spray=smoothstep(.19,.71,fall)*plume;
 float sparkle=smoothstep(.68,.87,drop);
 float white=.24+.33*bands+.31*drop+.25*edge+.38*plume;
 vec3 rgb=mix(vec3(.146,.409,.445),vec3(.94,.986,1.),clamp(white,0.,1.));
 rgb*=uSkyAmbient*1.42+uSunColour*uSunStrength*(.51+.29*edge)+uNight*vec3(.92,.896,.714);
 float streak=noise2(vec2(p.x*13.,age*3.7));
 rgb=mix(rgb,rgb*vec3(.42,.73,.79)+vec3(.35,.39,.4)*smoothstep(.41,.78,streak+.16*fall),curtain);
 rgb+=sparkle*.84;
 float alpha=.34+.34*drop+.25*edge+.14*plume-.31*sheet+.14*fall+.34*curtain;
 alpha*=(1.-spray*.82)*(1.-.49*film);
 alpha*=smoothstep(.14,.37,bands+.23*drop+.24*(1.-fall));
 gl_FragColor=vec4(fogged(rgb,length(eye),v),clamp(alpha,0.,.94)*smoothstep(.02,.16,force));
}`;
export const splashVertex = /* glsl */ `
uniform float uClock;
${choreography}
attribute vec4 aLife;
attribute vec4 aWave;
attribute float aRise;
varying vec2 at;
varying float opacity,kind;
void main(){
 // A ripple lies on the receiving surface. Drops and mist always face the eye.
 at=uv; kind=aWave.w;
 float t=fract(uClock*aLife.y+aLife.x);
 vec3 pos=position;
 float elapsed=t/aLife.y;
 float power=headAt(uClock-aWave.x-(aRise>0.?0.:elapsed),aWave.y);
 pos.y-=aRise*(1.-power);
 opacity=smoothstep(.04,.51,power);
 if(kind<.5)pos.xz+=uv*aWave.z;
 else {
 pos.xz+=aLife.zw*t;
 pos.y+=4.*aWave.z*t*(1.-t);
 opacity*=sin(t*3.141593);
 }
 vec4 view=modelViewMatrix*vec4(pos,1.);
 if(kind>.5)view.xy+=uv*aWave.z*(kind>1.5?.87:.073)*vec2(1.,1.52);
 gl_Position=projectionMatrix*view;
}`;
export const splash = /* glsl */ `
varying vec2 at;
varying float opacity,kind;
void main(){
 float r=length(at);
 if(r>1.||opacity<.002)discard;
 float f=noise2(at*9.1+uClock*1.9);
 float a;
 if(kind<.5){
 float crest=.5+.5*sin((r+f*.045)*29.-uClock*6.);
 a=(.67*smoothstep(.55,.94,crest)+.68*(1.-smoothstep(.15,.61,r+f*.18)))*(1.-r);
 }else if(kind<1.5)a=.88*(1.-smoothstep(.12,1.,r));
 else a=.113*(.34+f)*(1.-r);
 vec3 white=uSkyAmbient*1.42+uSunColour*uSunStrength*.64+uNight*vec3(1.,.94,.824);
 gl_FragColor=vec4(white,a*opacity);
}`;
