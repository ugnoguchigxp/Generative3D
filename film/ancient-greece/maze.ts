/**
 * 迷宮。升目の絵から、通路の壁を組む。入口は外に開いた石の門で、両わきに、下が細いクレタの柱が立つ。
 * 升の真ん中が (x*pitch, z*pitch)。+z が入口の外。
 */
import * as T from "three";
import { discard, mesh, paintedWood, seeded, stone } from "./look";
import { floor, joined, wall } from "./masonry";

export const pitch = 2.3;
/** 壁の面は、升の境より into だけ通路へ出る。通路の幅は 1.78。 */
export const maze = { high: 3.1, thick: 0.55, into: 0.26 };
/** # は石、. は通路、E は入口、M は奥の広間。 */
const plan = [
	"###########",
	"#...#.....#",
	"#.#.#.###.#",
	"#.#...#...#",
	"#.#####.###",
	"#.#MMM#...#",
	"#.#MMM###.#",
	"#..MMM#...#",
	"#####.#.###",
	"#...#...#.#",
	"#.#.###.#.#",
	"#.#.....#.#",
	"#.#####.#.#",
	"#.......#.#",
	"#####E#####",
] as const;
const middle = plan.at(-1)!.indexOf("E");
const at = (col: number, row: number) => plan[row]?.[col] ?? " ";
export const cellAt = (col: number, row: number) =>
	new T.Vector3((col - middle) * pitch, 0, (row - plan.length + 1) * pitch);
/** 入口から広間までの、いちばん短い道。升の真ん中を通る。 */
export function way(): T.Vector3[] {
	const start = [middle, plan.length - 1] as const;
	const key = (c: number, r: number) => `${c},${r}`;
	const before = new Map<string, readonly [number, number] | undefined>([
		[key(...start), undefined],
	]);
	const next: (readonly [number, number])[] = [start];
	while (next.length) {
		const [c, r] = next.shift()!;
		if (at(c, r) === "M") {
			const line: T.Vector3[] = [];
			for (
				let p: readonly [number, number] | undefined = [c, r];
				p;
				p = before.get(key(...p))
			)
				line.unshift(cellAt(...p));
			return line;
		}
		for (const [x, z] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			const to = [c + x, r + z] as const;
			if (!/[.ME]/.test(at(...to)) || before.has(key(...to))) continue;
			before.set(key(...to), [c, r]);
			next.push(to);
		}
	}
	throw new Error("迷宮の奥へ行く道がありません");
}
/** 道を、角を丸めて歩く。u は 0〜1。 */
export function walk(points: readonly T.Vector3[]) {
	const curve = new T.CatmullRomCurve3(
		points.flatMap((p, i) => {
			const [a, b] = [points[i - 1], points[i + 1]];
			return a && b ? [p.clone().lerp(a, 0.28), p.clone().lerp(b, 0.28)] : [p];
		}),
		false,
		"centripetal",
	);
	return {
		long: curve.getLength(),
		at: (u: number) => curve.getPointAt(Math.min(1, Math.max(0, u))),
	};
}
export function labyrinth(seed = 8) {
	const { high, thick, into } = maze;
	const root = new T.Group();
	root.name = "labyrinth";
	const rock = stone("#8d8069", 0.45);
	const walls: T.BufferGeometry[] = [];
	let n = seed;
	const open = (c: number, r: number) => /[.ME]/.test(at(c, r));
	// 通路と石の境目にだけ、壁の面を立てる。まっすぐ続く所は一枚にする。
	for (let row = 0; row < plan.length; row++)
		for (const side of [-1, 1]) {
			let from = -1;
			for (let col = 0; col <= plan[0]!.length; col++) {
				const here =
					open(col, row) &&
					!open(col, row + side) &&
					!(row === plan.length - 1 && side > 0);
				if (here && from < 0) from = col;
				if (here || from < 0) continue;
				const [a, b] = [cellAt(from, row), cellAt(col - 1, row)];
				const long = b.x - a.x + pitch + 2 * into;
				walls.push(
					wall({ wide: long, high, deep: thick, seed: n++ })
						.rotateY(side > 0 ? Math.PI : 0)
						.translate(
							(a.x + b.x) / 2,
							0,
							a.z + side * (pitch / 2 + thick / 2 - into),
						),
				);
				from = -1;
			}
		}
	for (let col = 0; col < plan[0]!.length; col++)
		for (const side of [-1, 1]) {
			let from = -1;
			for (let row = 0; row <= plan.length; row++) {
				const here = open(col, row) && !open(col + side, row);
				if (here && from < 0) from = row;
				if (here || from < 0) continue;
				const [a, b] = [cellAt(col, from), cellAt(col, row - 1)];
				walls.push(
					wall({
						wide: b.z - a.z + pitch + 2 * into,
						high,
						deep: thick,
						seed: n++,
					})
						.rotateY(-side * Math.PI * 0.5)
						.translate(
							a.x + side * (pitch / 2 + thick / 2 - into),
							0,
							(a.z + b.z) / 2,
						),
				);
				from = -1;
			}
		}
	root.add(mesh(joined(walls), rock));
	const [w, d] = [plan[0]!.length * pitch, plan.length * pitch];
	const ground = mesh(floor(w, d + 9, 0.95, seed), stone("#7e735f", 0.6));
	ground.position.set(0, 0, cellAt(0, 0).z + (d - pitch) / 2 + 4.5);
	root.add(ground);
	const lid = mesh(new T.BoxGeometry(w, 0.3, d), stone("#6f6553"));
	lid.position.set(0, high + 0.15, cellAt(0, 0).z + (d - pitch) / 2);
	root.add(lid);
	// 入口。まぐさ石と、赤い柱。糸は、右の柱に結ぶ。
	const face = cellAt(middle, plan.length - 1).z + pitch / 2;
	const front = mesh(
		wall({
			wide: w,
			high: high + 1.3,
			deep: 0.7,
			seed: 99,
			course: 0.46,
			holes: [{ x: 0, low: 0, wide: 1.7, high: 2.55 }],
		}),
		stone("#a59376", 0.25),
	);
	front.position.set(0, 0, face + 0.36);
	root.add(front);
	const [red, dark] = [
		paintedWood("#7c3a2f", 0.35),
		paintedWood("#26201e", 0.2),
	];
	const posts = [-1, 1].map((side) => {
		const post = new T.Group();
		post.add(
			mesh(
				seeded(
					new T.CylinderGeometry(0.2, 0.145, 2.36, 26).translate(0, 1.3, 0),
					0.2,
				),
				red,
			),
			mesh(
				seeded(
					new T.CylinderGeometry(0.24, 0.24, 0.12, 26).translate(0, 0.06, 0),
					0.4,
				),
				stone("#8c8371"),
			),
			mesh(
				seeded(
					new T.CapsuleGeometry(0.19, 0.12, 8, 26)
						.scale(1.42, 0.62, 1.42)
						.translate(0, 2.55, 0),
					0.5,
				),
				dark,
			),
			mesh(
				seeded(new T.BoxGeometry(0.66, 0.13, 0.66).translate(0, 2.77, 0), 0.7),
				red,
			),
		);
		post.position.set(side * 1.32, 0, face + 1.05);
		root.add(post);
		return post;
	});
	const lintel = mesh(
		wall({ wide: 3.7, high: 0.42, deep: 0.95, course: 0.42, seed: 5 }),
		stone("#a59376", 0.2),
	);
	lintel.position.set(0, 2.84, face + 1);
	root.add(lintel);
	return {
		root,
		posts,
		/** 糸を結ぶ所。 */
		knot: new T.Vector3(1.32 - 0.165, 1.02, face + 1.05),
		/** 入口の外の石の面。 */
		face,
		/** 奥の広間のまん中。 */
		hall: cellAt(4, 6),
		dispose: () => discard(root),
	};
}
