import type { Model } from "./model";

// Read the finished face, including its choice of nose and any later sculpting.
// Depths are fractions of the face's half width. The lights also use these on the baked skin.
export function facialDepths(model: Model, at: Float32Array, half: number) {
	const z = (name: string) => at[model.marks[name]! * 3 + 2]!;
	const both = (name: string) => (z(name + "_l") + z(name + "_r")) / 2;
	const depth = (distance: number, range: number) =>
		Math.max(0, Math.min(1, distance / (half * range)));
	return {
		socket: depth(both("browmid") - both("lidup"), 0.24),
		bridge: depth(z("bridge") - both("eyein"), 0.62),
		tip: depth(z("nosetip") - z("subnasale"), 0.4),
	};
}

export const faceLight = /* glsl */ `
/** Strength, eye socket, bridge, projection of the tip. */
uniform vec4 relief;
/** Years, smile, lower lid and crease beside the mouth. */
uniform vec4 folds;
/** How far the lids and the cheeks have settled, independently. */
uniform vec2 settled;
float onFace(vec3 p) {
	return relief.x * smoothstep(1440.,1510.,p.y) * smoothstep(20.,82.,p.z);
}
// All distances follow the drawing, in millimetres from between the eyes.
// The broad gradients survive in the distance. Narrow creases fade with pixel size.
vec3 modelFace(vec3 c, vec2 m) {
	vec2 a = vec2(abs(m.x),m.y);
	float old = folds.x, smile = folds.y;
	float detail = 1. - smoothstep(1.1,3.,fine);
	vec2 eye = (a - vec2(lowerLid.x,0.)) / lowerLid.z;
	float shade = 0., light = 0.;
	// The lid sits under the ridge. The cheek rises to meet it on smiling.
	float socket = blot(eye,vec2(-.18,.25),vec2(1.22,.64));
	shade += (.18 + .37 * relief.y) * socket;
	light += .13 * blot(eye,vec2(.18,1.03),vec2(1.03,.32));
	float bag = eye.y + .96 - .30 * eye.x * eye.x - .16 * smile;
	// The broad hollow below the lid appears before any fine lines.
	// It follows the cheek up when smiling, even on a face without bags.
	shade += .17 * settled.x * exp(-5.*bag*bag) * (1. - smoothstep(.40,1.24,abs(eye.x)));
	float eyeFade = (1. - smoothstep(.62,1.32,abs(eye.x))) * (.22 + .78 * old) * folds.z;
	shade += eyeFade * (.26 * exp(-10.*bag*bag) + .34 * detail * exp(-92.*bag*bag));
	light += .16 * eyeFade * exp(-22.*(bag-.17)*(bag-.17));
	// A rising cheek catches light just below the lower lid. The short
	// shadow under the pad follows it up, even on a young face.
	light += (.10+.27*smile) * blot(eye,vec2(.32,-1.65-.22*settled.y+.58*smile),vec2(.98,.72));
	shade += .18 * smile * blot(eye,vec2(.46,-2.48+.58*smile),vec2(.84,.49));
	shade += .13 * settled.y * (1.-.6*smile) * blot(eye,vec2(.72,-2.92+.38*smile),vec2(.86,1.05));
	// Fine folds fan from the outer end of the lid. Measure from the corner
	// rather than the temple so the fan follows the slant of the eye.
	vec2 end_ = (a - vec2(abs(rim[6].x - middle.x),rim[6].y-middle.y)) / lowerLid.z;
	float fan = smoothstep(.04,.23,end_.x)*(1.-smoothstep(.28,1.02,end_.x));
	vec3 rays = end_.y + vec3(-.35,.05,.49)*end_.x;
	shade += detail*fan*old*(.28+.28*smile)*dot(exp(-190.*rays*rays),vec3(.68,1.,.8));
	// A bridge joining the sockets rather than a line ending halfway up the nose.
	vec2 n = vec2(m.x/nose.z, 1.-m.y/nose.w);
	float shaft = smoothstep(.08,.36,n.y) * (1.-smoothstep(.84,1.19,n.y));
	float edge = abs(n.x) - (.31-.17*n.y);
	float flank = exp(-9.*edge*edge) * shaft;
	shade += flank * (.15+.24*relief.z) * (.56+.44*smoothstep(-.2,.2,n.x*lampSide));
	light += (.11+.16*relief.z)*shaft*exp(-34.*n.x*n.x);
	vec2 tip = vec2(n.x*lampSide,(m.y - nose.w)/nose.z);
	light += (.14+.26*relief.w)*blot(tip,vec2(-.09,.55),vec2(.37,.32));
	shade += (.22+.40*relief.w)*blot(tip,vec2(.04,.02),vec2(.79,.23));
	vec2 wing = vec2(abs(tip.x),tip.y);
	light += .17 * blot(wing,vec2(.78,.38),vec2(.23,.29));
	shade += (.22 + .32*relief.w)*blot(wing,vec2(.58,.09),vec2(.20,.095));
	// From the nose around the projecting pad of the cheek, then the hollow under the lip.
	float t = clamp((nose.w-a.y)/max(1.,nose.w-mouth.w),0.,1.4);
	float crease = mix(nose.z,1.16*resting,t*(2.-t)) - a.x;
	float side = smoothstep(0.,.32,t)*(1.-smoothstep(.94,1.4,t));
	float weight = side * (.1+.55*old+.35*smile) * folds.w;
	shade += .41 * weight * exp(-.016*crease*crease);
	light += .16 * weight * exp(-.011*(crease+8.)*(crease+8.));
	vec2 lip = (m - vec2(0.,mouth.w-mouth.z-lipped.z))/lipWidth();
	shade += .30 * blot(lip,vec2(0.,-.16),vec2(.53,.16));
	light += .14 * blot(lip,vec2(0.,-.53),vec2(.68,.35));
	return c * (vec3(1.) + vec3(1.,.94,.88)*light - vec3(.62,.80,.83)*min(1.,shade));
}
`;
