import { expect, test } from "bun:test";
import { Box3, Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { compactSubmarine } from "../scripts/ship/compact";
import { assembled } from "../scripts/ship/export";
import { faultsOfShape } from "../scripts/models/check";
import { meshOf } from "../src/algorithms/solid";
import { shaped, wrecked } from "../src/algorithms/boat/shaped";
import { submarine, submarineKinds } from "../src/algorithms/boat/submarine";
import { shipKinds } from "../src/algorithms/boat/ship";

test("submarines have no surface-ship stage or invented accommodation", () => {
	expect(submarineKinds).toEqual(["u-boat", "modern-sub"]);
	expect(
		submarineKinds.some((k) => shipKinds.some((s) => String(s) === k)),
	).toBe(false);
	for (const long of [NaN, 0, 120])
		expect(() => submarine({ kind: "modern-sub", long }, 0)).toThrow(
			RangeError,
		);
	expect(() => submarine({ kind: "u-boat", wide: 9.1 }, 0)).toThrow(RangeError);
	expect(() => submarine({ kind: "u-boat" }, -0.1)).toThrow(RangeError);
});

test.each(submarineKinds)(
	"%s retains its shell, tower, masts and shaft centres when resized",
	(kind) => {
		const initial = submarine({ kind }, 0);
		const old = kind === "u-boat";
		expect(initial.asked.long).toBe(old ? 67 : 84);
		expect(initial.shafts).toHaveLength(old ? 2 : 1);
		for (const scale of [0.85, 1, 1.15]) {
			const long = Number((initial.asked.long * scale).toFixed(5)),
				wide = Number((initial.asked.wide * scale).toFixed(5));
			const plan = submarine({ kind, long, wide }, 0),
				pieces = shaped(plan);
			const turning = pieces.filter((x) => x.axis);
			expect(turning.map((p) => p.at)).toEqual(plan.shafts);
			expect(
				turning.every(
					(p) => p.at[2] < -long * 0.4 && p.surface === turning[0]!.surface,
				),
			).toBe(true);
			expect(pieces.slice(0, 4).map((p) => p.id)).toEqual([
				"hull",
				"deck",
				"bridge",
				"masts",
			]);
			for (const { surface } of pieces) {
				expect(surface.tint).toHaveLength(surface.position.length);
				expect(surface.tint.every((v) => v >= 0 && v <= 1)).toBe(true);
				const m = meshOf(surface);
				if (scale === 1) expect(faultsOfShape(m)).toEqual([]);
			}
			const bow = pieces[0]!.surface.position.filter((_, i) => i % 3 === 2);
			expect(Math.max(...bow)).toBeCloseTo(long / 2, 6);
		}
	},
);

test.each(submarineKinds)(
	"%s shares the 3 wreck poses and clips the shell at the selected station",
	async (kind) => {
		const plan = submarine({ kind }, 7),
			before = JSON.stringify(plan);
		for (const damage of [
			{ pose: "upright" },
			{ pose: "side" },
			{ pose: "broken", cut: 0.37 },
			{ pose: "broken", cut: 0.78, lost: ["bridge"] },
		] as const) {
			const { record, sections } = wrecked(plan, damage);
			expect(record.pose).toBe(damage.pose);
			expect(record.hull.kind).toBe(kind);
			expect(record.hull.material).toBe("steel");
			expect(sections).toHaveLength(damage.pose === "broken" ? 2 : 1);
			expect(
				sections.flatMap((s) => s.pieces.filter((p) => p.axis)),
			).toHaveLength(plan.shafts.length);
			if ("lost" in damage) {
				expect(record.lost).toContain("masts");
				expect(
					sections.every((s) =>
						s.pieces.every((p) => p.id !== "bridge" && p.id !== "masts"),
					),
				).toBe(true);
			}
			for (const s of sections) {
				const hull = s.pieces.find((p) => p.id === "hull")!;
				if (damage.pose === "broken") {
					const at = (damage.cut - 0.5) * plan.asked.long;
					expect(
						hull.surface.position.every(
							(v, i) => i % 3 !== 2 || s.side * (v - at) >= -1e-7,
						),
					).toBe(true);
					expect(s.pieces.filter((p) => p.id.startsWith("rib-"))).toHaveLength(
						1,
					);
				}
			}
			const bytes = await assembled(plan, damage);
			const { scene } = await new GLTFLoader().parseAsync(
				Uint8Array.from(bytes).buffer,
				"",
			);
			expect(scene.userData.wreck).toEqual(record);
			for (const group of scene.children)
				expect(
					Math.abs(new Box3().setFromObject(group, true).min.y),
				).toBeLessThan(0.00001);
		}
		expect(JSON.stringify(plan)).toBe(before);
	},
);

test.each(submarineKinds)(
	"%s web GLB reuses the shell and retains shafts within 50 kB",
	async (kind) => {
		const plan = submarine({ kind }, 0);
		const web = await compactSubmarine(plan),
			full = await assembled(plan);
		expect(web.length).toBeLessThanOrEqual(50000);
		const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
		const { scene } = await loader.parseAsync(Uint8Array.from(web).buffer, "");
		const original = (await loader.parseAsync(Uint8Array.from(full).buffer, ""))
			.scene;
		const a = new Box3().setFromObject(scene, true),
			b = new Box3().setFromObject(original, true);
		expect(a.max.distanceTo(b.max)).toBeLessThan(0.01);
		expect(a.min.distanceTo(b.min)).toBeLessThan(0.01);
		const starboard = scene.getObjectByName("starboard") as Mesh,
			port = scene.getObjectByName("port") as Mesh;
		expect(starboard.geometry).toBeDefined();
		expect(port.geometry).toBe(starboard.geometry);
		expect(port.scale.x).toBe(-starboard.scale.x);
		expect(scene.getObjectByName("masts")).toBeDefined();
		plan.shafts.forEach((at, i) => {
			const pivot = scene.getObjectByName("screw-" + i)!;
			expect(pivot.position.toArray()).toEqual([...at]);
			expect(pivot.userData.axis).toEqual([0, 0, i === 0 ? 1 : -1]);
			expect(pivot.children[0]).toBeInstanceOf(Mesh);
		});
	},
);
