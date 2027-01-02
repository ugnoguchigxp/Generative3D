import { expect, test } from "bun:test";
import { join } from "node:path";
import { Box3, Vector3 } from "three";
import tale from "../scripts/play/tales/five-feeble-blasts.json" with { type: "json" };
import { fiveFeebleBlasts as score } from "../scripts/sound/five-feeble-blasts";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { recordingsOf, saidIn } from "../scripts/sound/score";
import { shaped } from "../src/algorithms/boat/shaped";
import { form } from "../src/play";
import { ANCHOR, blasts } from "../src/props/modelled/blasts";
import { fetched } from "../src/props/modelled/load";
import { playedAt } from "../src/props/modelled/playing";
import { groundOf, shipFor, stageFor } from "../src/stages/ship/plan";
import { standIn } from "./stand-ins";

test("both ship stages use the same Iwo Jima class LPH in the harbour", () => {
	expect(tale.stages.bridge.values).toMatchObject({
		kind: "iwo-jima",
		motion: "underway",
		shore: "harbour",
	});
	expect(tale.stages.deck.values).toEqual(tale.stages.bridge.values);
	expect(tale.stages["at-sea"].values).toEqual(tale.stages.bridge.values);
});

test("wherever the ship is seen from outside, it is the whole one on the sea and no model on a stand", () => {
	const outside = tale.scenes.filter(({ stage }) =>
		["at-sea", "anchorage", "at-the-pier"].includes(stage),
	);
	expect(outside.map(({ id }) => id)).toEqual([
		"title",
		"coming",
		"yacht",
		"blasts",
		"comes-out",
		"anchors",
		"on-the-way",
		"arrive",
	]);
	for (const stage of ["at-sea", "anchorage", "at-the-pier"] as const)
		expect(tale.stages[stage]).toMatchObject({
			like: "ship-outside",
			values: { kind: "iwo-jima", shore: "harbour" },
		});
	const used = tale.props.map(({ prop }) => prop);
	expect(used).toContain("sloop");
	for (const model of ["coastship", "bowview"])
		expect(used).not.toContain(model);
});

test("the anchor of the whole ship begins right where that has left it out, and its chain goes from there into the water", async () => {
	const { plan, housed } = shipFor(tale.stages.anchorage.values);
	const cornersOf = (sides?: readonly number[]) => {
		const [hull] = shaped(plan, sides);
		const { position } = hull!.surface;
		return Array.from({ length: position.length / 3 }, (_, i) =>
			position
				.slice(i * 3, i * 3 + 3)
				.map((it) => it.toFixed(4))
				.join(),
		);
	};
	const left = new Set(cornersOf(housed));
	const gone = new Box3().setFromPoints(
		cornersOf()
			.filter((it) => !left.has(it))
			.map((it) => new Vector3(...it.split(",").map(Number))),
	);
	gone.translate(new Vector3(0, -plan.asked.draught, 0));
	const stage = stageFor("ship-outside", tale.stages.anchorage.values);
	const [x, z] = stage.places!["under-the-anchor"]!.at;
	const foot = groundOf("ship-outside", tale.stages.anchorage.values);
	const page = standIn();
	try {
		const parts = new Map<string, Box3>();
		for (const { geometry, part } of await fetched("bower")) {
			geometry.computeBoundingBox();
			const box = parts.get(part) ?? new Box3();
			parts.set(part, box.union(geometry.boundingBox!));
			geometry.dispose();
		}
		const own = parts
			.get("anchor")!
			.clone()
			.translate(new Vector3(x, foot, z));
		for (const end of ["min", "max"] as const)
			expect(own[end].distanceTo(gone[end]), end).toBeLessThan(0.35);
		const chain = new Box3();
		for (const [name, box] of parts)
			if (/^(link|cross)-/.test(name)) chain.union(box);
		// (The water is a metre over its foot.)
		expect(chain.min.y).toBeLessThan(0.5);
		expect(chain.max.y).toBeGreaterThan(9.5);
	} finally {
		page.restore();
	}
});

test("every line on the ship has a recording for its current reading and speaker", async () => {
	const work = form.parse(tale);
	const folder = join(import.meta.dir, "..", recordingsOf(score), "voices");
	const lines = work.scenes.flatMap(({ beats }) =>
		beats.flatMap(({ events }) =>
			events.flatMap((e) =>
				e.do === "say" || e.do === "narrate" ? [e.id] : [],
			),
		),
	);
	const recorded = saidIn(work, score.heard);
	expect(recorded.flatMap((it) => it.events).sort()).toEqual(lines.sort());
	for (const { name, text } of recorded) {
		const file = Bun.file(join(folder, name + ".mp3"));
		expect(await file.exists(), text).toBe(true);
		const header = await file.slice(0, 4096).bytes();
		expect(secondsOfMp3(header) ?? 0, text).toBeGreaterThan(0);
	}
});

test("the anchor stays on its chain until it reaches the seabed", async () => {
	const page = standIn();
	try {
		const parts = new Map<string, Box3>();
		for (const { geometry, part } of await fetched("coastship")) {
			geometry.computeBoundingBox();
			const box = parts.get(part) ?? new Box3();
			parts.set(part, box.union(geometry.boundingBox!));
			geometry.dispose();
		}
		const { anchors } = blasts.coastship.plays;
		const links = Object.entries(anchors).filter(([key]) =>
			key.startsWith("link-"),
		);
		const anchorAt = (t: number) =>
			parts
				.get("anchor")!
				.clone()
				.translate(new Vector3(...playedAt(anchors.anchor!, t).to));
		for (let t = ANCHOR.goes; t <= ANCHOR.holds; t += 1 / 24) {
			const chain = new Box3();
			for (const [name, motion] of links)
				if (playedAt(motion, t).seen) chain.union(parts.get(name)!);
			expect(chain.intersectsBox(anchorAt(t)), String(t)).toBe(true);
		}
		// The sand on top of the plinth is 10 cm above the floor.
		expect(Math.abs(anchorAt(ANCHOR.down).min.y - 0.1)).toBeLessThan(0.01);
	} finally {
		page.restore();
	}
});
