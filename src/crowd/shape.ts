/** A small skin in the rest frame of the actor. Rings at elbows and knees belong to both bones. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Quaternion,
	Vector3,
} from "three";
import { equip } from "./equipment";
import { coatHem } from "./historical";
import { seaDress } from "./viking";
import { horseSkin, horseBones, horseIndex } from "./steed";
import type { Member } from "./people";

export const joints = [
	"hips",
	"spine_1",
	"spine_2",
	"spine_3",
	"neck",
	"head",
	...["left", "right"].flatMap((side) =>
		["shoulder", "arm", "elbow", "hand", "leg", "knee", "foot", "toe_base"].map(
			(b) => side + "_" + b,
		),
	),
];
type Hold = string | [first: string, second: string, weight: number];
export type Ring = [at: Vector3, radius: number, depth: number, bone: Hold];
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = point(0, 1, 0);
const shoe = new Color("#392f31");
const brass = new Color("#c6a267");
/** Wool as it comes from the sheep, wound round the shins. */
const undyed = new Color("#857a62");
const mix = (a: Vector3, b: Vector3, t: number) => a.clone().lerp(b, t);
type CrowdBuffers = {
	position: number[];
	colour: number[];
	index: number[];
	bones: number[];
	weights: number[];
	horseBase: number;
};
type LoftFn = (
	c: Color,
	n: number,
	rows: Ring[],
	axis?: Vector3,
	shape?: (v: Vector3, k: number, x: number, z: number) => Hold | undefined,
	caps?: "both" | "top" | "base" | "none",
) => void;
type PatchFn = (c: Color, bone: string, ...p: Vector3[]) => void;
type MemberCtx = {
	hip: Vector3;
	neck: Vector3;
	head: Vector3;
	tall: number;
	shoulder: number;
	wide: number;
	waist: number;
	depth: number;
	rest: (name: string) => Vector3;
	torso: (h: number) => Vector3;
	loft: LoftFn;
	patch: PatchFn;
};

export function skinOfCrowd(people: readonly Member[]) {
	const buf: CrowdBuffers = {
		position: [],
		colour: [],
		index: [],
		bones: [],
		weights: [],
		horseBase: people.length * joints.length,
	};
	people.forEach((member, i) => addMember(buf, member, i));
	const geo = new BufferGeometry();
	geo.setAttribute(
		"position",
		new BufferAttribute(new Float32Array(buf.position), 3),
	);
	geo.setAttribute(
		"color",
		new BufferAttribute(new Uint8Array(buf.colour), 3, true),
	);
	geo.setAttribute(
		"skinIndex",
		new BufferAttribute(new Uint16Array(buf.bones), 4),
	);
	geo.setAttribute(
		"skinWeight",
		new BufferAttribute(new Uint8Array(buf.weights), 4, true),
	);
	geo.setIndex(buf.index);
	geo.computeVertexNormals();
	return geo;
}

function addMember(buf: CrowdBuffers, { look, built }: Member, i: number) {
	const { position, colour, index, bones, weights } = buf;
	const { outfit, man, width } = look;
	const rest = (name: string) =>
		new Vector3().fromArray(built.joints, 3 * built.rig.names.indexOf(name));
	let horse = false;
	const joint = (name: string) =>
		horse
			? buf.horseBase + horseIndex(name)
			: i * joints.length + joints.indexOf(name);
	const put = (v: Vector3, c: Color, held: Hold) => {
		position.push(v.x, v.y, v.z);
		colour.push(
			Math.round(255 * c.r),
			Math.round(255 * c.g),
			Math.round(255 * c.b),
		);
		const [a, b, w] = typeof held === "string" ? [held, held, 0] : held;
		bones.push(joint(a), joint(b), 0, 0);
		const t = Math.round(255 * w);
		weights.push(255 - t, t, 0, 0);
	};
	/** From bottom to top, looking along the y axis. */
	const loft: LoftFn = (c, n, rows, axis, shape, caps = "both") => {
		const q = axis && new Quaternion().setFromUnitVectors(up, axis.normalize());
		const base = position.length / 3;
		for (const [k, [p, w, d, held]] of rows.entries()) {
			for (let j = 0; j < n; j++) {
				const a = (2 * Math.PI * j) / n,
					x = Math.sin(a),
					z = Math.cos(a);
				const v = point(x * w, 0, z * d);
				if (q) v.applyQuaternion(q);
				v.add(p);
				put(v, c, shape?.(v, k, x, z) ?? held);
				if (k > 0) {
					const a = base + (k - 1) * n + j,
						b = base + (k - 1) * n + ((j + 1) % n);
					index.push(a, b, b + n, a, b + n, a + n);
				}
			}
		}
		const end = base + (rows.length - 1) * n;
		for (let j = 1; j < n - 1; j++) {
			if (caps === "both" || caps === "base")
				index.push(base, base + j + 1, base + j);
			if (caps === "both" || caps === "top")
				index.push(end, end + j, end + j + 1);
		}
	};
	const patch: PatchFn = (c, bone, ...p) => {
		const a = position.length / 3;
		for (const v of p) put(v, c, bone);
		for (let j = 1; j < p.length - 1; j++) index.push(a, a + j, a + j + 1);
	};

	const hip = rest("hips"),
		neck = rest("neck"),
		head = rest("head");
	const tall = neck.y - hip.y,
		shoulder = rest("left_arm").x;
	const wide = (man ? 0.178 : 0.155) * width,
		waist = wide * (man ? 0.9 : 0.84);
	const depth = 0.119 * width;
	const torso = (h: number) => point(0, hip.y + h * tall, 0.011);
	const ctx: MemberCtx = {
		hip,
		neck,
		head,
		tall,
		shoulder,
		wide,
		waist,
		depth,
		rest,
		torso,
		loft,
		patch,
	};
	addTorsoAndHem(look, ctx);
	addLimbs(look, built, ctx);
	const ring = addHeadAndHair(look, ctx);
	if (outfit === "viking") seaDress(look, hip.y, tall, { loft, ring, patch });
	if (look.equipment) equip(look, hip.y, tall, { loft, ring, patch });
	if (look.mounted) {
		horse = true;
		horseSkin(look.seed, look.coat, loft);
		buf.horseBase += horseBones.length;
	}
}

function addTorsoAndHem(look: Member["look"], ctx: MemberCtx) {
	const { skin, coat, trim, bottom, outfit, width } = look;
	const { hip, neck, head, tall, shoulder, wide, waist, depth } = ctx;
	const { rest, torso, loft, patch } = ctx;
	const shirt = outfit === "shirt" || outfit === "suit";
	loft(coat, 8, [
		[torso(-0.055), width * 0.185, depth * 1.11, "hips"],
		[torso(0.21), waist, depth * 0.9, "spine_1"],
		[torso(0.59), wide, depth * 1.05, "spine_3"],
		[torso(0.875), shoulder + 0.045, depth * 0.88, "spine_3"],
		[torso(0.98), shoulder * 0.94, depth * 0.72, "spine_3"],
		[torso(1.06), 0.071, 0.068, "spine_3"],
	]);
	loft(
		skin,
		6,
		[
			[neck.clone().add(point(0, -0.035, 0)), 0.062, 0.059, "spine_3"],
			[head, 0.056, 0.058, "neck"],
		],
		undefined,
		undefined,
		"none",
	);
	const collar =
		(outfit === "jumper" &&
			look.equipment !== "napoleonic" &&
			look.equipment !== "continental" &&
			look.equipment !== "line-infantry") ||
		outfit === "uniform";
	if (collar)
		loft(coat.clone().multiplyScalar(0.68), 8, [
			[torso(0.96), 0.09, 0.085, "spine_3"],
			[torso(1.1), 0.068, 0.068, "neck"],
		]);
	const bib = (x: number, h: number) =>
		point(x, hip.y + h * tall, 0.019 + depth * (1.08 - 0.71 * (h - 0.59)));
	if (shirt || outfit === "dress") {
		patch(
			trim,
			"spine_3",
			bib(-0.073, 0.98),
			bib(0, outfit === "suit" ? 0.6 : 0.82),
			bib(0.073, 0.98),
		);
		if (outfit === "suit") {
			const lapel = coat.clone().multiplyScalar(1.4);
			for (const s of [-1, 1]) {
				const a = bib(s * 0.073, 0.98),
					b = bib(s * 0.137, 0.9),
					d = bib(0, 0.5);
				patch(lapel, "spine_3", a, s < 0 ? b : d, s < 0 ? d : b);
			}
			patch(
				look.tie,
				"spine_3",
				bib(-0.02, 0.947).add(point(0, 0, 0.004)),
				bib(0, 0.61).add(point(0, 0, 0.004)),
				bib(0.02, 0.947).add(point(0, 0, 0.004)),
			);
		}
	}
	if (outfit === "uniform")
		for (const h of [0.63, 0.76, 0.89]) {
			const p = bib(0, h);
			patch(
				brass,
				"spine_3",
				p.clone().add(point(-0.012, 0, 0)),
				p.clone().add(point(0, -0.014, 0)),
				p.clone().add(point(0.012, 0, 0)),
				p.clone().add(point(0, 0.014, 0)),
			);
		}

	const skirt = outfit === "dress" || outfit === "tunic";
	const hem = look.mounted && skirt ? bottom : coatHem(look);
	const thigh = (x: number): Hold => [
		"right_leg",
		"left_leg",
		Math.min(1, Math.max(0, 0.5 + x)),
	];
	if (outfit === "viking" && !look.equipment) {
		// A tunic to the middle of the thighs, bound at its edge; it goes with them, also when they sit.
		const [low, wide] = [hip.y - 0.3, 0.262 * width];
		const edge = (y: number, more: number): Ring => [
			point(0, low + y, 0),
			wide + more,
			0.203 * width + more,
			"hips",
		];
		// Behind, it is sat on: most of it stays with the hips.
		const lap = (x: number, z: number): Hold =>
			z > -0.2
				? thigh(x)
				: [x < 0 ? "right_leg" : "left_leg", "hips", x ? 0.72 : 1];
		loft(
			coat,
			10,
			[
				edge(0, 0),
				[point(0, hip.y - 0.11, 0), 0.236 * width, 0.18 * width, "hips"],
				[torso(-0.025), 0.206 * width, 0.15 * width, "hips"],
				[torso(0.17), 0.184 * width, 0.133 * width, "hips"],
			],
			undefined,
			(_, i, x, z) => (i < 2 ? lap(x, z) : undefined),
			"base",
		);
		loft(
			coat.clone().multiplyScalar(0.6),
			10,
			[edge(-0.004, 0.003), edge(0.024, 0.001)],
			undefined,
			(_, _i, x, z) => lap(x, z),
			"none",
		);
	} else if (hem && (!skirt || look.mounted)) {
		// The lower edge follows the stride. Leave room for the thighs above it.
		const length = look.equipment === "russian" ? 0.205 : 0.127;
		loft(
			hem,
			10,
			[
				[point(0, hip.y - length, 0), 0.255 * width, 0.194 * width, "hips"],
				[torso(-0.025), 0.231 * width, 0.166 * width, "hips"],
				[torso(0.17), 0.186 * width, 0.141 * width, "hips"],
			],
			undefined,
			(_, i, x) => (i === 0 ? thigh(x) : undefined),
			"base",
		);
	} else if (!skirt)
		loft(
			bottom,
			8,
			[
				[torso(-0.21), 0.124 * width, 0.068 * width, "hips"],
				[torso(-0.08), 0.173 * width, 0.125 * width, "hips"],
				[torso(0.055), 0.15 * width, 0.106 * width, "hips"],
			],
			undefined,
			undefined,
			"base",
		);
	if (skirt && !look.mounted) {
		const level = rest("left_knee").y;
		loft(
			bottom,
			10,
			[
				[point(0, level + 0.043, -0.012), 0.238, 0.122, "hips"],
				[point(0, level + 0.165, 0), 0.226, 0.17, "hips"],
				[torso(-0.06), 0.194 * width, 0.14 * width, "hips"],
				[torso(0.09), 0.17 * width, 0.123 * width, "hips"],
			],
			undefined,
			(_, k, x) => (k < 2 ? thigh(x) : undefined),
			"base",
		);
		loft(shoe, 8, [
			[torso(0.072), 0.176 * width, 0.129 * width, "hips"],
			[torso(0.125), 0.17 * width, 0.125 * width, "hips"],
		]);
	}
}

function addLimbs(
	look: Member["look"],
	built: Member["built"],
	ctx: MemberCtx,
) {
	const { skin, coat, trim, bottom, outfit, width } = look;
	const { rest, loft } = ctx;
	const skirt = outfit === "dress" || outfit === "tunic";
	for (const side of ["left", "right"] as const) {
		const name = (part: string) => side + "_" + part;
		const arm = name("arm"),
			elbow = name("elbow"),
			hand = name("hand");
		const a = rest(arm),
			e = rest(elbow),
			h = rest(hand);
		const short = outfit === "tee" || skirt;
		const r = 0.059 * width;
		const sleeve: Ring[] = [
			[mix(a, e, 0.08), r * 1.12, r * 1.12, arm],
			[mix(a, e, -0.17), r * 0.51, r * 0.51, [arm, "spine_3", 0.63]],
		];
		const lower: Ring[] = [
			[mix(e, h, 1.03), r * 0.56, r * 0.56, elbow],
			[mix(e, h, 0.58), r * 0.78, r * 0.78, elbow],
			[e, r * 0.82, r * 0.82, [elbow, arm, 0.5]],
			[mix(a, e, 0.78), r * 0.88, r * 0.88, arm],
		];
		const along = a.clone().sub(h);
		if (short) {
			loft(
				skin,
				6,
				[...lower, [mix(a, e, 0.34), r * 0.85, r * 0.85, arm]],
				along,
			);
			loft(
				coat,
				6,
				[[mix(a, e, 0.52), r * 1.08, r * 1.08, arm], ...sleeve],
				along,
			);
		} else loft(coat, 6, [...lower, ...sleeve], along);
		if (outfit === "viking") {
			loft(
				shoe,
				8,
				[
					[mix(e, h, 0.995), r * 0.66, r * 0.66, elbow],
					[mix(e, h, 0.751), r * 0.75, r * 0.75, elbow],
				],
				along,
			);
			loft(
				trim,
				8,
				[
					[mix(e, h, 0.8), r * 0.77, r * 0.77, elbow],
					[mix(e, h, 0.735), r * 0.78, r * 0.78, elbow],
				],
				along,
			);
		}
		const finger = built.hands[side].fingers;
		const palm = h.clone().addScaledVector(finger, 0.067);
		loft(
			skin,
			5,
			[
				[h.clone().addScaledVector(finger, -0.018), 0.028, 0.028, hand],
				[palm, 0.041, 0.036, hand],
				[h.clone().addScaledVector(finger, 0.144), 0.022, 0.018, hand],
			],
			finger.clone(),
		);
		const leg = name("leg"),
			knee = name("knee"),
			foot = name("foot"),
			toe = name("toe_base");
		const l = rest(leg),
			k = rest(knee),
			f = rest(foot);
		const w = (skirt ? 0.046 : 0.061) * width;
		const legRings: Ring[] = [
			[mix(k, f, 1), w * 0.84, w * 0.83, foot],
			[mix(k, f, 0.4), w, w * 1.05, knee],
			[mix(k, f, 0.16), w, w, knee],
			[k, w * 1.03, w * 1.08, [knee, leg, 0.5]],
			[mix(l, k, skirt ? 0.62 : 0.78), w * 1.1, w * 1.14, leg],
		];
		if (skirt && look.mounted)
			loft(bottom, 7, [
				[mix(l, k, 0.7), 0.083, 0.083, leg],
				[mix(l, k, 0.29), 0.104, 0.106, leg],
				[l, 0.099, 0.102, [leg, "hips", 0.43]],
			]);
		if (!skirt)
			legRings.push(
				[mix(l, k, 0.32), w * 1.35, w * 1.46, leg],
				[l, w * 1.48, w * 1.54, [leg, "hips", 0.42]],
			);
		const kit = look.equipment;
		const wraps =
			kit === "ww1" ||
			kit === "viking" ||
			kit === "ashigaru" ||
			kit === "ancient-china" ||
			outfit === "viking";
		const boots =
			kit &&
			!wraps &&
			kit !== "bronze" &&
			kit !== "greek" &&
			kit !== "woven" &&
			kit !== "roman" &&
			kit !== "modern";
		if (boots || wraps) {
			const end: Ring = [
				mix(k, f, boots ? 0.24 : 0.36),
				w * 1.06,
				w * 1.1,
				knee,
			];
			loft(
				boots
					? shoe
					: outfit === "viking" && !kit
						? undyed
						: bottom.clone().multiplyScalar(0.63),
				6,
				[legRings[0]!, legRings[1]!, end],
				undefined,
				undefined,
				"top",
			);
			loft(
				bottom,
				6,
				[end, ...legRings.slice(2)],
				undefined,
				undefined,
				"base",
			);
		} else
			loft(skirt ? skin : bottom, 6, legRings, undefined, undefined, "base");
		const { tip, back } = built.feet[side];
		const sole = point(f.x, 0, f.z + (back + tip) / 2);
		loft(
			shoe,
			8,
			[
				[sole, 0.054, (tip - back) * 0.5, foot],
				[
					sole.clone().add(point(0, 0.052, 0)),
					0.056,
					(tip - back) * 0.51,
					foot,
				],
				[f.clone().add(point(0, 0.015, 0.012)), 0.048, 0.063, foot],
			],
			undefined,
			(_, j, _x, z) => (j < 2 && z > 0.45 ? toe : undefined),
		);
	}
}

function addHeadAndHair(look: Member["look"], ctx: MemberCtx) {
	const { skin, coat, hair, cut, child } = look;
	const { head, loft, patch } = ctx;
	const size = child ? 1.18 : 1.045;
	const origin = head.clone().add(point(0, child ? -0.019 : -0.04, 0));
	const at = (y: number, z = 0) =>
		origin.clone().add(point(0, y * size, z * size));
	const ring = (y: number, w: number, d: number, z = 0): Ring => [
		at(y, z),
		w * size,
		d * size,
		"head",
	];
	loft(
		skin,
		8,
		[
			ring(-0.034, 0.044, 0.057, 0.039),
			ring(0.013, 0.079, 0.089, 0.012),
			ring(0.084, 0.086, 0.104),
			ring(0.152, 0.074, 0.089),
			ring(0.179, 0.035, 0.046),
		],
		undefined,
		undefined,
		"base",
	);
	const nose = at(0.037, 0.118);
	for (const side of [-1, 1]) {
		const cheek = at(0.03, 0.09);
		cheek.x += side * 0.024 * size;
		const bridge = at(0.074, 0.103);
		patch(
			skin,
			"head",
			bridge,
			side < 0 ? cheek : nose,
			side < 0 ? nose : cheek,
		);
	}
	const bob = cut === "bob",
		long = cut === "long";
	const crown = cut === "crop" ? 0.19 : 0.205;
	// Under a helmet only the fringe and nape show. Leave the crown out.
	const covered =
		(look.equipment && cut === "crop") ||
		look.headwear === "iron" ||
		look.headwear === "wool";
	const hairRings: Ring[] = [
		ring(0.026, bob || long ? 0.12 : 0.095, 0.121, -0.012),
		ring(
			cut === "receding" ? 0.16 : 0.14,
			covered ? 0.087 : 0.102,
			covered ? 0.105 : 0.122,
			-0.006,
		),
	];
	if (!covered)
		hairRings.push(ring(crown - 0.024, 0.079, 0.086), ring(crown, 0.04, 0.046));
	loft(
		hair,
		covered ? 8 : 10,
		hairRings,
		undefined,
		(v, k, x, z) => {
			if (k === 0) {
				const fringe =
					cut === "receding"
						? 0.145
						: cut === "part"
							? 0.115 - 0.025 * x
							: 0.109;
				const nape = long ? -0.13 : bob ? -0.028 : 0.014;
				v.y =
					origin.y +
					size *
						(nape +
							(fringe - nape) * Math.max(0, Math.min(1, (z + 0.15) * 1.4)));
				if (long || bob) v.z -= Math.max(0, 0.4 - z) * 0.026;
			}
			if (cut === "part" && k >= 2) v.x -= 0.023;
			return undefined;
		},
		covered ? "base" : "both",
	);
	if (cut === "bun" && !covered)
		loft(hair, 7, [
			ring(0.065, 0.032, 0.034, -0.132),
			ring(0.119, 0.074, 0.067, -0.133),
			ring(0.174, 0.044, 0.033, -0.13),
		]);
	if (look.hat === "brim" && !look.equipment) {
		loft(coat, 10, [
			ring(0.117, 0.159, 0.165),
			ring(0.128, 0.159, 0.165),
			ring(0.132, 0.113, 0.13),
			ring(0.23, 0.097, 0.11),
		]);
		loft(look.tie, 10, [ring(0.134, 0.115, 0.132), ring(0.155, 0.112, 0.129)]);
	}
	return ring;
}
