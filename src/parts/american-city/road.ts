/** Road paint is part of the asphalt. Ramps, bars and stop lines all use the same distances. */
import type { Streets } from "../../algorithms/american-city";
import {
	carriageway,
	HALF,
	subway,
} from "../../algorithms/american-city/street";
import { surfaceGlsl } from "../paths/surfaces";
import { asphaltGlsl } from "../paths/asphalt";
import { lampsGlsl } from "../grounds/lamps";
import { wetGlsl } from "../grounds/lying";

export const roadVertex = /* glsl */ `
varying vec3 at;
void main(){
 at=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;

export function roadFragment(roads: Streets, light: string, overhead: string) {
	const { x0, x1, z0, z1 } = subway(roads);
	const both = (avenue: boolean) => {
		const { half, lanes, stripe, pitch, centre, stop } = carriageway(
			roads,
			avenue,
		);
		return (
			"Section(" +
			[half, lanes, stripe, pitch, centre, stop]
				.map((x) => x.toFixed(6))
				.join(", ") +
			")"
		);
	};
	return /* glsl */ `
${light}
${overhead}
${wetGlsl}
${lampsGlsl}
${surfaceGlsl}
${asphaltGlsl}
varying vec3 at;
struct Section{float span;float lanes;float stripe;float pitch;float centre;float stopAt;};
const Section avenue=${both(true)};
const Section street=${both(false)};
// A cast iron cover in a square cut, with two keyholes and raised concentric rings.
vec3 iron(vec3 under,vec2 q){
 float r=length(q);
 float rim=1.-smoothstep(.394-pixel,.396+pixel,r);
 float frame=band(r,.364,.387,pixel);
 float rib=joints(r,.062,.005,pixel);
 float stud=joints(dot(q,vec2(.707,.707)),.041,.004,pixel)*joints(dot(q,vec2(.707,-.707)),.041,.013,pixel);
 float nick=1.-smoothstep(.016-pixel,.017+pixel,length(vec2(abs(q.x)-.282,q.y)));
 float cut=1.-smoothstep(.54-pixel,.55+pixel,max(abs(q.x),abs(q.y)));
 vec3 metal=vec3(.185,.178,.17)*(.59+.44*rib+.49*stud+.5*frame-.54*nick);
 metal*=1.-.74*band(r,.346,.364,pixel);
 return mix(under*(1.-.23*cut),metal,rim);
}
void main(){
 if(at.x>${x0.toFixed(6)}&&at.x<${x1.toFixed(6)}&&at.z>${z0.toFixed(6)}&&at.z<${z1.toFixed(6)})discard;
 vec2 d=at.xz-vec2(${(roads.avenue / 2).toFixed(6)},${(roads.street / 2).toFixed(6)});
 // Nearest of the parallel streets, also across the next intersection.
 vec2 span=vec2(street.pitch,avenue.pitch);
 vec2 off=d-span*clamp(floor(d/span+.5),-1.,1.);
 bool north=abs(off.x)-avenue.span<abs(off.y)-street.span;
 Section way=street;
 if(north)way=avenue;
 vec2 p=north?vec2(d.y,-off.x):vec2(d.x,off.y);
 lookFrom(north?d.yx:d.xy);
 float s=north?off.y:off.x;
 float u=p.y, side=abs(u);
 float past=abs(s)-way.centre;
 float crossWidth=${HALF.toFixed(3)};
 float gutter=way.span-.32;
 float edge=way.span-2.;
 float width=edge/way.lanes;
 float lane=(floor(side/width)+.5)*width;
 bool approach=s*u<0.;
 float open=1.-smoothstep(gutter-du,gutter+du,side);
 // A pair of white lines joined by bars across every lane. No floating decal.
 float outside=abs(past);
 float bars=joints(u+gutter+.5*way.stripe,way.stripe,.278,du);
 float ladder=max(bars,smoothstep(crossWidth-.125-ds,crossWidth-.125+ds,outside))*(1.-smoothstep(crossWidth-ds,crossWidth+ds,outside))*open;
 float beyond=smoothstep(way.stopAt-.15-ds,way.stopAt-.15+ds,abs(s));
 float stop=band(abs(s),way.stopAt-.21,way.stopAt+.21,ds)*band(side,.22,edge,du);
 float yellow=band(side,.049,.177,du)*beyond;
 float white=band(side,edge-.065,edge+.065,du);
 if(way.lanes>1.){
 float dash=joints(abs(s)-way.stopAt-1.6,8.,1.52,ds);
 float divider=clamp(floor(side/width+.5),1.,way.lanes-1.)*width;
 white=max(white,band(side,divider-.068,divider+.068,du)*dash);
 }
 // Arrows point towards the stop bar, in the lanes for approaching traffic.
 float head=abs(s)-way.stopAt-2.5;
 float lateral=abs(side-lane);
 float arrow=band(head,0.,1.7,ds)*(1.-smoothstep(.42*head-du,.42*head+du,lateral));
 arrow=max(arrow,band(head,1.65,4.65,ds)*(1.-smoothstep(.127-du,.127+du,lateral)));
 if(approach&&side<edge)white=max(white,arrow);
 white=max(white*beyond,approach?stop:0.);
 float scrape=noise2(at.xz*15.)*.27+noise2(at.xz*4.7)*.73;
 float tyre=band(abs(side-lane),.48,1.01,du)*step(side,edge);
 float worn=1.-(.23+.61*middling)*smoothstep(.6-.118*tyre,.807-.093*tyre,scrape);
 float mark=max(white,ladder)*worn;
 bool junction=abs(off.x)<avenue.span&&abs(off.y)<street.span;
 vec3 paint=yellow>0.?vec3(.89,.63,.19):vec3(.88,.875,.8);
 // In the centre use continuous coordinates on the same slab across both streets.
 Surface road=asphaltAt(junction?d:p,lane,step(side,edge)*smoothstep(-4.,1.,past),white*worn,max(yellow,ladder*worn),paint);
 vec3 base=road.colour;
 if(!junction&&side>gutter-du){
 Surface apron=gutterAt(vec2(p.x-6.2,u),gutter,1.);
 base=mix(base,apron.colour,(1.-open)*(1.-smoothstep(way.span,way.span+.09,side)));
 }
 float grit=.55*noise2(at.xz*49.)+.45*noise2(at.xz*116.);
 float dust=(grit-.5)*(1.-smoothstep(.014,.067,pixel));
 base*=.91+.42*dust+.16*(fbm2(at.xz*.69)-.5);
 // Sealed utility cut from the manhole to the kerb and a narrower repair parallel to the avenue.
 vec2 q=off-vec2(-2.36,.71);
 float split=max(abs(q.y)-.392,abs(q.x+.5*(avenue.span-2.36))-.5*(avenue.span-2.36));
 float trench=max(abs(off.x+avenue.span-1.29)-.37,abs(off.y+street.centre+7.32)-8.71);
 float seam=min(split,trench)+.105*(scrape-.5);
 float resurfaced=1.-smoothstep(-pixel,pixel,seam);
 float bitumen=1.-smoothstep(.022,.047+pixel,abs(seam));
 base*=1.-(.265*resurfaced+.32*bitumen*middling)*(1.-.91*max(mark,yellow));
 base*=1.-.27*smoothstep(way.span-.65,way.span,side);
 if(junction)base=iron(base,off-vec2(-2.36,.71));
 if(!junction&&side<edge&&past>4.){
 vec2 cover=vec2(mod(p.x+2.,23.)-11.5,u-.72);
 if(max(abs(cover.x),abs(cover.y))<.75)base=iron(base,cover);
 }
 vec3 ray=cameraPosition-at;
 vec3 view=normalize(ray);
 vec3 n=vec3(0.,1.,0.);
 float shade=shadowAt(at,n);
 vec3 sun=litWith(n,shade);
 vec3 seen=base*(sun+lampsOn(at,n));
 float glint=pow(max(0.,normalize(view+uSunDir).y),55.);
 seen+=uSunColour*uSunStrength*glint*(1.-shade)*(.24*road.gloss+.1*mark);
 seen=mix(seen,vec3(.83,.84,.85)*sun,uCover*.81);
 // Reflecting paint remains visible through the wet sheen.
 vec3 wet=wetted(seen,at,n,view,pixel,.65*road.mirror,1.,0.,0.);
 seen=mix(wet,seen*.89,uWet*.52*max(mark,yellow));
 gl_FragColor=vec4(fogged(seen,length(ray),view),1.);
}`;
}
