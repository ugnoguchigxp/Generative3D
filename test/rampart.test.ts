import { expect, test } from "bun:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
	extendRampart,
	greatWall,
	rampart,
	rampartSection,
	rampartShape,
	type Plan,
	type Style,
} from "../src/algorithms/grounds/rampart";
import { between, gap, onSide, type P } from "../src/algorithms/castle/ground";
import { builtGeometry } from "../src/parts/grounds/shape";

const straight = (style: Style, length = 80) => ({
	style,
	path: {
		kind: "line" as const,
		points: [
			[0, 0],
			[length, 0],
		] as P[],
	},
});
function cast(p: Plan, detail = 0) {
	const geometry = builtGeometry(
		rampartShape(p, detail).map(({ shape }) => ({
			shape,
			x: 0,
			y: 0,
			z: 0,
			turn: 0,
		})),
	);
	const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
	return (
		x: number,
		y: number,
		z: number,
		dx: number,
		dy: number,
		dz: number,
	) => {
		const direction = new Vector3(dx, dy, dz);
		const r = new Raycaster(
			new Vector3(x, y, z),
			direction.clone().normalize(),
			0,
			direction.length(),
		);
		return r.intersectObject(mesh)[0]?.point;
	};
}

test("20 m と80 mの壁は両端まで続く。向きと細かさを変えても門の下と壁上を通れる", () => {
	for (const style of [
		"han",
		"tang",
		"song",
		"yuan",
		"ming",
		"great-wall",
		"stone",
		"timber",
		"japanese",
	] as const) {
		for (const length of [20, 80]) {
			const x = length / 2,
				outside = length === 20 ? "left" : "right";
			const p = rampart({
				...straight(style, length),
				outside,
				gates: [{ at: [x, 0] }],
			});
			expect(p.faults).toEqual([]);
			expect(p.sections[0]!.out[1]).toBe(outside === "left" ? -1 : 1);
			expect(p.floor(x, 0, "gate")).toBe(0);
			expect(p.floor(x, 0)).toBe(p.height);
			expect(p.floor(x + 3, 0, "gate")).toBeUndefined();
			for (const detail of [0, 2]) {
				const ray = cast(p, detail);
				expect(ray(x, 1.67, -8, 0, 0, 16)).toBeUndefined();
				expect(ray(x + 3, 1.67, -8, 0, 0, 16)).toBeDefined();
				expect(ray(x, p.height + 1, 0, 0, -2, 0)?.y).toBeCloseTo(p.height);
				expect(ray(-1, p.height / 2, 0, 2, 0, 0)?.x).toBeCloseTo(0);
				expect(ray(length + 1, p.height / 2, 0, -2, 0, 0)?.x).toBeCloseTo(
					length,
				);
				expect(ray(0.1, p.height + 1.6, 0, length - 0.2, 0, 0)).toBeUndefined();
			}
		}
	}
});

test("直角・鋭角の両裾が折り返さず、切り出した区間にだけ端面が付く", () => {
	const p = rampart({
		style: "han",
		path: {
			kind: "line",
			points: [
				[0, 0],
				[40, 0],
				[40, 40],
				[65, 10],
			],
		},
	});
	expect(p.faults).toEqual([]);
	const whole = rampartShape(p);
	for (const [i, w] of p.sections.entries()) {
		const part = rampartSection(p, i);
		expect(part.shape.index.length).toBeGreaterThan(
			whole[i]!.shape.index.length,
		);
		expect(part.props).toEqual(whole[i]!.props);
		const next = p.sections[i + 1];
		if (next) {
			const a = w.spans.at(-1)!,
				b = next.spans[0]!;
			expect(a.b).toEqual(b.a);
			expect(a.high).toBe(b.low);
		}
		for (const { a, b } of w.spans)
			for (const d of [-p.foot, p.foot]) {
				const dx = b.at[0] - a.at[0] + d * (b.across[0] - a.across[0]);
				const dz = b.at[1] - a.at[1] + d * (b.across[1] - a.across[1]);
				expect(dx * w.on[0] + dz * w.on[1]).toBeGreaterThan(0);
			}
	}
	expect(rampartSection(p, 1).front.x).toBe(40);
	const ray = cast(p);
	for (const w of p.sections)
		for (const d of [-1, 0, 1])
			for (const t of [0.01, w.long - 0.01]) {
				const [x, z] = onSide(w, t, d);
				expect(ray(x, p.height + 0.5, z, 0, -1, 0)?.y).toBeCloseTo(p.height);
			}
});

test("鋭角に建つ櫓の柱と石垣は曲がり角の進路を塞がない", () => {
	for (const style of ["stone", "timber", "japanese", "han", "ming"] as const) {
		const p = rampart({
			style,
			path: {
				kind: "line",
				points: [
					[0, 0],
					[40, 0],
					[40, 40],
					[65, 10],
				],
			},
		});
		const ray = cast(p, 2);
		expect(p.faults).toEqual([]);
		for (const w of p.sections)
			expect(
				ray(
					w.a[0],
					p.height + 1.6,
					w.a[1],
					w.b[0] - w.a[0],
					0,
					w.b[1] - w.a[1],
				),
			).toBeUndefined();
	}
});
test("囲いは町の外に広げて障害をよけ、道路と水路を通し、地上から一周できる", () => {
	const p = rampart({
		style: "ming",
		path: { kind: "enclose", centre: [0, 0], width: 90, depth: 60 },
		blocked: (x, z) => Math.abs(x - 15) < 4 && Math.abs(z - 30) < 2,
		crossings: [
			{ from: [0, 0], to: [0, 60] },
			{ from: [-60, 0], to: [60, 0], width: 6, kind: "water" },
		],
	});
	expect(p.faults).toEqual([]);
	expect(p.told.length).toBeGreaterThan(0);
	expect(p.sections[0]!.a[1]).toBeGreaterThan(34);
	expect(p.gates.map((g) => g.kind)).toEqual(["road", "water", "water"]);
	expect(p.floor(45, 0, "gate")).toBeUndefined();
	const ray = cast(p);
	expect(ray(38, 1.2, 0, 15, 0, 0)).toBeUndefined();
	expect(p.towers.filter((t) => t.corner)).toHaveLength(4);
	for (const w of p.sections) {
		for (let t = 0; t <= w.long; t += 0.25)
			expect(p.floor(...onSide(w, t))).toBe(p.height);
		expect(
			ray(w.a[0], p.height + 1.6, w.a[1], w.b[0] - w.a[0], 0, w.b[1] - w.a[1]),
		).toBeUndefined();
	}
	const a = p.access[0]!,
		w = p.sections[a.section]!;
	let prev = p.height;
	for (const f of a.flights) {
		const [x, z] = onSide(w, a.along, -(f.to + f.from) / 2);
		expect(f.to - f.from).toBeGreaterThan(0.299);
		expect(prev - f.level).toBeLessThanOrEqual(0.176);
		expect(p.floor(x, z, "access")).toBe(f.level);
		expect(ray(x, f.level + 0.5, z, 0, -1, 0)?.y).toBeCloseTo(f.level);
		prev = f.level;
	}
	expect(prev).toBeLessThan(0.176);
	expect(a.flights.filter((f) => f.to - f.from > 1).length).toBeGreaterThan(1);
});

test("標高格子の谷を横切り、左右の基礎が地面に届き、階段と歩行高が一致する", () => {
	const cells = 101,
		height = Float32Array.from(
			{ length: cells * cells },
			(_, i) =>
				Math.abs((i % cells) - 50) * 0.29 + Math.floor(i / cells) * 0.03,
		);
	const p = rampart({
		style: "stone",
		land: { cells, metres: 101, height },
		path: {
			kind: "line",
			points: [
				[-40, 0],
				[40, 0],
			],
		},
		towerSpacing: 120,
		walk: true,
	});
	expect(p.faults).toEqual([]);
	expect(p.told.some((s) => s.includes("stairs"))).toBe(true);
	const w = p.sections[0]!,
		ray = cast(p);
	let last = w.spans[0]!.low;
	for (const { a, b, low, high } of w.spans) {
		expect(Math.abs(last - low)).toBeLessThan(0.176);
		if (Math.abs(last - low) > 0.001)
			expect(gap(a.at, b.at)).toBeGreaterThan(0.299);
		const [x, z] = between(a.at, b.at, 0.5);
		for (const d of [-p.foot, p.foot])
			expect((a.base + b.base) / 2).toBeLessThan(p.ground(x, d));
		const y = p.floor(x, z)!;
		expect(ray(x, y + 0.6, z, 0, -1, 0)?.y).toBeCloseTo(y, 4);
		last = high;
	}
});

test("尾根の探索は西洋城の格子の外まで続き、峠の指定と種を保つ", () => {
	const path = {
		kind: "ridge" as const,
		from: [-220, 0] as P,
		to: [220, 0] as P,
	};
	const p = rampart(
		{ style: "ming", land: "ridge", path, towerSpacing: 60, walk: true },
		41,
	);
	expect(p.faults).toEqual([]);
	expect(p.points.length).toBeGreaterThan(3);
	expect(p.points[0]).toEqual(path.from);
	expect(p.points.at(-1)).toEqual(path.to);
	expect(rampart(p.options, p.seed).points).toEqual(p.points);
	expect(p.towers).toHaveLength(7);
	const via: P = [0, 18];
	const q = rampart({
		style: "ming",
		path: { ...path, via: [via] },
		land: (_, z) => -Math.max(0, Math.abs(z - 18) - 6) * 0.2,
		gates: [{ at: via }],
	});
	expect(q.faults).toEqual([]);
	expect(q.gates[0]!.at).toEqual(via);
	expect(q.floor(...via, "gate")).toBeCloseTo(0);
});

test("両端に増設しても遠くの門・塔と瓦の取付点が動かない", () => {
	const p = rampart({
		style: "song",
		path: {
			kind: "line",
			points: [
				[0, 0],
				[40, 0],
				[120, 0],
				[170, 0],
			],
		},
		towers: [[95, 0]],
		gates: [{ at: [70, 0] }],
	});
	for (const end of ["start", "end"] as const) {
		const x = end === "start" ? 0 : 170;
		const q = extendRampart(
			p,
			[
				[x, 55],
				[x + 30, 55],
			],
			end,
		);
		expect(q.faults).toEqual([]);
		expect(q.gates.map((g) => g.at)).toEqual(p.gates.map((g) => g.at));
		for (const t of p.towers)
			expect(q.towers.some((a) => gap(a.at, t.at) === 0)).toBe(true);
		expect(rampartSection(q, end === "start" ? 3 : 1)).toEqual(
			rampartSection(p, 1),
		);
	}
});

test("無効な値と自己交差を止め、固定門の競合や崖は場所とともに返す", () => {
	const o = straight("han");
	for (const height of [NaN, 0, 99])
		expect(() => rampart({ ...o, height })).toThrow();
	expect(() => rampart({ ...o, land: () => NaN })).toThrow();
	expect(() =>
		rampart({
			...o,
			path: {
				kind: "line",
				points: [
					[0, 0],
					[10, 10],
					[0, 10],
					[10, 0],
				],
			},
		}),
	).toThrow();
	const p = rampart({
		...o,
		gates: [{ at: [20, 0] }, { at: [22, 0] }],
		land: (x) => (x < 45 ? 0 : 30),
	});
	expect(p.faults.map((f) => f.section)).toEqual([0, 0]);
	expect(p.faults[0]!.at).toEqual([22, 0]);
});

test("丘を囲んだ門楼は水平に、下の舗装は坂に合わせて通れる", () => {
	const p = rampart(
		{
			style: "ming",
			land: "hill",
			path: { kind: "enclose", centre: [0, 0], width: 140, depth: 110 },
		},
		41,
	);
	expect(p.faults).toEqual([]);
	const ray = cast(p),
		g = p.gates[0]!,
		w = p.sections[g.section]!;
	expect(Math.abs(g.grade)).toBeGreaterThan(0.01);
	for (const d of [-1.5, 0, 1.5]) {
		const [x, z] = onSide(w, g.along, d);
		expect(p.floor(x, z)).toBeCloseTo(g.level);
		const y = p.floor(x, z, "gate")!;
		expect(ray(x, y + 0.4, z, 0, -1, 0)?.y).toBeCloseTo(y, 4);
		expect(Math.abs(p.ground(x, z) - y)).toBeLessThan(0.24);
	}
});
test("延長先の斜面が急すぎても既設の門を持ち上げない", () => {
	const p = rampart({
		...straight("han", 40),
		land: (x) => Math.max(0, x - 40),
		gates: [{ at: [23, 0] }],
	});
	const next = extendRampart(p, [[130, 0]]);
	expect(next.gates).toEqual(p.gates);
	expect(next.faults.some((f) => f.section === 1)).toBe(true);
});

test("万里の長城は山の尾根を縫い、敵楼が水平になった後の高さまで登れる", () => {
	const p = greatWall();
	expect(p.options.style).toBe("great-wall");
	expect(p.length).toBeGreaterThan(740);
	expect(p.points.some(([, z]) => z > 25)).toBe(true);
	expect(p.points.some(([, z]) => z < -25)).toBe(true);
	expect(p.towers.length).toBeGreaterThan(5);
	expect(p.told.some((s) => s.includes("stairs"))).toBe(true);
	expect(greatWall({}, 41).points).toEqual(p.points);
	for (const seed of [3, 32, 41]) {
		const plan = seed === 41 ? p : greatWall({}, seed);
		expect(plan.faults).toEqual([]);
		if (seed !== 41) expect(plan.points).not.toEqual(p.points);
		expect(plan.access).toHaveLength(1);
		const a = plan.access[0]!;
		expect(a.flights[0]!.level).toBeCloseTo(plan.floor(...a.at)!);
		const last = a.flights.at(-1)!;
		const foot = onSide(plan.sections[a.section]!, a.along, -last.to);
		expect(Math.abs(last.level - plan.ground(...foot))).toBeLessThan(0.176);
	}
});

test("長城の敵楼は両端のアーチを通り抜けて、両側の窓から外を見られる", () => {
	const p = greatWall({
		path: {
			kind: "line",
			points: [
				[0, 0],
				[80, 0],
			],
		},
		towers: [[40, 0]],
	});
	expect(p.faults).toEqual([]);
	const tower = p.towers[0]!,
		y = tower.level;
	expect(tower.corner).toBe(false);
	for (const detail of [0, 1, 2]) {
		const ray = cast(p, detail);
		expect(ray(31, y + 1.7, 0, 18, 0, 0)).toBeUndefined();
		expect(ray(31, y + 1.7, 1.63, 18, 0, 0)).toBeDefined();
		expect(ray(40, y + 1.6, -6, 0, 0, 12)).toBeUndefined();
		expect(ray(40, y + 0.6, -6, 0, 0, 12)).toBeDefined();
		expect(ray(40, y + 1, 0, 0, 5, 0)).toBeDefined();
		for (const d of [-2.78, 2.78]) {
			expect(p.floor(40, d)).toBe(y);
			expect(ray(40, y + 1, d, 0, -2, 0)?.y).toBeCloseTo(y);
		}
	}
	expect(p.floor(40 + tower.radius - 0.3, 1.63)).toBeUndefined();
	expect(p.floor(40 + tower.radius - 0.3, 0.6)).toBe(y);
});

test("長城の峠に関門と敵楼を指定し、左右へ延ばしても既存の敵楼と瓦を保つ", () => {
	const pass = greatWall({
		gates: [{ at: [0, 0] }],
		towers: [
			[-180, 0],
			[180, 0],
		],
	});
	expect(pass.faults).toEqual([]);
	expect(pass.gates[0]!.at).toEqual([0, 0]);
	expect(pass.floor(0, 0, "gate")).toBeCloseTo(pass.ground(0, 0));
	expect(
		pass.towers.filter((t) => t.fixed && !t.corner).map((t) => t.at),
	).toEqual([
		[-180, 0],
		[180, 0],
	]);
	const p = greatWall();
	const roof = p.towers.find(
		(t) => rampartSection(p, t.section).props.length > 0,
	)!;
	const section = rampartSection(p, roof.section);
	for (const end of ["start", "end"] as const) {
		const q = extendRampart(p, [[end === "start" ? -540 : 540, 0]], end);
		expect(q.faults).toEqual([]);
		expect(q.towers.length).toBeGreaterThan(p.towers.length);
		const same = q.towers.find((t) => gap(t.at, roof.at) < 0.001)!;
		expect(rampartSection(q, same.section)).toEqual(section);
	}
});
