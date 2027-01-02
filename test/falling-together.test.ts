import { expect, test } from "bun:test";
import { join } from "node:path";
import { Vector3 } from "three";
import { falling } from "../src/props/modelled/falling";
import { playedAt, playing } from "../src/props/modelled/playing";

test.each(Object.keys(falling))(
	"%s fits the 20 KB stage budget",
	async (name) => {
		const file = Bun.file(
			join(import.meta.dir, "../src/props/modelled/assets", name + ".glb"),
		);
		expect(await file.exists()).toBe(true);
		expect(file.size).toBeLessThanOrEqual(20_000);
	},
);

test("the same spring indicates the force at sea level, on the tower and in free fall", () => {
	const states = falling.springdial.plays;
	for (const [mode, value] of [
		["sea-level", 60],
		["tower-top", 53],
		["no-load", 0],
	] as const) {
		const scale = states[mode];
		const reading = (playedAt(scale.hand!, 2).turn + 126) / 3.6;
		expect(reading).toBeCloseTo(value, 6);
		expect(playedAt(scale.plate!, 2).to[1]).toBeCloseTo(-value * 0.002, 6);
		expect(playedAt(scale.spring!, 2).size[1] * 0.432).toBeCloseTo(
			0.432 - value * 0.002,
			6,
		);
	}
});

test("the longer flight reaches farther, both land tangent to the globe and the orbit keeps its radius", () => {
	const shots = falling.orbitmount.plays;
	const landing = (mode: "short-shot" | "far-shot") => {
		const path = shots[mode].shot!;
		for (const key of path.keys.slice(0, -1)) {
			const [x, y] = playedAt(path, key.at).to;
			expect(Math.hypot(x, 0.86 + y)).toBeGreaterThan(0.68);
		}
		const [x, y] = playedAt(path, Infinity).to;
		expect(Math.hypot(x, 0.86 + y)).toBeCloseTo(0.64 + 0.04, 6);
		return x;
	};
	expect(landing("far-shot")).toBeGreaterThan(landing("short-shot"));
	const orbit = playing(shots["round-earth"], [0, 1, 0]);
	for (const t of [12, 3, 9, 0, 6, 3]) {
		orbit.set(t);
		const p = new Vector3(0, 0.86, 0).applyMatrix4(
			orbit.groups.get("shot")!.matrix,
		);
		expect(p.length()).toBeCloseTo(0.86, 6);
		expect(p.x).toBeCloseTo(0.86 * Math.sin((t * Math.PI) / 6), 6);
	}
});

test("a freely falling cabin keeps the ball level with the passenger in both views", () => {
	const motion = playing(falling.dropcabin.plays["cabin-falls"], [0, 1, 0]);
	for (const t of [6, 0, 3, 1, 6]) {
		motion.set(t);
		motion.object.updateMatrixWorld(true);
		const y = (name: string) =>
			motion.groups.get(name)!.matrixWorld.elements[13]!;
		expect(y("cabin-0")).toBeCloseTo(-0.94 * (t / 6) ** 2, 6);
		expect(y("ball-0")).toBe(y("cabin-0"));
		expect(y("ball-1")).toBe(y("cabin-1"));
	}
	const fixed = falling.dropcabin.plays["ball-falls"];
	expect(playedAt(fixed["ball-0"]!, 3).to[1]).toBeCloseTo(-0.432, 6);
	expect(playedAt(fixed["ball-1"]!, 3).to[1]).toBeCloseTo(-0.432 * 1.25, 6);
});

test("only water already outside the cup travels on after release", () => {
	const parts = falling.leakingcup.plays["let-go"];
	const seen = (name: string, t: number) => playedAt(parts[name]!, t).seen;
	expect(seen("stream", 0)).toBe(true);
	expect(seen("bead-0", 0)).toBe(false);
	expect(seen("stream", 1)).toBe(false);
	expect(seen("bead-0", 1)).toBe(true);
	expect(playedAt(parts["bead-0"]!, 1).to[0]).toBeGreaterThan(0);
	expect(playedAt(parts.cup!, 1.62).to[1]).toBeCloseTo(-0.996 / 4, 6);
	for (let i = 0; i < 12; i++) expect(seen(`bead-${i}`, 3.3)).toBe(false);
});
