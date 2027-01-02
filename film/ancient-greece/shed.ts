/** 古い板をしまう小屋。床の真ん中が原点で、+z の壁に両開きの戸がある。 */
import * as T from "three";
import type { Galley, Piece } from "./galley";
import { agedTimber, beam, discard, mesh, randomFrom, seeded } from "./look";
import { joined } from "./masonry";

export const shed = {
	wide: 6.4,
	deep: 8.6,
	high: 3.5,
	door: { wide: 3.4, high: 3.05 },
};
export function timberShed(seed = 14) {
	const { wide, deep, high, door } = shed;
	const root = new T.Group();
	root.name = "shed";
	const rnd = randomFrom(seed);
	const { material: wood, age } = agedTimber();
	age.value = 0.62;
	const parts: T.BufferGeometry[] = [];
	const rise = 1.35;
	const roofAt = (x: number) => high + rise * (1 - Math.abs(x) / (wide / 2));
	for (const x of [-1, 1])
		for (const z of [-1, 0, 1])
			parts.push(
				beam([0.2, high, 0.2], rnd()).translate(
					(x * wide) / 2,
					high / 2,
					(z * deep) / 2,
				),
			);
	const planks = (
		from: number,
		to: number,
		put: (p: number, w: number) => void,
	) => {
		for (let p = from; p < to - 0.02;) {
			const w = Math.min(to - p, 0.2 + 0.09 * rnd());
			put(p + w / 2, w - 0.008);
			p += w;
		}
	};
	for (const x of [-1, 1])
		planks(-deep / 2, deep / 2, (z, w) =>
			parts.push(
				beam([0.035, high - 0.03 * rnd(), w], rnd(), 0.004).translate(
					x * (wide / 2 + 0.05),
					high / 2,
					z,
				),
			),
		);
	planks(-wide / 2, wide / 2, (x, w) => {
		const top = roofAt(x) - 0.08;
		parts.push(
			beam([w, top, 0.035], rnd(), 0.004).translate(
				x,
				top / 2,
				-deep / 2 - 0.05,
			),
		);
		if (Math.abs(x) > door.wide / 2 + w / 2)
			parts.push(
				beam([w, top, 0.035], rnd(), 0.004).translate(
					x,
					top / 2,
					deep / 2 + 0.05,
				),
			);
		else
			parts.push(
				beam([w, top - door.high, 0.035], rnd(), 0.004).translate(
					x,
					(top + door.high) / 2,
					deep / 2 + 0.05,
				),
			);
	});
	for (const x of [-1, 1])
		parts.push(
			beam([0.16, door.high, 0.16], rnd()).translate(
				x * (door.wide / 2 + 0.06),
				door.high / 2,
				deep / 2,
			),
		);
	parts.push(
		beam([door.wide + 0.5, 0.18, 0.2], rnd()).translate(
			0,
			door.high + 0.06,
			deep / 2,
		),
	);
	const slope = Math.atan2(rise, wide / 2);
	const run = Math.hypot(rise, wide / 2) + 0.5;
	for (const s of [-1, 1]) {
		planks(-deep / 2 - 0.4, deep / 2 + 0.4, (z, w) =>
			parts.push(
				beam([run, 0.035 + 0.012 * rnd(), w], rnd(), 0.004)
					.rotateZ(-s * slope)
					.translate(
						(s * run * Math.cos(slope)) / 2,
						high + rise + 0.05 - (run * Math.sin(slope)) / 2,
						z,
					),
			),
		);
		for (const z of [-deep / 2, 0, deep / 2])
			parts.push(
				beam([run, 0.15, 0.11], rnd())
					.rotateZ(-s * slope)
					.translate(
						(s * run * Math.cos(slope)) / 2,
						high + rise - 0.07 - (run * Math.sin(slope)) / 2,
						z,
					),
			);
	}
	root.add(mesh(joined(parts), wood));
	const metal = new T.MeshStandardMaterial({
		color: "#3a3632",
		roughness: 0.6,
		metalness: 0.5,
	});
	const leaves = [-1, 1].map((s) => {
		const leaf = new T.Group();
		const own: T.BufferGeometry[] = [];
		planks(0.01, door.wide / 2 - 0.01, (x, w) =>
			own.push(
				beam([w, door.high - 0.05, 0.04], rnd(), 0.004).translate(
					-s * x,
					door.high / 2,
					0,
				),
			),
		);
		for (const y of [0.4, 2.5])
			own.push(
				beam([door.wide / 2 - 0.06, 0.16, 0.05], rnd()).translate(
					(-s * door.wide) / 4,
					y,
					0.044,
				),
			);
		own.push(
			beam([2.42, 0.13, 0.046], rnd())
				.rotateZ(s * 1.02)
				.translate((-s * door.wide) / 4, 1.45, 0.043),
		);
		leaf.add(
			mesh(joined(own), wood),
			mesh(
				new T.TorusGeometry(0.06, 0.01, 8, 22).translate(
					-s * (door.wide / 2 - 0.16),
					1.2,
					0.09,
				),
				metal,
			),
		);
		leaf.position.set((s * door.wide) / 2, 0.02, deep / 2 + 0.13);
		root.add(leaf);
		return { leaf, s };
	});
	const earth = mesh(
		seeded(
			new T.PlaneGeometry(wide, deep)
				.rotateX(-Math.PI / 2)
				.translate(0, 0.012, 0),
			0.5,
		),
		new T.MeshStandardMaterial({ color: "#6d5b42", roughness: 1 }),
	);
	root.add(earth);
	return {
		root,
		/** 戸。0 で閉まり、1 で外へ開ききる。 */
		door(open: number) {
			for (const { leaf, s } of leaves) leaf.rotation.y = s * 2.25 * open;
		},
		dispose: () => discard(root),
	};
}

/** 小屋にしまった木の置き場所。小屋の座標で、木ごとの場所と向き。先にしまった物ほど下にある。 */
export function stored(ship: Pick<Galley, "pieces" | "printed">) {
	const { wide, deep } = shed;
	const places = new Map<Piece, { at: T.Vector3; turn: T.Quaternion }>();
	const rnd = randomFrom(52);
	const heaps = new Map<string, number>();
	const lay = (heap: string, by: number) => {
		const y = heaps.get(heap) ?? 0.1;
		heaps.set(heap, y + by);
		return y;
	};
	let n = 0;
	for (const p of ship.pieces.toSorted((a, b) => a.mended - b.mended)) {
		const yaw = new T.Quaternion().setFromAxisAngle(
			new T.Vector3(0, 1, 0),
			0.07 * (rnd() - 0.5),
		);
		const z = (rnd() - 0.5) * 0.5 - deep * 0.09;
		if (p === ship.printed) continue;
		if (p.kind === "plank") {
			// 左右の壁ぎわに、三列ずつ。
			const heap = n++ % 6;
			const x = (heap % 2 ? 1 : -1) * (wide / 2 - 0.56 - 0.47 * (heap >> 1));
			places.set(p, {
				at: new T.Vector3(x, lay(`plank${heap}`, 0.165), z),
				turn: yaw.multiply(p.flat),
			});
		} else if (p.kind === "bench") {
			const heap = n++ % 2;
			const turn = new T.Quaternion().setFromAxisAngle(
				new T.Vector3(0, 1, 0),
				Math.PI / 2 + 0.05 * (rnd() - 0.5),
			);
			places.set(p, {
				at: new T.Vector3(
					(heap - 0.5) * 0.36,
					lay(`bench${heap}`, 0.062),
					-deep / 2 + 2,
				),
				turn,
			});
		} else if (p.kind === "rail")
			places.set(p, {
				at: new T.Vector3(
					(rnd() - 0.5) * 0.7,
					lay("rail", 0.09),
					0.5 + 0.5 * rnd(),
				),
				turn: yaw,
			});
		else if (p.kind === "rib") {
			// 奥の壁に立てかける。
			const k = lay("rib", 1) - 0.1;
			places.set(p, {
				at: new T.Vector3(
					0.12 * (rnd() - 0.5),
					1.25 + 0.03 * k,
					-deep / 2 + 0.35 + 0.085 * k,
				),
				turn: new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.1),
			});
		} else {
			const k = lay("keel", 1) - 0.1;
			places.set(p, {
				at: new T.Vector3(
					(k % 2 ? 1 : -1) * (0.55 + 0.1 * k),
					Math.max(0.15, p.size.y / 2 + 0.05),
					-deep / 2 + 3 + 0.12 * k,
				),
				turn: yaw,
			});
		}
	}
	// 手形の板は、いちばん後にしまうので、いちばん手前の台の上に、手形を上にして置く。
	places.set(ship.printed, {
		at: new T.Vector3(0, 0.75, 1.3),
		turn: ship.printed.flat.clone(),
	});
	// 反った木が床にめり込まないように、いちばん低い所を床の上まで上げる。
	const v = new T.Vector3();
	for (const [{ mesh }, { at, turn }] of places) {
		const p = mesh.geometry.getAttribute("position");
		let low = Infinity;
		for (let i = 0; i < p.count; i++)
			low = Math.min(low, v.fromBufferAttribute(p, i).applyQuaternion(turn).y);
		at.y = Math.max(at.y, 0.03 - low);
	}
	return places;
}
