/**
 * 石の牢。海の見える窓が一つ、板の戸が一つ。床の真ん中が原点で、窓は -x の壁、戸は +z の壁の +x 寄り。
 * 日の光は、本当に窓を通った分だけが、四角く床に落ちる。
 */
import * as T from "three";
import { agedTimber, beam, discard, mesh, randomFrom, stone } from "./look";
import { floor, joined, wall } from "./masonry";

export const cell = {
	wide: 5.4,
	deep: 4.6,
	high: 3,
	thick: 0.5,
	window: { z: -0.1, low: 1.12, wide: 1.05, high: 1.15 },
	door: { x: 1.55, wide: 1, high: 2.05 },
} as const;
export function prison(seed = 5) {
	const { wide, deep, high, thick, window: w, door: d } = cell;
	const root = new T.Group();
	root.name = "cell";
	const rock = stone("#a3947b", 0.5);
	const slabs = stone("#8f836f", 0.7);
	const add = (
		shape: T.BufferGeometry,
		material: T.Material,
		x: number,
		y: number,
		z: number,
		yaw = 0,
	) => {
		const own = mesh(shape, material);
		own.position.set(x, y, z);
		own.rotation.y = yaw;
		root.add(own);
		return own;
	};
	const long = deep + thick * 2;
	const sides = {
		sea: add(
			wall({
				wide: long,
				high,
				deep: thick,
				seed,
				holes: [{ x: -w.z, low: w.low, wide: w.wide, high: w.high }],
			}),
			rock,
			-(wide + thick) / 2,
			0,
			0,
			Math.PI / 2,
		),
		back: add(
			wall({ wide, high, deep: thick, seed: seed + 1 }),
			rock,
			0,
			0,
			-(deep + thick) / 2,
		),
		right: add(
			wall({ wide: long, high, deep: thick, seed: seed + 2 }),
			rock,
			(wide + thick) / 2,
			0,
			0,
			-Math.PI / 2,
		),
		front: add(
			wall({
				wide,
				high,
				deep: thick,
				seed: seed + 3,
				holes: [{ x: -d.x, low: 0, wide: d.wide, high: d.high }],
			}),
			rock,
			0,
			0,
			(deep + thick) / 2,
			Math.PI,
		),
	};
	add(floor(wide + 0.6, deep + 0.6, 0.78, seed), slabs, 0, 0, 0);
	const { material: wood, age } = agedTimber();
	age.value = 0.75;
	const rnd = randomFrom(seed);
	// 天井の梁と、その上の板。すき間から光がもれないように、上に一枚のせる。
	const beams: T.BufferGeometry[] = [];
	for (let z = -deep / 2 + 0.3; z < deep / 2; z += 0.78)
		beams.push(
			beam([wide + 0.5, 0.2, 0.17], rnd()).translate(0, high - 0.1, z),
		);
	for (let x = -wide / 2; x < wide / 2; x += 0.28)
		beams.push(
			beam([0.274, 0.05, deep + 0.5], rnd(), 0.004).translate(
				x + 0.14,
				high + 0.025,
				0,
			),
		);
	add(joined(beams), wood, 0, 0, 0);
	add(
		new T.BoxGeometry(wide + 1.6, 0.2, deep + 1.6),
		new T.MeshStandardMaterial({ color: "#544a3d" }),
		0,
		high + 0.16,
		0,
	);
	// 窓の下の石と、立てた二本の木。
	add(
		beam([thick + 0.1, 0.09, w.wide + 0.02], rnd(), 0.012),
		rock,
		-(wide + thick) / 2,
		w.low - 0.03,
		w.z,
	);
	const leaf = new T.Group();
	const boards: T.BufferGeometry[] = [];
	for (let k = 0; k < 5; k++)
		boards.push(
			beam([d.wide / 5 - 0.004, d.high - 0.03, 0.05], rnd(), 0.004).translate(
				-(k + 0.5) * (d.wide / 5),
				d.high / 2,
				0,
			),
		);
	for (const y of [0.32, 1.02, 1.74])
		boards.push(
			beam([d.wide - 0.05, 0.13, 0.035], rnd()).translate(
				-d.wide / 2,
				y,
				-0.042,
			),
		);
	leaf.add(mesh(joined(boards), wood));
	const metal = new T.MeshStandardMaterial({
		color: "#393633",
		roughness: 0.55,
		metalness: 0.6,
	});
	for (const y of [0.32, 1.74])
		leaf.add(
			mesh(
				new T.BoxGeometry(0.5, 0.045, 0.012).translate(-0.25, y, -0.066),
				metal,
			),
		);
	leaf.add(
		mesh(
			new T.TorusGeometry(0.05, 0.008, 8, 22).translate(
				-d.wide + 0.12,
				1.02,
				-0.075,
			),
			metal,
		),
	);
	leaf.position.set(d.x + d.wide / 2, 0.015, deep / 2 + 0.1);
	root.add(leaf);
	// 鎖をつなぐ、壁の環。
	const ring = new T.Vector3(-0.9, 0.42, -deep / 2);
	add(
		mesh(new T.TorusGeometry(0.05, 0.009, 8, 22), metal).geometry,
		metal,
		ring.x,
		ring.y,
		ring.z + 0.03,
	);
	return {
		root,
		sides,
		ring,
		/** 戸。0 で閉まり、1 で開く（外へ90度ほど）。 */
		door(open: number) {
			leaf.rotation.y = -1.62 * open;
		},
		/**
		 * 光の四角の真ん中が床の (x, z) に来る、日の向き（牢から日へ）。x は大きいほど、日が低い。
		 */
		sunFor(x: number, z: number) {
			const from = new T.Vector3(-(wide + thick) / 2, w.low + w.high / 2, w.z);
			return from.sub(new T.Vector3(x, 0, z)).normalize();
		},
		dispose: () => discard(root),
	};
}
