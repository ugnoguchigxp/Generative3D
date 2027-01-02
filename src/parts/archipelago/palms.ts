/**
 * One palm: corners of eight numbers (place, 0 on the trunk and 1 in the crown; the face's
 * direction, and how fresh the leaf is) and its triangles. A trunk's height counts 0 to 1, a
 * crown's places are metres from the trunk's top.
 */
export function palmMesh(fronds: number, joints: number) {
	const corners: number[] = [];
	const triangles: number[] = [];
	const sides = fronds > 16 ? 6 : 4;
	const rings = fronds > 16 ? 5 : 2;
	for (let j = 0; j <= rings; j++)
		for (let i = 0; i < sides; i++) {
			const a = (i / sides) * Math.PI * 2;
			const t = j / rings;
			// Broad at the foot, a little thicker again under the crown.
			const r = 0.2 + 0.16 * (1 - t) ** 3 + 0.05 * t ** 6;
			corners.push(Math.cos(a) * r, t, Math.sin(a) * r, 0);
			corners.push(Math.cos(a), 0, Math.sin(a), 0);
			if (j === rings) continue;
			const k = j * sides + i;
			const next = j * sides + ((i + 1) % sides);
			triangles.push(k, k + sides, next, next, k + sides, next + sides);
		}
	for (let n = 0; n < fronds; n++) {
		// Young fronds stand up in the middle, old ones hang: each a golden angle on from the last.
		const age = (n + 0.5) / fronds;
		const turn = n * 2.39996;
		const up = 1.25 - 1.75 * age;
		const long =
			4.9 *
			(0.75 + 0.25 * Math.sin(age * Math.PI)) *
			(0.92 + 0.16 * ((n * 0.37) % 1));
		const out = [Math.cos(turn), Math.sin(turn)] as const;
		const across = [-out[1], out[0]] as const;
		const broad = (fronds > 16 ? 0.62 : 0.85) * (0.9 + 0.2 * ((n * 0.61) % 1));
		const from = corners.length / 8;
		for (let j = 0; j <= joints; j++) {
			const t = j / joints;
			const s = t * long;
			const x = Math.cos(up) * s;
			const y = Math.sin(up) * s - 0.1 * s * s * (0.6 + 0.5 * Math.cos(up));
			const w = broad * Math.min(1, 0.25 + 4 * t) * Math.sqrt(1 - t * 0.97);
			// The rib, and the leaflets' tips hanging a little to either side of it.
			for (const side of [-1, 0, 1]) {
				const drop = side ? -0.42 * w : 0;
				corners.push(
					out[0] * x + across[0] * w * side,
					y + drop,
					out[1] * x + across[1] * w * side,
					1,
				);
				const tilt = 0.55 * side;
				corners.push(
					across[0] * tilt - out[0] * 0.3 * t,
					1,
					across[1] * tilt - out[1] * 0.3 * t,
					1 - age,
				);
			}
			if (j === joints) continue;
			const k = from + j * 3;
			triangles.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
			triangles.push(k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
		}
	}
	return {
		corners: new Float32Array(corners),
		triangles: new Uint16Array(triangles),
	};
}
// Reuse the flight palm's curved ribs, cut the blades into leaflets on the nearer trees.
export function coconut() {
	const joints = 28,
		fronds = 24;
	const { corners, triangles } = palmMesh(fronds, joints);
	const first = corners.length / 8 - fronds * (joints + 1) * 3;
	const out = Array.from(corners.slice(0, first * 8));
	const indices = Array.from(
		triangles.slice(
			0,
			triangles.findIndex((i) => i >= first),
		),
	);
	function corner(
		rib: number,
		side: number,
		t: number,
		w: number,
		shake: number,
	) {
		const a = rib * 8,
			b = (rib + side) * 8;
		for (let k = 0; k < 8; k++) {
			const f = (i: number) =>
				corners[i + k]! + (corners[i + k + 24]! - corners[i + k]!) * t;
			out.push(f(a) + (f(b) - f(a)) * w + (k === 1 ? shake : 0));
		}
	}
	for (let n = 0; n < fronds; n++)
		for (let j = 0; j < joints; j++) {
			const rib = first + (n * (joints + 1) + j) * 3 + 1;
			for (const side of [-1, 1]) {
				const i = out.length / 8,
					u = Math.sin((j * 13 + n * 47) * side);
				const length = 1 + u * 0.12;
				for (const t of [0, 1]) {
					corner(rib, side, t, 0, 0);
					corner(rib, side, t, 0.064, 0);
					corner(rib, side, t * 0.85 + 0.17, 0.5 * length, -0.03);
					corner(rib, side, t * 0.5 + 0.82, length, -0.16 + 0.11 * u);
				}
				for (let v = i; v < i + 3; v++)
					indices.push(v, v + 1, v + 4, v + 1, v + 5, v + 4);
			}
		}
	return {
		corners: new Float32Array(out),
		triangles: new Uint16Array(indices),
	};
}
