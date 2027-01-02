import * as T from "three";
import { hash2 } from "../../../src/algorithms/value-noise";
import { gently } from "../../../src/algorithms/vector";
import { Assembly, brass, iron, ivory, sides } from "./fabrication";

const stone = [0x786f63, 0x8c8072, 0x998b7a, 0x817c73, 0x8a7d6a];
const water = -1.65;

function basin(body: T.Group, span: number) {
	// A cut through the canal. Leave the water surface continuous between both abutments.
	const a = new Assembly();
	a.box(0x21373d, 0, -2.189, 0, span + 9.11, 0.123, 11.08, 0.039);
	// Meet the water at the cut edges without intersecting wave troughs in the interior.
	a.box(0x20434d, 0, -1.95, 0, span, 0.4, 11);
	for (const d of sides)
		a.box(0x2b535c, 0, -1.719, d * 5.488, span, 0.138, 0.024);
	body.add(a.finish("bed"));
	const g = new T.PlaneGeometry(span, 11, 154, 131);
	g.rotateX(-Math.PI / 2);
	const pos = g.attributes.position!;
	const colors = new Float32Array(pos.count * 3);
	const deep = new T.Color(0x1f373b),
		light = new T.Color(0x497d83);
	const c = new T.Color();
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i),
			z = pos.getZ(i);
		const chop =
			Math.sin(9 * z + 2.7 * Math.cos(x * 2.4 + z * 2.7)) +
			0.62 * Math.cos(z * 17 - x * 3.3 + Math.sin(x * 3)) +
			0.54 * Math.sin(x * 6 + z * 10);
		pos.setY(i, water + 0.011 * chop * Math.min(1, (5.5 - Math.abs(z)) * 4));
		c.lerpColors(
			deep,
			light,
			0.88 -
				0.82 * ((2 * x) / span) ** 4 +
				0.05 * chop +
				0.06 * Math.sin(x + 3 * z),
		);
		c.toArray(colors, i * 3);
	}
	g.computeVertexNormals();
	g.setAttribute("color", new T.BufferAttribute(colors, 3));
	const surface = new T.Mesh(
		g,
		new T.MeshPhongMaterial({
			vertexColors: true,
			shininess: 66,
			specular: 0x88a2a8,
		}),
	);
	surface.receiveShadow = true;
	body.add(surface);
}

/** Separate stone courses, timber fenders with iron hoops and a rail at the edge of the quay. */
function masonry(a: Assembly, d: number) {
	// Gaps at the two truss planes let the counterweights drop below the approach.
	for (let j = 0; j < 5; j++)
		for (let i = 0; i < 10 + (j % 2); i++) {
			const start = Math.max(0, (i - 0.5 * (j % 2)) * 1.1);
			const len = Math.min(11, (i + 1 - 0.5 * (j % 2)) * 1.1) - start;
			const z = start - 5.5;
			for (const [lo, hi] of [
				[-5.5, -2.09],
				[-1.63, 1.63],
				[2.09, 5.5],
			] as const) {
				const u = Math.max(z, lo),
					v = Math.min(z + len, hi);
				if (v - u > 0.05)
					a.box(
						j === 0 ? 0x625f56 : stone[(j * 7 + i * 3) % 5]!,
						d * 0.19,
						-1.99 + j * 0.349,
						(u + v) / 2,
						0.4,
						0.342,
						v - u - 0.01,
						0.014,
					);
			}
		}
	for (const s of sides) {
		const edge = d * 0.16;
		for (let i = 0; i < 4; i++)
			a.box(
				0xb6ae9d,
				edge,
				-0.288,
				s * (3.08 + i * 0.69),
				0.53,
				0.25,
				0.68,
				0.026,
			);
		for (const z of [2.95, 4.12, 5.3]) {
			a.rod(iron, [edge, -0.2, s * z], [edge, 0.72, s * z], 0.08);
			a.rod(brass, [edge, 0.71, s * z], [edge, 0.78, s * z], 0.105);
		}
		for (const h of [0.27, 0.67])
			a.rod(iron, [edge, h, s * 2.95], [edge, h, s * 5.3], 0.063);
		for (const z of [3.36, 4.9]) {
			const x = -d * 0.29;
			a.rod(0x815336, [x, -2.14, s * z], [x, -0.25, s * z], 0.28, 12);
			for (const h of [-1.42, -0.46])
				a.rod(iron, [x, h, s * z], [x, h + 0.093, s * z], 0.31, 12);
			a.rod(ivory, [x, -0.29, s * z], [x, -0.18, s * z], 0.3, 12, 0.25);
		}
		for (const y of [-1.23, -0.7])
			a.box(0x674835, -d * 0.13, y, s * 4.13, 0.19, 0.215, 1.93, 0.027);
	}
}

function lamp(a: Assembly, x: number, z: number) {
	for (const [y, h, w] of [
		[0.12, 0.36, 0.205],
		[0.44, 0.38, 0.131],
		[1.39, 1.6, 0.073],
		[2.17, 0.13, 0.21],
	] as const)
		a.rod(iron, [x, y - h / 2, z], [x, y + h / 2, z], w);
	a.rod(brass, [x, 0.58, z], [x, 0.65, z], 0.165);
	a.rod(0xd2c19b, [x, 2.23, z], [x, 2.62, z], 0.21, 6, 0.345);
	for (let i = 0; i < 6; i++) {
		const u = Math.cos((i * Math.PI) / 3),
			v = Math.sin((i * Math.PI) / 3);
		a.rod(
			iron,
			[x + 0.11 * u, 2.22, z + 0.11 * v],
			[x + 0.18 * u, 2.63, z + 0.18 * v],
			0.024,
			5,
		);
	}
	a.rod(iron, [x, 2.6, z], [x, 2.79, z], 0.48, 6, 0.074);
	a.rod(brass, [x, 2.76, z], [x, 2.86, z], 0.084);
}
/** Local x=0 at the water's edge, increasing inland on the right bank. */
function quay(a: Assembly, d: number) {
	a.box(0x625e55, d * 2.25, -1.921, 0, 4.5, 0.414, 10.98);
	a.box(0x747267, d * 3.05, -0.925, 0, 2.9, 1.76, 3.47);
	a.box(0x555653, d * 3.05, -0.026, 0, 2.9, 0.112, 3.4);
	for (let i = 0; i < 9; i++) {
		const x = d * (1.742 + i * 0.324);
		for (const s of sides)
			a.box(0x9c9281, x, 0.066, s * 1.545, 0.319, 0.085, 0.208, 0.007);
	}
	for (const s of sides) {
		a.box(0x716857, d * 2.37, -0.974, s * 3.93, 4.262, 1.924, 3.123);
		a.box(0x595955, d * 3.02, -0.86, s * 2.05, 2.96, 1.74, 0.718);
		// Staggered dressed stone courses on the cut face of the embankment.
		for (let j = 0; j < 7; j++)
			for (let i = 0; i <= 6; i++) {
				const u = Math.max(0, (i - 0.5 * (j % 2)) * 0.744),
					v = Math.min(4.459, (i + 1 - 0.5 * (j % 2)) * 0.744);
				if (v > u)
					a.box(
						stone[
							Math.floor(hash2(i, j, 85 + d + s) * stone.length) % stone.length
						]!,
						d * (0.04 + (u + v) / 2),
						-1.932 + 0.268 * j,
						s * 5.456,
						v - u - 0.007,
						0.259,
						0.119,
						0.009,
					);
			}
		a.box(0xb0a795, d * 2.265, -0.11, s * 5.46, 4.49, 0.165, 0.14, 0.009);
		// Paving with a narrow stone edging beside the roadway.
		for (let i = 0; i < 14; i++)
			for (let j = 0; j < 12; j++) {
				if (j === 0 && i < 5) continue;
				const u = Math.max(0, (i - 0.5 * (j % 2)) * 0.327),
					v = Math.min(4.225, (i + 1 - 0.5 * (j % 2)) * 0.327);
				if (v - u > 0.01)
					a.box(
						stone[
							Math.floor(hash2(i, j, 43 + d + s) * stone.length) % stone.length
						]!,
						d * (0.274 + (u + v) / 2),
						0.027,
						s * (2.12 + j * 0.293),
						v - u - 0.004,
						0.074,
						0.287,
						0.006,
					);
			}
		a.box(0x777571, d * 1.02, -0.181, s * 2.33, 1.58, 0.322, 0.364);
		a.box(0x7c7265, d * 3.02, 0.047, s * 1.84, 2.934, 0.097, 0.246, 0.009);
		// Cast bollards, bronze mooring collars and a timber rubbing strip at water level.
		for (const x of [2.04, 4.18]) {
			const z = s * 1.844;
			a.box(iron, d * x, 0.118, z, 0.214, 0.074, 0.236, 0.012);
			a.rod(iron, [d * x, 0.138, z], [d * x, 0.78, z], 0.122, 12, 0.081);
			a.rod(iron, [d * x, 0.779, z], [d * x, 0.814, z], 0.16, 12, 0.119);
			a.rod(brass, [d * x, 0.64, z], [d * x, 0.68, z], 0.108);
		}
		for (const y of [0.41, 0.736])
			a.rod(iron, [d * 2.04, y, s * 1.844], [d * 4.18, y, s * 1.844], 0.039);
		for (let j = 0; j < 3; j++) {
			const x = d * (1.05 + j * 1.39);
			a.box(iron, x, 0.089, s * 5.12, 0.33, 0.053, 0.312, 0.023);
			a.rod(iron, [x, 0.109, s * 5.12], [x, 0.321, s * 5.12], 0.181, 12, 0.145);
			a.rod(iron, [x, 0.313, s * 5.12], [x, 0.37, s * 5.12], 0.251, 12, 0.248);
		}
	}
	masonry(a, d);
	lamp(a, d * 2.96, -3.41);
}

/** Stop traffic first. Both banks are instances of the same local layout. */
export function canal(body: T.Group, span: number) {
	basin(body, span);
	const gates = sides.map((d) => {
		const a = new Assembly();
		quay(a, d);
		const x = d * 3.12;
		a.box(iron, x, 0.569, -1.571, 0.219, 1.073, 0.239, 0.019);
		a.box(0x69726e, x, 0.735, -1.571, 0.238, 0.459, 0.265, 0.023);
		a.rod(iron, [x - 0.157, 1.02, -1.571], [x + 0.157, 1.02, -1.571], 0.162);
		const bank = a.finish("quay");
		bank.position.x = (d * span) / 2;
		const arm = new Assembly();
		for (let i = 0; i < 10; i++)
			arm.box(
				i % 2 ? 0x944132 : ivory,
				0,
				0,
				(i + 0.5) * 0.308,
				0.062,
				0.081,
				0.308,
			);
		const gate = arm.finish("barrier");
		gate.position.set(bank.position.x + x, 1.02, -1.571);
		body.add(bank, gate);
		return gate;
	});
	return (open: number) => {
		for (const gate of gates)
			gate.rotation.x = (-Math.PI / 2) * (1 - gently(open));
	};
}
