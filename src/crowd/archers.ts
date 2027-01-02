/** How the archers of the ranks bend their bows, and their bows and arrows, all in one draw of each. ./volley.ts says when. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Group,
	InstancedMesh,
	Matrix4,
	Quaternion,
	Vector3,
} from "three";
import type { V } from "../algorithms/vector";
import { painted } from "../props/cel";
import type { Acted } from "../acting/act";
import { arm, laid } from "../acting/arms";
import type { Built } from "../acting/built";
import { about, clamp, mix, Y } from "../acting/turns";
import { gripsAt } from "./carry";
import type { Shot } from "./volley";

/** So far a trunk goes round to the right and to the left, and a head on it to either side: degrees. */
const TRUNK = [-48, 62] as const;
const HEAD = 72;
/** How far up they shoot. */
const RISES = 0.2;
/** Metres from the string to the middle of the palm that draws it. */
const BEHIND = 0.06;
const up = new Vector3(0, 1, 0);

/** Has somebody shoot so many degrees to their left, from straight ahead to over the tail of their horse. */
export function shooting(
	built: Built,
	{ bones }: Acted,
	{ raised, holds, drawn, back }: Shot,
	degrees: number,
	mounted: boolean,
) {
	// (They keep an eye on whom they shoot at, and half turned to them, while they lay on the next one.)
	const turned = clamp(degrees - 90, ...TRUNK) * mix(0.45, 1, raised);
	for (const name of ["spine_1", "spine_2", "spine_3"])
		bones.add(name, about(Y, turned / 3));
	const looks = clamp(degrees - turned, -HEAD, HEAD);
	for (const name of ["neck", "head"]) bones.add(name, about(Y, looks / 2));

	const by = (degrees * Math.PI) / 180;
	const way = new Vector3(Math.sin(by), RISES, Math.cos(by)).normalize();
	const rests = gripsAt(bones.rest("hips").y, "bow", mounted);
	const low = {
		left: bones.carried("spine_3", rests.left),
		right: bones.carried("spine_3", rests.right),
	};
	// The string comes to the corner of the mouth, and the bow as far from there as the arm goes.
	const jaw = bones
		.carried("head", built.lips)
		.addScaledVector(way, -0.02)
		.add(new Vector3(0, -0.03, 0));
	const off = jaw.clone().sub(bones.at("left_arm"));
	const along = off.dot(way);
	const far = 0.96 * built.reach;
	const reaches = Math.sqrt(
		Math.max(0, along * along - off.lengthSq() + far * far),
	);
	const bow = jaw.clone().addScaledVector(way, reaches - along);
	const ahead = new Vector3(0, 0, 1);
	const goes = ahead.clone().lerp(way, raised).normalize();
	const left = low.left.clone().lerp(bow, raised);
	// (The hand comes to the string while the bow is still low, and goes up with that.)
	const string = left
		.clone()
		.addScaledVector(goes, -BRACE)
		.lerp(jaw, drawn)
		.addScaledVector(goes, -BEHIND - 0.1 * back);
	const across = new Vector3().crossVectors(goes, up).normalize();
	const frame = about(Y, degrees * raised);
	for (const [side, palm, into, how] of [
		["left", left, across, { aside: 40, low: 0.8 }],
		[
			"right",
			low.right.lerp(string, holds),
			across.clone().negate(),
			{ aside: 35, low: mix(0.8, 0.1, raised) },
		],
	] as const)
		laid(
			bones,
			arm(
				bones,
				built,
				side,
				{ palm, into, along: goes },
				{ ...how, curl: 0.9 - 0.6 * back, along: goes, firm: 1, frame },
			).turns,
			1,
		);
}

const wood = new Color("#7a4a2c"),
	horn = new Color("#2f2624"),
	linen = new Color("#efe6cf"),
	steel = new Color("#9aa3a8");
type Ring = readonly [y: number, z: number, r: number, colour: Color];
/** Rods of four sides along y, each through rings of its own. */
function rods(...all: (readonly Ring[])[]) {
	const [position, colour, index]: number[][] = [[], [], []];
	for (const rings of all) {
		const base = position!.length / 3;
		rings.forEach(([y, z, r, { r: red, g, b }], k) => {
			for (let j = 0; j < 4; j++) {
				const a = (Math.PI / 2) * j;
				position!.push(r * Math.sin(a), y, z + r * Math.cos(a));
				colour!.push(red, g, b);
				if (!k) continue;
				const [c, d] = [
					base + 4 * (k - 1) + j,
					base + 4 * (k - 1) + ((j + 1) % 4),
				];
				index!.push(c, d, d + 4, c, d + 4, c + 4);
			}
		});
	}
	const geometry = new BufferGeometry();
	const floats = (it: number[]) => new BufferAttribute(new Float32Array(it), 3);
	geometry.setAttribute("position", floats(position!));
	geometry.setAttribute("color", floats(colour!));
	geometry.setIndex(index!);
	geometry.computeVertexNormals();
	return geometry;
}
/** A recurved bow about the hand that has it, its string behind that. */
const TIP = 0.55;
const BRACE = 0.145;
const limb = (g: 1 | -1): Ring[] => [
	[0.079 * g, 0, 0.018, horn],
	[0.226 * g, 0.049, 0.021, wood],
	[0.345 * g, 0.023, 0.02, wood],
	[0.463 * g, -0.059, 0.018, wood],
	[TIP * g, -BRACE, 0.014, horn],
	[0.64 * g, -0.124, 0.007, horn],
];
const bowed = () => rods([...limb(-1).reverse(), ...limb(1)]);
/** Its string is at 0. (Thicker than it would be: it is seen from far off.) */
const LONG = 0.92;
const feathered = (thick: number) => {
	const vane = (z: number): Ring[] => [
		[0.03, 0, 0.004, linen],
		[0.06, z, 0.02, linen],
		[0.2, z, 0.017, linen],
		[0.23, 0, 0.004, linen],
	];
	return rods(
		[
			[0, 0, thick, wood],
			[LONG - 0.08, 0, thick, wood],
		],
		vane(0.018),
		vane(-0.018),
		[
			[LONG - 0.09, 0, 0.02, steel],
			[LONG, 0, 0.001, steel],
		],
	);
};
const stringy = () =>
	rods([
		[-0.5, 0, 1, linen],
		[0.5, 0, 1, linen],
	]);

/** So many of one thing, each somewhere else or not to be seen. */
function many(geometry: BufferGeometry, count: number) {
	const material = painted({ shade: [0.54, 0.5, 0.52] });
	const mesh = new InstancedMesh(geometry, material, count);
	mesh.frustumCulled = false;
	const nowhere = new Matrix4().makeScale(0, 0, 0);
	return {
		mesh,
		put(i: number, at?: Matrix4) {
			mesh.setMatrixAt(i, at ?? nowhere);
			mesh.instanceMatrix.needsUpdate = true;
		},
		dispose() {
			geometry.dispose();
			material.dispose();
			mesh.dispose();
		},
	};
}
/** Arrows, each by where its string would be and which way it points. (Those that are seen from far off as they fly are thicker.) */
export function arrows(count: number, thick = 0.009) {
	const { mesh, put, dispose } = many(feathered(thick), count);
	const [turn, one, way] = [
		new Quaternion(),
		new Vector3(1, 1, 1),
		new Vector3(),
	];
	const place = new Matrix4();
	return {
		mesh,
		dispose,
		/** `head`: that is where its head is. */
		put(i: number, it?: { at: V; way: V; head?: true }) {
			if (!it) return put(i);
			turn.setFromUnitVectors(up, way.set(...it.way).normalize());
			const at = new Vector3(...it.at);
			if (it.head) at.addScaledVector(way, -LONG);
			put(i, place.compose(at, turn, one));
		},
		/** It goes along with what is there, and is so placed on that. */
		stick(i: number, on: Matrix4, at: Matrix4) {
			put(i, place.multiplyMatrices(on, at));
		},
	};
}

/** The bows of so many, in their left hands, with a string that goes along with the right one. */
export function bows(
	built: Built,
	count: number,
	handOf: (i: number, side: "left" | "right") => Matrix4,
) {
	const [wooden, strung, laidOn] = [
		many(bowed(), count),
		many(stringy(), 2 * count),
		arrows(count),
	];
	const object = new Group();
	object.add(wooden.mesh, strung.mesh, laidOn.mesh);
	const { left, right } = built.hands;
	const place = new Matrix4(),
		segment = new Matrix4();
	return {
		object,
		put(i: number, { laid, held }: Shot) {
			const hand = handOf(i, "left");
			const own = (it: Vector3) => it.clone().transformDirection(hand);
			const [ahead, into] = [own(left.fingers), own(left.faces)];
			const high = into.clone().cross(ahead).normalize();
			const across = high.clone().cross(ahead);
			const at = left.palm.clone().applyMatrix4(hand);
			const palm = right.palm.clone().applyMatrix4(handOf(i, "right"));
			// How far the string is behind the bow: what is held goes as the hand does.
			const pulled = held
				? Math.max(BRACE, palm.clone().sub(at).negate().dot(ahead) - BEHIND)
				: BRACE;
			const much = clamp((pulled - BRACE) / 0.5);
			const bends = new Vector3(1, 1 - 0.09 * much, 1 + 0.9 * much);
			wooden.put(
				i,
				place.makeBasis(across, high, ahead).setPosition(at).scale(bends),
			);
			const nock = held
				? palm.clone().addScaledVector(ahead, BEHIND)
				: at.clone().addScaledVector(ahead, -BRACE);
			for (const [k, g] of [1, -1].entries()) {
				const tip = new Vector3(0, TIP * g, -BRACE).applyMatrix4(place);
				const way = nock.clone().sub(tip);
				segment.compose(
					tip.clone().lerp(nock, 0.5),
					new Quaternion().setFromUnitVectors(up, way.clone().normalize()),
					new Vector3(0.004, way.length(), 0.004),
				);
				strung.put(2 * i + k, segment);
			}
			laidOn.put(
				i,
				laid
					? {
							at: nock.toArray(),
							way: at.clone().sub(nock).toArray(),
						}
					: undefined,
			);
		},
		dispose() {
			for (const it of [wooden, strung, laidOn]) it.dispose();
		},
	};
}
