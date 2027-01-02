import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { Vector3 } from "three";
import { registered } from "../scripts/play/registered";
import { type Plays, playedAt, playing } from "../src/props/modelled/playing";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { whichLight } from "../src/props/modelled/which-light";
import {
	COPIED,
	COPIED_AT,
	HIDDEN,
} from "../src/props/modelled/which-light-acted";

/** What each way to play it does, with any part to be asked for. */
const asPlays = <K extends string>(
	plays: Readonly<Record<K, Plays>>,
): Readonly<Record<K, Plays>> => plays;
const names = Object.keys(whichLight) as (keyof typeof whichLight)[];
const fileAt = (name: string) =>
	join(import.meta.dir, "../src/props/modelled/assets", `${name}.glb`);
/** All of its parts. */
async function nodesOf(name: string) {
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	return (await io.read(fileAt(name))).getRoot().listNodes();
}
/** The middle of each part, by its name. */
async function middles(name: string) {
	return new Map(
		(await nodesOf(name)).map((node) => {
			const { min, max } = getBounds(node);
			return [
				node.getName(),
				new Vector3(...min).add(new Vector3(...max)).multiplyScalar(0.5),
			];
		}),
	);
}

test.each(names)(
	"%s has a Blender source, one GLB of at most 20,000 bytes, and all the parts that it moves",
	async (name) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/stage-props", `${name}.blend`),
		);
		expect(await source.exists()).toBe(true);
		expect(Bun.file(fileAt(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await middles(name);
		const model: Model = whichLight[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			for (const part of Object.keys(model.plays?.[does] ?? {}))
				expect(parts.has(part)).toBe(true);
		}
	},
);

test("a lamp, the hole and the light of that lamp lie on one straight line", async () => {
	const parts = await middles("doorlamps");
	for (const i of [0, 1, 2]) {
		const [flame, light] = [parts.get(`flame-${i}`)!, parts.get(`dot-${i}`)!];
		expect(light.x).toBeCloseTo(-flame.x, 2);
		const between = flame.clone().add(light).multiplyScalar(0.5);
		expect(between.x).toBeCloseTo(0, 2);
		expect(between.y).toBeCloseTo(0.55, 1);
	}
	expect(parts.get("flame-0")!.x).toBeLessThan(-0.7);
	expect(parts.get("flame-2")!.x).toBeGreaterThan(0.7);
});

test("the board comes to stand on the line from its lamp to the hole, and is never on another", async () => {
	const parts = await middles("doorlamps");
	const hole = new Vector3(0, 0.55, 0);
	const board = parts.get("screen")!;
	const { left, middle, right } = asPlays(whichLight.doorlamps.plays);
	for (const [which, plays] of [left, middle, right].entries())
		for (let t = 0; t <= 1; t += 0.05) {
			const stands = board.x + playedAt(plays.screen!, t).to[0];
			for (const i of [0, 1, 2]) {
				// From the light on the wall through the hole, and on to where the board is.
				const light = parts.get(`dot-${i}`)!;
				const there = light
					.clone()
					.lerp(hole, (board.z - light.z) / (hole.z - light.z));
				// (It is 0.44 wide.) Where it is before a lamp, there is no light of that lamp, and else there is.
				const past = Math.abs(there.x - stands) - 0.22;
				if (Math.abs(past) > 0.03)
					expect(playedAt(plays[`dot-${i}`]!, t).seen).toBe(past > 0);
				if (i !== which) expect(past).toBeGreaterThan(0);
				expect(there.y).toBeLessThan(board.y * 2);
			}
		}
});

test("only the light across from the lamp behind the board goes out; the lamp burns on", () => {
	const { left, middle, right } = asPlays(whichLight.doorlamps.plays);
	for (const [which, plays] of [left, middle, right].entries())
		for (const i of [0, 1, 2]) {
			expect(playedAt(plays[`flame-${i}`]!, 2).seen).toBe(true);
			expect(playedAt(plays[`dot-${i}`]!, -1).seen).toBe(true);
			expect(playedAt(plays[`dot-${i}`]!, 2).seen).toBe(i !== which);
			expect(playedAt(plays[`strip-${i}`]!, 2).seen).toBe(false);
		}
});

test("the wall is bright all over, or in bands, or has round lights", () => {
	const plays = asPlays(whichLight.doorlamps.plays);
	for (const does of [
		"light",
		"close",
		"hole",
		"right",
		"middle",
		"left",
	] as const)
		for (const t of [0.4, 0.6, 1, 1.5, 3]) {
			const seen = ["wash", "strip-1", "dot-1"].filter(
				(part) => playedAt(plays[does][part]!, t).seen,
			);
			const none = does === "middle" && t > 0.3;
			expect(seen).toHaveLength(none ? 0 : 1);
		}
});

test("the lamp that is carried and its light stay on one line with the hole", () => {
	const { carried } = asPlays(whichLight.doorlamps.plays);
	const { goes } = asPlays(whichLight.threelights.plays);
	for (const t of [0, 1, 2, 3.5]) {
		const lamp = playedAt(carried["lamp-1"]!, t).to[0];
		expect(playedAt(carried["flame-1"]!, t).to[0]).toBe(lamp);
		expect(playedAt(carried["dot-1"]!, t).to[0]).toBeCloseTo(-lamp, 6);
		expect(playedAt(goes["light-1"]!, t).to[0]).toBeCloseTo(-lamp, 6);
	}
	expect(playedAt(carried["lamp-1"]!, 3).to[0]).toBeLessThan(0);
});

test("the three bands become narrow with the gap, and then as many round lights", () => {
	const { close, hole } = asPlays(whichLight.doorlamps.plays);
	for (const i of [0, 1, 2]) {
		const band = close[`strip-${i}`]!;
		expect(playedAt(band, 0.5).size[0]).toBeGreaterThan(5);
		expect(playedAt(band, 1.2).size[0]).toBeLessThan(
			playedAt(band, 0.6).size[0],
		);
		expect(playedAt(band, 2).size[0]).toBeCloseTo(1, 6);
		for (const t of [0, 1, 3])
			expect(playedAt(hole[`dot-${i}`]!, t).seen).not.toBe(
				playedAt(hole[`strip-${i}`]!, t).seen,
			);
	}
});

test("the rod waits at the hole, and goes from lamp to light through it wherever it is turned", () => {
	const { aim, sweep, pass } = asPlays(whichLight.crossrod.plays);
	// The hole is halfway: before the answer nothing is to be seen on this side of it.
	for (const t of [0.9, 1.2, 1.6])
		expect(playedAt(aim.stick!, t).size[0]).toBeLessThan(0.5);
	expect(playedAt(aim.stick!, 2.6).size[0]).toBe(1);
	const motion = playing(sweep, [0, 0, 0]);
	const at = (x: number, y: number, z: number) =>
		new Vector3(x, y, z).applyMatrix4(motion.groups.get("stick")!.matrixWorld);
	for (let t = 0; t <= 2.4; t += 0.15) {
		motion.set(t);
		motion.object.updateMatrixWorld(true);
		const [near, far] = [at(-0.8, 0.35, 0.95), at(0.8, 0.75, -0.95)];
		expect(near.z).toBeCloseTo(0.95, 2);
		expect(far.z).toBeCloseTo(-0.95, 2);
		expect(near.x + far.x).toBeCloseTo(0, 6);
		expect(near.y).toBeCloseTo(0.35, 6);
		if (t === 0) expect(near.x).toBeCloseTo(-0.8, 6);
	}
	motion.set(2.4);
	motion.object.updateMatrixWorld(true);
	expect(at(-0.8, 0.35, 0.95).x).toBeCloseTo(0.8, 2);
	// All three are in the hole at once, and come out of it on the other side of where they came from.
	for (const [i, x] of [-0.8, 0, 0.8].entries()) {
		const bead = pass[`bead-${i}`]!;
		expect(x + playedAt(bead, 0.8 + 0.895).to[0]).toBeCloseTo(0, 6);
		expect(x + playedAt(bead, 0.8 + 1.78).to[0]).toBeCloseTo(-x, 1);
		// The light on the wall is white or coloured, never both.
		for (const t of [0, 0.2, 0.4, 3])
			expect(playedAt(pass[`tint-${i}`]!, t).seen).not.toBe(
				playedAt(pass[`dot-${i}`]!, t).seen,
			);
	}
});

test("both lines end at the eye and at the pot, near and far, whichever way they go", () => {
	const {
		out,
		far,
		in: comes,
		gone,
		turned,
	} = asPlays(whichLight.eyelines.plays);
	const [eye, rim, foot] = [
		new Vector3(-1.13, 0.8, 0.03),
		new Vector3(0, 1.1, 0.03),
		new Vector3(0, 0.5, 0.03),
	];
	for (const [plays, times] of [
		[out, [2]],
		[far, [0, 0.3, 0.9, 1.8, 3]],
		[comes, [2]],
		[gone, [0, 4]],
		[turned, [0, 2]],
	] as const) {
		const motion = playing(plays, [0, 0, 0]);
		for (const t of times) {
			motion.set(t);
			motion.object.updateMatrixWorld(true);
			const pot = motion.groups.get("pot")!.matrixWorld;
			for (const [name, to] of [
				["ray-high", rim],
				["ray-low", foot],
			] as const) {
				const ray = motion.groups.get(name)!.matrixWorld;
				expect(eye.clone().applyMatrix4(ray).distanceTo(eye)).toBeLessThan(
					0.001,
				);
				const end = eye
					.clone()
					.setX(eye.x + 1)
					.applyMatrix4(ray);
				expect(end.distanceTo(to.clone().applyMatrix4(pot))).toBeLessThan(0.02);
			}
		}
	}
	for (const head of ["head-high", "head-low"] as const)
		expect(
			playedAt(turned[head]!, 2).turn - playedAt(turned[head]!, 0).turn,
		).toBe(180);
});

test("the bird on the board goes the other way, as far from the hole as the one outside", () => {
	const { bird, image } = whichLight.skyroom.plays[""];
	for (const t of [0, 1, 2.5, 3.4]) {
		const [outside, inside] = [
			playedAt(bird, t).to[0],
			playedAt(image, t).to[0],
		];
		expect(outside).toBeCloseTo(-inside, 6);
	}
	expect(playedAt(bird, 3).to[0]).toBeGreaterThan(playedAt(bird, 1).to[0]);
	const dots = whichLight.skyboard.plays[""];
	expect(playedAt(dots.scene, 4.3).seen).toBe(false);
	expect(playedAt(dots.scene, 4.4).seen).toBe(true);
});

test("only one tree at a time is at the back of the eye, and only the one that is not crossed stands", () => {
	const { bends, kepler } = asPlays(whichLight.eyehalf.plays);
	for (const [plays, tree, lines] of [
		[bends, "upright", "kept"],
		[kepler, "fallen", "crossed"],
	] as const)
		for (const [part, played] of Object.entries(plays) as [string, never][]) {
			const seen = playedAt(played, 4).seen;
			if (["upright", "fallen"].includes(part))
				expect(seen).toBe(part === tree);
			if (["kept", "crossed"].includes(part)) expect(seen).toBe(part === lines);
		}
});

test("the lights on the wall are in a row, as far from each other", async () => {
	const wall = await middles("darkwall");
	const seen = [0, 1, 2].map((i) => wall.get(`dot-${i}`)!);
	// From the left to the right, as those see them who look at the wall.
	expect(seen[0]!.x).toBeLessThan(seen[1]!.x);
	expect(seen[1]!.x).toBeLessThan(seen[2]!.x);
	expect(seen[1]!.x - seen[0]!.x).toBeCloseTo(seen[2]!.x - seen[1]!.x, 2);
});

test("before the door, a board put down at a mark is on the line from the lamp there to the hole", async () => {
	const yard = await middles("nightdoor");
	const { marks } = registered.stages["stone-town"]!;
	// What is put down stands so far before whoever is at the mark; the house is put at a mark as well.
	const put = (mark: string) => {
		const [x, z] = marks[mark]!.at;
		return new Vector3(x, 0, z + 0.6);
	};
	const house = put("centre-beside");
	// (The hole is in the middle of the plank that covers the gap.)
	const from = yard.get("cover")!.clone().add(house);
	for (const [i, mark] of ["left", "centre", "right"].entries()) {
		const flame = yard.get(`flame-${i}`)!.clone().add(house).setY(0);
		const board = put(mark);
		// The lamp is nearer to those who watch, and the board is .62 wide.
		expect(flame.z).toBeGreaterThan(board.z + 0.4);
		const part = (board.z - from.z) / (flame.z - from.z);
		expect(Math.abs(from.x + (flame.x - from.x) * part - board.x)).toBeLessThan(
			0.03,
		);
	}
});

test("on the wall of the dark room only the light that is asked for goes out, and at once", () => {
	const plays = asPlays(whichLight.darkwall.plays);
	for (const [gone, does] of (
		["left-out", "middle-out", "right-out"] as const
	).entries())
		for (const i of [0, 1, 2]) {
			const dot = plays[does][`dot-${i}`]!;
			expect(playedAt(dot, HIDDEN - 0.05).seen).toBe(true);
			expect(playedAt(dot, HIDDEN + 0.05).seen).toBe(i !== gone);
		}
	for (const i of [0, 1, 2]) {
		const band = plays.close[`strip-${i}`]!;
		expect(playedAt(band, 0.75).size[0]).toBeGreaterThan(5);
		expect(playedAt(band, 2.1).size[0]).toBeCloseTo(1, 6);
		for (const t of [0, 1, 3])
			expect(playedAt(plays.hole[`dot-${i}`]!, t).seen).not.toBe(
				playedAt(plays.hole[`strip-${i}`]!, t).seen,
			);
	}
	// The last question: the only light goes to where the one on the right was.
	expect(playedAt(plays.goes["dot-1"]!, 4).to[0]).toBeCloseTo(2.3, 6);
	expect(playedAt(plays.goes["dot-0"]!, 4).seen).toBe(false);
});

test("the pen is on the paper while a line grows under it, and off it on the way back", () => {
	const plays = whichLight.copybook.plays[""];
	const { pen } = plays;
	const rows = asPlays({ "": plays })[""] as Plays;
	for (const row of [0, 1, 2]) {
		const at = COPIED.from + COPIED.each * row;
		expect(playedAt(rows[`row-${row}`]!, at).size[0]).toBeCloseTo(0, 6);
		expect(playedAt(rows[`row-${row}`]!, at + COPIED.long).size[0]).toBe(1);
		for (const part of [0.1, 0.5, 0.9]) {
			const t = at + COPIED.long * part;
			expect(playedAt(pen, t).to[1]).toBeCloseTo(0, 6);
			expect(playedAt(pen, t).to[0]).toBeCloseTo(-0.16 * part, 2);
			expect(playedAt(rows[`row-${row}`]!, t).size[0]).toBeCloseTo(part, 2);
		}
		expect(playedAt(pen, at + COPIED.long + 0.2).to[1]).toBeGreaterThan(0.004);
	}
	expect(playedAt(rows["arc-3"]!, COPIED_AT).seen).toBe(true);
	expect(playedAt(rows["arc-3"]!, COPIED.from).seen).toBe(false);
});

test("the reed leans back to whoever writes, and their fingers are on it", async () => {
	const { at } = whichLight.copybook.handled[""][0]!;
	const node = (await nodesOf("copybook")).find(
		(it) => it.getName() === "pen",
	)!;
	const { min, max } = getBounds(node);
	// (Its point is at its lower end, on the right, and away from them.)
	const [point, end] = [
		[max[0]!, min[1]!, min[2]!],
		[min[0]!, max[1]!, max[2]!],
	] as const;
	const long = Math.hypot(...end.map((it, i) => it - point[i]!));
	const way = end.map((it, i) => (it - point[i]!) / long);
	const far = at.reduce((sum, it, i) => sum + (it - point[i]!) * way[i]!, 0);
	expect(far).toBeWithin(0.035, 0.07);
	const off = at.map((it, i) => it - point[i]! - far * way[i]!);
	expect(Math.hypot(...off)).toBeLessThan(0.006);
	expect(way[2]!).toBeGreaterThan(0.4);
});
