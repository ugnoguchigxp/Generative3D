import { stuffs } from "../../algorithms/house/stuffs";
import { pavingGlsl, surfaceGlsl } from "../paths/surfaces";
import { square } from "../town/cobbles";
import { LAMPS, lampsGlsl } from "../grounds/lamps";

/** The roads use the town's fan-set granite and path materials. Turn the slopes of
 * individual stones back into the world, including at curves and on the diagonal bond. */
export const roadSurface = /* glsl */ `
${lampsGlsl}
${surfaceGlsl}
${pavingGlsl.stones}
${pavingGlsl.tiles}
${pavingGlsl.earth}
uniform sampler2D uGrime;
varying vec3 vWorld,vNormal,vTint;
varying vec2 vGrain;
flat varying vec2 vStuff;
varying float vOpen;
struct Ground { vec3 colour; vec3 n; float wet; float rough; };
#define uLamps uNight
#define uSunlight (uSunColour*uSunStrength)
vec2 tangent;
vec2 wayAt(float x){return tangent;}
float poolAt(vec2 p,float broad,float wet){
	return smoothstep(.47,.64,fbm2(p*vec2(.33,.58)+4.)*.8+.2*broad)*smoothstep(.14,.8,wet);
}
${square}
void main(){
	vec3 at=vWorld+uBase;
	vec2 p=vGrain;
	lookFrom(p);
	vec2 a=dFdx(p), b=dFdy(p);
	tangent=normalize((dFdx(vWorld.xz)*b.y-dFdy(vWorld.xz)*a.y)*sign(a.x*b.y-a.y*b.x));
	vec2 across=vec2(-tangent.y,tangent.x);
	float edge=clamp(1.-vOpen,0.,1.);
	float wet=uWet*(1.-roofedAt(at))*(1.-uCover);
	vec4 dirt=texture2D(uGrime,p/3.3);
	vec4 broad=texture2D(uGrime,p/17.+.31);
	int kind=int(vStuff.x);
	vec3 rock;
	vec2 slope;
	float gloss;
	float film;
	bool water=kind==${stuffs.indexOf("water")};
	if(water){
		float t=uClock*.46;
		float ripples=noise2(p*vec2(2.4,5.6)+vec2(t,-t))-.5;
		float broadWave=noise2(p*.93-t*.44)-.5;
		slope=vec2(.083*ripples+.06*broadWave,.21*ripples-.04*broadWave);
		slope*=1.-.85*smoothstep(.05,.52,max(length(a),length(b)));
		rock=vTint;
		gloss=.19;
		film=1.;
	}else if(vStuff.y>210.){
		Ground floor_=squareAt(p,vec2(ds,du),6.,2.,wet);
		rock=floor_.colour*1.11;
		slope=floor_.n.xz;
		film=floor_.wet;
		gloss=mix(.04,.18,1.-floor_.rough);
	}else{
		Surface mat;
		if(kind==${stuffs.indexOf("earth")}) mat=earthPaving(p,p.y,edge);
		else if(kind==${stuffs.indexOf("brick")}) mat=tilesPaving(p,p.y,edge);
		else mat=stonesPaving(p,p.y,edge);
		float pool=poolAt(p,broad.b,wet);
		slope=-mat.tilt*(1.-.85*pool)+(dirt.gr-.5)*.038;
		rock=pow(max(mat.colour/.44,vec3(.01)),vec3(1.65))*vTint*.69;
		rock*=.64+.52*dirt.r+.47*(broad.r-.35);
		if(kind==${stuffs.indexOf("tile")}){
			// The dark double rule and lozenges belong to the paving, so that
			// seams, standing water, shade and winter cover cross the pattern.
			float w=clamp(max(length(a),length(b)),.002,.14);
			float y=abs(abs(p.y)-.28);
			float diamonds=abs(fract(p.x/.38)-.5)*.38+y;
			float black=1.-smoothstep(.156-w,.156+w,diamonds);
			black-=1.-smoothstep(.056-w,.056+w,diamonds);
			black+=1.-smoothstep(.027-w,.027+w,abs(y-.231));
			rock*=mix(vec3(1.26),vec3(.18,.25,.28),clamp(black,0.,1.));
		}
		film=wet*mix(clamp(.35+.55*mat.mirror,.15,.92),1.,pool);
		gloss=mat.gloss;
	}
	rock*=1.-.38*edge;
	vec3 n=normalize(vNormal+vec3(tangent.x*slope.x+across.x*slope.y,0.,tangent.y*slope.x+across.y*slope.y));
	vec3 eye=cameraPosition-vWorld;
	float dist=length(eye);
	vec3 view=eye/dist;
	float shade=shadowAt(vWorld,vNormal);
	vec3 light=litWith(n,shade)+lampsOn(at,n);
	vec3 colour=rock*light;
	vec3 ray=reflect(-view,n);
	vec3 sky=skyAt(vec3(ray.x,abs(ray.y),ray.z));
	float skim=pow(1.-clamp(dot(n,view),0.,1.),4.);
	float sun=pow(max(dot(n,normalize(uSunDir+view)),0.),mix(36.,120.,film));
	colour=mix(colour*(1.-.34*film),sky*.69,film*(.07+.57*skim)*(1.-.56*shade));
	colour+=uSunColour*uSunStrength*(1.-shade*uShadowStrength)*sun*(.36*gloss+.6*film);
	if(film>.01){
		// A row of lanterns leaves individual broken reflections. The long
		// axis of each one points towards its own foot on the stones.
		float shine=0.;
		for(int k=0;k<${LAMPS};k++){
			vec3 off=lampTo(k,at);
			float near=lampNear(uLampAt[k],off);
			if(near<=0.) continue;
			vec3 halfWay=normalize(view+normalize(off));
			vec2 delta=halfWay.xz-n.xz;
			vec2 run=off.xz/max(.001,length(off.xz));
			float along=dot(delta,run), crosswise=dot(delta,vec2(run.y,-run.x));
			shine+=near*exp(-18.*along*along-179.*crosswise*crosswise);
		}
		colour+=uLampColour*film*shine*1.95;
	}
	if(!water)colour=mix(colour,light*vec3(.86,.87,.89),uCover*(1.-roofedAt(at))*(.46+.48*edge));
	gl_FragColor=vec4(fogged(colour,dist,view),1.);
}
`;
