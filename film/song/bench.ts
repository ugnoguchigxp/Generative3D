/** 立体の地図を作る旅の宿と、同じ形で確かめる今の机。 */
import * as T from "three";
import { cloth } from "../strata/cloth";
import { lamp, table, TOP } from "./desk";
import { earth, NOW, type State } from "../strata/earth";
import {
	ball,
	bar,
	box,
	joined,
	mesh,
	plain,
	rolls,
	skinned,
	turned,
	type V3,
	wooden,
} from "../strata/kit";
import { airs, setOf } from "../strata/set";
import { seat, shellShape } from "../strata/shell";
import { chamber } from "./study";

/** ろうの地図の、机の上での大きさ。 */
export const SCALE = 0.047;
const LIFT = 3.1 * SCALE;
/** 模型の座標から、机の上の場所へ。 */
export const onDesk = ([x, y, z]: V3): V3 => [
	x * SCALE,
	TOP + LIFT + 0.012 + y * SCALE,
	(z + 4.5) * SCALE,
];
/** 平野になる前の、くぼみだけの形。 */
export const EMPTY: State = { ...NOW, lake: 0.55, mud: 0, home: 0, green: 0 };
delete EMPTY.shore;
function waxed(scene: T.Scene) {
	const wax = earth({ wax: true });
	wax.root.scale.setScalar(SCALE);
	wax.root.position.set(0, TOP + LIFT + 0.012, 4.5 * SCALE);
	scene.add(wax.root);
	const board = mesh(
		box(24.8 * SCALE, 0.012, 9.8 * SCALE).translate(0, TOP + 0.006, 0),
		wooden("#7d5c3c"),
	);
	scene.add(board);
	return { ...wax, board };
}
export function inn() {
	const place = setOf({
		...airs.night,
		low: "#64738c",
		high: "#2c3950",
		stars: 0,
		power: 0.8,
		soft: 1.15,
	});
	const { scene } = place;
	scene.add(
		chamber(5.4, 4.6, 2.7, { x: 1.1, y: 1.5, wide: 1.6, high: 1.2 }),
		table(1.7, 0.8),
	);
	const wax = waxed(scene);
	const light = lamp(3);
	light.root.position.set(-0.95, 1.36, 0.8);
	scene.add(
		light.root,
		mesh(
			joined([
				bar([-0.95, 0, 0.8], [-0.95, 1.36, 0.8], 0.016),
				bar([-1.1, 0.02, 0.8], [-0.8, 0.02, 0.8], 0.016),
				bar([-0.95, 0.02, 0.65], [-0.95, 0.02, 0.95], 0.016),
			]),
			wooden("#4a3125", "y"),
		),
	);
	const bowl = mesh(
		turned([
			[0, 0],
			[0.05, 0],
			[0.085, 0.045],
			[0.08, 0.046],
			[0.045, 0.008],
			[0, 0.008],
		]),
		plain("#8a7f6c", 0.5),
	);
	bowl.position.set(0.7, TOP, 0.31);
	const paste = mesh(
		ball(0.07, 24).scale(1, 0.36, 1),
		skinned({
			color: "#8d6b43",
			own: true,
			bump: 0.004,
			paint: `float g=n3(p*160.);c*=.6+.8*g;b=g;`,
		}),
	);
	paste.position.set(0.7, TOP + 0.034, 0.31);
	scene.add(bowl, paste);
	// 窓の外の雪。
	const rnd = rolls(3);
	const flakes = Array.from(
		{ length: 420 },
		() =>
			[
				-1 + 4.5 * rnd(),
				3.4 * rnd(),
				-2.6 - 3 * rnd(),
				0.6 + 0.6 * rnd(),
			] as const,
	);
	const shape = new T.BufferGeometry();
	const spots = new Float32Array(flakes.length * 3);
	shape.setAttribute("position", new T.BufferAttribute(spots, 3));
	const snow = new T.Points(
		shape,
		new T.PointsMaterial({
			color: "#e4e9ee",
			size: 0.035,
			transparent: true,
			opacity: 0.9,
			fog: false,
		}),
	);
	snow.frustumCulled = false;
	scene.add(snow);
	return {
		...place,
		wax,
		light,
		snowing(second: number) {
			for (const [i, [x, y, z, v]] of flakes.entries())
				spots.set(
					[
						x + 0.12 * Math.sin(second * v + i),
						3.4 - ((3.4 - y + second * v * 0.55) % 3.4),
						z,
					],
					i * 3,
				);
			shape.getAttribute("position").needsUpdate = true;
		},
	};
}
/** 口のある水さし。口の先が +x、持ち手が -x。原点は、まん中。 */
function jug(colour: string) {
	const root = new T.Group();
	root.add(
		mesh(
			turned([
				[0, -0.07],
				[0.042, -0.07],
				[0.052, -0.05],
				[0.054, 0],
				[0.043, 0.05],
				[0.046, 0.075],
				[0.042, 0.074],
				[0.038, 0.05],
				[0.047, 0],
				[0.045, -0.045],
				[0, -0.058],
			]),
			plain(colour, 0.35),
		),
		mesh(
			joined([bar([0.036, 0.055, 0], [0.072, 0.078, 0], 0.016, 0.009)]),
			plain(colour, 0.35),
		),
		mesh(
			new T.TorusGeometry(0.037, 0.0065, 10, 28, Math.PI)
				.rotateZ(Math.PI / 2)
				.translate(-0.045, 0.005, 0),
			plain(colour, 0.35),
		),
	);
	return root;
}
export function lab() {
	const place = setOf(airs.desk);
	const { scene } = place;
	scene.add(
		mesh(
			box(2.4, 0.04, 1.25).translate(0, TOP - 0.02, 0.05),
			wooden("#b79a74", "x", 0.55),
		),
		mesh(
			joined(
				[-1, 1].flatMap((a) =>
					[-1, 1].map((b) =>
						bar(
							[a * 1.08, 0, 0.05 + b * 0.52],
							[a * 1.08, TOP - 0.04, 0.05 + b * 0.52],
							0.028,
						),
					),
				),
			),
			plain("#6c6f70", 0.5),
		),
		mesh(
			box(9, 3.4, 0.1).translate(0, 1.7, -2.6),
			skinned({ color: "#b7b9b1", paint: `c*=.94+.1*f3(p*1.5);` }),
		),
		mesh(box(9, 0.1, 8).translate(0, -0.05, 0), wooden("#8f7c63", "z")),
		mesh(
			joined([
				box(2.6, 0.035, 0.3).translate(-0.9, 1.52, -2.4),
				box(2.6, 0.035, 0.3).translate(-0.9, 1.98, -2.4),
			]),
			wooden("#9a7d58"),
		),
	);
	const rnd = rolls(12);
	for (let i = 0; i < 26; i++) {
		const high = 0.2 + 0.14 * rnd();
		const it = mesh(
			box(0.045 + 0.03 * rnd(), high, 0.19),
			plain(["#7b8a8f", "#9b8564", "#8a6d60", "#6f7b68", "#a9a08b"][i % 5]!),
		);
		it.position.set(
			-2.05 + (i % 13) * 0.088,
			(i < 13 ? 1.54 : 2.0) + high / 2,
			-2.4,
		);
		scene.add(it);
	}
	const wax = waxed(scene);
	// 横から押す、重ねた布。ろうの地図とは、同時に出さない。
	const folds = cloth();
	folds.root.visible = false;
	scene.add(folds.root);
	// 模型の、山のすそに置いた貝。
	const spiral = mesh(
		shellShape(["#d8cdb2", "#9c8f77", "#4d463b"]),
		plain("#ffffff", 0.75, { vertexColors: true, side: T.DoubleSide }),
	);
	seat(spiral);
	const shell = new T.Group();
	shell.add(spiral);
	// うず巻きを、二つの貝を並べる画の目の方へ。
	shell.rotation.y = 1.1;
	shell.scale.setScalar(0.062);
	scene.add(shell);
	const [blue, brown] = [jug("#7f98a3"), jug("#9c7f54")];
	const stream = new T.Mesh(
		new T.CylinderGeometry(1, 0.7, 1, 12, 1, true),
		new T.MeshStandardMaterial({
			transparent: true,
			opacity: 0.85,
			roughness: 0.2,
		}),
	);
	scene.add(blue, brown, stream);
	return {
		...place,
		wax,
		folds,
		/** ろうの地図をかたづけて、布を出す。 */
		clear(away: boolean) {
			wax.root.visible = wax.board.visible = !away;
			folds.root.visible = away;
		},
		shell,
		blue,
		brown,
		/** 注ぎ口から落ちる水。 */
		pour(colour: string, from: V3, to: number, much: number) {
			stream.visible = much > 0.02;
			stream.material.color.set(colour);
			stream.position.set(from[0], (from[1] + to) / 2, from[2]);
			stream.scale.set(
				0.0065 * much,
				Math.max(0.01, from[1] - to),
				0.0065 * much,
			);
		},
	};
}
