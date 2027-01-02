/** How the land round a castle looks: the shared meadow, paving, rock and woods from above, each where it belongs. */
import { weatheringGlsl } from "../crags/glsl";
import { mapped, noiseMapGlsl } from "../climate/noise-map";
import { meadowGround } from "../grass/glsl";
import { pavingGlsl, surfaceGlsl } from "../paths/surfaces";
import { blocksGlsl, rockGlsl } from "../rocks/glsl";
import { canopyGlsl } from "../woodland/canopy";
import { litterGlsl } from "../woodland/floor";
import { castleLight } from "./light-glsl";

/** Metres from the middle of the road to where the meadow begins. */
export const VERGE = 2.1;

export const landVertex = /* glsl */ `
attribute vec4 aSoil;
attribute vec2 aWay;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vSoil;
varying vec2 vWay;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = normal;
	vSoil = aSoil;
	vWay = aWay;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const tints = /* glsl */ `
/** What grows and lies there by the region: a factor on the meadow and on the rock, what the paving is hewn from, the earth. */
uniform vec3 uField;
uniform vec3 uRockTint;
uniform vec3 uStone;
uniform vec3 uEarth;
/** How the yards lie, as a turn; how large their stones are; and how steep it has to be before rock shows. */
uniform vec2 uYard;
uniform float uSetts;
uniform float uBareAt;
/** How far off the last single tree stands, and how much of the woods keeps its leaves. */
uniform vec2 uWoods;
`;

/** `near`: with roads and yards; else woods seen from afar. */
export const landFragment = (near: boolean) => /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vSoil;
varying vec2 vWay;
${castleLight}
${tints}
${meadowGround(VERGE)}
${noiseMapGlsl}
${mapped(`
${rockGlsl("limestone")}
${blocksGlsl(near ? 7 : 26)}
${weatheringGlsl({ moss: 0.26, turf: 0.75, tide: 0, lichen: 0.7 })}
${near ? `${surfaceGlsl}\n${pavingGlsl.stones}\n${pavingGlsl.earth}\n${litterGlsl}` : canopyGlsl}
void main() {
	vec3 n = normalize(vNormal);
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 view = toEye / dist;
	vec2 p = vWorld.xz;
	float mu = max(dot(view, n), 0.0);
	float pixel = max(max(fwidth(p.x), fwidth(p.y)), 1e-3);
	float covers = 0.0008 * dist / max(mu, 0.02);
	float patchy = ${near ? "fbm2(p / 35.0)" : "mix(0.5, fbm2(p / 35.0), smoothstep(1500.0, 250.0, dist))"};
	float rough = fbm2(p / 2.2);
	float slope = 1.0 - n.y;
	float dry = vWorld.y - uLand.z;
	${
		near
			? `// (Before any branch: what a picture element covers comes from its neighbours.)
	bool yard = vSoil.w > 0.5;
	vec2 way = yard ? vec2(dot(p, uYard), dot(p, vec2(-uYard.y, uYard.x))) : vWay;
	vec2 laidOn = way * uSetts;
	lookFrom(laidOn);
	vec2 a = dFdx(way);
	vec2 b = dFdy(way);
	vec2 along = (dFdx(p) * b.y - dFdy(p) * a.y) * sign(a.x * b.y - a.y * b.x);
	along = yard ? uYard : along / max(length(along), 1e-5);
	vec2 across = vec2(-along.y, along.x);`
			: ""
	}
	// Rock comes through as the ground steepens; its edge is the grass that hangs over it.
	float steep = smoothstep(uBareAt, uBareAt + 0.12, slope + 0.2 * (fbm2(p / 9.0 + vWorld.y * 0.08) - 0.5) + 0.12 * (rough - 0.5));
	vec3 lies = n;
	vec3 colour = vec3(0.0);
	float gloss = 0.0;
	if (steep < 1.0) {
		Turf grown = meadowGround(p, patchy, noise2(p / 1.3), pixel, 0.0, mu, ${near ? "yard ? 9.0 : abs(vWay.y)" : "9.0"}, dist);
		colour = mix(grown.colour, grassFloor(grown.colour, p, covers), matSeen(covers)) * uField;
${near ? "" : "		// (Seen from so far, its worn places would lie on the hills like a painted pattern.)\n		colour = mix(colour, turf(0.5) * uField, 0.6);"}
		// Fields and grazing are never of one green.
		colour *= 0.86 + 0.3 * fbm2(p / 90.0 + 5.0);
		colour = mix(colour, colour * vec3(1.16, 1.05, 0.82), 0.7 * smoothstep(0.3, 0.8, fbm2(p / 14.0 + 31.0)));
${
	near
		? `		if (vSoil.z > 0.02) {
			float under = smoothstep(0.1, 0.55, vSoil.z + 0.4 * (rough - 0.5));
			Litter lying = forestFloor(p, covers);
			colour = mix(colour, lying.colour * vec3(0.94, 1.0, 0.86), 0.8 * under);
			lies = normalize(lies + vec3(lying.tilt.x, 0.0, lying.tilt.y) * under);
		}
		float trod = smoothstep(0.32, 0.6, vSoil.x + 0.42 * (rough - 0.5) + 0.22 * (noise2(p * 3.7) - 0.5));
		if (trod > 0.0) {
			float edge = yard ? 1.0 - smoothstep(0.4, 1.0, vSoil.x) : clamp(abs(vWay.y) / ${VERGE.toFixed(1)}, 0.0, 1.0);
			Surface own = earthPaving(laidOn, laidOn.y, edge);
			vec3 soil = own.colour / vec3(0.4, 0.366, 0.312) * uEarth;
			vec2 tilt = own.tilt;
			// Stones where they were laid, trodden out and grown over here and there.
			float laid = vSoil.y * smoothstep(0.36, 0.52, vSoil.x + 0.5 * (fbm2(p / 5.0 + 13.0) - 0.4) + 0.3 * (rough - 0.5));
			if (laid > 0.0) {
				Surface set = stonesPaving(laidOn, laidOn.y, 0.45 * edge);
				// (All out of one quarry, and with the dirt of the carts on them.)
				vec3 hewn = set.colour / 0.44;
				hewn = mix(vec3(dot(hewn, vec3(0.333))), hewn, 0.35);
				hewn = pow(max(hewn, vec3(0.02)), vec3(1.35)) * uStone;
				float dirt = smoothstep(0.35, 0.75, fbm2(p / 3.1 + 7.0)) * 0.5 + 0.12;
				hewn = mix(hewn * (0.86 + 0.28 * fbm2(p / 9.0 + 3.0)), uEarth * (0.75 + 0.5 * noise2(p * 9.0)), dirt);
				soil = mix(soil, hewn, laid);
				tilt = mix(tilt, set.tilt * 1.3, laid);
				gloss = set.gloss * laid * trod;
			}
			colour = mix(colour, soil, trod);
			vec2 up = -tilt * trod;
			lies = normalize(lies + vec3(along.x * up.x + across.x * up.y, 0.0, along.y * up.x + across.y * up.y));
		}`
		: `		float far = length(p);
		float wooded = smoothstep(0.35, 0.6, vSoil.z + 0.3 * (fbm2(p / 7.0) - 0.5)) * smoothstep(uWoods.x - 90.0, uWoods.x, far + 60.0 * (rough - 0.5));
		if (wooded > 0.0) {
			Canopy crown = canopyAt(p, view.xz, mu, 0.0008 * dist, uBare);
			float broad = smoothstep(0.42, 0.6, 1.0 - uWoods.y + 0.5 * (fbm2((p + crown.middle) / 90.0) - 0.5) + 0.35 * (crown.own - 0.5) * crown.told);
			vec3 roof = mix(uEvergreen * vec3(0.66, 0.84, 0.64), broadleaf(floor(crown.own * 97.0)) * vec3(0.8, 0.86, 0.66), broad) * (1.0 + 0.4 * (crown.own - 0.5) * crown.told);
			roof *= mix(0.62, mix(0.2, 1.06, smoothstep(0.05, 1.0, crown.open)), crown.told) * (0.8 + 0.4 * fbm2(p / 60.0));
			colour = mix(colour, roof * mix(vec3(1.0), uField, 0.5), wooded);
			lies = normalize(mix(lies, normalize(crown.n.xzy + 0.7 * (lies - vec3(0.0, 1.0, 0.0))), wooded * crown.told));
			steep *= 1.0 - wooded;
		}`
}
	}
	// Mud and wet stones where the water laps.
	float shore = smoothstep(1.1, 0.15, dry - 0.7 * (rough - 0.5));
	colour = mix(colour, uEarth * vec3(0.5, 0.52, 0.47) * (0.72 + 0.5 * noise2(p * 5.0)), shore * (1.0 - steep));
	float shade = shadowAt(vWorld, n);
	vec3 light = litWith(lies, shade) + lampsOn(vWorld, lies);
	vec3 seen = weathered(colour * light, lies, view, light, 0.9);
	seen += uSunColour * uSunStrength * pow(max(dot(lies, normalize(uSunDir + view)), 0.0), 50.0) * gloss * (1.0 - shade * uWideStrength);
	seen = fogged(seen, dist, view);
	if (steep > 0.0) {
		vec3 own = n;
		float px = max(max(length(dFdx(vWorld)), length(dFdy(vWorld))), 1e-3);
		vec2 parted = blocksAt(vWorld, own, px);
		// (Of a mountain far off only its great beds are seen.)
		Rock rock = rockAt(vWorld * ${near ? "1.2" : "0.12"}, own, vWorld.y * ${near ? "0.35" : "0.05"}, 3.0, 0.95 * mix(1.0, parted.y, 0.6), px * ${near ? "1.2" : "0.12"});
		rock.colour *= mix(1.0, parted.x, 0.6) * mix(0.66, 1.0, parted.y) * uRockTint * mix(1.0, 0.6, shore);
		seen = mix(seen, ${near ? "lit(rock, vWorld, normalize(mix(n, own, 0.2)))" : "fogged(rock.colour * litWith(own, shade), dist, view)"}, steep);
	}
	gl_FragColor = vec4(seen, 1.0);
}`)}
`;
