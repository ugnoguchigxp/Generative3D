/** The coiled cord of a telephone: it hangs between two places, wherever they are, and its coils come apart as it is drawn out. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DynamicDrawUsage,
	Group,
	Mesh,
	Vector3,
} from "three";
import type { CordEnd } from "../../player/drawn";
import { lined, painted, SHADE } from "../cel";

/** Metres: how long it is when nothing draws at it, how far its wire goes round its line, and how thick that is, from its middle. */
const LONG = 0.36;
const COIL = 0.0062;
const WIRE = 0.0023;
/** So many times as long as the way from end to end it is at the least: it is never quite straight. */
const SLACK = 1.05;
const TURNS = 46;
const STEPS = 7;
const SIDES = 5;
/** At either end so much of it has no coils. */
const PLAIN = 0.05;
const ROWS = TURNS * STEPS + 1;
/** In so many pieces its line is measured, and so many times each of them is drawn to where the others are. */
const PIECES = 40;
const STIFF = 40;
const COLOUR = [0.8, 0.79, 0.75] as const;

/** Where its line goes, if both ends of it go on straight for so far before it bends. */
function lineOf(from: CordEnd, to: CordEnd, bends: number, floor: number) {
	const [a, b] = [from, to].map(({ at }) => new Vector3(...at)) as [
		Vector3,
		Vector3,
	];
	// (Lying there, it goes out to the one side and comes back from the other, and not over itself.)
	const lies = Math.max(0, 1 - a.distanceTo(b) / LONG);
	const beyond = (at: Vector3, { out }: CordEnd, aside: number) =>
		new Vector3(...out)
			.add(new Vector3(0, -0.45, aside * lies))
			.multiplyScalar(bends)
			.add(at);
	const [c, d] = [beyond(a, from, -0.85), beyond(b, to, 0.5)];
	const line = Array.from({ length: PIECES + 1 }, (_, i) => {
		const t = i / PIECES;
		const s = 1 - t;
		const at = new Vector3()
			.addScaledVector(a, s * s * s)
			.addScaledVector(c, 3 * s * s * t)
			.addScaledVector(d, 3 * s * t * t)
			.addScaledVector(b, t * t * t);
		// (Its ends are where they are: what it goes into may lie lower than what it comes out of.)
		if (i > 0 && i < PIECES) at.y = Math.max(at.y, Math.min(floor, b.y));
		return at;
	});
	// (It is stiff: each piece is drawn to between those beside it, or it would have a corner where both ends come together.)
	for (let pass = 0; pass < STIFF; pass++)
		for (let i = 1; i < PIECES; i++) {
			const [before, it, after] = [line[i - 1]!, line[i]!, line[i + 1]!];
			it.set(
				(before.x + after.x) / 2,
				(before.y + after.y) / 2,
				(before.z + after.z) / 2,
			);
		}
	return line;
}
const longOf = (line: readonly Vector3[]) =>
	line.reduce((sum, it, i) => sum + (i ? it.distanceTo(line[i - 1]!) : 0), 0);
/** The same as long as it is, or as it has to be. */
function hung(from: CordEnd, to: CordEnd, floor: number) {
	const far = new Vector3(...from.at).distanceTo(new Vector3(...to.at));
	const long = Math.max(LONG, SLACK * far);
	let [low, high] = [0, 1.5 * LONG];
	for (let i = 0; i < 14; i++) {
		const bends = (low + high) / 2;
		if (longOf(lineOf(from, to, bends, floor)) < long) low = bends;
		else high = bends;
	}
	return lineOf(from, to, low, floor);
}

/** From a place on a thing whose middle is so high over what it stands on, and there it lies. */
export function corded(from: CordEnd, middle: number) {
	const floor = COIL + WIRE - middle;
	const geometry = new BufferGeometry();
	const [places, normals] = [0, 1].map(() =>
		new BufferAttribute(new Float32Array(ROWS * SIDES * 3), 3).setUsage(
			DynamicDrawUsage,
		),
	) as [BufferAttribute, BufferAttribute];
	const { r, g, b } = new Color().setRGB(...COLOUR, "srgb");
	const colours = new Float32Array(
		Array.from({ length: ROWS * SIDES }, () => [r, g, b]).flat(),
	);
	const index = Array.from({ length: (ROWS - 1) * SIDES }, (_, i) => {
		const [row, side] = [Math.floor(i / SIDES) * SIDES, i % SIDES];
		const next = (side + 1) % SIDES;
		const [one, two] = [row + side, row + next];
		return [one, two, two + SIDES, one, two + SIDES, one + SIDES];
	}).flat();
	geometry.setAttribute("position", places);
	geometry.setAttribute("normal", normals);
	geometry.setAttribute("color", new BufferAttribute(colours, 3));
	geometry.setIndex(index);
	const [material, line] = [painted({ shade: SHADE }), lined()];
	const object = new Group();
	for (const it of [material, line]) {
		const mesh = new Mesh(geometry, it);
		// (It goes where nobody has reckoned that it would be.)
		mesh.frustumCulled = false;
		mesh.castShadow = mesh.receiveShadow = it === material;
		object.add(mesh);
	}
	object.visible = false;

	function drawn(way: readonly Vector3[]) {
		const long = longOf(way);
		const [along, out, up, at] = [0, 1, 2, 3].map(() => new Vector3()) as [
			Vector3,
			Vector3,
			Vector3,
			Vector3,
		];
		const [runs, across, skin] = [0, 1, 2].map(() => new Vector3()) as [
			Vector3,
			Vector3,
			Vector3,
		];
		const side = new Vector3(0, 0, 1);
		let [piece, gone] = [1, 0];
		for (let row = 0; row < ROWS; row++) {
			const part = row / (ROWS - 1);
			const far = part * long;
			let own = way[piece]!.distanceTo(way[piece - 1]!);
			while (piece < PIECES && gone + own < far) {
				gone += own;
				piece++;
				own = way[piece]!.distanceTo(way[piece - 1]!);
			}
			along.subVectors(way[piece]!, way[piece - 1]!).normalize();
			at.copy(way[piece - 1]!).addScaledVector(along, far - gone);
			side.addScaledVector(along, -side.dot(along)).normalize();
			up.crossVectors(along, side);
			const turn = (2 * Math.PI * row) / STEPS;
			const coil = COIL * Math.min(1, part / PLAIN, (1 - part) / PLAIN);
			out
				.copy(side)
				.multiplyScalar(Math.cos(turn))
				.addScaledVector(up, Math.sin(turn));
			// (Which way the wire runs there: on, and round.)
			runs
				.copy(along)
				.multiplyScalar(long / (2 * Math.PI * TURNS))
				.addScaledVector(side, -coil * Math.sin(turn))
				.addScaledVector(up, coil * Math.cos(turn))
				.normalize();
			across.crossVectors(runs, out);
			at.addScaledVector(out, coil);
			for (let i = 0; i < SIDES; i++) {
				const a = (2 * Math.PI * i) / SIDES;
				skin
					.copy(out)
					.multiplyScalar(Math.cos(a))
					.addScaledVector(across, Math.sin(a));
				const corner = row * SIDES + i;
				normals.setXYZ(corner, skin.x, skin.y, skin.z);
				skin.multiplyScalar(WIRE).add(at);
				places.setXYZ(corner, skin.x, skin.y, skin.z);
			}
		}
		places.needsUpdate = normals.needsUpdate = true;
	}
	return {
		object,
		/** Has it go to there, or be away. */
		set(to?: CordEnd) {
			object.visible = to !== undefined;
			if (to) drawn(hung(from, to, floor));
		},
		dispose() {
			for (const it of [geometry, material, line]) it.dispose();
		},
	};
}
