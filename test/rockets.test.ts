import { expect, test } from "bun:test";
import { Box3, Vector3, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
	partsOf,
	rocket,
	rocketNames,
	type Part,
	type Rocket,
	type Unit,
} from "../src/algorithms/rocket";
import { solarPanel } from "../src/algorithms/rocket/solar";
import { Kit } from "../src/algorithms/rocket/kit";
import { cargo } from "../src/algorithms/rocket/orbiter";
import {
	rocketContacts,
	drawRocket,
	disposeRocket,
	controlRocket,
	rocketPart,
} from "../src/parts/rockets/three";
import { glb, issues } from "../scripts/rockets/file";
import { closeModel, closeNames, closeups } from "../scripts/rockets/close";

const custom = (...parts: Part[]) => rocket({ preset: "custom", parts });
const unit = (r: Rocket, id: string) => r.units.find((u) => u.name === id)!;
const world = (root: Object3D, id: string) =>
	root.getObjectByName(id)!.getWorldPosition(new Vector3());
const read = async (r: Rocket) =>
	(await new GLTFLoader().parseAsync((await glb(r)).buffer as ArrayBuffer, ""))
		.scene;
function signature(u: Unit) {
	return u.surfaces.map(({ shape, paint }) => [
		paint,
		Bun.hash(shape.position),
		Bun.hash(shape.normal),
		Bun.hash(shape.index),
	]);
}
const picture = (root: Object3D, names: string[]) =>
	names.map((name) => root.getObjectByName(name)!.matrixWorld.toArray());

test("three detail levels share their connections and reference heights", () => {
	expect(rocketNames.length).toBe(23);
	for (const preset of rocketNames) {
		const ref = rocket({ preset }, 7);
		const connections = (r: Rocket) =>
			r.units.map(({ name, parent, point, yaw, mounts, outlet }) => ({
				name,
				parent,
				point,
				yaw,
				mounts,
				outlet,
			}));
		for (const detail of [0, 2] as const) {
			const r = rocket({ preset, detail }, 7);
			expect(connections(r), preset).toEqual(connections(ref));
			expect(r.bounds.min[1]).toBe(0);
			expect(r.bounds.max[1]).toBeCloseTo(ref.bounds.max[1], 4);
		}
	}
	expect(rocket({ preset: "pencil" }).bounds.max[1]).toBeCloseTo(0.23, 6);
	expect(rocket({ preset: "falcon-1" }).bounds.max[1]).toBeCloseTo(21.3, 5);
	expect(rocket({ preset: "minuteman" }).units).toHaveLength(1);
	const cluster = rocket({ preset: "pencil-cluster" });
	for (const i of [1, 2, 3])
		expect(Math.hypot(...unit(cluster, "lower-" + i).point)).toBeCloseTo(0.012);
}, 20000);
test("a repeated seed reproduces every buffer and only the plating varies", () => {
	const model = (n: number) => rocket({ preset: "starship-stack" }, n);
	const a = model(19),
		b = model(19),
		c = model(20);
	expect(a.units.map(signature)).toEqual(b.units.map(signature));
	expect(a.units.map(signature)).not.toEqual(c.units.map(signature));
	expect(a.units.map((u) => u.point)).toEqual(c.units.map((u) => u.point));
	expect(a.units.filter((u) => u.outlet)).toHaveLength(39);
	expect(unit(a, "super-heavy-engine-1").surfaces).toBe(
		unit(a, "super-heavy-engine-33").surfaces,
	);
});
test("H3 keeps the cylindrical sections, sockets and shared half shells", () => {
	const cases = ["h3-22s", "h3-22l", "h3-24l", "h3-30s"] as const;
	const models = cases.map((preset) => rocket({ preset }));
	for (const [i, r] of models.entries()) {
		const nominal = [57, 63, 63, 57][i]!;
		expect(Math.abs(r.bounds.max[1] / nominal - 1)).toBeLessThan(0.001);
		for (const id of ["stage-1", "stage-2"]) {
			const body = unit(r, id);
			expect(
				Math.abs((body.mounts.right!.point[0] * 2) / 5.2 - 1),
			).toBeLessThan(0.001);
			const points = body.surfaces[0]!.shape.position;
			let diameter = 0;
			for (let j = 0; j < points.length; j += 3)
				diameter = Math.max(
					diameter,
					2 * Math.hypot(points[j]!, points[j + 2]!),
				);
			expect(Math.abs(diameter / 5.2 - 1)).toBeLessThan(0.001);
		}
		expect(
			r.units.filter((u) => u.parent === "stage-1" && u.outlet),
		).toHaveLength(i === 3 ? 3 : 2);
		expect(r.units.filter((u) => /^booster-\d+$/.test(u.name))).toHaveLength(
			[2, 2, 4, 0][i]!,
		);
		if (i !== 3)
			expect(unit(r, "booster-1").surfaces).toBe(unit(r, "booster-2").surfaces);
		expect(unit(r, "fairing-left").surfaces).toBe(
			unit(r, "fairing-right").surfaces,
		);
		expect(unit(r, "fairing-left").yaw).toBe(Math.PI);
	}
	for (const id of ["stage-1", "stage-2", "booster-1"])
		expect(signature(unit(models[0]!, id))).toEqual(
			signature(unit(models[1]!, id)),
		);
	expect(signature(unit(models[1]!, "fairing-right"))).toEqual(
		signature(unit(models[2]!, "fairing-right")),
	);
});
test("the same pose in any order on GLB and procedural meshes, with independent hinges and stages", async () => {
	for (const preset of rocketNames) {
		const model = rocket({ preset });
		const scene = drawRocket(model),
			loaded = await read(model);
		const direct = controlRocket(scene),
			fromFile = controlRocket(loaded);
		expect(fromFile.names, preset).toEqual(direct.names);
		const names = direct.names;
		const home = picture(scene, names);
		for (const open of [0, 0.75, 0.25, 1, 0.5, 0]) {
			const pose = Object.fromEntries(direct.joints.map((id) => [id, open]));
			direct.pose(pose);
			fromFile.pose(pose);
			const a = picture(scene, names),
				b = picture(loaded, names);
			let diff = 0;
			for (const [i, row] of a.entries())
				for (const [j, value] of row.entries())
					diff = Math.max(diff, Math.abs(value - b[i]![j]!));
			expect(diff, preset).toBeLessThan(
				Math.min(0.001, model.bounds.max[1] * 0.001),
			);
			if (!open) expect(a).toEqual(home);
		}
		if (preset === "starship-stack") {
			const other = world(loaded, "super-heavy-engine-1");
			fromFile.pose({ "ship-forward-left": 1 });
			expect(loaded.getObjectByName("ship-forward-right")!.quaternion.w).toBe(
				1,
			);
			expect(
				loaded.getObjectByName("ship-forward-left")!.quaternion.w,
			).toBeLessThan(1);
			fromFile.pose({ ship: { rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2] } });
			expect(world(loaded, "super-heavy-engine-1")).toEqual(other);
			expect(
				new Box3()
					.setFromObject(loaded.getObjectByName("ship")!, true)
					.getSize(new Vector3()).x,
			).toBeGreaterThan(50);
		}
		disposeRocket(scene);
		disposeRocket(loaded);
	}
}, 30000);
test("release order need not be the order of the tree", () => {
	const draw = (preset: "falcon-1" | "mv-5" | "shuttle" | "h3-22s") =>
		drawRocket(rocket({ preset }));
	const h = draw("h3-22s"),
		rig = controlRocket(h);
	rig.pose({ "booster-1": 1 });
	const released = world(h, "booster-1");
	rig.pose({ "booster-1": 1, "stage-1": 1 });
	expect(world(h, "booster-1").distanceTo(released)).toBeLessThan(1e-6);
	const m = draw("mv-5"),
		probe = world(m, "hayabusa");
	controlRocket(m).pose({ "fairing-left": 1, "fairing-right": 1 });
	expect(world(m, "hayabusa")).toEqual(probe);
	const s = draw("shuttle"),
		wing = world(s, "orbiter");
	controlRocket(s).pose({ left: 1, right: 1, tank: 1 });
	expect(world(s, "orbiter")).toEqual(wing);
	const f = draw("falcon-1"),
		fly = controlRocket(f);
	const gap = (d: number) => {
		fly.pose({ "stage-1": { offset: [0, -d, 0] } });
		return world(f, "stage-2").y - world(f, "stage-1").y;
	};
	expect(gap(3)).toBeGreaterThan(gap(0.15));
	expect(gap(0)).toBeCloseTo(13.1);
	for (const item of [h, m, s, f]) disposeRocket(item);
});
test("three other assemblies, and a GLB supplied for a part, pass the same writer and checks", async () => {
	const core: Part = { id: "core", of: "stage", height: 6, diameter: 1 };
	const tank: Part = { id: "tank", of: "external-tank" };
	const small: Part = {
		id: "plane",
		of: "winged-orbiter",
		height: 21,
		diameter: 3.1,
	};
	const cases = [
		custom(
			{ id: "experiment", of: "experimental" },
			{
				id: "cover",
				of: "fairing",
				at: ["experiment", "top"],
				diameter: 0.3,
				height: 0.54,
			},
		),
		custom(
			core,
			{ ...core, id: "port", at: ["core", "left"] },
			{ ...core, id: "starboard", at: ["core", "right"] },
			{ ...core, id: "upper", height: 2, at: ["core", "top"] },
		),
		custom({ ...small, at: ["tank", "front"] }, tank),
	];
	const supplied = await read(custom(small));
	const body = rocketPart(supplied.getObjectByName("plane")!);
	cases.push(
		rocket({
			preset: "custom",
			parts: [
				tank,
				{ ...small, at: ["tank", "front"], of: "asset", source: "orbiter" },
			],
			assets: { orbiter: body },
		}),
	);
	expect(cases[3]!.bounds).toEqual(cases[2]!.bounds);
	for (const r of cases) {
		expect(await issues(r, await glb(r))).toEqual([]);
		const scene = drawRocket(r);
		expect(new Box3().setFromObject(scene, true).max.y).toBeCloseTo(
			r.bounds.max[1],
			5,
		);
		disposeRocket(scene);
	}
	disposeRocket(supplied);
}, 15000);
test("reject malformed dimensions, missing parents, clashes and a payload outside the shell", () => {
	const core: Part = { id: "core", of: "stage", height: 5, diameter: 2 };
	const side: Part = { id: "side", of: "side-booster", at: ["core", "left"] };
	const head: Part = { id: "hood", of: "fairing", at: ["core", "top"] };
	const sat: Part = { id: "probe", of: "probe", at: ["core", "top"] };
	for (const [diameter, height] of [
		[0.01, 0.03],
		[24, 150],
	] as const)
		expect(custom({ ...core, diameter, height }).bounds.max[1]).toBeCloseTo(
			height,
			5,
		);
	const bad: Part[][] = [
		[core, core],
		[side],
		[{ ...core, at: ["core", "top"] }],
		[{ ...core, parent: "core" }],
		[{ ...core, diameter: -1 }],
		[{ ...core, height: NaN }],
		[{ ...core, shift: [0, Infinity, 0] }],
		[
			{
				...core,
				profile: [
					[1, 0],
					[1, 4],
					[1, 3],
					[1, 5],
				],
			},
		],
		[{ ...core, engines: 3.5 }],
		[{ ...core, gap: 2 }],
		[core, { ...side, gap: -1 }],
		[core, { ...side, shift: [1, 0, 0] }],
		[
			{ ...side, at: undefined },
			{ ...side, id: "twin", at: undefined },
		],
		[core, { ...side, at: ["core", "port"] }],
		[core, side, { ...side, id: "other" }],
		[core, head, { ...sat, diameter: 3 }],
		[core, head, { ...sat, shift: [0, 3, 0] }],
		[{ ...core, of: "asset", source: "gone" }],
	];
	for (const parts of bad) expect(() => custom(...parts)).toThrow(RangeError);
	expect(
		unit(custom(core, { ...side, gap: 0.4 }), "side").point[0],
	).toBeCloseTo(-3.255);
	const changed = partsOf("h3-22s");
	changed[0]!.height = 0;
	expect(partsOf("h3-22s")[0]!.height).toBeGreaterThan(0);
});

test("scaled tank sockets, supports and booster skirts follow the dimensions", () => {
	const build = (f: number) =>
		custom(
			{ id: "tank", of: "external-tank", height: 46.9 * f, diameter: 8.4 * f },
			{
				id: "side",
				of: "side-booster",
				height: 43.5 * f,
				diameter: 3.71 * f,
				at: ["tank", "right"],
			},
			{
				id: "plane",
				of: "winged-orbiter",
				height: 37.2 * f,
				diameter: 4.9 * f,
				at: ["tank", "front"],
			},
		);
	const original = build(1);
	for (const f of [0.1, 0.5, 1.5]) {
		const r = build(f);
		for (const id of ["plane", "side"]) {
			expect(unit(r, id + "-supports")?.surfaces.length).toBeGreaterThan(0);
			const offset = (model: Rocket) =>
				unit(model, id).point[1] - unit(model, "tank").point[1];
			expect(offset(r)).toBeCloseTo(offset(original) * f, 6);
		}
		expect(r.bounds.max[1]).toBeCloseTo(original.bounds.max[1] * f, 5);
	}
});

test("each fairing checks the payload on its own branch, independently of animation parents", () => {
	const core: Part = { id: "main", of: "stage", height: 8, diameter: 2 };
	const branch: Part = { ...core, id: "second", at: ["main", "right"], gap: 1 };
	const hood: Part = {
		id: "hood",
		of: "fairing",
		diameter: 2,
		height: 4,
		at: ["main", "top"],
	};
	const hoodB: Part = { ...hood, id: "hood-b", at: ["second", "top"] };
	const probe: Part = {
		id: "probe",
		of: "probe",
		diameter: 0.9,
		height: 1,
		at: ["second", "top"],
		parent: null,
	};
	expect(custom(hoodB, probe, core, hood, branch).bounds.max[1]).toBeCloseTo(
		12,
	);
	expect(() =>
		custom(hoodB, { ...probe, diameter: 3 }, core, hood, branch),
	).toThrow(/probe protrudes through hood-b/);
	expect(() => custom(core, hood, { ...hoodB, at: ["main", "top"] })).toThrow(
		/overlaps/,
	);
});

test("separate, touching and intersecting cylindrical stacks, including tapered transitions", () => {
	const a: Part = { id: "first", of: "stage", height: 4, diameter: 2 };
	const b: Part = { ...a, id: "other" };
	expect(() => custom(a, b)).toThrow(/overlaps/);
	expect(() => custom(a, { ...b, shift: [1.99, 3.95, 0] })).toThrow(/overlaps/);
	expect(custom(a, { ...b, shift: [2, 0, 0] }).units).toHaveLength(2);
	expect(custom(a, { ...b, shift: [0, 4, 0] }).units).toHaveLength(2);
	const taper: Part = {
		...a,
		profile: [
			[1, 0],
			[0.3, 4],
		],
	};
	expect(custom(taper, { ...b, shift: [1.6, 3, 0] }).units).toHaveLength(2);
	expect(() => custom(taper, { ...b, shift: [1.6, 1, 0] })).toThrow(/overlaps/);
});

test("resizing the recipe preserves relative mounts and the travel of detachable parts", () => {
	for (const name of [
		"shuttle",
		"saturn-v",
		"mv-5",
		"h3-24l",
		"starship-stack",
		"voyager",
		"curiosity",
		"hubble",
		"jwst",
		"iss",
		"starlink",
	] as const) {
		const full = rocket({ preset: name });
		const small = custom(...partsOf(name, 0.1));
		for (const end of ["min", "max"] as const)
			for (let j = 0; j < 3; j++)
				expect(small.bounds[end][j]).toBeCloseTo(full.bounds[end][j]! * 0.1, 5);
		for (const a of full.units) {
			const b = unit(small, a.name);
			expect(b.parent).toEqual(a.parent);
			for (let j = 0; j < 3; j++) {
				expect(b.point[j]).toBeCloseTo(a.point[j]! * 0.1, 6);
				if (a.motion?.slide)
					expect(b.motion!.slide![j]).toBeCloseTo(a.motion.slide[j]! * 0.1, 6);
			}
		}
	}
	expect(() => partsOf("shuttle", 0)).toThrow(RangeError);
}, 20000);
test("cargo and folded arm clear the closed bay doors, radiators and pipes", () => {
	const r = 2.45;
	for (const detail of [0, 1, 2] as const) {
		const k = new Kit(detail);
		cargo(k, r, 0, 0.497 * 37.2, 0);
		const inner = (detail ? 0.931 : 0.95) * Math.cos(Math.PI / k.sides);
		const clearance = detail
			? Math.min(inner, 0.938 - (0.038 * 1.37) / 2)
			: inner;
		const surfaces = k.surfaces();
		expect(surfaces.length).toBeGreaterThan(0);
		const origin = new Map<string, Vector3>();
		for (const u of k.children) {
			const p = new Vector3(...u.point);
			if (u.parent) p.add(origin.get(u.parent)!);
			origin.set(u.name, p);
			for (const {
				shape: { position },
			} of u.surfaces)
				for (let i = 0; i < position.length; i += 3)
					expect(
						Math.hypot(position[i]! + p.x, position[i + 2]! + p.z),
					).toBeLessThan(r * clearance);
		}
		expect(origin.has("wrist")).toBe(true);
		for (const {
			shape: { position },
		} of surfaces) {
			let radius = 0;
			for (let i = 0; i < position.length; i += 3)
				radius = Math.max(radius, Math.hypot(position[i]!, position[i + 2]!));
			expect(radius).toBeLessThan(r * clearance);
		}
	}
});

test("the standalone close-ups carry the same meshes and working hinges as their stacks", async () => {
	for (const name of closeNames) {
		const { unit: id, stack } = closeups[name];
		const near = closeModel(name);
		const full = rocket({ preset: stack, detail: 2 });
		const normal = rocket({ preset: stack });
		const triangles = (u: Unit) =>
			u.surfaces.reduce((count, s) => count + s.shape.index.length / 3, 0);
		expect(triangles(unit(near, id))).toBeGreaterThan(
			triangles(unit(normal, id)),
		);
		for (const u of near.units)
			expect(signature(u), u.name).toEqual(signature(unit(full, u.name)));
		const scene = await read(near),
			rig = controlRocket(scene);
		expect(rig.names).toEqual(near.units.map((u) => u.name));
		const before = picture(scene, rig.names);
		rig.pose(Object.fromEntries(rig.joints.map((j) => [j, 1])));
		expect(picture(scene, rig.names)).not.toEqual(before);
		rig.pose();
		expect(picture(scene, rig.names)).toEqual(before);
		disposeRocket(scene);
	}
}, 30000);

test("starting a booster release under a moving parent remains continuous and seekable", async () => {
	for (const [preset, id] of [
		["h3-22s", "booster-1"],
		["falcon-heavy", "booster-left"],
	] as const) {
		const model = rocket({ preset });
		for (const root of [drawRocket(model), await read(model)]) {
			const rig = controlRocket(root);
			const pose = (t: number, move = true) => {
				rig.pose({
					[id]: t,
					"stage-1": move
						? { open: 0.5, rotation: [0, 0, Math.sin(0.2), Math.cos(0.2)] }
						: 0,
				});
				return root.getObjectByName(id)!.matrixWorld.clone();
			};
			const start = pose(0),
				end = pose(1);
			const free = pose(1, false);
			for (const [i, v] of end.elements.entries())
				expect(v).toBeCloseTo(free.elements[i]!, 8);
			const delta = (t: number) =>
				Math.max(
					...pose(t).elements.map((v, i) => Math.abs(v - start.elements[i]!)),
				);
			expect(delta(1e-6), preset).toBeLessThan(0.0001);
			const middle = pose(0.5);
			pose(0.8);
			expect(pose(0.5).elements).toEqual(middle.elements);
			disposeRocket(root);
		}
	}
}, 20000);
test("two payloads cannot occupy the same space, even if both fit the shell", () => {
	for (const preset of ["mv-5", "h3-22s"] as const) {
		const parts = partsOf(preset);
		if (preset === "h3-22s")
			parts.push({ id: "primary", of: "probe", at: ["stage-2", "top"] });
		const a = parts.find((p) => p.of === "probe")!;
		expect(() => custom(...parts, { ...a, id: "other", parent: null })).toThrow(
			/overlaps/,
		);
		expect(() =>
			custom(...parts, { ...a, id: "other", shift: [0.01, 0.02, 0.01] }),
		).toThrow(/overlaps/);
	}
	const deck: Part = { id: "deck", of: "stage", height: 4, diameter: 5 };
	const cargo: Part = {
		id: "first",
		of: "probe",
		diameter: 1,
		height: 1,
		at: ["deck", "top"],
	};
	expect(() =>
		custom(deck, cargo, { ...cargo, id: "next", shift: [1.3, 0, 0] }),
	).not.toThrow();
	expect(() =>
		custom(deck, cargo, { ...cargo, id: "next", shift: [0, 1, 0] }),
	).not.toThrow();
});

const spans = (root: Object3D, name: string) =>
	new Box3().setFromObject(root.getObjectByName(name)!, true);
const steps = [0, 0.25, 0.5, 0.75, 1];
test("spacecraft preserve their identifying dimensions and independent assemblies", () => {
	for (const [preset, part, axis, size] of [
		["voyager", "voyager-dish", "x", 3.7],
		["curiosity", "curiosity", "x", 2.7],
		["hubble", "hubble-tube", "x", 3.25],
		["jwst", "jwst-shield-1", "z", 21.197],
		["iss", "iss-truss", "x", 94],
		["starlink", "starlink", "x", 30],
	] as const) {
		const craft = rocket({ preset });
		const root = drawRocket(craft);
		const span = spans(root, part).getSize(new Vector3());
		expect(Math.abs(span[axis] - size), preset).toBeLessThan(0.2);
		const pieces = (prefix: string) =>
			craft.units.filter((u) => u.name.startsWith(preset + "-" + prefix));
		switch (preset) {
			case "curiosity": {
				const wheels = pieces("wheel-");
				expect(wheels).toHaveLength(6);
				for (const wheel of wheels) {
					expect(wheel.surfaces).toBe(wheels[0]!.surfaces);
					expect(spans(root, wheel.name).min.y).toBeCloseTo(0, 5);
				}
				const tool = world(root, "curiosity-turret");
				controlRocket(root).pose({ "curiosity-shoulder": 1 });
				expect(world(root, "curiosity-turret").z).toBeGreaterThan(tool.z + 1);
				break;
			}
			case "jwst":
				expect(pieces("shield-")).toHaveLength(5);
				expect(pieces("segment-")).toHaveLength(18);
				for (const side of ["left", "right"])
					expect(
						pieces("segment-").filter((u) => u.parent === "jwst-wing-" + side),
					).toHaveLength(3);
				break;
			case "iss":
				expect([...pieces("port-"), ...pieces("starboard-")]).toHaveLength(8);
				expect(spans(root, "iss-kibo").getSize(new Vector3()).x).toBeCloseTo(
					11.2,
					1,
				);
				break;
			case "starlink":
				expect(pieces("laser-")).toHaveLength(3);
				expect(pieces("solar-")).toHaveLength(2);
				break;
			case "hubble":
				controlRocket(root).pose({ "hubble-door": 1 });
				expect(spans(root, "hubble").max.y).toBeCloseTo(13.3, 1);
				break;
			case "voyager":
				expect(pieces("record")).toHaveLength(1);
				expect(unit(craft, "voyager-scan").parent).toBe("voyager-science-boom");
				break;
		}
		disposeRocket(root);
	}
});
test("moving instruments, reflectors and solar arrays clear adjacent equipment", () => {
	for (const [preset, pairs] of [
		["voyager", [["dish", "science-boom"]]],
		[
			"curiosity",
			[
				["shoulder", "wheel-left-front"],
				["shoulder", "wheel-right-front"],
			],
		],
		[
			"hubble",
			[
				["door", "tube"],
				["solar-left", "antenna-front"],
			],
		],
		[
			"jwst",
			[
				["wing-left", "secondary"],
				["wing-right", "secondary"],
				["wing-left", "backplane"],
				["wing-right", "backplane"],
			],
		],
		[
			"iss",
			[
				["arm", "columbus"],
				["arm", "radiator-left"],
				["port-inner-front", "port-outer-front"],
			],
		],
		[
			"starlink",
			[
				["solar-left", "laser-2"],
				["solar-right", "laser-3"],
			],
		],
	] as const) {
		const root = drawRocket(rocket({ preset })),
			rig = controlRocket(root);
		const check = pairs.map(
			([a, b]) => [preset + "-" + a, preset + "-" + b] as const,
		);
		for (const t of steps) {
			rig.pose(Object.fromEntries(rig.joints.map((id) => [id, t])));
			expect(rocketContacts(root, check), preset + " at " + t).toEqual([]);
		}
		disposeRocket(root);
	}
});
test("probe wings unfold in two leaves and the horn and capsule travel independently", async () => {
	const root = await read(closeModel("hayabusa-close")),
		rig = controlRocket(root);
	const initial = world(root, "hayabusa-capsule"),
		tip = world(root, "hayabusa-horn-tip");
	let last = 0;
	for (const t of steps) {
		rig.pose({
			"hayabusa-solar-left": t,
			"hayabusa-solar-right": t,
			"hayabusa-horn": t,
		});
		const size = spans(root, "hayabusa").getSize(new Vector3());
		expect(size.x).toBeGreaterThan(last);
		last = size.x;
		expect(world(root, "hayabusa-horn-tip").y - tip.y).toBeCloseTo(
			-0.6031 * t,
			5,
		);
		expect(world(root, "hayabusa-capsule")).toEqual(initial);
		expect(
			rocketContacts(root, [["hayabusa-solar-left", "hayabusa-solar-right"]]),
		).toEqual([]);
	}
	expect(last).toBeGreaterThan(5.9);
	expect(last).toBeLessThan(6.1);
	rig.pose({ "hayabusa-capsule": 1 });
	expect(world(root, "hayabusa-capsule").z).toBeLessThan(initial.z - 1.4);
	expect(world(root, "hayabusa-horn-tip")).toEqual(tip);
	disposeRocket(root);
}, 15000);
test("sleeves stay connected at both pins throughout Falcon deployment", async () => {
	const root = await read(rocket({ preset: "falcon-9" })),
		rig = controlRocket(root);
	const anchor = world(root, "stage-1-leg-1-strut-1");
	const tip = new Vector3(0, 5.35 * 1.83, 0.21 * 1.83);
	const length = (5.35 - 2.72) * 1.83;
	for (const t of steps) {
		rig.pose(
			Object.fromEntries([1, 2, 3, 4].map((n) => ["stage-1-leg-" + n, t])),
		);
		expect(
			anchor.distanceTo(world(root, "stage-1-leg-1-strut-1")),
		).toBeLessThan(1e-6);
		const node = (id: string) => root.getObjectByName("stage-1-leg-1" + id)!;
		const end = node("-strut-3").localToWorld(new Vector3(0, length, 0));
		expect(end.distanceTo(node("").localToWorld(tip.clone()))).toBeLessThan(
			1e-6,
		);
		for (const j of [1, 2])
			expect(
				world(root, "stage-1-leg-1-strut-" + j).distanceTo(
					world(root, "stage-1-leg-1-strut-" + (j + 1)),
				),
			).toBeLessThan(length);
		expect(rocketContacts(root, [["stage-1-leg-1", "stage-1-leg-2"]])).toEqual(
			[],
		);
	}
	const foot = spans(root, "stage-1-leg-1").min.y;
	expect(foot).toBeLessThan(spans(root, "stage-1-engine-1").min.y - 1);
	for (const n of [2, 3, 4])
		expect(spans(root, "stage-1-leg-" + n).min.y).toBeCloseTo(foot, 6);
	disposeRocket(root);
}, 15000);
test("shuttle trucks meet the runway together, and the arm clears the opened doors", async () => {
	const root = await read(closeModel("orbiter-close")),
		rig = controlRocket(root);
	const check = [
		["orbiter-door-left", "orbiter-arm"],
		["orbiter-door-right", "orbiter-arm"],
	] as const;
	expect(rocketContacts(root, check)).toEqual([]);
	rig.pose({ "orbiter-arm": 0.5 });
	expect(rocketContacts(root, check)).toContainEqual(check[0]);
	let last = Infinity;
	for (const t of steps) {
		rig.pose({
			"orbiter-door-left": 1,
			"orbiter-door-right": 1,
			"orbiter-arm": t,
			"orbiter-gear-left": t,
			"orbiter-gear-right": t,
			"orbiter-gear-nose": t,
		});
		expect(rocketContacts(root, check)).toEqual([]);
		const height = spans(root, "orbiter-gear-left").min.z;
		expect(height).toBeLessThan(last);
		last = height;
		expect(spans(root, "orbiter-gear-right").min.z).toBeCloseTo(height, 6);
		expect(
			root.getObjectByName("orbiter-gear-left-wheels")!.matrixWorld.elements[0],
		).toBeCloseTo(1, 6);
	}
	expect(spans(root, "orbiter-gear-nose").min.z).toBeCloseTo(last, 5);
	expect(world(root, "orbiter-wrist").z).toBeGreaterThan(4);
	disposeRocket(root);
}, 15000);
test("the closed M-V shell blocks deployment, the open halves clear the probe", () => {
	const root = drawRocket(rocket({ preset: "mv-5" })),
		rig = controlRocket(root),
		pair = [["hayabusa", "fairing"]] as const;
	expect(rocketContacts(root, pair)).toEqual([]);
	rig.pose({ "hayabusa-solar-left": 0.5 });
	expect(rocketContacts(root, pair)).toEqual([...pair]);
	for (const t of steps) {
		rig.pose({
			"fairing-right": 1,
			"fairing-left": 1,
			hayabusa: 1,
			"hayabusa-solar-left": t,
			"hayabusa-solar-right": t,
			"hayabusa-horn": t,
		});
		expect(rocketContacts(root, pair)).toEqual([]);
	}
	disposeRocket(root);
});
test("weathering, identifiers and surface normals reproduce from values and seed", () => {
	const p: Part = {
		id: "shell",
		of: "stage",
		diameter: 3,
		height: 21,
		wear: 0.72,
		mark: "AB-7",
	};
	const sample = (q: Part, seed = 0) =>
		unit(rocket({ preset: "custom", parts: [q], detail: 2 }, seed), "shell");
	const a = sample(p);
	expect(signature(a)).toEqual(signature(sample(p)));
	expect(signature(a)).not.toEqual(signature(sample(p, 9)));
	expect(a.surfaces.map((s) => s.paint)).toContain("soot");
	expect(a.surfaces.map((s) => s.paint)).toContain("blue");
	expect(sample({ ...p, wear: 0 }).surfaces.map((s) => s.paint)).not.toContain(
		"soot",
	);
	for (const bad of [
		{ wear: -0.1 },
		{ wear: 1.1 },
		{ mark: "abc" },
		{ mark: "AB 4" },
	])
		expect(() => sample({ ...p, ...bad })).toThrow(RangeError);
});

test("both faces of a solar panel have one continuous skin without backing under cells", () => {
	const grid = {
		columns: [6, 0.02, 0.003],
		rows: [9, 0.01, 0.004],
		cell: () => "cell" as const,
	} as const;
	for (const axis of [0, 1, 2] as const) {
		const k = new Kit(1);
		solarPanel(k, "satin", [1, 0, 0], [0, 1, 1], axis, grid, grid);
		const areas = [0, 0];
		let cells = 0;
		for (const { shape, paint } of k.surfaces()) {
			const vertex = (i: number) =>
				new Vector3().fromArray(shape.position, shape.index[i]! * 3);
			for (let i = 0; i < shape.index.length; i += 3) {
				const a = vertex(i),
					b = vertex(i + 1),
					c = vertex(i + 2);
				const signed = b.sub(a).cross(c.sub(a)).getComponent(axis) / 2;
				if (!signed) continue;
				const side = signed > 0 ? 1 : 0;
				expect(a.getComponent(axis)).toBe(side);
				areas[side] = areas[side]! + Math.abs(signed);
				if (paint === "cell") cells += Math.abs(signed);
			}
		}
		for (const area of areas) expect(area).toBeCloseTo(1, 6);
		expect(cells).toBeGreaterThan(1.7);
	}
});
