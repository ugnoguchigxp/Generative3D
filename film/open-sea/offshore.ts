import { TILE, tiledNoiseGlsl } from "../../src/parts/noise";
import { waterGlsl, waterKinds, waveGlsl } from "../../src/parts/waters";
import type { Water } from "../../src/parts/waters/kinds";
import { ocean } from "../../src/themes/flight/ground";
import { swellGlsl } from "../../src/themes/flight/heights";

// Flight's open sea, in the smaller reaches seen from the deck. Reduce
// height and wavelength together, and time by the square root of length.
export const scale = 4;
const long = 12;
const tau = 2 * Math.PI;
export const sea: Water = {
	...waterKinds.sea,
	glitter: 0.83,
	deep: [0.003, 0.026, 0.048],
	ripples: { ...waterKinds.sea.ripples, calm: 0.005, gust: 0.011 },
};
// The flight gathers whitecaps over previous frames. Film seeks directly
// to any frame, so foam comes from the hull and shore at this instant.
delete sea.foam;

const waves = ocean.swell.map(({ n: [x, z], a, s }, i) => {
	const k = tau / TILE;
	const low = Math.exp(-2 * s);
	const amplitude = (2 * a) / (1 - low);
	const speed = Math.sqrt(9.81 * k * Math.hypot(x, z));
	const level = (p: number) =>
		amplitude * (Math.exp(s * (Math.sin(p) - 1)) - (1 + low) / 2);
	// Account for the narrow crests, so tide heights refer to mean water.
	let mean = 0;
	for (let j = 0; j < 32; j++) mean += level((j * tau) / 32) / 32;
	return {
		mean,
		at: (u: number, v: number, t: number) =>
			level((x * u + z * v) * k * long - speed * t * Math.sqrt(long) + i * 1.7),
	};
});
const mean = waves.reduce((v, w) => v + w.mean, 0);
export function wave(x: number, z: number, t: number) {
	return (waves.reduce((v, w) => v + w.at(x, z, t), 0) - mean) / long;
}

const common = `
varying vec2 laid;
const float windScale = ${scale.toFixed(1)};
const float swellScale = ${long.toFixed(1)};
#define uTime (second * sqrt(swellScale))
float force(){return min(1.3,swell*1.14);}
`;
export const displacement = `
${common}
attribute float spacing;
${waveGlsl(sea)}
${swellGlsl("swellOf", (l) => `smoothstep(3.,6.,${l}/size)`)}
vec3 displace(vec3 pos) {
 laid = pos.xz + cameraPosition.xz;
 vec3 shift = waveShift(laid*windScale,spacing*windScale,force())/windScale;
 float height = swellOf(laid*swellScale,spacing*swellScale).x;
 float fade = 1.-smoothstep(65.,215.,length(pos.xz));
 float longWave = (height-(${mean.toFixed(6)}))*swell/swellScale;
 return vec3(laid.x,pos.y+fade*longWave,laid.y) + fade*shift*vec3(${sea.chop},1.,${sea.chop});
}
`;
export const surface = `
${common}
#define uCam (cameraPosition * windScale)
uniform float uNight, sunStrength;
${tiledNoiseGlsl(TILE)}
vec3 noised(vec2 p,int m){return noisedIn(p,m,ivec2(0));}
float shows(float l,float pixel){return 1.-smoothstep(.15,.35,pixel/l);}
vec3 sunLight(){return light * sunStrength;}
vec3 skyLight(){return mix(horizon,top,.58);}
vec3 bedAt(vec2 p,float depth,float pixel){return deep;}
vec3 mirrored(vec3 r){
 float clouds=mist(r.xz/(r.y+.1)*vec2(1.008,2.52)+vec2(second*.01232,0.));
 vec3 sky=mix(horizon,top,smoothstep(0.,.73,r.y));
 return mix(sky,horizon*1.12,.64*smoothstep(.37,.73,clouds));
}
${swellGlsl("swellAt", (l) => `shows(${l},size)`)}
${waterGlsl(sea)}
vec3 openSea(vec3 view, float dist) {
 Wet w;
 w.at=here.xz*windScale;
 w.laid=laid*windScale;
 w.dx=dFdx(w.laid);
 w.dy=dFdy(w.laid);
 float pixel=max(abs(w.dx.x)+abs(w.dy.x),abs(w.dx.y)+abs(w.dy.y));
 w.under=swellAt(laid*swellScale,pixel*swellScale/windScale).yz*swell;
 // From a deck, short ripples that the aerial view treats as roughness
 // can be seen individually. Read a finer, drifting copy of the wind sea.
 vec2 q=patchAt1(w.laid);
 vec2 dx=patchAt1(w.dx),dy=patchAt1(w.dy);
 vec2 shortWave=textureGrad(uSlope1,q*4.2+vec2(.021,-.018)*second,dx*4.2,dy*4.2).xy;
 vec2 fineWave=textureGrad(uSlope1,q*12.-vec2(.052,.047)*second,dx*12.,dy*12.).xy;
 w.under+=patchBack1(shortWave*.92+fineWave*.61)*(.45+.58*swell);
 w.state=clamp(swell,0.,1.);
 w.amount=force();
 w.depth=${sea.clear.toFixed(1)};
 return waterLit(w,view,dist*windScale,pixel,1.);
}
`;
