/** East is +x and south is +z. The banks are independent outlines in metres
 * for this condensed setting. Island rims run clockwise on a north-up map. */
import type { P } from "../house/pieces";
import type { V } from "../vector";

type Bounds = {
	left: number;
	right: number;
	front: number;
	back: number;
	entrance: number;
	shore: number;
	streetLength: number;
};
/** The rear, west, garden and third wards are separated by inlets.
 * The two longer rings bound the residential district between the moats. */
export function precincts({
	left: l,
	right: r,
	front: f,
	back: b,
	entrance: e,
	shore: s,
	streetLength,
}: Bounds) {
	const core: P[] = [
		[l, b],
		[l + 17, b],
		[l + 17, b - 6],
		[l + 40, b - 16],
		[12, b - 16],
		[33, b - 4],
		[r - 18, b - 4],
		[r + 5, b - 1],
		[r + 5, -15],
		[r + 28, -2],
		[r + 28, 40],
		[r, 52],
		[r, f],
		[e - 24, f],
		[e - 37, f + 9],
		[l, f + 9],
		[l, 53],
		[l - 17, 38],
		[l - 17, -8],
		[l, -26],
	];
	const north: P[] = [
		[-144, -154],
		[-102, -210],
		[-61, -207],
		[6, -221],
		[58, -194],
		[60, -157],
		[89, -152],
		[89, b - 39],
		[-32, b - 39],
		[-56, b - 20],
		[-100, b - 20],
		[-107, b - 47],
		[-140, b - 48],
	];
	const grove: P[] = [
		[-272, -18],
		[-241, -57],
		[-216, -119],
		[-176, -148],
		[-162, -114],
		[-127, -102],
		[-118, -61],
		[-118, -21],
		[-103, 5],
		[-103, 35],
		[-142, 35],
		[-174, 65],
		[-222, 59],
		[-256, 34],
	];
	const west: P[] = [
		[-184, s + 11],
		[-165, 92],
		[-130, 57],
		[-102, 57],
		[-102, s - 15],
		[-81, s - 15],
		[-81, s + 4],
		[-62, s + 4],
		[-42, s + 19],
		[-42, s + 66],
		[-64, s + 66],
		[-91, s + 89],
		[-141, s + 89],
		[-141, s + 55],
		[-188, s + 34],
	];
	const third: P[] = [
		[e - 41, s],
		[e + 62, s],
		[e + 85, s - 14],
		[e + 123, s - 14],
		[e + 139, s + 9],
		[e + 139, s + 43],
		[e + 109, s + 69],
		[e - 10, s + 69],
		[e - 41, s + 49],
	];
	const inner: P[] = [
		[-308, -21],
		[-267, -90],
		[-246, -143],
		[-117, -242],
		[-40, -241],
		[20, -255],
		[96, -212],
		[96, -184],
		[123, -169],
		[123, b - 26],
		[171, b + 5],
		[175, -31],
		[210, 2],
		[210, 62],
		[189, 78],
		[209, s + 44],
		[157, s + 99],
		[-26, s + 99],
		[-69, s + 122],
		[-171, s + 122],
		[-171, s + 80],
		[-216, s + 62],
		[-221, 96],
		[-278, 72],
		[-308, 18],
	];
	const outerGate = e + 34,
		main = e + 65;
	const outer: P[] = [
		[-420, -46],
		[-370, -201],
		[-298, -222],
		[-250, -311],
		[-155, -362],
		[4, -356],
		[82, -371],
		[181, -306],
		[197, -241],
		[301, -218],
		[324, -126],
		[399, -59],
		[399, 61],
		[373, 84],
		[388, 222],
		[325, s + 172],
		[245, s + 188],
		[214, s + 248],
		[-54, s + 248],
		[-82, s + 219],
		[-224, s + 219],
		[-273, 245],
		[-369, 215],
		[-369, 119],
		[-420, 83],
	];
	const field: P[] = [
		[-459, -56],
		[-402, -228],
		[-323, -254],
		[-274, -340],
		[-157, -400],
		[2, -393],
		[89, -410],
		[214, -330],
		[227, -272],
		[331, -250],
		[356, -150],
		[436, -76],
		[436, 78],
		[411, 104],
		[424, 239],
		[350, s + 205],
		[269, s + 222],
		[232, s + 284],
		[-70, s + 284],
		[-100, s + 255],
		[-248, s + 255],
		[-300, 279],
		[-406, 240],
		[-406, 146],
		[-459, 108],
	];
	const marketEnd = s + 300;
	const fromTown: V[] = [
		[outerGate, 0, marketEnd + streetLength - 5],
		[outerGate, 0, s + 235],
		[main, 0, s + 235],
		[main, 0, s + 40],
		[e, 0, s + 40],
		[e, 0, s],
	];
	const toBridge = fromTown[0]![2] - s + main - outerGate + main - e;
	return {
		north,
		grove,
		west,
		third,
		core,
		inner,
		outer,
		field,
		outerGate,
		main,
		marketEnd,
		fromTown,
		toBridge,
	};
}

// Only whole plots fit. Reject a centre close to any sloping shoreline,
// including the inside of a bend between the four corners of a plot.
export function fits(
	ring: readonly P[],
	x: number,
	z: number,
	radius: number,
	inside: boolean,
) {
	let hit = false;
	for (let i = 0; i < ring.length; i++) {
		const [u, v] = ring[i]!,
			[a, d] = ring[(i + 1) % ring.length]!;
		const dx = a - u,
			dz = d - v;
		if (v > z !== d > z && x < u + ((z - v) * dx) / dz) hit = !hit;
		const t = Math.max(
			0,
			Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)),
		);
		if ((x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < radius * radius)
			return false;
	}
	return hit === inside;
}
