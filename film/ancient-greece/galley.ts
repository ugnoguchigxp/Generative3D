/**
 * 三十本の櫂の船。両舷に15本ずつの長い船で、板、肋材、船べり、腰かけの全部が、1つずつ外せる。
 * メートル。船首が +z、水面が y = 0、竜骨の底は y = -0.72。右舷（船首に向かって右）は -x、左舷は +x。
 */
import * as T from "three";
import { handprint } from "./hand";
import {
	agedTimber,
	beam,
	cloth,
	discard,
	freshTimber,
	mesh,
	paintedWood,
	outside,
	girth,
	randomFrom,
	seeded,
	smooth,
	tarred,
} from "./look";

export const long = 22;
const half = 1.86;
const strakes = 9;
const thick = 0.052;
/** 竜骨の底から陸の台まで。陸に上げるときは、root をこれだけ持ち上げる。 */
export const keelDepth = 0.72;
const { PI, sin, cos, min, max, abs } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** t は船尾0〜船首1。幅、竜骨の高さ、船べりの高さ。 */
const broad = (t: number) =>
	max(
		0.022,
		(1 - max(0, (0.42 - t) / 0.42) ** 2.3) *
			(1 - max(0, (t - 0.56) / 0.44) ** 2.5),
	);
const keelAt = (t: number) =>
	-0.62 +
	1.25 * max(0, (0.13 - t) / 0.13) ** 2 +
	0.2 * max(0, (t - 0.9) / 0.1) ** 2;
export const railAt = (t: number) =>
	1.02 +
	1.35 * max(0, (0.3 - t) / 0.3) ** 2.2 +
	0.72 * max(0, (t - 0.72) / 0.28) ** 2.1;
/** u は竜骨0〜船べり1。船首は下が前へ突き出し、船尾は上へ巻く。 */
const alongAt = (t: number, u: number) =>
	mix(
		-long * (0.395 + 0.085 * u ** 0.8),
		long * (0.475 - 0.045 * u + 0.018 * u * u),
		t,
	);
/** 船の外側の面。side は ±1。inward だけ内へ入る。 */
export function hullAt(t: number, u: number, side: number, inward = 0) {
	const bow = smooth(0.7, 1, t);
	const stern = smooth(0.3, 0, t);
	const full = mix(0.62, 1.25, max(bow, stern * 0.8));
	const out = sin(min(1, u * 1.06) * PI * 0.5) ** full * (0.94 + 0.06 * u);
	const w = max(0.012, half * broad(t) * out - inward);
	const y = mix(
		keelAt(t),
		railAt(t),
		1 - (1 - u) ** mix(0.62, 1, max(bow, stern)),
	);
	return new T.Vector3(
		side * w,
		mix(keelAt(t), railAt(t), u ** mix(1.55, 1.05, max(bow, stern))) * 0.82 +
			y * 0.18,
		alongAt(t, u),
	);
}

export type Kind = "keel" | "rib" | "plank" | "rail" | "bench";
export type Piece = {
	id: string;
	kind: Kind;
	mesh: T.Mesh;
	/** 組んだときの、まん中の位置。 */
	home: T.Vector3;
	size: T.Vector3;
	/** 長い向きを z にして、平らに寝かせる向き。 */
	flat: T.Quaternion;
	/** 組み立てる順と、傷んで取り替える順。0 から。 */
	built: number;
	mended: number;
};

/** 面の上の格子を、厚みのある板にする。間に細いすき間が残り、板の境が見える。 */
function plankShape(
	side: number,
	[t0, t1]: readonly [number, number],
	[u0, u1]: readonly [number, number],
	seed: number,
) {
	const rows = max(3, Math.ceil((t1 - t0) * 34));
	const gap = 0.0055;
	const across = [
		[0, 0.016],
		[0.05, 0],
		[0.5, -0.003],
		[0.95, 0],
		[1, 0.016],
		[1, thick],
		[0.5, thick],
		[0, thick],
	] as const;
	const position: number[] = [];
	const uv: number[] = [];
	const index: number[] = [];
	const wide = hullAt((t0 + t1) / 2, u0, side).distanceTo(
		hullAt((t0 + t1) / 2, u1, side),
	);
	const cut = gap / max(0.05, wide);
	const end = gap / ((t1 - t0) * long);
	for (let i = 0; i <= rows; i++) {
		const t = mix(t0, t1, mix(end, 1 - end, i / rows));
		for (const [a, inward] of across) {
			const u = mix(u0, u1, mix(cut, 1 - cut, a));
			const p = hullAt(t, u, side, inward);
			position.push(p.x, p.y, p.z);
			uv.push(p.z, u * girth + inward);
		}
	}
	const n = across.length;
	const four = (a: number, b: number, c: number, d: number) =>
		side > 0 ? index.push(a, b, c, a, c, d) : index.push(a, c, b, a, d, c);
	for (let i = 0; i < rows; i++)
		for (let k = 0; k < n; k++) {
			const m = (k + 1) % n;
			four(i * n + k, i * n + m, (i + 1) * n + m, (i + 1) * n + k);
		}
	for (const [row, turn] of [
		[0, 1],
		[rows, -1],
	] as const) {
		const o = row * n;
		for (const [a, b, c, d] of [
			[0, 7, 6, 1],
			[1, 6, 5, 3],
			[3, 5, 4, 4],
		] as const)
			if (turn > 0) four(o + a, o + b, o + c, o + d);
			else four(o + a, o + d, o + c, o + b);
	}
	const shape = finished(position, uv, index, seed);
	// 外を向く面だけ、塗りが読めるようにする。
	const at = shape.getAttribute("uv");
	for (let i = 0; i < rows * n * 6; i++)
		if (Math.floor(i / 6) % n < 4) at.setY(i, at.getY(i) + outside);
	return shape;
}
function finished(
	position: number[],
	uv: number[],
	index: number[],
	seed: number,
) {
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	shape.setIndex(index);
	const flat = shape.toNonIndexed();
	shape.dispose();
	flat.computeVertexNormals();
	return seeded(flat, seed);
}
/** 道に沿って角材を通す。wide は横（x）、deep は道に直角な縦。 */
function timberAlong(
	points: readonly T.Vector3[],
	wide: (k: number) => number,
	deep: (k: number) => number,
	seed: number,
) {
	const position: number[] = [];
	const uv: number[] = [];
	const index: number[] = [];
	let run = 0;
	for (const [i, p] of points.entries()) {
		const ahead = points[min(points.length - 1, i + 1)]!.clone()
			.sub(points[max(0, i - 1)]!)
			.normalize();
		const flat = new T.Vector3(1, 0, 0)
			.addScaledVector(ahead, -ahead.x)
			.normalize();
		const up = ahead.clone().cross(flat);
		if (i) run += p.distanceTo(points[i - 1]!);
		const k = i / (points.length - 1);
		const [a, b] = [wide(k) / 2, deep(k) / 2];
		for (const [x, y] of [
			[-a, -b],
			[a, -b],
			[a, b],
			[-a, b],
		] as const) {
			const q = p.clone().addScaledVector(flat, x).addScaledVector(up, y);
			position.push(q.x, q.y, q.z);
			uv.push(run, x + y);
		}
	}
	for (let i = 0; i < points.length - 1; i++)
		for (let k = 0; k < 4; k++) {
			const [a, b] = [i * 4 + k, i * 4 + ((k + 1) % 4)];
			index.push(a, b, b + 4, a, b + 4, a + 4);
		}
	const o = (points.length - 1) * 4;
	index.push(0, 2, 1, 0, 3, 2, o, o + 1, o + 2, o, o + 2, o + 3);
	return finished(position, uv, index, seed);
}

/** 櫂の並ぶ所。k は船尾から0〜14。 */
const rowerAt = (k: number) => mix(0.2, 0.79, k / 14);
export type GalleyLook = { seed?: number; print?: boolean };
/** 帆。set は張った帆、furled は帆桁に巻いた帆。 */
export type SailState = "black" | "white" | "furled" | "none";

export function galley({ seed = 23, print = true }: GalleyLook = {}) {
	const rnd = randomFrom(seed);
	const root = new T.Group();
	root.name = "galley";
	const { material: old, age, paint } = agedTimber();
	const fresh = freshTimber();
	const tar = tarred();
	const pieces: Piece[] = [];
	const add = (id: string, kind: Kind, shape: T.BufferGeometry) => {
		shape.computeBoundingBox();
		const box = shape.boundingBox!;
		const home = box.getCenter(new T.Vector3());
		shape.translate(-home.x, -home.y, -home.z);
		const own = mesh(shape, old);
		own.name = id;
		own.position.copy(home);
		root.add(own);
		const piece: Piece = {
			id,
			kind,
			mesh: own,
			home,
			size: box.getSize(new T.Vector3()),
			flat: new T.Quaternion(),
			built: 0,
			mended: 0,
		};
		pieces.push(piece);
		return piece;
	};

	// 竜骨。船首は水面の下で前に突き出し、船尾は人の背より高く巻き上がる。
	const spine = (from: number, to: number) =>
		Array.from({ length: 13 }, (_, i) => {
			const t = mix(from, to, i / 12);
			return new T.Vector3(0, keelAt(t) - 0.04, alongAt(t, 0));
		});
	for (let k = 0; k < 4; k++)
		add(
			`keel-${k}`,
			"keel",
			timberAlong(
				spine(k / 4, (k + 1) / 4),
				() => 0.17,
				() => 0.2,
				rnd(),
			),
		);
	const [prow, tail] = [hullAt(1, 0, 1), hullAt(0, 0, 1)];
	const stem = new T.CatmullRomCurve3(
		[
			[prow.y - 0.02, prow.z + 0.66],
			[prow.y + 0.12, prow.z + 0.2],
			[0.3, hullAt(1, 0.5, 1).z + 0.08],
			[1.1, hullAt(1, 0.8, 1).z + 0.08],
			[railAt(1) + 0.12, hullAt(1, 1, 1).z + 0.12],
			[railAt(1) + 0.78, hullAt(1, 1, 1).z + 0.42],
			[railAt(1) + 1.02, hullAt(1, 1, 1).z + 0.78],
		].map(([y, z]) => new T.Vector3(0, y, z)),
	);
	add(
		"stem",
		"keel",
		timberAlong(
			stem.getPoints(26),
			(k) => 0.17 - 0.05 * k,
			(k) => (k < 0.12 ? 0.2 + 1.2 * k : 0.34 - 0.2 * k),
			rnd(),
		),
	);
	const sternLine = new T.CatmullRomCurve3(
		[
			[tail.y - 0.02, tail.z + 0.1],
			[1.35, hullAt(0, 0.55, 1).z - 0.06],
			[railAt(0) + 0.05, hullAt(0, 1, 1).z - 0.1],
			[railAt(0) + 0.85, hullAt(0, 1, 1).z - 0.05],
			[railAt(0) + 1.5, hullAt(0, 1, 1).z + 0.4],
			[railAt(0) + 1.72, hullAt(0, 1, 1).z + 1.05],
			[railAt(0) + 1.5, hullAt(0, 1, 1).z + 1.45],
		].map(([y, z]) => new T.Vector3(0, y, z)),
	);
	add(
		"stern",
		"keel",
		timberAlong(
			sternLine.getPoints(30),
			(k) => 0.17 - 0.07 * k,
			(k) => 0.3 - 0.17 * k,
			rnd(),
		),
	);

	for (let k = 0; k < 15; k++) {
		const t = mix(0.07, 0.93, k / 14);
		const line = Array.from({ length: 25 }, (_, i) => {
			const a = i / 12 - 1;
			const p = hullAt(
				t,
				max(0.03, abs(a)) * 0.985,
				a < 0 ? -1 : 1,
				thick + 0.045,
			);
			if (abs(a) < 0.12) p.x *= abs(a) / 0.12;
			p.z = alongAt(t, 0.5);
			return p;
		});
		add(
			`rib-${k}`,
			"rib",
			timberAlong(
				line,
				() => 0.085,
				() => 0.085,
				rnd(),
			),
		);
	}

	// 外板。継ぎ目が上下の列で並ばないように、列ごとにずらす。
	for (const side of [-1, 1])
		for (let r = 0; r < strakes; r++) {
			const shift = [0, 0.09, 0.045][r % 3]!;
			const cuts = [
				0,
				0.17 + shift,
				0.36 + shift,
				0.55 + shift,
				0.74 + shift,
				1,
			];
			for (let k = 1; k < cuts.length; k++) {
				const [t0, t1] = [cuts[k - 1]!, cuts[k]!];
				const [u0, u1] = [
					mix(0.004, 1, r / strakes),
					mix(0.004, 1, (r + 1) / strakes),
				];
				const own = add(
					`plank-${side < 0 ? "r" : "l"}-${r}-${k - 1}`,
					"plank",
					plankShape(side, [t0, t1], [u0, u1], rnd()),
				);
				const [t, u] = [(t0 + t1) / 2, (u0 + u1) / 2];
				const ahead = hullAt(t1, u, side)
					.sub(hullAt(t0, u, side))
					.normalize();
				const out = hullAt(t, u1, side)
					.sub(hullAt(t, u0, side))
					.cross(ahead)
					.normalize()
					.multiplyScalar(side);
				const across = out.clone().cross(ahead).normalize();
				own.flat
					.setFromRotationMatrix(
						new T.Matrix4().makeBasis(
							across,
							ahead.clone().cross(across),
							ahead,
						),
					)
					.invert();
			}
		}
	for (const side of [-1, 1])
		for (let k = 0; k < 5; k++) {
			const line = Array.from({ length: 13 }, (_, i) => {
				const p = hullAt(mix(k / 5, (k + 1) / 5, i / 12), 1, side, 0.02);
				p.y += 0.045;
				return p;
			});
			add(
				`rail-${side < 0 ? "r" : "l"}-${k}`,
				"rail",
				timberAlong(
					line,
					() => 0.15,
					() => 0.075,
					rnd(),
				),
			);
		}
	for (let k = 0; k < 15; k++) {
		const t = rowerAt(k) - 0.022;
		const at = hullAt(t, 0.76, 1, thick + 0.03);
		const shape = beam([at.x * 2, 0.055, 0.25], rnd());
		add(`bench-${k}`, "bench", shape.translate(0, at.y, alongAt(t, 0.7)));
	}

	// 組む順は、竜骨、肋材、下の板から上の板、腰かけ、船べり。取り替える順は、ばらばら。手形の板は、どちらも最後。
	const printed = pieces.find((p) => p.id === `plank-l-${strakes - 1}-2`)!;
	const rank = (p: Piece) => {
		if (p === printed) return 1e6;
		const row = p.kind === "plank" ? Number(p.id.split("-")[2]) : 0;
		return (
			{ keel: 0, rib: 1000, plank: 2000 + row * 50, bench: 4000, rail: 5000 }[
				p.kind
			] +
			abs(p.home.z) * 0.9
		);
	};
	for (const [i, p] of pieces.toSorted((a, b) => rank(a) - rank(b)).entries())
		p.built = i;
	const turn = new Map(
		pieces.map((p) => [
			p,
			p === printed ? 9 : p.kind === "keel" ? 0.6 + 0.4 * rnd() : rnd(),
		]),
	);
	for (const [i, p] of pieces
		.toSorted((a, b) => turn.get(a)! - turn.get(b)!)
		.entries())
		p.mended = i;

	{
		const mark = handprint(0.15);
		const t = 0.505;
		const [a, b, c] = [
			hullAt(t, 0.94, 1),
			hullAt(t, 0.9, 1),
			hullAt(t + 0.004, 0.94, 1),
		];
		const up = a.clone().sub(b).normalize();
		const right = a.clone().sub(c).normalize();
		mark.quaternion.setFromRotationMatrix(
			new T.Matrix4().makeBasis(right, up, right.clone().cross(up)),
		);
		mark.position
			.copy(a)
			.addScaledVector(right.clone().cross(up), 0.004)
			.sub(printed.home);
		mark.rotateZ(-0.22);
		printed.mesh.add(mark);
		// 板は丸く反っているので、指の先まで面に沿わせる。
		mark.updateWorldMatrix(true, false);
		printed.mesh.updateWorldMatrix(true, false);
		const out = new T.Vector3(0, 0, 1).transformDirection(mark.matrixWorld);
		const spots = mark.geometry.getAttribute("position");
		const back = mark.matrixWorld.clone().invert();
		for (let i = 0; i < spots.count; i++) {
			const p = new T.Vector3().fromBufferAttribute(spots, i);
			mark.localToWorld(p).addScaledVector(out, 0.2);
			const hit = new T.Raycaster(p, out.clone().negate(), 0, 0.4)
				.intersectObject(printed.mesh, false)
				.at(0);
			if (!hit) continue;
			hit.point.addScaledVector(out, 0.0025).applyMatrix4(back);
			spots.setXYZ(i, ...hit.point.toArray());
		}
		mark.geometry.computeVertexNormals();
	}

	// ここから下は、板を外しても船に残る物。
	const gear = new T.Group();
	root.add(gear);
	const pale = paintedWood("#a47c52", 0.1);
	const rope = new T.MeshStandardMaterial({ color: "#8d7350", roughness: 1 });
	const mastZ = alongAt(0.56, 0.5);
	const mast = mesh(
		seeded(
			new T.CylinderGeometry(0.07, 0.125, 8.1, 14).translate(0, 3.5, 0),
			0.3,
		),
		pale,
	);
	mast.position.z = mastZ;
	const yard = mesh(
		seeded(new T.CylinderGeometry(0.055, 0.055, 8.4, 10).rotateZ(PI / 2), 0.7),
		pale,
	);
	yard.position.set(0, 6.9, mastZ + 0.16);
	const rigging = new T.Group();
	const lineBetween = (a: T.Vector3, b: T.Vector3, r = 0.014) => {
		const rod = mesh(new T.CylinderGeometry(r, r, a.distanceTo(b), 6), rope);
		rod.position.copy(a).lerp(b, 0.5);
		rod.quaternion.setFromUnitVectors(
			new T.Vector3(0, 1, 0),
			b.clone().sub(a).normalize(),
		);
		rigging.add(rod);
	};
	const top = new T.Vector3(0, 7.4, mastZ);
	lineBetween(top, new T.Vector3(0, railAt(1) + 0.5, hullAt(1, 1, 1).z + 0.25));
	for (const s of [-1, 1]) {
		lineBetween(top, hullAt(0.12, 1, s));
		lineBetween(top, new T.Vector3(s * 4.05, 6.9, mastZ + 0.16));
	}
	gear.add(mast, yard, rigging);

	const canvas = { black: cloth("#322e34", 95), white: cloth("#d9cdb2", 95) };
	const sheet = new T.PlaneGeometry(8, 5.1, 32, 20);
	seeded(sheet, 0.4);
	const flat = sheet.getAttribute("position").clone();
	const sail = mesh(sheet, canvas.black);
	sail.position.set(0, 4.3, mastZ + 0.24);
	const roll = mesh(
		seeded(
			new T.TubeGeometry(
				new T.CatmullRomCurve3(
					Array.from(
						{ length: 23 },
						(_, i) =>
							new T.Vector3(
								mix(-3.9, 3.9, i / 22),
								-0.05 * abs(sin(i * 1.43)),
								0,
							),
					),
				),
				70,
				0.15,
				9,
			),
			0.8,
		),
		canvas.white,
	);
	roll.position.set(0, 6.78, mastZ + 0.26);
	gear.add(sail, roll);

	// 櫂。船べりの杭を支点にして、前後と上下に回る。
	const shaft = seeded(
		new T.CylinderGeometry(0.03, 0.036, 4.5, 8)
			.translate(0, 0, 0)
			.rotateZ(PI / 2)
			.translate(1.35, 0, 0),
		0.5,
	);
	const blade = beam([0.92, 0.19, 0.03], 0.6).translate(3.9, 0, 0);
	const oars: { pivot: T.Group; side: number; k: number }[] = [];
	const crew = new T.Group();
	for (const side of [-1, 1])
		for (let k = 0; k < 15; k++) {
			const pivot = new T.Group();
			pivot.rotation.order = "YZX";
			const at = hullAt(rowerAt(k) + 0.018, 1, side);
			pivot.position.set(at.x, at.y + 0.13, at.z);
			const [a, b] = [mesh(shaft, pale), mesh(blade, pale)];
			pivot.add(a, b);
			crew.add(pivot);
			oars.push({ pivot, side, k });
			const thole = mesh(new T.CylinderGeometry(0.016, 0.02, 0.2, 7), pale);
			thole.position.set(at.x, at.y + 0.15, at.z - 0.055);
			gear.add(thole);
		}
	gear.add(crew);

	// 船尾の両わきの舵。
	for (const side of [-1, 1]) {
		const rudder = new T.Group();
		rudder.add(
			mesh(seeded(new T.CylinderGeometry(0.045, 0.045, 3.4, 9), 0.2), pale),
			mesh(beam([0.06, 1.35, 0.42], 0.9).translate(0, -1.6, 0.05), pale),
			mesh(beam([0.6, 0.05, 0.05], 0.1).translate(-side * 0.28, 1.55, 0), pale),
		);
		const at = hullAt(0.12, 0.98, side);
		rudder.position.set(at.x + side * 0.12, at.y + 0.05, at.z);
		rudder.rotation.set(-0.42, 0, -side * 0.1);
		gear.add(rudder);
	}

	// 船首の両側の目。
	const eyes = new T.Group();
	for (const side of [-1, 1])
		for (const [r, color, off] of [
			[0.23, "#d9cba8", 0.012],
			[0.13, "#2a1d18", 0.018],
			[0.045, "#d9cba8", 0.024],
		] as const) {
			const t = 0.945;
			const [a, b, c] = [
				hullAt(t, 0.76, side),
				hullAt(t, 0.72, side),
				hullAt(t + 0.004, 0.76, side),
			];
			const up = a.clone().sub(b).normalize();
			const right = c.clone().sub(a).normalize().multiplyScalar(-side);
			const disc = mesh(
				new T.CircleGeometry(r, 28).scale(1.35, 0.86, 1),
				new T.MeshStandardMaterial({ color, roughness: 0.7 }),
			);
			const out = right.clone().cross(up);
			disc.quaternion.setFromRotationMatrix(
				new T.Matrix4().makeBasis(right, up, out),
			);
			disc.position.copy(a).addScaledVector(out, off + 0.02);
			disc.castShadow = false;
			eyes.add(disc);
		}
	root.add(eyes);

	const count = pieces.length;
	return {
		root,
		pieces,
		printed,
		gear,
		eyes,
		/** 花輪をかける所。船尾の柱の、巻き上がる手前。 */
		sternpost: new T.Vector3(0, railAt(0) + 0.62, hullAt(0, 1, 1).z - 0.08),
		/**
		 * 使いこんだ度合い `years`（0〜1）と、取り替えた板の数 `mended`。0 で全部が古く、`count` で全部が新しい。手形の板が、最後。
		 * 0.4 より若い船は、船べりと水面の下が、ぬりたての黒いタール。
		 */
		state(years: number, mended = 0) {
			age.value = years;
			const young = years < 0.4;
			paint.value = young && !mended ? 1 : 0;
			for (const p of pieces)
				p.mesh.material =
					p.mended < mended ? fresh : young && p.kind === "rail" ? tar : old;
			printed.mesh.children[0]!.visible = print && mended < count;
		},
		count,
		/**
		 * 0〜1 で、置き場から船になる。`from(piece)` は、その木がはじめにある所（船の座標）。
		 * 1つずつ、少し重なりながら、浮いて、回って、はまる。
		 */
		assemble(
			done: number,
			from: (piece: Piece) => { at: T.Vector3; turn: T.Quaternion },
		) {
			const span = 0.16;
			for (const p of pieces) {
				const last = p === printed;
				const start = last ? 0.9 : (p.built / count) * (0.88 - span);
				const u = Math.min(
					1,
					Math.max(0, (done - start) / (last ? 0.1 : span)),
				);
				const { at, turn } = from(p);
				const go = u * u * (3 - 2 * u);
				p.mesh.position.lerpVectors(at, p.home, go);
				p.mesh.position.y += sin(PI * go) * (0.7 + p.home.y * 0.3);
				p.mesh.quaternion
					.copy(turn)
					.slerp(new T.Quaternion(), smooth(0.1, 0.92, u));
			}
		},
		/** 全部を、組んだ位置に戻す。 */
		whole() {
			for (const p of pieces) {
				p.mesh.position.copy(p.home);
				p.mesh.quaternion.identity();
				p.mesh.visible = true;
			}
		},
		/** こぐ。phase は回数（1 で1かき）、power 0 で水平に止めて上げる。 */
		row(phase: number, power = 1) {
			for (const { pivot, side, k } of oars) {
				const a = (phase + 0.006 * k) * PI * 2;
				const swing = 0.44 * cos(a) * power;
				const dip = mix(-0.02, -0.29 - 0.12 * sin(a), power);
				pivot.rotation.set(0, side > 0 ? swing : PI - swing, dip);
			}
			crew.visible = true;
		},
		/** 櫂をしまう。 */
		ship() {
			crew.visible = false;
		},
		/** 帆。秒で風にゆれる。fill は、ふくらみ 0〜1。 */
		sail(state: SailState, second = 0, fill = 1) {
			sail.visible = state === "black" || state === "white";
			roll.visible = state === "furled";
			if (!sail.visible) return;
			sail.material = canvas[state as "black" | "white"];
			const at = sheet.getAttribute("position");
			for (let i = 0; i < at.count; i++) {
				const [x, y] = [flat.getX(i), flat.getY(i)];
				const [a, b] = [1 - (x / 4) ** 2, 1 - (y / 2.55) ** 2 * 0.85];
				const low = (2.55 - y) / 5.1;
				at.setXYZ(
					i,
					x * (1 - 0.07 * low * fill * (1 - a * 0.4)),
					y - 0.1 * abs(sin((x / 8) * PI * 9)) * (1 - low) * 0.3,
					fill * (1.25 * a * b + 0.12 * low * sin(second * 2.7 + x * 1.7 + y)) +
						0.05 * sin(x * 7.1) * (1 - fill),
				);
			}
			at.needsUpdate = true;
			sheet.computeVertexNormals();
		},
		dispose() {
			discard(root);
			for (const m of [old, fresh, tar, pale, rope, canvas.black, canvas.white])
				m.dispose();
		},
	};
}
export type Galley = ReturnType<typeof galley>;

/** 陸に上げた船を支える木。高さ `up` の台に竜骨がのる。 */
export function cradle(up = 0.55) {
	const root = new T.Group();
	const wood = agedTimber();
	wood.age.value = 0.55;
	const rnd = randomFrom(4);
	for (const t of [0.16, 0.33, 0.5, 0.67, 0.84]) {
		const z = alongAt(t, 0.3);
		const lift = keelAt(t) + keelDepth;
		root.add(
			mesh(
				beam([1.7, up + lift - 0.05, 0.36], rnd()).translate(
					0,
					(up + lift - 0.05) / 2,
					z,
				),
				wood.material,
			),
		);
		for (const side of [-1, 1]) {
			const rest = hullAt(t, 0.7, side, -0.04);
			const head = new T.Vector3(rest.x, rest.y + keelDepth + up, z);
			const foot = new T.Vector3(rest.x + side * 0.95, 0, z);
			const prop = mesh(
				beam([0.13, head.distanceTo(foot), 0.13], rnd()),
				wood.material,
			);
			prop.position.copy(head).lerp(foot, 0.5);
			prop.quaternion.setFromUnitVectors(
				new T.Vector3(0, 1, 0),
				head.clone().sub(foot).normalize(),
			);
			root.add(prop);
		}
	}
	return { root, dispose: () => discard(root) };
}
