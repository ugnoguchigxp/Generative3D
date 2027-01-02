import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { type Model, fileOf } from "../src/props/modelled/plans";
import { playedAt, type Plays } from "../src/props/modelled/playing";
import { socrates } from "../src/props/modelled/socrates";

const names = Object.keys(socrates) as (keyof typeof socrates)[];
const path = (name: string) =>
	join(import.meta.dir, "../src/props/modelled/assets", name + ".glb");
const read = async (name: string) => {
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	return (await io.read(path(name))).getRoot();
};

test.each(names)(
	"%s fits in 20 kB, has an editable original and all its moving parts",
	async (name) => {
		expect(
			await Bun.file(
				join(import.meta.dir, "../scripts/stage-props", name + ".blend"),
			).exists(),
		).toBe(true);
		expect(Bun.file(path(name)).size).toBeLessThanOrEqual(20_000);
		const doc = await read(name);
		const parts = new Set(doc.listNodes().map((node) => node.getName()));
		const model: Model = socrates[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			const plays = model.plays![does]!;
			for (const [key, part] of Object.entries(plays)) {
				expect(parts.has(key)).toBe(true);
				if (part.with) expect(Object.hasOwn(plays, part.with)).toBe(true);
				for (const [i, { at }] of part.keys.entries())
					if (i) expect(at).toBeGreaterThan(part.keys[i - 1]!.at);
			}
		}
	},
);

test("the six shields resume at the exact interrupted position, then turn before advancing", async () => {
	const {
		retreat,
		"turn-back": turn,
		"hold-rank": hold,
	} = socrates.shieldturn.plays;
	const doc = await read("shieldturn");
	const x = (name: string, plays: Plays, time: number) => {
		const { min, max } = getBounds(
			doc.listNodes().find((n) => n.getName() === name)!,
		);
		return (min[0] + max[0]) / 2 + playedAt(plays[name]!, time).to[0];
	};
	for (let i = 0; i < 3; i++) {
		const blue = "round-" + i,
			red = "square-" + i;
		for (const name of [blue, red]) {
			expect(playedAt(retreat[name]!, 2)).toEqual(playedAt(turn[name]!, 0));
		}
		expect(x(blue, hold, 0)).toBe(x(blue, hold, 2));
		expect(x(blue, retreat, 2)).toBeLessThan(x(blue, retreat, 0) - 1);
		expect(playedAt(turn[blue]!, 0.56).turn).toBe(180);
		expect(x(blue, turn, 0.56)).toBe(x(blue, retreat, 2));
		expect(x(blue, turn, 2)).toBeGreaterThan(x(blue, turn, 0.56));
		expect(x(red, turn, 2) - x(blue, turn, 2)).toBeCloseTo(0.57, 2);
	}
	expect(x("square-1", retreat, 2)).toBeLessThan(
		x("square-0", retreat, 2) - 0.5,
	);
});
test("the same two seconds give two steps and notes or six, in sync", () => {
	for (const [mode, count] of [
		["two-marks", 2],
		["six-marks", 6],
	] as const) {
		const play = socrates.swiftstrings.plays[mode];
		for (let i = 0; i <= 48; i++) {
			for (const part of ["step", "glint"]) {
				const marks = Array.from({ length: 6 }, (_, k) =>
					playedAt(play[part + "-" + k]!, i / 24),
				);
				expect(marks.filter((m) => m.seen)).toHaveLength(
					Math.floor((i * count) / 48),
				);
			}
		}
	}
});
test("one coin at a time, then an empty board, then the proceeds", () => {
	const coins = Object.values(socrates.wiseprofit.plays[""]);
	const count = (t: number) =>
		coins.filter((coin) => {
			const { seen, size } = playedAt(coin, t);
			return seen && size[0] > 0;
		}).length;
	expect([0, 0.55, 1.15, 1.85, 2.6, 3, 3.5, 3.9, 4.3].map(count)).toEqual([
		3, 2, 1, 0, 1, 2, 3, 4, 5,
	]);
});
test("the disc rolls down the slope without slipping, overshoots and settles in the second hollow", () => {
	const { lion } = socrates.loosebadge.plays[""];
	const keys = lion.keys;
	for (const [i, key] of keys.entries()) {
		if (i === 0) continue;
		const from = playedAt(lion, keys[i - 1]!.at);
		const to = playedAt(lion, key.at);
		const travel = Math.hypot(to.to[0] - from.to[0], to.to[1] - from.to[1]);
		expect((0.34 * (to.turn - from.turn) * Math.PI) / 180).toBeCloseTo(
			Math.sign(to.to[0] - from.to[0]) * travel,
			6,
		);
	}
	const end = playedAt(lion, 5);
	expect(end.to[0] - 1.33).toBeCloseTo(1.22, 3);
	expect(playedAt(lion, 2.6).to[0]).toBeGreaterThan(end.to[0]);
});
test("the marker stops under the platform, poem and pot in that order", () => {
	const { politician, poet, artisan } = socrates.agorapath.plays;
	expect(
		[politician, poet, artisan].map((s) => playedAt(s.pebble!, 2).to[0]),
	).toEqual([0, 1.16, 2.32]);
	expect(playedAt(poet.pebble!, 2)).toEqual(playedAt(artisan.pebble!, 0));
});
test("the audience can pause before the grain and kindness questions give anything away", () => {
	const field = socrates.threecrops.plays[""];
	const { town, way } = socrates.kindroad.plays[""];
	const states = (t: number) =>
		[field["crop-0"], field["crop-1"], town, way].map(
			(part) => playedAt(part, t).seen,
		);
	expect(states(-1)).toEqual([false, false, false, false]);
	expect(states(0)).toEqual([false, false, false, false]);
	expect(states(1)).toEqual([true, false, true, false]);
	expect(states(2)).toEqual([true, true, true, true]);
});
