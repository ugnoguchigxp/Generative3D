/** Sun and eye directions are in the body's frame. As in 宇宙旅行,
 * extinction follows the slant path in the air; the tangent ray above
 * the limb sees exponentially less air with height and forward scattering. */
export const vertex = /*glsl*/ `
varying vec3 at;
varying vec3 up;
varying vec4 ink;
varying vec2 st;
void main(){
 at=position;up=normal;st=uv;ink=color;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const fragment = /*glsl*/ `
varying vec3 at;
varying vec3 up;
varying vec4 ink;
varying vec2 st;
uniform vec3 lightDir,eye,air;
uniform vec4 caster;
uniform float airDepth,airHeight,thin,solarAngle,solarRange,fillLight,exposure,shadow,clouds,drift,cloudShadow,shine,lights,clockTime,seed,grid,ringShade,opacity,polar,cloudOpacity;
uniform float contrast,relief,cloudHeight,seaIce;
uniform bool parallelView;
uniform sampler2D maskMap;
#ifdef EARTH_FILE
uniform sampler2D surfaceMap;
#endif
uniform highp sampler3D grainMap;
const float pi=3.14159265;
float field(vec3 p){return texture(grainMap,p/64.).r;}
float fbm(vec3 p){
 float t=0.,w=.54;
 for(int j=0;j<5;j++){
  t+=field(p)*w;
  p=2.07*p.yzx+vec3(7.34,3.32,13.21);w*=.48;
 }
 return t;
}
float overlap(float a,float b,float d){
 if(d>=a+b)return 1.;
 if(d<=abs(a-b))return b>=a?0.:1.-b*b/(a*a);
 float x=(d*d+a*a-b*b)/(2.*d);
 return clamp(1.-(a*a*acos(clamp(x/a,-1.,1.))+b*b*acos(clamp((d-x)/b,-1.,1.))-d*sqrt(max(0.,a*a-x*x)))/(pi*a*a),0.,1.);
}
float visible(vec3 p){
 if(caster.w<=0.)return 1.;
 vec3 v=caster.xyz-p;
 vec3 sun=lightDir*solarRange-p;
 float sep=atan(length(cross(v,sun)),dot(v,sun));
 float angle=asin(sin(solarAngle)*solarRange/length(sun));
 return mix(1.,overlap(angle,asin(min(1.,caster.w/length(v))),sep),shadow);
}
float lanes(float r){
 if(r<1.235||r>2.27)return 0.;
 float a=r<1.525?.29:r<1.95?.9:r<2.02?.075:r>2.208&&r<2.224?.12:.68;
 return a*(.91+.06*sin(r*200.)+.03*sin(r*416.))*opacity;
}
float veil(vec3 n){
 float s=sin(drift),c=cos(drift);
 n.xz=mat2(c,-s,s,c)*n.xz;
 vec3 p=n*vec3(4.8,7.,4.8)+seed;
 vec3 curl=vec3(field(p+11.),field(p+17.),field(p+31.))-.5;
 p+=curl*1.36;
 p.xz+=.52*sin(3.3*n.y+curl.y*1.2);
 float t=.64*fbm(p)+.28*fbm(p*4.75+curl*1.7)+.08*fbm(n*140.);
 t+=.053*cos(n.y*9.)-.028;
 float edge=.605-.31*clouds;
 return smoothstep(edge,edge+.16,t)*min(1.,clouds*3.6);
}
vec3 terrain(vec3 n,out float wet){
 vec3 rgb=ink.rgb;
 wet=0.;
 #ifdef EARTH
 float land=texture(maskMap,st).r;
 wet=1.-land;
 float hills=fbm(n*42.)-.49;
 float rough=fbm(n*190.)-.49;
 float ridges=abs(fbm(n*55.+3.)-.46);
 vec3 water=mix(vec3(.004,.035,.105),vec3(.012,.112,.213),.32+.4*fbm(n*9.)+hills);
 vec3 earth=rgb*(1.+relief*(hills*.88+rough*.62+.16-ridges));
 rgb=mix(water,earth,land);
 rgb=mix(rgb,vec3(.06,.33,.37),.58*land*(1.-land)*4.);
 #endif
 #ifdef EARTH_FILE
 rgb*=texture(surfaceMap,st).rgb;
 wet=smoothstep(.012,.055,rgb.b-rgb.r);
 rgb*=1.+relief*(fbm(n*42.)-.49)*.7;
 #endif
 #if defined(EARTH) || defined(EARTH_FILE)
 if(seaIce>0.){
 float edge=abs(n.y)+.08*(fbm(n*17.)-.5)+.018*sin(n.x*24.+n.z*9.);
 float ice=seaIce*smoothstep(.948,.994,edge)*wet;
 rgb=mix(rgb,vec3(.62,.76,.82),ice);
 wet*=1.-ice;
 }
 #endif
 #ifdef ROCK
 vec3 q=n*22.+seed;
 float pits=0.;
 for(int j=0;j<3;j++){
  vec3 g=floor(q);
  vec3 mid=vec3(field(g+.5),field(g+7.5),field(g+2.5))-.5;
  vec3 o=fract(q)-.5-.28*mid;
  float d=length(o)/(.19+.14*mid.y);
  pits+=(.33*exp(-pow(abs(d-1.)*4.,2.))-.3*(1.-smoothstep(.68,.96,d)))*(.45+.55*mid.x);
  q=q.zxy*2.41;
 }
 rgb*=1.+relief*(.6*(fbm(n*27.)-.49)+.33*(field(n*200.)-.5)+pits);
 #ifdef IO
 rgb*=.35+.65*smoothstep(.13,.2,field(n*33.+seed));
 #endif
 #ifdef EUROPA
 rgb*=1.-.5*(1.-smoothstep(.001,.012,abs(fbm(n*7.)-.46)));
 #endif
 #endif
 #ifdef BELTS
 vec3 p=n*vec3(8.,67.,8.)+seed;
 float wave=fbm(n*7.+p*.04);
 p.y+=wave*4.;
 float waves=.7*fbm(p+wave)+.3*fbm(p*4.);
 rgb*=1.+relief*(waves-.49)*.83;
 #endif
 return rgb;
}
void main(){
 vec3 n=normalize(up),v=parallelView?eye:normalize(eye-at);
 float mu=max(dot(v,n),.001);
 float rise=dot(n,lightDir);
 vec3 rgb;
 float alpha=1.;
 float behind=max(0.,-dot(v,lightDir));
 float phase=.64+.72*pow(behind,5.)+2.*pow(behind,30.);
 float h=airHeight;
 float low=sqrt(.63662*h);
 vec3 loses=air/max(.01,max(max(air.r,air.g),air.b));
 #ifdef SHELL
 vec3 p=at/vec3(1.,polar,1.);
 vec3 ray=normalize(v/vec3(1.,polar,1.));
 vec3 rim=p-dot(p,ray)*ray;
 float above=length(rim)-1.;
 if(above<-.00085)discard;
 float along=airDepth*sqrt(6.283185/h)*exp(-above/h);
 float sun=dot(normalize(rim),lightDir);
 float twilight=sqrt(2.*h);
 vec3 pass=exp(-airDepth*loses/max(low,sun+twilight*.6));
 float band=(1.-exp(-along))*smoothstep(-1.6*twilight,twilight+.15,sun);
 rgb=air*phase*band*pass*exposure*visible(rim);
 #ifdef STAR
 rgb=air*(exp(-above/h)*.46+exp(-above/(h*3.))*.06)*airDepth*exposure;
 #endif
 rgb*=1.-smoothstep(.09,.139,above);
 #elif defined(RING)
 float ray=dot(at,lightDir);
 vec3 scaled=at/vec3(1.,polar,1.);
 float dist=length(cross(scaled,normalize(lightDir/vec3(1.,polar,1.))));
 float pass=ray<0.?smoothstep(.98,1.02,dist):1.;
 rgb=ink.rgb*(.34+.6*sqrt(abs(lightDir.y)))*mix(1.,pass,ringShade)*exposure+ink.rgb*fillLight;
 alpha=lanes(length(at));
 #elif defined(STAR)
 float flame=fbm(n*7.+clockTime*.018);
 rgb=mix(vec3(.94,.22,.014),vec3(1.,.9,.42),.52*flame+.48*fbm(n*96.+flame));
 rgb*=exposure*(.66+.64*sqrt(mu));
 #else
 float seen=visible(at);
 #ifdef RINGED
 if(abs(lightDir.y)>.0001){
 float d=-at.y/lightDir.y;
 if(d>0.)seen*=1.-ringShade*lanes(length(at+d*lightDir));
 }
 #endif
 float wet;
 vec3 base=terrain(n,wet);
 float cloud=0.,shade=0.;
 if(clouds>0.){
 cloud=veil(n)*cloudOpacity;
 shade=veil(normalize(n+lightDir*cloudHeight/max(.15,rise)))*cloudShadow*cloudOpacity;
 }
 base*=1.-.76*shade;
 base=mix(base,vec3(.84,.89,.93),cloud*.95);
 float across=sqrt(rise*rise+low*low);
 float path=airDepth/sqrt(mu*mu+low*low);
 vec3 direct=exp(-airDepth*loses/across);
 vec3 kept=exp(-path*loses);
 float day=smoothstep(-thin,thin,rise)*pow(max(.001,rise+.48*thin),.69);
 vec3 sky=air*phase*(1.-exp(-path))*smoothstep(-sqrt(2.*h)-thin,.36,rise);
 sky*=exp(-airDepth*loses/max(low,rise+sqrt(2.*h)));
 float spec=pow(max(0.,dot(normalize(lightDir+v+vec3(.00001)),n)),225.)*shine*wet*(1.-cloud)*smoothstep(0.,.2,rise);
 rgb=base*fillLight+exposure*seen*((day*1.48*base+spec)*direct*kept+sky);
 #if defined(EARTH) || defined(EARTH_FILE)
 rgb+=vec3(1.,.62,.21)*lights*(1.-cloud)*(1.-wet)*smoothstep(.72,.87,field(n*212.))*smoothstep(.42,.68,field(n*33.))*(1.-smoothstep(-.16,.03,rise));
 #endif
 rgb=pow(max(rgb,vec3(0.)),vec3(contrast));
 if(grid>0.){
 vec2 uv=st*vec2(12.,6.);
 vec2 d=abs(fract(uv+.5)-.5)/max(vec2(.00001),fwidth(uv));
 rgb=mix(rgb,vec3(.56,.78,.9),grid*.52*(1.-smoothstep(.25,1.,min(d.x,d.y))));
 }
 #endif
 gl_FragColor=vec4(rgb,alpha);
 #include <colorspace_fragment>
 #ifdef SHELL
 vec3 glow=gl_FragColor.rgb;
 float a=clamp(max(glow.r,max(glow.g,glow.b)),.00001,1.);
 gl_FragColor=vec4(glow/a,a);
 #endif
}`;
