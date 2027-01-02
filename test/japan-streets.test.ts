import { expect, test } from "bun:test";
import { edoStreet, lanePoint, landmarks, wares } from "../src/algorithms/edo";
import {
	address,
	edoBlock,
	half,
	onFoot,
	stroll,
} from "../src/algorithms/japan-streets";
import { edoSetting, settingsNear } from "../src/stages/japan-streets/plan";
import { departure, Journey } from "../scripts/japan-streets/journey";

test("the original central street, both sides of 100 boundaries, and addresses beyond machine integers", () => {
	expect(edoBlock(0n, 7, "edo-walk-1")).toEqual(edoStreet({}, 7));
	const indices = [
		1n,
		-1n,
		0n,
		...[32n, 53n, 101n].flatMap((power) => [
			1n << power,
			-(1n << power),
			(1n << power) + 1n,
		]),
	];
	expect(new Set(indices.map((i) => JSON.stringify(address(i)))).size).toBe(
		indices.length,
	);
	const ids = indices.map((i) => edoBlock(i, 7).seed);
	expect(new Set(ids).size).toBe(indices.length);
	for (let seed = 0; seed < 100; seed++) {
		let previous = edoBlock(-50n, seed);
		for (let i = -49n; i <= 50n; i++) {
			const plan = edoBlock(i, seed);
			const landmark = plan.lots.find((l) => l.landmark);
			if (
				landmark &&
				previous.lots.some((l) => l.landmark === landmark.landmark)
			)
				throw Error("repeated landmark " + seed + " " + i);
			if (
				plan.values.road !== previous.values.road ||
				!onFoot(plan, -half, 0) ||
				!onFoot(previous, half, 0)
			)
				throw Error("disconnected road " + seed + " " + i);
			previous = plan;
		}
	}
});

test("every starting district shows eight trades, with a different mix farther along the street", () => {
	const expected = [
		"紙問屋",
		"呉服店",
		...Object.values(wares).map((w) => w.name),
	]
		.map((name) => name + "の店先")
		.sort();
	const shops = (i: bigint, seed: number) =>
		[
			...new Set(
				settingsNear(edoBlock(i, seed), { x: 0, z: 0 }, "shop", 2).map(
					(s) => s.title,
				),
			),
		].sort();
	const mixes = new Set<string>();
	for (let seed = 0; seed < 100; seed++) {
		expect(shops(0n, seed)).toEqual(expected);
		mixes.add(shops(7n, seed).join(","));
	}
	expect(mixes.size).toBeGreaterThan(4);
	for (const i of [0n, -1n, 1n, 1n << 83n]) {
		const street = edoBlock(i, 7);
		for (const lot of street.lots) {
			for (const prop of lot.props) {
				if (prop.name === "edo-pail" || prop.name === "edo-bucket") continue;
				const shop = lot.shops.find(
					(s) => Math.abs(prop.at[0] - s.x) < s.wide / 2,
				);
				expect(shop?.trade === "paper" || shop?.trade === "silk").toBe(true);
				if (prop.name !== "edo-lantern")
					expect(prop.name).toBe(
						shop?.trade === "paper" ? "edo-paper" : "edo-silk",
					);
			}
		}
	}
});

test("landmarks keep a walkable passage to the well, and have restorable stage addresses", () => {
	for (const [i, kind] of [
		[0n, "watch"],
		[-1n, "shrine"],
		[1n, "kura"],
	] as const) {
		const plan = edoBlock(i, 7);
		const lot = plan.lots.find((l) => l.landmark === kind)!;
		expect(lot.shops).toHaveLength(0);
		for (let n = -12; n <= 2; n += 0.25) {
			const [x, , z] = lanePoint(lot, n);
			expect(onFoot(plan, x, z)).toBe(true);
		}
		for (const people of [2, 3] as const) {
			const stages = settingsNear(plan, { x: 0, z: 0 }, "landmark", people);
			expect(stages).toHaveLength(1);
			const stage = stages[0]!;
			expect(stage.title).toBe(landmarks[kind] + "の前");
			expect(edoSetting(edoBlock(i, 7), stage.key)).toEqual(stage);
			expect(() =>
				edoSetting(edoBlock(i, 7, "edo-walk-1"), stage.key),
			).toThrow();
		}
	}
	const legacy = new Journey(departure(), "edo-walk-1");
	legacy.move(180, 0);
	expect(legacy.plan).toEqual(edoBlock(3n, 7, "edo-walk-1"));
	legacy.move(-180, 0);
	expect(legacy.plan).toEqual(edoStreet({}, 7));
});

test("walking out of every alley and across a seam in either direction keeps feet on the road", () => {
	for (const i of [0n, -19n, (1n << 53n) + 1n]) {
		const street = edoBlock(i, 7);
		for (const lot of street.lots) {
			const [x, , z] = lanePoint(lot, -11.24, 0.54);
			for (const direction of [1, -1] as const) {
				const walk = new Journey({
					...departure(),
					block: String(i),
					direction,
					x,
					z,
				});
				walk.start();
				for (let j = 0; j < 1500 && walk.state.block === String(i); j++)
					walk.advance(0.1);
				expect(walk.state.block).toBe(String(i + BigInt(direction)));
				expect(onFoot(walk.plan, walk.state.x, walk.state.z)).toBe(true);
			}
		}
	}
	const walk = new Journey(departure());
	walk.move(-180, 0);
	expect(walk.state.block).toBe("-3");
	walk.move(180, 0);
	expect(walk.state.x).toBeCloseTo(-19, 6);
	expect(walk.plan).toEqual(edoBlock(0n, 7));
	walk.move(16, 0);
	walk.move(0, -30);
	expect(walk.state.z).toBeGreaterThan(-2.55);
});

test("in both directions the walk looks up towards the bell and turns back to the road", () => {
	for (const direction of [1, -1] as const) {
		const walk = new Journey({
			...departure(),
			direction,
			x: -29 * direction,
			course: "shops",
		});
		walk.start();
		let looked = false;
		for (let n = 0; n < 1000 && walk.state.block === "0"; n++) {
			walk.advance(0.08);
			const sight = walk.sight()!;
			if (
				sight.ahead > 5 &&
				sight.ahead < 8 &&
				walk.state.pitch > 0.4 &&
				Math.abs(walk.state.yaw - sight.yaw) < 0.05
			)
				looked = true;
		}
		expect(looked).toBe(true);
		expect(walk.state.block).toBe(String(direction));
		expect(walk.state.pitch).toBeLessThan(0.1);
	}
});

test("100 routes use different streets and wells, return from detours and keep making progress", () => {
	const layouts = new Set<string>();
	for (let trip = 0; trip < 100; trip++) {
		const course =
			trip % 3 === 0 ? "mixed" : trip % 3 === 1 ? "wells" : "shops";
		const direction = trip % 2 ? 1 : -1;
		const journey = new Journey({ ...departure(), trip, course, direction });
		journey.start();
		const route = [];
		for (let i = 0; i < 10; i++) {
			const block = BigInt(direction * i);
			const path = stroll(edoBlock(block, 7), block, course, trip, direction);
			route.push(
				path.length === 5
					? [Math.sign(path[2]!.z), Math.round(path[2]!.x / 5)]
					: [Math.sign(path[1]!.z)],
			);
		}
		layouts.add(JSON.stringify(route));
		journey.advance(1100);
		expect(Number(journey.state.block) * direction).toBeGreaterThanOrEqual(10);
	}
	expect(layouts.size).toBeGreaterThanOrEqual(10);
});

test("a bookmark saved in a blind alley restores its next turn and the following sixteen blocks", () => {
	const j = new Journey({
		...departure(),
		x: -half,
		course: "wells",
		block: "-9007199254740995",
	});
	j.start();
	while (Math.abs(j.state.z) < 10) j.advance(0.1);
	const same = new Journey(JSON.parse(JSON.stringify(j.state)));
	for (let i = 0; i < 16; i++) {
		const at = j.state.block;
		while (j.state.block === at) {
			j.advance(0.47);
			same.advance(0.47);
		}
		expect(same.state).toEqual(j.state);
	}
	for (const bad of [
		{ next: 50 },
		{ block: "-0" },
		{ block: 123 },
		{ x: Infinity },
		{ z: -77 },
		{ trip: 1.2 },
		{ yaw: "0" },
		{ seed: -1 },
		{ direction: 0 },
	]) {
		expect(
			() => new Journey({ ...j.state, ...bad } as typeof j.state),
		).toThrow();
	}
});

test("100 km of main road needs no saved district history", () => {
	const walk = new Journey(departure());
	walk.start();
	for (const target of [17, 167, 1667]) {
		for (let n = 0; n < target * 60 && Number(walk.state.block) < target; n++)
			walk.advance(2);
		expect(Number(walk.state.block)).toBe(target);
		const json = JSON.stringify(walk.state);
		expect(json.length).toBeLessThan(256);
		expect(new Journey(JSON.parse(json)).plan).toEqual(walk.plan);
	}
});

test("the same saved parcel gives a walkable stage with an accessible handoff and three views", () => {
	for (const i of [-3n, 0n, 18n, 1n << 60n]) {
		const town = edoBlock(i, 17);
		for (const people of [2, 3] as const) {
			const views = settingsNear(town, { x: 3, z: 1 }, "any", people);
			expect(new Set(views.slice(0, 3).map((s) => s.title)).size).toBe(3);
			expect(views.some((s) => s.key.use === "well")).toBe(people === 2);
			for (const v of views) {
				const { x, z, plan, key } = v;
				expect(edoSetting(edoBlock(i, 17), key)).toEqual(v);
				expect(
					plan.shots.wide && plan.shots.medium && plan.shots.above,
				).toBeDefined();
				for (const [a, b] of plan.reach!) {
					const m = plan.marks[a]!.at,
						n = plan.marks[b]!.at;
					expect(Math.hypot(m[0] - n[0], m[1] - n[1])).toBeLessThanOrEqual(1);
				}
				for (const {
					between: [a, b],
					by = [],
				} of plan.ways) {
					for (const [u, w] of [plan.marks[a]!.at, ...by, plan.marks[b]!.at])
						expect(onFoot(town, x + u, z + w)).toBe(true);
				}
			}
		}
	}
	const town = edoBlock(0n, 7);
	expect(settingsNear(town, { x: 0, z: 0 }, "well", 3)).toEqual([]);
	expect(() =>
		edoSetting(town, { use: "shop", lot: 0, shop: 999, people: 2 }),
	).toThrow();
});
