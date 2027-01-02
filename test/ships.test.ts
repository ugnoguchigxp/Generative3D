import { expect, test } from "bun:test";
import {
	BufferGeometry,
	MeshBasicMaterial,
	PropertyBinding,
	PerspectiveCamera,
	DoubleSide,
	Raycaster,
	Vector3,
} from "three";
import { join } from "node:path";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { calledIn } from "../scripts/play/japanese";
import { pageOf } from "../scripts/play/build";
import type { Work } from "../src/play";
import { assembled } from "../scripts/ship/export";
import { io } from "../scripts/ship/glb";
import { webFileOf } from "../scripts/things/web";
import { gaff } from "../src/algorithms/boat/gaff";
import { norse } from "../src/algorithms/boat/norse";
import { changed } from "./web-file";
import { faultsOfShape } from "../scripts/models/check";
import { shapeOf } from "../scripts/models/shape";
import { boatNames, ribAt } from "../src/algorithms/boat";
import { freight, reflected } from "../src/algorithms/boat/barge";
import { equipment, type Gear } from "../src/algorithms/boat/equipment";
import {
	beagle,
	planned,
	shipKinds,
	shipValues,
} from "../src/algorithms/boat/ship";
import { small } from "../src/algorithms/boat/small";
import { broken, shaped, wrecked } from "../src/algorithms/boat/shaped";
import {
	alongPiece,
	sectionOf,
	steelHull,
	belongs,
	type WreckPlan,
} from "../src/algorithms/boat/wreck";
import { misfits } from "../src/algorithms/values";
import { made, mounted } from "../src/parts/ship/three";
import { groundOf, shipFor, stageFor } from "../src/stages/ship/plan";
import { boat } from "../src/things/boat";

test("the small boat on stage is the same boat that drifts", () => {
	expect(boatNames).toEqual([
		"rowing",
		"wasen",
		"sampan",
		"yakata",
		"narrowboat",
		"sail",
		"motor",
	]);
	for (const kind of boatNames) {
		const shape = boat({ kind }, 7),
			{ bounds, own } = small(kind);
		expect(shape.draught).toBe(own.draught);
		expect(Math.abs(shape.size[0] - bounds.wide)).toBeLessThan(0.02);
		expect(Math.abs(shape.size[2] - bounds.long)).toBeLessThan(0.02);
	}
	const { boards, floor, locks } = small("rowing");
	const stage = stageFor("boat-seat");
	expect(stage.ways).toEqual([]);
	expect(locks).toHaveLength(2);
	const seats = Object.values(stage.seats!);
	expect(seats).toHaveLength(2);
	for (const seat of seats) {
		const at = boards.find((it) => it.at === seat.at[1])!;
		expect(seat.high).toBeCloseTo(at.high - floor);
		expect(at.half).toBeGreaterThan(0.29);
	}
});

test("two seats and a clear working deck stay in place when the sloop furls its sails", async () => {
	const dinghy = boat({ kind: "sail" });
	expect(dinghy.size[2]).toBeCloseTo(4.8, 1);
	for (const sailLength of [8.8, 9.4, 10.4]) {
		const plan = gaff(sailLength);
		const setting = { kind: "sail", paint: "blue", sailLength } as const;
		const set = boat({ ...setting, rig: "gaff" });
		const furled = boat({ ...setting, rig: "gaff-furled" });
		expect(set.seats).toHaveLength(2);
		expect(set.seats).toEqual(furled.seats);
		expect(set.spots).toEqual(furled.spots);
		expect(set.draught).toEqual(furled.draught);
		const deck = set.spots!.deck!;
		expect(deck.at[1] - set.draught!).toBeGreaterThan(0.7);
		expect(plan.foot - deck.at[1]).toBeGreaterThan(2);
		expect(plan.mast).toBeGreaterThan(deck.deep / 2);
		for (const [x, y, z] of set.seats!) {
			expect(y - deck.at[1]).toBeCloseTo(0.44);
			expect(Math.abs(x)).toBeGreaterThan(0.45);
			expect(z).toBeLessThan(-deck.deep / 2);
		}
		for (const model of [set, furled]) {
			expect(model.size[0]).toBeCloseTo(plan.own.wide, 1);
			expect(model.size[1]).toBeCloseTo(plan.head, 2);
			for (const part of model.parts)
				expect(faultsOfShape(part.shape)).toEqual([]);
			const boards = model.parts.find((p) => p.stuff === "beech")!.shape
				.position;
			for (const end of [0, 1]) {
				const { top, half } = ribAt(plan.own, end);
				// The last plank reaches the rim at both ends, including the raked bow.
				expect(
					boards.some(
						(x, i) =>
							i % 3 === 0 &&
							Math.abs(x) < half &&
							Math.abs(boards[i + 1]! - top) < 0.001 &&
							Math.abs(boards[i + 2]! - plan.z(end)) < 0.001,
					),
				).toBe(true);
			}
			const canvas = model.parts.find((p) => p.stuff === "canvas")!.shape
				.position;
			const highest = Math.max(...canvas.filter((_, i) => i % 3 === 1));
			if (model === set) expect(highest).toBeGreaterThan(plan.head - 0.5);
			else expect(highest).toBeLessThan(plan.foot + 0.64);
			if (sailLength === 9.4)
				expect((await webFileOf("boat", model)).length).toBeLessThanOrEqual(
					50_000,
				);
		}
	}
});

for (const [rig, length, beam, draught, area] of [
	["knarr", 15.84, 4.8, 1, 90],
	["longship", 17.3, 2.5, 0.6, 46],
] as const) {
	test(`${rig}: the yard and canvas travel together above a fixed hull`, () => {
		for (const [hullScale, beamScale] of [
			[1, 1],
			[0.9, 1.15],
			[1.15, 0.9],
		] as const) {
			const setting = { kind: "sail", rig, hullScale, beamScale } as const;
			const p = norse(rig, hullScale, beamScale);
			const high = boat(setting),
				low = boat({ ...setting, hoist: 0 });
			expect(high.size[2]).toBeCloseTo(length * hullScale, 1);
			expect(p.station(0).half * 2).toBeCloseTo(beam * beamScale);
			expect(p.span * (p.yard - p.foot)).toBeCloseTo(
				area * hullScale * beamScale,
			);
			expect(high.draught).toBeCloseTo(draught * hullScale);
			expect(low.spots).toEqual(high.spots);
			for (const part of high.parts) {
				const down = low.parts.find(({ name }) => name === part.name)!.shape;
				expect(faultsOfShape(part.shape)).toEqual([]);
				expect(faultsOfShape(down)).toEqual([]);
				expect(down.position.length).toBe(part.shape.position.length);
				if (part.name.startsWith("sail-")) {
					expect(down.index).toEqual(part.shape.index);
					const top = (a: Float32Array) =>
						Math.max(...a.filter((_, i) => i % 3 === 1));
					expect(top(part.shape.position)).toBeCloseTo(
						p.yard - 0.056 * Math.sqrt(hullScale * beamScale),
					);
					expect(top(down.position)).toBeLessThan(p.foot + 0.5);
				} else if (part.name !== "sheets" && part.name !== "yard") {
					expect(down.position).toEqual(part.shape.position);
				}
			}
			if (rig === "knarr") {
				expect(high.spots!.deck!.at[1]).toBe(p.floor);
				expect(high.spots!.aft!.at[2]).toBe(-high.spots!.deck!.at[2]);
				expect(high.spots!.hold!.at[1]).toBeLessThan(p.floor);
			}
		}
	});
	test(`${rig}: the compressed model preserves its shape and colours`, async () => {
		const model = boat({ kind: "sail", rig });
		const file = await webFileOf("boat", model);
		expect(file.length).toBeLessThanOrEqual(50_000);
		expect(await changed(model, file)).toEqual([]);
	});
}

test("the longship has thirteen pairs of rowers and can stow the oars aboard", () => {
	const setting = { kind: "sail", rig: "longship", hoist: 0 } as const;
	const out = boat(setting),
		stowed = boat({ ...setting, oars: "stowed" });
	const p = norse("longship");
	expect(out.seats).toHaveLength(26);
	expect(stowed.seats).toEqual([]);
	const oars = (m: typeof out) =>
		m.parts.find((part) => part.name === "oars")!.shape.position;
	const ashore = oars(stowed);
	expect(ashore.every((n, i) => i % 3 !== 0 || Math.abs(n) < p.wide / 2)).toBe(
		true,
	);
	const afloat = oars(out);
	for (const [i, [x, y, z]] of out.seats!.entries()) {
		const lock = p.station(p.banks[Math.floor(i / 2)]!);
		expect(z - lock.z).toBeCloseTo(0.34986, 4);
		expect(y).toBeGreaterThan(p.floor);
		expect(
			afloat.some(
				(v, i) =>
					i % 3 === 0 &&
					v * Math.sign(x) > 3 &&
					afloat[i + 1]! < p.draught &&
					Math.abs(afloat[i + 2]! - lock.z + 0.45) < 0.1,
			),
		).toBe(true);
	}
});

test("the barge silhouette and the width of each piece follow the parent", () => {
	const view = reflected(freight),
		moved = reflected({ ...freight, cabin: freight.cabin + 0.63 });
	expect(moved.aft - view.aft).toBeCloseTo(0.63);
	expect(moved.fore - view.fore).toBeCloseTo(0.63);
	for (let i = 0; i < 3; i++) {
		const size = steelHull(i);
		const aft = sectionOf(size, 0, 0.47),
			fore = sectionOf(size, 0.47, 1);
		expect(aft.span + fore.span).toBeCloseTo(size.length);
		expect(aft.half(0.47)).toBeCloseTo(fore.half(0.47));
		expect(alongPiece(aft.shape, 1)).toBe(alongPiece(fore.shape, 0));
		expect(sectionOf({ ...size, beam: size.beam * 1.1 }).half(0.5)).toBeCloseTo(
			aft.half(0.47) * 1.1,
		);
	}
});

test("only the ship design and variant affect the plan", () => {
	const { plan } = shipFor({ variant: 0, kind: "tanker", motion: "underway" });
	expect(shipFor({ long: 250, motion: "moored", kind: "tanker" }).plan).toBe(
		plan,
	);
	expect(plan.asked.long).toBe(250);
	expect(plan.asked.wide).toBe(44);
	expect(stageFor("ship-bridge", { kind: "tanker", long: 22 }).instead).toEqual(
		{ long: 212.5 },
	);
	expect(
		misfits(shipValues, { kind: "rowing", variant: -1, helm: 3 }),
	).toHaveLength(3);
	expect(() => planned({ wide: -1 }, 0)).toThrow();
});

test.each(shipKinds)(
	"%s has a floor under every route and finite geometry at both ends",
	(kind) => {
		const { asked } = planned({ kind }, 0);
		for (let seed = 0; seed < 100; seed++) {
			const own = planned({ kind }, seed);
			expect(JSON.parse(JSON.stringify(own))).toEqual(planned({ kind }, seed));
		}
		for (const scale of [0.85, 1, 1.15]) {
			const values = {
				kind,
				long: asked.long * scale,
				wide: asked.wide * scale,
				draught: asked.draught * scale,
				freeboard: asked.freeboard * scale,
			};
			const { plan } = shipFor(values);
			const pieces = shaped(plan);
			const ids = new Set(pieces.map((p) => p.id));
			expect(ids.size).toBe(pieces.length);
			for (const p of pieces) {
				if (p.host) expect(ids.has(p.host)).toBe(true);
				const { position, index, normal, tint } = p.surface;
				expect(index.length).toBeGreaterThan(0);
				expect(position.length).toBe(tint.length);
				expect(position.length).toBe(normal.length);
				expect(
					position.every(Number.isFinite) && normal.every(Number.isFinite),
				).toBe(true);
				expect(index.every((i) => i >= 0 && i * 3 < position.length)).toBe(
					true,
				);
			}
			for (const f of plan.fittings) {
				expect(ids.has(f.host)).toBe(true);
				expect(ids.has(f.id)).toBe(false);
				ids.add(f.id);
			}
			for (const name of ["ship-deck", "ship-bridge"] as const) {
				const stage = stageFor(name, values),
					deck = name === "ship-deck";
				expect(groundOf(name, values)).toBeCloseTo(
					(deck ? plan.deck : plan.bridge).floor - plan.asked.draught,
				);
				// (Between any two of five marks, or of six at a chart table that has room for two.)
				expect(stage.ways).toHaveLength(deck || plan.rig === "nets" ? 10 : 15);
				for (const {
					between: [a, b],
					by = [],
				} of stage.ways) {
					const line = [stage.marks[a]!.at, ...by, stage.marks[b]!.at];
					for (const [x, z] of line) {
						if (deck) {
							expect(Math.abs(x)).toBeLessThan(plan.deck.rail);
							expect(
								(z - plan.deck.front) * plan.deck.direction,
							).toBeGreaterThan(0.27);
						} else {
							expect(Math.abs(x)).toBeLessThan(plan.bridge.half);
							expect(z).toBeGreaterThan(plan.bridge.back);
							expect(z).toBeLessThan(plan.bridge.front);
						}
					}
				}
			}
		}
	},
);

test.each([...shipKinds, "beagle"])(
	"%s deck fittings leave every acting mark visible in the wide shot",
	(kind) => {
		const design = kind === "beagle" ? beagle : { kind };
		const { asked } = planned(design, 0);
		const material = new MeshBasicMaterial({ side: DoubleSide });
		const ray = new Raycaster();
		try {
			for (const scale of [0.85, 1, 1.15]) {
				const values = {
					...design,
					long: asked.long * scale,
					wide: asked.wide * scale,
					draught: asked.draught * scale,
					freeboard: asked.freeboard * scale,
				};
				const plan = planned(values, 0),
					stage = stageFor("ship-deck", values);
				const hull = made(shaped(plan), material, values.draught);
				try {
					for (const mesh of hull.meshes) {
						mesh.updateMatrixWorld();
						mesh.geometry.computeBoundingBox();
					}
					const eye = new Vector3(...stage.shots.wide.eye);
					for (const [
						name,
						{
							at: [x, z],
						},
					] of Object.entries(stage.marks)) {
						for (const height of [0.82, 1.54, 1.81]) {
							const to = new Vector3(x, values.freeboard + height, z).sub(eye);
							ray.far = to.length();
							ray.set(eye, to.normalize());
							const hits = ray.intersectObjects(hull.meshes, false);
							expect(
								hits.map((hit) => hit.object.name),
								[name, scale, height].join(" "),
							).toEqual([]);
						}
					}
				} finally {
					hull.dispose();
				}
			}
		} finally {
			material.dispose();
		}
	},
);

test.each([
	"steamer",
	"ocean-steamer",
	"cable-steamer",
	"liner",
	"cruiser",
	"iwo-jima",
	"tanker",
	"barque",
	"carrack",
	"ship-of-the-line",
])(
	"%s frames the full waterline and upper works with valid normals",
	(kind) => {
		const { asked } = planned({ kind }, 0);
		for (const scale of [0.85, 1, 1.15]) {
			const values = {
				kind,
				long: asked.long * scale,
				wide: asked.wide * (2 - scale),
				freeboard: asked.freeboard * (2 - scale),
			};
			const plan = planned(values, 0);
			const shot = stageFor("ship-deck", values).shots["whole-ship"]!;
			const camera = new PerspectiveCamera(shot.fov, 16 / 9, 0.1, 9500);
			camera.position.set(...shot.eye);
			camera.lookAt(...shot.to);
			camera.updateMatrixWorld();
			const point = new Vector3();
			let left = Infinity,
				right = -Infinity,
				top = -Infinity,
				bottom = Infinity,
				normal = Infinity;
			for (const { at, surface } of shaped(plan)) {
				const p = surface.position,
					n = surface.normal;
				for (let i = 0; i < p.length; i += 3) {
					normal = Math.min(normal, Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!));
					const y = at[1] + p[i + 1]! - plan.asked.draught;
					if (y < 0) continue;
					point.set(at[0] + p[i]!, y, at[2] + p[i + 2]!).project(camera);
					left = Math.min(left, point.x);
					right = Math.max(right, point.x);
					top = Math.max(top, point.y);
					bottom = Math.min(bottom, point.y);
				}
			}
			expect(normal).toBeGreaterThan(0.99);
			expect(left).toBeGreaterThan(-0.99);
			expect(right).toBeLessThan(0.99);
			expect(Math.max(top, -bottom)).toBeLessThan(0.96);
			if (kind === "barque") {
				// The barque has a mast nearly as tall as its hull is long.
				expect(top - bottom).toBeGreaterThan(1.78);
				expect(right - left).toBeGreaterThan(1.45);
			} else if (kind === "carrack" || kind === "ship-of-the-line") {
				// Fit the long bowsprit horizontally and the masthead vertically.
				expect(right - left).toBeGreaterThan(1.6);
				expect(top - bottom).toBeGreaterThan(1.74);
			} else expect(right - left).toBeGreaterThan(1.8);
		}
	},
);

test.each(["carrack", "ship-of-the-line"])(
	"%s keeps the lower masts but loses the upper spars and sailcloth on the seabed",
	(kind) => {
		const plan = planned({ kind }, 0);
		for (const stage of ["ship-deck", "ship-bridge"]) {
			expect(calledIn(stage).wordOf("kind", kind)).toBe(
				kind === "carrack" ? "キャラック" : "戦列艦",
			);
		}
		expect(plan.sails).toMatchObject(
			kind === "carrack"
				? { rows: 0, ports: 0, tiers: [0, 2, 2] }
				: { rows: 3, ports: 16, tiers: [3, 4, 4] },
		);
		expect(plan.fittings.map((f) => f.gear)).toEqual(["helm"]);
		expect(plan.bounds.long).toBeCloseTo(plan.asked.long + plan.sails!.head);
		const canvas = shaped(plan).find((p) => p.id === "canvas");
		expect(canvas?.host).toBe("spars");
		for (const half of broken(plan, 0.5)) {
			const pieces = half.pieces.map((p) => p.id);
			expect(pieces).toContain("rig");
			expect(pieces).not.toContain("canvas");
			expect(pieces).not.toContain("spars");
			// At the bow the foremast survives, at the stern the mizzen is stepped on the roof.
			const mast = half.pieces.find(
				(p) => p.id === (half.side === 1 ? "rig" : "roof"),
			)!;
			const peak = mast.surface.position.reduce(
				(maximum, value, i) =>
					i % 3 === 1 ? Math.max(maximum, value) : maximum,
				-Infinity,
			);
			expect(peak).toBeGreaterThan(
				half.side === 1
					? plan.deck.floor + 5
					: plan.bridge.floor + plan.bridge.high + 0.83,
			);
		}
	},
);

test("the Beagle carries seven boats on a three-masted barque with no square mizzen", () => {
	const standard = planned({ kind: "barque" }, 0);
	const { plan } = shipFor(beagle);
	expect(plan.asked).toMatchObject({
		long: 27.5,
		wide: 7.5,
		canvas: "set",
		outfit: "survey",
	});
	expect(plan.sails).toMatchObject({
		rows: 1,
		ports: 3,
		tiers: [0, 4, 4],
		mizzen: 0.11,
		main: 0.4,
		fore: 0.804,
	});
	expect(plan.sails!.height).toBeCloseTo(25.025);
	expect(plan.sections).toEqual(standard.sections);
	expect(standard.sails!.ports).toBe(0);
	const launches = (p: typeof plan) =>
		shaped(p).filter((it) => it.id.startsWith("boat-"));
	expect(launches(standard)).toHaveLength(1);
	const boats = launches(plan);
	expect(boats).toHaveLength(7);
	expect(new Set(boats.map((b) => b.surface)).size).toBe(5);
	const at = (name: string) => boats.find((b) => b.id === "boat-" + name)!.at;
	expect(at("cutter")[2]).toBe(at("yawl")[2]);
	expect(at("cutter")[1]).toBeGreaterThan(at("yawl")[1]);
	expect(at("dinghy")[2]).toBeLessThan(-plan.asked.long / 2);
	for (const side of [-1, 1]) {
		expect(at("quarter-" + side)[0] * side).toBeGreaterThan(
			plan.asked.wide / 2,
		);
		expect(at("skid-" + side)[1] - plan.deck.floor).toBeGreaterThan(2.6);
	}
	const areas = ["set", "reefed", "furled"].map((canvas) => {
		const pieces = shaped(shipFor({ ...beagle, canvas }).plan);
		const cloth = pieces.find((p) => p.id === "canvas")!;
		expect(cloth.host).toBe("spars");
		expect(cloth.surface.normal.every(Number.isFinite)).toBe(true);
		return cloth.surface.index.length;
	});
	expect(areas[0]!).toBeGreaterThan(areas[1]!);
	expect(areas[1]!).toBeGreaterThan(areas[2]!);
	for (const half of broken(plan, 0.5)) {
		expect(half.pieces.some((p) => p.id === "spars" || p.id === "canvas")).toBe(
			false,
		);
	}
	for (const name of ["ship-deck", "ship-bridge"]) {
		expect(calledIn(name).wordOf("kind", "barque")).toBe("バーク");
		expect(calledIn(name).wordOf("outfit", "survey")).toContain("ビーグル号");
	}
});

test("the Iwo Jima island, lifts and folded helicopters leave the landing lane clear", () => {
	const plan = planned({ kind: "iwo-jima" }, 0);
	const { span, island, lifts, parked, spots } = plan.flight!;
	expect(plan.asked).toMatchObject({ long: 180.45, wide: 25.6, draught: 8.23 });
	expect(span).toBeCloseTo(32);
	expect(spots).toHaveLength(7);
	expect(island + plan.bridge.half).toBeLessThan(0);
	expect(plan.deck.door).toBeLessThan(0);
	expect(lifts).toHaveLength(2);
	expect(lifts.find((l) => l.side === 1)!.z).toBeGreaterThan(0);
	expect(lifts.find((l) => l.side === -1)!.z).toBeLessThan(0);
	const parts = shaped(plan);
	for (const id of ["bridge", "roof"])
		expect(parts.find((p) => p.id === id)!.at[0]).toBe(island);
	expect(plan.fittings.find((f) => f.gear === "helm")!.at[0]).toBe(island);
	const aircraft = parts.filter((p) => p.id.startsWith("helicopter-"));
	expect(aircraft.map((p) => p.at)).toEqual(parked);
	expect(aircraft).toHaveLength(4);
	expect(new Set(aircraft.map((p) => p.surface)).size).toBe(1);
	for (const [x, y] of parked) {
		expect(y).toBe(plan.deck.floor);
		expect(x).toBeLessThan(0);
		expect(x).toBeGreaterThan(-span / 2);
	}
	for (const half of broken(plan, 0.5, ["island"])) {
		expect(
			half.pieces.some((p) => ["bridge", "rig", "roof"].includes(p.id)),
		).toBe(false);
		expect(half.fittings.some((f) => f.host === "bridge")).toBe(false);
	}
});

test("the two ocean outfits share their rig and keep the correct propulsion, decks and cable gear", () => {
	const liner = planned({ kind: "ocean-steamer" }, 0);
	const layer = planned({ kind: "cable-steamer" }, 0);
	expect(liner.rig).toBe("ocean");
	expect(layer.rig).toBe(liner.rig);
	expect(liner.ocean!.masts).toHaveLength(4);
	expect(liner.stacks).toHaveLength(1);
	expect(liner.wheel).toBeUndefined();
	expect(liner.ocean!.cable).toBeUndefined();
	expect(layer.wheel).toBeDefined();
	expect(layer.stacks).toHaveLength(4);
	const { bow, stern, tanks } = layer.ocean!.cable!;
	expect(bow).toBeGreaterThan(layer.asked.long * 0.49);
	expect(stern).toBeLessThan(-layer.asked.long * 0.49);
	expect(tanks).toHaveLength(3);
	for (const plan of [liner, layer]) {
		const parts = shaped(plan);
		const screws = parts.filter((p) => p.id.startsWith("screw-"));
		expect(screws).toHaveLength(plan === liner ? 2 : 1);
		expect(new Set(screws.map((p) => p.surface)).size).toBe(1);
		for (const prop of screws) {
			expect(Math.abs(prop.axis![2])).toBe(1);
			expect(prop.at[1] + plan.ocean!.radius).toBeLessThan(plan.asked.draught);
		}
		expect(
			parts.find((p) => p.id === "masts")!.surface.index.length,
		).toBeGreaterThan(0);
		expect(plan.fittings.some((f) => f.gear === "telegraph")).toBe(true);
	}
});

test.each(shipKinds)(
	"%s breaks at the actual cut without cloning or orphaning equipment",
	(kind) => {
		const plan = planned({ kind }, 17);
		const before = JSON.stringify(plan),
			removed = plan.fittings[0]!.id;
		const halves = broken(plan, 0.483, [removed]);
		expect(JSON.stringify(plan)).toBe(before);
		const both = halves.flatMap((h) => h.fittings.map((f) => f.id));
		expect(both.sort()).toEqual(
			plan.fittings
				.slice(1)
				.map((f) => f.id)
				.sort(),
		);
		for (const half of halves) {
			const hull = half.pieces.find((p) => p.id === "hull")!;
			expect(half.pieces.some((p) => p.id.startsWith("rib-"))).toBe(true);
			const cut = (0.483 - 0.5) * plan.asked.long;
			expect(
				hull.surface.position.every(
					(v, i) => i % 3 !== 2 || half.side * (v - cut) >= -1e-8,
				),
			).toBe(true);
			expect(half.bounds.min.every(Number.isFinite)).toBe(true);
			expect(half.bounds.max.every(Number.isFinite)).toBe(true);
		}
	},
);

test("a fitting on the fracture belongs only to the bow and the damage record round-trips", () => {
	const plan = planned({ kind: "tanker" }, 7);
	const valve = plan.fittings.find((f) => f.gear === "valve")!;
	const cut = valve.at[2] / plan.asked.long + 0.5;
	const { record, sections } = wrecked(plan, {
		pose: "broken",
		cut,
		lost: ["bridge"],
	});
	expect(record.lost).toContain("roof");
	expect(record.lost).toContain(
		plan.fittings.find((f) => f.gear === "helm")!.id,
	);
	expect(
		sections.filter((p) => p.fittings.includes(valve)).map((p) => p.name),
	).toEqual(["bow"]);
	expect(
		record.sections.filter((p) => belongs(p, valve.at[2], plan.asked.long)),
	).toHaveLength(1);
	const restored: WreckPlan = JSON.parse(JSON.stringify(record));
	expect(wrecked(plan, restored).record).toEqual(record);
	for (const cut of [0.1, 0.9, NaN]) expect(() => broken(plan, cut)).toThrow();
});

test("a missing support takes the cabin, roof and its instruments with it", () => {
	const plan = planned({ kind: "steamer" }, 7);
	expect(() => broken(plan, 0.0)).toThrow();
	expect(() => broken(plan, 0.5, ["hull"])).toThrow();
	expect(() => broken(plan, 0.5, ["not-a-part"])).toThrow();
	const halves = broken(plan, 0.5, ["house-0"]);
	const ids = halves.flatMap((half) => half.pieces.map((p) => p.id));
	for (const id of ["house-0", "bridge", "roof", "upper"])
		expect(ids).not.toContain(id);
	expect(halves.flatMap((h) => h.fittings.map((f) => f.gear))).toEqual([
		"bearing",
		"bearing",
	]);
});

test.each(shipKinds)(
	"%s is portable and both pieces of the wreck rest on the bed",
	async (kind) => {
		const plan = planned({ kind }, 0);
		for (const damage of [
			undefined,
			0.5,
			{ pose: "upright" },
			{ pose: "side" },
		] as const) {
			const bytes = await assembled(plan, damage);
			const root = (await io.readBinary(bytes)).getRoot();
			const loaded = (
				await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "")
			).scene;
			for (const f of plan.fittings) {
				const it = loaded.getObjectByName(
					PropertyBinding.sanitizeNodeName(f.id),
				);
				expect(it!.position.toArray()).toEqual([...f.at]);
				const { pivot, axis, grip } = equipment[f.gear];
				expect(it!.userData.hinge).toEqual([...pivot]);
				expect(it!.userData.axis).toEqual([...axis]);
				expect(it!.userData.grip).toEqual([...grip]);
			}
			expect(root.listExtensionsRequired()).toHaveLength(0);
			const all = root.listNodes();
			if (plan.wheel) {
				const wheels = all.filter((n) => n.getName().startsWith("paddle-"));
				expect(wheels).toHaveLength(2);
				expect(wheels[0]!.getMesh()).toBe(wheels[1]!.getMesh());
			}
			for (const f of plan.fittings)
				expect(all.filter((n) => n.getName() === f.id)).toHaveLength(1);
			const scene = root.getDefaultScene()!;
			const pieces = scene.listChildren();
			if (damage) {
				const record = scene.getExtras().wreck as WreckPlan;
				expect(record.version).toBe(1);
				expect(record.hull.kind).toBe(kind);
				expect(record.hull.material).toBe(plan.sails ? "wood" : "steel");
				expect(record.pose).toBe(
					typeof damage === "number" ? "broken" : damage.pose,
				);
				expect(record.cut).toBe(typeof damage === "number" ? damage : null);
				expect(loaded.userData.wreck).toEqual(record);
				expect(pieces.map((p) => p.getName())).toEqual(
					record.sections.map((s) => s.name),
				);
				for (const [i, frame] of record.sections.entries()) {
					expect(pieces[i]!.getTranslation()).toEqual([...frame.at]);
					expect(pieces[i]!.getRotation()[2]).toBeCloseTo(
						Math.sin(frame.roll / 2),
						7,
					);
					if (!frame.side)
						expect(Math.abs(frame.roll) > 1).toBe(record.pose === "side");
				}
			}
			expect(pieces.map((n) => n.getName())).toEqual(
				damage === 0.5 ? ["stern", "bow"] : damage ? ["whole"] : ["ship"],
			);
			for (const node of pieces) {
				let low = Infinity;
				node.traverse((n) => {
					const m = n.getWorldMatrix();
					for (const prim of n.getMesh()?.listPrimitives() ?? []) {
						const a = prim.getAttribute("POSITION")!.getArray()!;
						for (let i = 0; i < a.length; i += 3)
							low = Math.min(
								low,
								m[1] * a[i]! + m[5] * a[i + 1]! + m[9] * a[i + 2]! + m[13],
							);
					}
				});
				expect(low).toBeCloseTo(damage ? 0 : -plan.asked.draught, 4);
			}
		}
	},
);

test("an offline work neither embeds nor references fitting files for stages or aliases", async () => {
	const carried = async (work: unknown) => {
		const html = await pageOf(work as Work, join(import.meta.dir, ".."));
		return [...html.matchAll(/(ship-[a-z]+)\.glb/g)].map((m) => m[1]).sort();
	};
	expect(await carried({ scenes: [{ stage: "boat-seat" }] })).toEqual([]);
	expect(
		await carried({
			scenes: [{ stage: "ship-deck" }, { stage: "ship-bridge" }],
		}),
	).toEqual([]);
	expect(
		await carried({
			stages: {
				a: { like: "ship-deck", values: { kind: "carrack" } },
				b: { like: "ship-bridge", values: { kind: "ship-of-the-line" } },
			},
			scenes: [{ stage: "a" }, { stage: "b" }],
		}),
	).toEqual([]);
	const stages = {
		work: { like: "ship-deck", values: { kind: "trawler" } },
		helm: { like: "ship-bridge", values: { kind: "trawler" } },
		unused: { like: "ship-bridge", values: { kind: "cruiser" } },
	};
	expect(
		await carried({ stages, scenes: [{ stage: "work" }, { stage: "helm" }] }),
	).toEqual([]);
	const all = shipKinds.map((kind) => ({ stage: kind }));
	expect(
		await carried({
			stages: Object.fromEntries(
				shipKinds.map((kind) => [
					kind,
					{ like: "ship-deck", values: { kind } },
				]),
			),
			scenes: all,
		}),
	).toEqual([]);
});

test("four winches on two stages are built once, rotate separately, and release on last use", () => {
	const winch = planned({ kind: "trawler" }, 0).fittings.find(
		(f) => f.gear === "winch",
	)!;
	const material = new MeshBasicMaterial(),
		owner = {};
	let builds = 0,
		released = 0;
	const make = () => {
		builds++;
		const base = new BufferGeometry(),
			turn = new BufferGeometry();
		for (const it of [base, turn])
			it.addEventListener("dispose", () => released++);
		return { base, turn };
	};
	const one = mounted(owner, material, [winch, winch], 0, make);
	let geometryReleases = 0;
	for (const mesh of one.meshes.slice(0, 2))
		mesh.geometry.addEventListener("dispose", () => geometryReleases++);
	const two = mounted(owner, material, [winch, winch], 0, make);
	expect(builds).toBe(1);
	expect(one.meshes[1]!.geometry).toBe(two.meshes[3]!.geometry);
	one.joints[0]!.set(1.4);
	expect(one.meshes[1]!.rotation.x).toBeCloseTo(1.4);
	for (const other of [one.meshes[3], two.meshes[1], two.meshes[3]])
		expect(other!.rotation.x).toBeCloseTo(0);
	one.dispose();
	one.dispose();
	expect(released).toBe(0);
	expect(geometryReleases).toBe(0);
	two.dispose();
	expect(geometryReleases).toBe(2);
	expect(released).toBe(2);
	material.dispose();
});

/** One number for many: any of them that is another makes it another, but for the last digits, which each kind of machine works out in its own way. */
const weighed = (all: ArrayLike<number>) => {
	let sum = 0;
	for (let i = 0; i < all.length; i++)
		sum += all[i]! * (((i * 7919) % 1009) / 1009 - 0.5);
	return sum;
};
/** How large the surface of a shape is, and what it holds: the same whichever way each of its flat sides is cut into triangles, which also hangs on the last digits. */
const extentOf = (geometry: BufferGeometry) => {
	const at = geometry.getAttribute("position");
	const index = geometry.index!.array;
	const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
	let [area, holds] = [0, 0];
	for (let i = 0; i < index.length; i += 3) {
		a.fromBufferAttribute(at, index[i]!);
		b.fromBufferAttribute(at, index[i + 1]!);
		c.fromBufferAttribute(at, index[i + 2]!);
		holds += a.dot(b.clone().cross(c)) / 6;
		area += b.sub(a).cross(c.sub(a)).length() / 2;
	}
	return [area, holds];
};
test("the seven fittings keep their verified geometry and joints without separate files", () => {
	// Captured after comparing both meshes and the joint of each fitting with its original GLB: how many corners it has, and its places, normals, colours, surface and what it holds, of what stands and of what turns.
	const expected: Record<Gear, [corners: string, ...numbers: number[]]> = {
		helm: [
			"2b98160a6bd22945",
			0.32327,
			0.58432,
			0.00524,
			1.30855,
			0.04158,
			0.70898,
			-1.66552,
			-0.03964,
			0.93904,
			0.01051,
		],
		telegraph: [
			"31cf7d1e422d2be5",
			-0.41544,
			-1.13229,
			-0.40946,
			2.0238,
			0.05383,
			-0.19202,
			1.99594,
			-0.13661,
			0.09667,
			0.00082,
		],
		winch: [
			"83fa8f75828069d1",
			5.8324,
			1.33264,
			-0.44709,
			5.32124,
			0.24597,
			-1.49917,
			3.67391,
			-0.11102,
			13.70361,
			0.47141,
		],
		valve: [
			"f506007ed85ff589",
			1.19526,
			-1.17739,
			0.07061,
			2.23874,
			0.06924,
			0.92175,
			-1.33826,
			0.59083,
			0.26774,
			0.00191,
		],
		davit: [
			"8a18e225bc64bff0",
			-3.40155,
			0.50596,
			-0.64138,
			1.68663,
			0.06073,
			-0.08783,
			-1.27016,
			0.58201,
			0.78392,
			0.02152,
		],
		binoculars: [
			"e30d23a4ef1dcba4",
			-2.01326,
			0.50976,
			-0.48163,
			0.82832,
			0.02165,
			1.69519,
			2.04522,
			-0.16652,
			1.04904,
			0.02884,
		],
		bearing: [
			"f5418f60988de387",
			2.59487,
			-0.06754,
			0.37555,
			1.77509,
			0.10449,
			0.43259,
			0.51598,
			0.35852,
			0.41062,
			0.01711,
		],
	};
	const files = new Bun.Glob("src/parts/ship/assets/ship-*.glb");
	expect([...files.scanSync(join(import.meta.dir, ".."))]).toEqual([]);
	const fittings = shipKinds.flatMap((kind) => planned({ kind }, 0).fittings);
	const used = new Set(fittings.map((f) => f.gear));
	expect(Object.keys(equipment).sort()).toEqual([...used].sort());
	const material = new MeshBasicMaterial();
	const owner = {};
	for (const key of used) {
		const fit = fittings.find((f) => f.gear === key)!;
		const group = mounted(owner, material, [fit], 0);
		expect(group.meshes).toHaveLength(2);
		const joins = [JSON.stringify(equipment[key])];
		const numbers: number[] = [];
		for (const { geometry } of group.meshes) {
			expect(faultsOfShape(shapeOf(geometry, ["color"])), key).toEqual([]);
			for (const name of ["position", "normal", "color"]) {
				const { array } = geometry.getAttribute(name);
				joins.push(`${name} ${array.length}`);
				numbers.push(weighed(array));
			}
			joins.push(`corners ${geometry.index!.array.length}`);
			numbers.push(...extentOf(geometry));
		}
		const [as, ...known] = expected[key];
		expect(Bun.hash(joins.join("\n")).toString(16), key).toBe(as);
		expect(numbers, key).toHaveLength(known.length);
		for (const [i, it] of numbers.entries())
			expect(it, `${key} ${i}`).toBeCloseTo(known[i]!, 4);
		group.dispose();
	}
	material.dispose();
});

test("a portable model contains one shared drum and two independent winch nodes", async () => {
	const plan = planned({ kind: "trawler" }, 7);
	const root = (await io.readBinary(await assembled(plan))).getRoot();
	expect(root.listExtensionsRequired()).toHaveLength(0);
	const drums = root.listMeshes().filter((m) => m.getName() === "winch-turn");
	expect(drums).toHaveLength(1);
	expect(root.listNodes().filter((n) => n.getMesh() === drums[0])).toHaveLength(
		2,
	);
	for (const f of plan.fittings) {
		const node = root.listNodes().find((n) => n.getName() === f.id)!;
		expect(node.getTranslation()).toEqual([...f.at]);
		expect(
			node
				.listChildren()
				.find((it) => it.getName() === "turn")!
				.getTranslation(),
		).toEqual([...equipment[f.gear].pivot]);
	}
});
