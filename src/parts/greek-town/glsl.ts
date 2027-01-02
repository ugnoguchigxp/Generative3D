import { stuffs, type HouseStuff } from "../../algorithms/house/stuffs";
import { groundNoise } from "../climate/glsl";
import { grassColours, grassFloor } from "../grass/glsl";
import { masonryGlsl } from "../masonry/glsl";

const id = (s: HouseStuff) => stuffs.indexOf(s);
export const varyings = `
 varying vec2 vBoard;
 varying vec3 vSite;
 varying vec3 vFinish;
 varying float vKind;
 varying float vPattern;
`;
export const grain = /* glsl */ `
float hash(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
${groundNoise}
`;
export const textures = /* glsl */ `
${varyings}
${grain}
${grassColours}
${grassFloor}
${masonryGlsl}
float band(float d,float r,float px){
 return 1.-smoothstep(r,r+max(.0001,px),abs(d));
}
float damp;
vec3 finish(out float bump){
 vec2 p=vBoard;
 float px=max(.0001,max(fwidth(p.x),fwidth(p.y)));
 int kind=int(vKind+.5);
 int pattern=int(vPattern+.5);
 vec3 color=vFinish;
 bump=0.;
 damp=0.;
 if(kind==${id("rubble")}||kind==${id("ashlar")}){
 Masonry m;
 if(kind==${id("rubble")})m=rubble(p*.69,px*.69);
 else m=ashlar(p,vec2(1.05,.45),.011,px);
 vec2 at=vec2(vSite.x+.72*vSite.z,vSite.y-.44*vSite.z);
 float pits=fbm2(at*41.);
 float veins=fbm2(vec2(at.x*1.4,at.y*4.9)+fbm2(at*3.)*1.85);
 float patina=smoothstep(.62,.85,veins+.27*(pits-.5));
 color*=mix(vec3(1.),m.colour/GRANITE,.74)*(1.-.32*m.joint);
 color*=1.+.21*(pits-.5)*distinct(.05,px)+.24*(veins-.5);
 color=mix(color,vec3(.53,.434,.31),patina*.46);
 float worn=smoothstep(.6,.77,pits*.36+veins*.64);
 color*=1.-.14*worn-.23*m.joint*patina;
 bump=m.relief*(1.-.47*worn)+.004*veins+.0023*pits-worn*.003;
 if(pattern==1){
   float spout=abs(mod(p.x-2.+1.75,3.5)-1.75);
   float stripes=fbm2(vec2(p.x*17.,vSite.y*2.));
   float wet=1.-smoothstep(.15,.66,spout+.54*(stripes-.5)+.29*(patina-.27));
   if(vSite.z<31.5){
    damp=wet*(1.-smoothstep(1.27,1.67,vSite.y+.26*(stripes-.5)));
   }else{
    float puddle=length(vec2(spout*.8,(vSite.z-32.)*.61));
    damp=1.-smoothstep(.42,.84,puddle+.76*(veins-.5)+.33*(stripes-.5));
   }
   color=mix(color,color*vec3(.59,.667,.665),damp*(.86+.24*stripes));
 }
 } else if(kind==${id("clay")}){
 vec2 tile=p/vec2(.43,.381);
 tile.x+=.08*hash(vec3(floor(tile.y),0.,.5));
 float visible=distinct(.25,px);
 float ridge=pow(abs(2.*fract(tile.y)-1.),7.);
 float end=smoothstep(.86,1.,fract(tile.x));
 float dust=fbm2(vSite.xz*3.2);
 color*=1.+.28*(dust-.5)+visible*(.37*(hash(vec3(floor(tile),1.))-.5)+.063*ridge-.31*end);
 bump=visible*(ridge*.013-end*.015)+.004*dust;
 }else if(kind==${id("timber")}||kind==${id("planks")}){
 float ring=p.y+.042*fbm2(p*vec2(1.8,6.));
 float lines=fbm2(vec2(p.x*3.,ring*92.));
 float streaks=fbm2(vec2(p.x*1.9,ring*13.));
 float silver=smoothstep(.44,.76,streaks*.6+fbm2(p*vec2(.7,3.8))*.4);
 float cracks=smoothstep(.69,.83,lines*.7+streaks*.3)*distinct(.06,px);
 color=mix(color,vec3(.695,.591,.45),silver*.48);
 color*=.98+.38*(streaks-.5)+distinct(.06,px)*.57*(lines-.5)-.46*cracks;
 bump=lines*.002+streaks*.002-cracks*.004;
 }else if(kind==${id("plaster")}){
 vec2 wall=vec2(vSite.x+vSite.z,vSite.y);
 float spots=fbm2(wall*2.1);
 float worn=fbm2(wall*11.);
 float mottling=fbm2(wall*.47);
 float lime=spots*.42+worn*.28+mottling*.3;
 float rain=fbm2(wall*vec2(14.,1.5)+spots*.34);
 float fine=noise2(wall*94.);
 float foot=1.-smoothstep(.49,1.65,vSite.y+.42*(spots-.5));
 float loss=lime+.064*(fine-.5)-.084*foot+.12*(rain-.5);
 float lost=1.-smoothstep(.28,.316,loss);
 float trail=smoothstep(.58,.77,rain)*(.22+.78*foot);
 color*=1.+.52*(lime-.5)-.164*foot-.213*trail;
 color=mix(color,vec3(.926,.843,.698),band(loss-.321,.009,.006)*.54);
 color=mix(color,vec3(.568,.427,.298)*(.84+.32*worn),lost*.93);
 color*=1.-.13*max(0.,1.-abs(vSite.y-2.91)*3.)*(1.-step(3.2,vSite.y));
 bump=.008*worn+.007*spots-lost*.011+.002*fine;
 }else if(kind==${id("paint")}){
 vec2 wall=vec2(vSite.x+vSite.z,vSite.y-vSite.z*.52);
 float chips=fbm2(wall*31.);
 float pigment=fbm2(wall*3.4);
 color=mix(color,vec3(.805,.704,.581),smoothstep(.72,.82,chips*.60+pigment*.4)*.69);
 color*=1.+.21*(pigment-.5)+.11*(chips-.5);
 bump=.0025*chips;
 }else if(kind==${id("tile")}){
 if(pattern>0){
  float h=p.y;
  vec3 ink=vec3(.223,.169,.143);
  float repeats=pattern==1?12.:16.;
  vec2 motif=vec2((fract(p.x*repeats)-.5)*2.,(h-.502)*7.9);
  float key=pattern==1?abs(motif.x)+abs(motif.y):length(motif);
  float leaf=band(key-.79,.076,px*9.)+band(key,.24,px*9.);
  float border=max(band(abs(h-.502)-.158,.012,px),band(abs(h-.502)-.205,.006,px));
  float rims=max(band(h-.915,.027,px),band(h-.112,.036,px));
  if(pattern==2) color=mix(color,ink,1.-band(h-.502,.202,px));
  if(pattern==3) color=mix(color,ink,band(h-.502,.189,px));
  vec3 dye=pattern==3?vec3(.849,.479,.236):ink;
  color=mix(color,dye,clamp(max(leaf,border),0.,1.)*distinct(.095,px));
  color=mix(color,ink,rims);
 }
 float grit=fbm2(vec2(vSite.y*74.,(vSite.x+vSite.z)*6.));
 color*=.91+.204*grit;
 bump=grit*.0013;
 }else if(kind==${id("cloth")}){
 if(pattern>0){
  vec3 trim=color.g>.62?vec3(.462,.181,.105):vec3(.934,.783,.476);
  float hem=min(p.y,1.-p.y);
  float edge=min(p.x,1.-p.x);
  float stripe=max(band(hem-.032,.007,px),band(hem-.153,.009,px));
  vec2 cell=vec2(2.*fract(p.x*8.)-1.,(hem-.09)*18.);
  float knot=band(abs(cell.x)+abs(cell.y)-.81,.116,px*9.);
  float body=0.;
  if(pattern==1){
   vec2 a=fract(p*vec2(4.,6.))-.5;
   body=band(abs(a.x)+abs(a.y)-.253,.031,px*5.)+.6*band(length(a),.069,px*4.);
  }else if(pattern==2)body=band(fract(p.x*7.)-.5,.055,px*7.);
  else body=band(abs(edge-.14)-.037,.011,px);
  float mark=max(max(stripe,knot),max(band(edge-.047,.012,px),step(.18,hem)*body*.64));
  color=mix(color,trim,mark*distinct(.067,px));
 }
 float thread=sin(p.y*452.)*sin(p.x*497.);
 color*=1.+.054*thread*distinct(.027,px)+.22*(fbm2(p*8.)-.5);
 bump=.001*thread*distinct(.025,px);
 }else if(kind==${id("water")}){
 float r=length(vec2(mod(p.x-2.+1.75,3.5)-1.75,vSite.z-30.72));
 float waves=fbm2((vSite.z>100.?vSite.xz:p)*vec2(13.,27.));
 float ring=cos(r*75.+waves*2.)*(1.-smoothstep(.06,.73,r));
 bump=waves*.009+ring*.0028;
 color=mix(color,vec3(.68,.847,.796),.18+.19*ring+.186*(waves-.5));
 }else{
 float grains=fbm2(p*14.);
 float rough=kind==${id("leaves")}?.48:kind==${id("earth")}?.28:.16;
 color*=1.+rough*(fbm2(p*.85)+grains-1.);
 if(kind==${id("earth")} && pattern==0 && vSite.z < -20.){
 vec2 field=vSite.xz;
 float broad=fbm2(field*.148);
 float bed=fbm2(field*.72+3.3*broad);
 float grit=fbm2(field*26.);
 float dry=fbm2(field*3.3);
 float verge=smoothstep(.37,.59,.48*broad+.32*bed+.2*dry+.18*(grit-.5));
 vec3 cover=mix(vec3(.37,.393,.213),vec3(.72,.637,.37),smoothstep(.28,.7,bed+.25*(dry-.5)));
 color=mix(color,grassFloor(cover,field,px),verge);
 color*=.92+.46*(bed-.5)+.26*(grit-.5)+.32*(dry-.5);
 bump+=.048*bed+.016*dry+.003*grit;
 }
 bump+=grains*.015*rough;
 }
 return sRGBTransferEOTF(vec4(color,1.)).rgb;
}
`;
export const fittings = /* glsl */ `
vec2 surfaceUV = vec2(vLocal.x+vLocal.z*.66,vLocal.y-vLocal.z*.31)+vOrigin;
float fleck = fbm2(surfaceUV*92.);
float shade = fbm2(surfaceUV*8.);
float mineral = fbm2(surfaceUV*vec2(3.,17.) + shade*1.36);
float raised = (fleck-.5)*.0015;
vec3 tone = paint * (1.+.17*(shade-.5)+.135*(fleck-.5));
if (metalness > 0.3) {
 float oxide = smoothstep(.43,.74,shade*.5+mineral*.32+fleck*.18);
 tone=mix(tone,vec3(.31,.492,.438),oxide*.31);
 tone*=.97+.27*(mineral-.5);
 raised+=mineral*.0014;
} else if (paint.g>.59 && vLocal.y<2.62) {
 float cut = abs(fract(vLocal.y*2.3)-.5);
 float lip=1.-smoothstep(.003,.009+fwidth(vLocal.y),cut);
 float wear=1.-smoothstep(.01,.245,vLocal.y+.06*(shade-.5));
 tone*=1.+.22*(mineral-.5)-.135*lip;
 tone=mix(tone,vec3(.541,.441,.326),wear*.45);
 raised+=mineral*.004-lip*.0019;
}
diffuseColor.rgb*=sRGBTransferEOTF(vec4(tone,1.)).rgb;
`;
// A broad sky reflection for the cast metal in scenes without an environment map.
export const bronzeReflection = /* glsl */ `
#if NUM_HEMI_LIGHTS > 0 && !defined(USE_ENVMAP)
 if (metalness > 0.3) {
  vec3 bounce = reflect(-geometryViewDir,normal);
  vec3 sky = getHemisphereLightIrradiance(hemisphereLights[0],bounce);
  float edge = pow(1.-saturate(dot(geometryViewDir,normal)),4.);
  vec3 sheen = mix(vec3(.04),diffuseColor.rgb,metalness);
  reflectedLight.indirectSpecular += sky * mix(sheen,vec3(.35),edge) * .39;
 }
#endif
`;
export const relief = /* glsl */ `
 vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
 vec3 tangentX=cross(dy,normal), tangentY=cross(normal,dx);
 float scaleAt=dot(dx,tangentX);
 vec3 delta=tangentX*dFdx(raised)+tangentY*dFdy(raised);
 normal=normalize(normal-sign(scaleAt)*delta/max(abs(scaleAt),1e-7));
`;
export const lustre = /* glsl */ `
 int materialKind=int(vKind+.5);
 if(materialKind==${id("iron")}){
  roughnessFactor=.35;
  metalnessFactor=.31;
 } else if(materialKind==${id("lamp")}){
  totalEmissiveRadiance+=vPattern>.5?vec3(1.53,.25,.012)*(.51+.85*noise2(vSite.xy*27.)):vec3(2.8,1.23,.29);
 } else if(materialKind==${id("tile")}){
  roughnessFactor=.42;
 } else if(materialKind==${id("water")}){
  roughnessFactor=.17;
  float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
  totalEmissiveRadiance+=vec3(.21,.31,.39)*rim;
 } else if(damp>0.){
  roughnessFactor=mix(.8,.32,damp);
  float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
  totalEmissiveRadiance+=vec3(.13,.176,.2)*rim*damp;
 } else if(materialKind==${id("paint")} || materialKind==${id("timber")}){
  roughnessFactor=.71;
 }
`;
