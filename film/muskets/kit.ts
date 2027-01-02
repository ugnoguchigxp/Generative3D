/** Parade dress, webbing and long gun. Model coordinates are relative to the attached joint.
 * Batch each moving assembly as one vertex-coloured mesh. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { smooth } from "../../src/algorithms/vector";
import type { Score } from "./orders";

const steel = 0x727679,
	gold = 0xc29249,
	brass = 0xd3b16e,
	leather = 0x292321,
	black = 0x1b1b1d,
	ivory = 0xe9dec1;
function shape() {
	const parts: T.BufferGeometry[] = [];
	function add(
		g: T.BufferGeometry,
		colour: T.ColorRepresentation,
		x: number,
		y: number,
		z: number,
		rx = 0,
		ry = 0,
		rz = 0,
	) {
		const piece = g.index ? g.toNonIndexed() : g;
		if (piece !== g) g.dispose();
		piece.deleteAttribute("uv");
		piece.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
		const c = new T.Color(colour),
			n = piece.getAttribute("position").count;
		const shade = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) c.toArray(shade, i * 3);
		piece.setAttribute("color", new T.BufferAttribute(shade, 3));
		parts.push(piece);
	}
	function box(
		colour: T.ColorRepresentation,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		rx = 0,
		ry = 0,
		rz = 0,
	) {
		add(new T.BoxGeometry(w, h, d), colour, x, y, z, rx, ry, rz);
	}
	function rod(
		colour: T.ColorRepresentation,
		x: number,
		y: number,
		z: number,
		top: number,
		base: number,
		h: number,
		rx = 0,
		rz = 0,
	) {
		add(new T.CylinderGeometry(top, base, h, 10), colour, x, y, z, rx, 0, rz);
	}
	function mount(root: T.Group, count: number) {
		const geo = mergeGeometries(parts);
		for (const g of parts) g.dispose();
		const mat = new T.MeshStandardMaterial({
			vertexColors: true,
			roughness: 0.78,
			flatShading: true,
		});
		const mesh = new T.InstancedMesh(geo, mat, count);
		mesh.frustumCulled = false;
		mesh.receiveShadow = mesh.castShadow = true;
		root.add(mesh);
		return {
			set(i: number, m: T.Matrix4) {
				mesh.setMatrixAt(i, m);
				mesh.instanceMatrix.needsUpdate = true;
			},
			dispose() {
				mesh.removeFromParent();
				mesh.dispose();
				geo.dispose();
				mat.dispose();
			},
		};
	}
	return { add, box, rod, mount };
}
function musket() {
	const a = shape(),
		h = Math.PI / 2;
	// The forward palm is 31 cm from the grip. The trailing end seats against the shoulder.
	a.box(0x63351c, 0, -0.012, -0.18, 0.062, 0.081, 0.3, -0.115);
	a.box(0x724424, 0, -0.03, -0.266, 0.063, 0.117, 0.121, -0.07);
	a.box(gold, 0, -0.036, -0.325, 0.065, 0.122, 0.012);
	a.box(0x7e4220, 0, 0.003, 0.44, 0.048, 0.046, 1.032);
	a.rod(steel, 0, 0.038, 0.516, 0.016, 0.021, 1.145, h);
	a.rod(0x443b33, 0, -0.021, 0.57, 0.006, 0.006, 0.819, h);
	for (const z of [0.075, 0.434, 0.706, 0.934])
		a.box(gold, 0, 0.011, z, 0.053, 0.066, 0.019);
	a.box(gold, -0.03, 0.016, -0.005, 0.014, 0.038, 0.121);
	a.box(black, -0.039, 0.055, -0.042, 0.012, 0.067, 0.017, 0.48);
	a.rod(brass, -0.04, 0.081, -0.025, 0.013, 0.011, 0.026, h);
	a.box(gold, 0, -0.049, 0.006, 0.016, 0.01, 0.085);
	for (const z of [-0.029, 0.04])
		a.box(gold, 0, -0.035, z, 0.013, 0.037, 0.011);
	a.box(steel, 0.021, 0.037, 1.032, 0.055, 0.021, 0.024);
	a.add(
		new T.CylinderGeometry(0.001, 0.016, 0.389, 4),
		0xa4a6a1,
		0.046,
		0.037,
		1.222,
		h,
	);
	return a;
}
function cap(g: Score["units"][number]) {
	const a = shape();
	a.rod(0x272427, 0, 0.206, 0, 0.143, 0.122, 0.202);
	a.rod(black, 0, 0.108, 0, 0.128, 0.13, 0.035);
	a.rod(0x433a30, 0, 0.309, 0, 0.15, 0.149, 0.024);
	a.rod(gold, 0, 0.283, 0, 0.145, 0.144, 0.013);
	a.add(
		new T.CylinderGeometry(0.116, 0.12, 0.014, 12).scale(1, 1, 0.71),
		black,
		0,
		0.091,
		0.109,
		0.14,
	);
	a.box(gold, 0, 0.186, 0.131, 0.056, 0.063, 0.013, 0, 0, 0.785);
	a.rod(brass, 0, 0.188, 0.143, 0.021, 0.021, 0.011, Math.PI / 2);
	a.rod(g.facings, 0, 0.263, 0.142, 0.023, 0.024, 0.012, Math.PI / 2);
	a.rod(g.plume, 0, 0.339, 0.124, 0.027, 0.012, 0.108, -0.21);
	a.rod(g.plume, 0, 0.411, 0.107, 0.016, 0.036, 0.072, -0.24);
	for (const s of [-1, 1]) {
		a.box(
			0x9b733c,
			0.054 * s,
			0.161,
			0.126,
			0.122,
			0.011,
			0.012,
			0,
			s * 0.35,
			s * 0.32,
		);
		a.rod(brass, 0.097 * s, 0.131, 0.088, 0.011, 0.011, 0.024, Math.PI / 2);
	}
	return a;
}
function features() {
	const a = shape();
	for (const s of [-1, 1]) {
		a.box(
			0x402c21,
			s * 0.034,
			0.047,
			0.093,
			0.037,
			0.007,
			0.009,
			0,
			s * 0.46,
			s * 0.11,
		);
		a.box(0x322a24, s * 0.032, 0.033, 0.094, 0.019, 0.01, 0.009, 0, s * 0.46);
	}
	a.box(0x774635, 0, -0.026, 0.104, 0.042, 0.005, 0.008);
	return a;
}
function pack(g: Score["units"][number]) {
	const a = shape();
	a.rod(g.facings, 0, 0.177, 0.006, 0.104, 0.119, 0.072);
	a.rod(brass, 0, 0.21, 0.006, 0.104, 0.107, 0.009);
	a.box(leather, 0, 0.022, -0.19, 0.313, 0.342, 0.155);
	a.box(0x5c3825, 0, 0.065, -0.274, 0.32, 0.18, 0.026);
	a.rod(0x77705d, 0, 0.181, -0.184, 0.057, 0.057, 0.418, 0, Math.PI / 2);
	for (const s of [-1, 1]) {
		a.box(0x352623, 0.11 * s, 0.046, -0.287, 0.033, 0.352, 0.018);
		a.box(gold, 0.11 * s, -0.019, -0.301, 0.041, 0.036, 0.009);
		a.rod(leather, 0.123 * s, 0.181, -0.184, 0.06, 0.06, 0.025, 0, Math.PI / 2);
		a.box(ivory, 0.135 * s, 0.16, -0.011, 0.054, 0.031, 0.251);
		a.box(
			ivory,
			0.109 * s,
			0.127,
			0.101,
			0.055,
			0.14,
			0.019,
			-0.5,
			0,
			-s * 0.62,
		);
		a.box(
			ivory,
			-0.017 * s,
			-0.046,
			0.142 + s * 0.006,
			0.056,
			0.36,
			0.017,
			-0.025,
			0,
			-s * 0.616,
		);
		a.box(
			g.facings,
			0.193 * s,
			0.144,
			0.012,
			0.126,
			0.03,
			0.128,
			0,
			0,
			-s * 0.2,
		);
		a.box(gold, 0.199 * s, 0.159, 0.015, 0.104, 0.012, 0.123, 0, 0, -s * 0.2);
	}
	a.box(brass, 0, -0.024, 0.159, 0.067, 0.069, 0.011);
	a.box(ivory, 0, -0.183, 0.105, 0.323, 0.057, 0.052);
	a.box(gold, 0, -0.181, 0.14, 0.094, 0.053, 0.017);
	return a;
}
export function uniforms(root: T.Group, g: Score["units"][number]) {
	const count = g.files * g.ranks;
	const rod = shape(),
		paper = shape();
	rod.rod(steel, 0, 0, 0.5, 0.009, 0.009, 1, Math.PI / 2);
	rod.rod(brass, 0, 0, 0.976, 0.015, 0.015, 0.048, Math.PI / 2);
	paper.rod(0xd5bc8d, 0, 0.041, 0, 0.017, 0.017, 0.1);
	const rods = rod.mount(root, count),
		papers = paper.mount(root, count);
	const faces = features().mount(root, count),
		hats = cap(g).mount(root, count),
		packs = pack(g).mount(root, count),
		guns = musket().mount(root, count);
	return {
		faces,
		rods,
		papers,
		hats,
		packs,
		guns,
		dispose() {
			rods.dispose();
			papers.dispose();
			faces.dispose();
			hats.dispose();
			packs.dispose();
			guns.dispose();
		},
	};
}
/** Once the hand opens, the weapon is independent of the falling man, including on seek. */
export function dropped(
	from: T.Matrix4,
	elapsed: number,
	side: number,
	phase: number,
) {
	const start = new T.Vector3().setFromMatrixPosition(from),
		initial = new T.Quaternion().setFromRotationMatrix(from);
	const ground = 0.052,
		flight = Math.sqrt((2 * Math.max(0, start.y - ground)) / 9.81);
	const t = Math.min(flight, elapsed),
		bounce = elapsed - t;
	start.x += side * (0.42 + phase * 0.54) * t;
	start.z += t * (phase - 0.5);
	start.y =
		Math.max(ground, start.y - 4.905 * t * t) +
		4.905 * bounce * Math.max(0, 0.178 - bounce);
	const end = new T.Quaternion().setFromEuler(
		new T.Euler(0, side * (0.79 + phase * 1.16), Math.PI / 2, "YXZ"),
	);
	initial.slerp(end, smooth(0, flight * 0.91, t));
	const tip = new T.Vector3(0.046, 0.037, 1.42).applyQuaternion(initial);
	start.y = Math.max(start.y, 0.02 - tip.y);
	return new T.Matrix4().makeRotationFromQuaternion(initial).setPosition(start);
}
