import { expect, test } from "bun:test";
import { Box3, Mesh, Vector3 } from "three";
import { robot } from "../scripts/robots";
import { robots, robotValues } from "../scripts/robots/values";
import { endsOf } from "../src/algorithms/values";

type Actor = ReturnType<typeof robot>;
const body = (actor: Actor, name: string) =>
	actor.object.getObjectByName(name)!;
function foot(actor: Actor, side: string) {
	const ankle = body(actor, side + "_foot");
	ankle.updateWorldMatrix(true, true);
	return new Box3().setFromObject(ankle, true).min.y;
}
const sample = (actor: Actor) => {
	actor.object.updateMatrixWorld(true);
	const out: number[] = [];
	actor.object.traverse((node) => out.push(...node.matrixWorld.elements));
	return out;
};
test("the ten robots use the human motion library with a hip, knee and ankle on each side", () => {
	expect(robots).toHaveLength(10);
	for (const [, asked] of robots) {
		const actor = robot(asked);
		expect(actor.clips.map((c) => c.name)).toEqual([
			"idle",
			"walk",
			"run",
			"wave",
			"talk",
			"nod",
			"ride",
			"rideWalk",
			"rideTrot",
			"rideCanter",
		]);
		for (const side of ["left", "right"]) {
			const ankle = body(actor, side + "_foot");
			expect(ankle.parent?.name).toBe(side + "_knee");
			expect(ankle.parent?.parent?.name).toBe(side + "_leg");
			expect(Math.abs(foot(actor, side))).toBeLessThan(0.00001);
		}
		const rest = sample(actor);
		for (const clip of actor.clips) {
			actor.stand(clip.at(clip.seconds * 0.36));
			const moved = sample(actor);
			expect(moved.every(Number.isFinite)).toBe(true);
			expect(moved).not.toEqual(rest);
		}
		const walk = actor.clips.find((c) => c.name === "walk")!;
		expect(walk.speed).toBeGreaterThan(0);
		const lifted = [0, 0];
		for (let k = 0; k < 32; k++) {
			actor.stand(walk.at((k / 32) * walk.seconds));
			const ground = ["left", "right"].map((side) => foot(actor, side));
			const lowest = Math.min(...ground);
			expect(lowest).toBeGreaterThan(-0.00001);
			expect(lowest).toBeLessThan(0.005);
			ground.forEach((y, i) => {
				if (y > 0.02) lifted[i]!++;
			});
		}
		expect(lifted.every((n) => n > 0)).toBe(true);
		actor.stand(actor.clips[0]!.at(0));
		expect(sample(actor)).toEqual(rest);
		const same = robot(JSON.parse(JSON.stringify(actor.values)));
		expect(sample(same)).toEqual(rest);
		same.dispose();
		actor.dispose();
	}
});

test("hands and sensors can be exchanged on the same body", () => {
	for (const hand of robotValues.hand.of) {
		const actor = robot({ hand, sensor: "波形", head: "胴に内蔵" });
		const count = { 四本指: 4, 三本爪: 3, 平行二指: 2, 二本爪: 2 }[hand];
		for (const side of ["left", "right"]) {
			const handPart = body(actor, side + "_hand");
			expect(handPart.getObjectsByProperty("name", "finger").length).toBe(
				count,
			);
			expect(body(actor, side + "_eye")).toBeUndefined();
		}
		const stance = actor.clips[0]!.at(0);
		actor.stand(stance, 0);
		const shut = sample(actor);
		actor.stand(stance, 1);
		expect(sample(actor)).not.toEqual(shut);
		expect(() => actor.stand(stance, -0.1)).toThrow(RangeError);
		actor.dispose();
	}
});

test("geometry is finite at both limits and stage landmarks follow the actor", () => {
	for (const [key, range] of Object.entries(robotValues))
		for (const value of endsOf(range)) {
			const actor = robot({ [key]: value });
			const before = actor.standing();
			expect(before.object).toBe(actor.object);
			const shift = new Vector3(0.9, 0.15, -1.7);
			actor.object.position.copy(shift);
			const after = actor.standing();
			expect(
				new Vector3(...after.head!.at)
					.sub(shift)
					.distanceTo(new Vector3(...before.head!.at)),
			).toBeLessThan(1e-6);
			const geometries = new Set();
			actor.object.traverse((node) => {
				if (!(node instanceof Mesh)) return;
				for (const name of ["position", "normal"]) {
					const attr = node.geometry.getAttribute(name);
					if (!attr.array.every(Number.isFinite))
						throw new Error(key + " " + name);
				}
				geometries.add(node.geometry);
				node.geometry.addEventListener("dispose", () =>
					geometries.delete(node.geometry),
				);
			});
			expect(geometries.size).toBeGreaterThan(0);
			actor.dispose();
			expect(geometries.size).toBe(0);
		}
	for (const bad of [
		{ height: NaN },
		{ legs: 0 },
		{ width: 0.8 },
		{ hand: "other" },
		{ feet: "wheels" },
	])
		expect(() => robot(bad as Parameters<typeof robot>[0])).toThrow(RangeError);
});
