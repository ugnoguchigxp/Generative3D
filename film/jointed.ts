/**
 * 物の関数（src/things/）が返した物を、映像に置く。動く所（`joints`）は、それぞれの軸の場所で回せる。材料の肌（木目、鉄の塗り、
 * 石、わら、布）は、物の座標から決まる模様で描くので、絵は読まない。
 */
import * as T from "three";
import { type StuffName, stuffOf } from "../src/parts/household/kinds";
import type { Thing } from "../src/things/kit/thing";
import { shapeOf } from "./counting/kit";

/** 模様の種類。0 は無地。 */
const LOOKS = {
	plain: 0,
	wood: 1,
	metal: 2,
	stone: 3,
	straw: 4,
	cloth: 5,
} as const;
type Look = keyof typeof LOOKS;
/** 映像では塗った鉄に見える材料。 */
const IRON = new Set<StuffName>([
	"iron",
	"grey-body",
	"black-steel",
	"pan",
	"paint-green",
	"lead",
	"tread-steel",
]);
function lookOf(name: StuffName): Look {
	const { look, metal } = stuffOf(name);
	if (IRON.has(name)) return "metal";
	if (name === "bark" || look?.startsWith("wood")) return "wood";
	if (look === "granite" || look === "clay" || look === "plaster")
		return "stone";
	if (name.startsWith("straw") || look === "basket" || look === "cord")
		return "straw";
	if (
		look === "fabric" ||
		look === "canvas" ||
		look === "weave" ||
		look === "linen"
	)
		return "cloth";
	return metal ? "metal" : "plain";
}

const noiseGlsl = /* glsl */ `
varying vec3 vThingAt;
varying vec3 vThingLooks;
float thingHash(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1137, 0.0973));
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}
float thingNoise(vec3 p) {
	vec3 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(thingHash(i), thingHash(i + vec3(1, 0, 0)), f.x), mix(thingHash(i + vec3(0, 1, 0)), thingHash(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(thingHash(i + vec3(0, 0, 1)), thingHash(i + vec3(1, 0, 1)), f.x), mix(thingHash(i + vec3(0, 1, 1)), thingHash(i + 1.0), f.x), f.y),
		f.z);
}
/* （遠くて一つの升が1画素より細かい模様は、ちらつくので消す。） */
float thingFine(vec3 p, vec3 often) {
	vec3 wide = fwidth(p) * often;
	return (thingNoise(p * often) - 0.5) * (1.0 - smoothstep(0.35, 0.9, max(wide.x, max(wide.y, wide.z))));
}
`;
const skinGlsl = /* glsl */ `
{
	vec3 p = vThingAt * uFine;
	vec3 n = abs(normalize(vThingLooks));
	float broad = thingNoise(p * 1.7 + 11.0) - 0.5;
	float tone = 0.0, rough = 0.0;
	if (uLook == 1) {
		/* 木目は、板の長い方へのびる。 */
		vec3 along = uAlong == 0 ? vec3(0.9, 26.0, 26.0) : uAlong == 1 ? vec3(26.0, 0.9, 26.0) : vec3(26.0, 26.0, 0.9);
		float grain = thingFine(p, along) + 0.6 * thingFine(p + 7.0, along * 2.9);
		tone = 0.34 * grain + 0.22 * broad;
		rough = 0.2 * grain;
	} else if (uLook == 2) {
		float worn = thingFine(p, vec3(9.0)) + 0.5 * thingFine(p, vec3(31.0));
		tone = 0.16 * worn + 0.14 * broad;
		rough = 0.34 * worn + 0.12 * broad;
		/* 下の方と、上を向いた面には、うすくさびが出る。 */
		float rust = smoothstep(0.2, 0.62, worn + 0.45 * broad + 0.12) * uRust;
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.065, 0.03), 0.62 * rust);
		rough += 0.3 * rust;
	} else if (uLook == 3) {
		float speck = thingFine(p, vec3(60.0)) + 0.8 * thingFine(p, vec3(17.0));
		float stain = thingNoise(vec3(p.x * 5.0, p.y * 0.7, p.z * 5.0)) - 0.5;
		tone = 0.3 * speck + 0.3 * broad + 0.26 * stain * (1.0 - n.y);
	} else if (uLook == 4) {
		vec3 along = uAlong == 0 ? vec3(7.0, 130.0, 130.0) : uAlong == 1 ? vec3(130.0, 7.0, 130.0) : vec3(130.0, 130.0, 7.0);
		tone = 0.62 * thingFine(p, along) + 0.2 * broad;
	} else if (uLook == 5) {
		tone = 0.2 * broad + 0.12 * thingFine(p, vec3(14.0)) + 0.1 * thingFine(p, vec3(240.0));
	}
	diffuseColor.rgb *= clamp(1.0 + tone, 0.3, 1.6);
	thingRough = rough;
}
`;
/** `along` は木目やわらの向く軸（0: x、1: y、2: z）、`fine` は模様の細かさ、`rust` は鉄のさびの多さ。 */
export type Skin = { along?: 0 | 1 | 2; fine?: number; rust?: number };
/** 材料の名前から作る塗り。 */
export function skinned(
	name: StuffName,
	{ along = 2, fine = 1, rust = 0.25 }: Skin = {},
) {
	const { colour, rough, metal, hides, look } = stuffOf(name);
	const [r, g, b] = colour.map((c) => c / 255) as [number, number, number];
	const isGlow = name === "glow" || name === "flame";
	const isClear = look === "glass" || hides !== undefined;
	const material = new T.MeshStandardMaterial({
		color: new T.Color().setRGB(r, g, b, T.SRGBColorSpace),
		roughness: Math.max(0.28, rough),
		metalness: metal ? 0.72 : 0,
		...(isGlow && {
			emissive: new T.Color().setRGB(r, g, b, T.SRGBColorSpace),
			emissiveIntensity: 2,
		}),
		...(isClear && {
			transparent: true,
			opacity: hides ?? 0.24,
			depthWrite: false,
		}),
	});
	const kind = lookOf(name);
	if (kind === "plain" || isGlow || isClear) return material;
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, {
			uLook: { value: LOOKS[kind] },
			uAlong: { value: along },
			uFine: { value: fine },
			uRust: { value: metal ? 0 : rust },
		});
		shader.vertexShader = shader.vertexShader
			.replace(
				"#include <common>",
				"#include <common>\nvarying vec3 vThingAt;\nvarying vec3 vThingLooks;",
			)
			.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nvThingAt = position;\nvThingLooks = normal;",
			);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				"#include <common>",
				`#include <common>\nuniform int uLook, uAlong;\nuniform float uFine, uRust;\nfloat thingRough = 0.0;\n${noiseGlsl}`,
			)
			.replace(
				"#include <color_fragment>",
				`#include <color_fragment>\n${skinGlsl}`,
			)
			.replace(
				"#include <roughnessmap_fragment>",
				"#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + thingRough, 0.12, 1.0);",
			);
	};
	material.customProgramCacheKey = () => "film-jointed";
	return material;
}

/** `turn(関節, ラジアン)` で回し、`at(関節)` は、その場所にある入れ物を返す（動かす、伸ばすのに使う）。 */
export function jointed(
	thing: Thing,
	skin: Skin & {
		of?: Partial<Record<string, Skin>>;
		without?: readonly string[];
	} = {},
) {
	const root = new T.Group();
	const { of = {}, without = [], ...all } = skin;
	const joints = new Map(
		(thing.joints ?? []).map(({ name, at, turns }) => {
			const node = new T.Group();
			node.name = name;
			node.position.set(...at);
			root.add(node);
			return [
				name,
				{ node, at, about: turns && new T.Vector3(...turns.about) },
			] as const;
		}),
	);
	const own = (name: string) => {
		const joint = joints.get(name);
		if (!joint)
			throw new Error(
				`「${name}」という動く所はありません（${[...joints.keys()].join("、")}）`,
			);
		return joint;
	};
	for (const { name, stuff, shape, on } of thing.parts) {
		if (without.includes(name)) continue;
		const geometry = shapeOf(shape);
		const mesh = new T.Mesh(geometry, skinned(stuff, { ...all, ...of[name] }));
		mesh.name = name;
		const isSeenThrough =
			mesh.material.transparent || mesh.material.emissiveIntensity > 1;
		mesh.castShadow = !isSeenThrough;
		mesh.receiveShadow = !isSeenThrough;
		if (on === undefined) root.add(mesh);
		else {
			const { node, at } = own(on);
			// 形は、渡された物の頂点をそのまま使っている。ずらすのは写しの方。
			mesh.geometry = geometry.clone().translate(-at[0], -at[1], -at[2]);
			node.add(mesh);
		}
	}
	return {
		object: root,
		at: (name: string) => own(name).node,
		turn(name: string, radians: number) {
			const { node, about } = own(name);
			if (!about) throw new Error(`「${name}」は回りません`);
			node.quaternion.setFromAxisAngle(about, radians);
		},
	};
}
