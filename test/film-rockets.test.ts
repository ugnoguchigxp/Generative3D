import { expect, test } from "bun:test";
import {
	Box3,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	Quaternion,
	ShaderMaterial,
	Vector3,
	type Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { rocket } from "../src/algorithms/rocket";
import {
	curiosityDuration,
	curiosityPose,
	observation,
} from "../film/rockets/curiosity";
import { hubbleDuration, hubblePose } from "../film/rockets/hubble";
import { webbDuration, webbPose } from "../film/rockets/webb";
import {
	controlRocket,
	rocketContacts,
	drawRocket,
	disposeRocket,
} from "../src/parts/rockets/three";
import { flight, engines } from "../film/rockets/flight";
import { maneuver } from "../film/rockets/motion";
import { reentry, orbitLight } from "../film/rockets/orbit";
import { readPart } from "../scripts/film/json/source";
import type { Film } from "../film/types";

type Main = { default: Film; takes: { off: Film } };

const { default: sample, takes } = await readPart<Main>(
	"works/rocket-animation-2026-12-29/main.json",
);

const z = new Vector3(0, 0, 1);
const rot = (a: number) => new Quaternion().setFromAxisAngle(z, a);
const find = (m: Object3D, name: string) => m.getObjectByName(name)!;
const at = (m: Object3D, name: string) =>
	find(m, name).getWorldPosition(new Vector3());
function particles(m: Object3D, name: string) {
	const mesh = find(m, name) as InstancedMesh;
	return Array.from({ length: mesh.count }, (_, i) => {
		const mat = new Matrix4();
		mesh.getMatrixAt(i, mat);
		return new Vector3().setFromMatrixPosition(mat);
	});
}
function signature(m: Object3D) {
	m.updateMatrixWorld(true);
	const values: number[] = [];
	m.traverse((o) => {
		if (o instanceof InstancedMesh)
			values.push(o.count, ...o.instanceMatrix.array.slice(0, o.count * 16));
		else if (o.name) values.push(+o.visible, ...o.matrixWorld.elements);
	});
	return values.map((v) => Math.round(v * 1e6));
}
test("paired pulses, coasting and braking support either direction and a smaller trim", () => {
	for (const amount of [-7, 0.037, 3]) {
		const { at, jet } = maneuver(1, 0.25, 3, amount);
		expect(at(1)).toBe(0);
		expect(jet(1.125)).toBe(Math.sign(amount));
		expect(jet(2)).toBe(0);
		expect(at(2.5) - at(2)).toBeCloseTo(amount / 4, 9);
		expect(jet(3.125)).toBe(-Math.sign(amount));
		expect(at(4)).toBe(amount);
		expect(jet(4)).toBe(0);
	}
	expect(maneuver(0, 0.5, 0.5, 1).at(0.5)).toBeCloseTo(0.5, 10);
	expect(() => maneuver(1, 1, 1.4, 2)).toThrow();
});
test("a moving and rotating parent imparts the velocity at release, not its later acceleration", () => {
	const model = drawRocket(rocket({ preset: "falcon-9" }));
	const f = flight(model, {
		course: (t) => ({ position: [3 * t, t * t, 0], rotation: rot(0.2 * t) }),
		releases: [
			{ time: 1, part: "stage-1", push: [0, -2, 0] },
			{ time: 1.6, part: "fairing-left", push: [-4, 0, 0], spin: [0, 0, 0.1] },
		],
	});
	const points = (t: number) => {
		f.draw(t);
		return at(f.root, "stage-1");
	};
	const p = points(1),
		instant = p.clone().sub(points(0.9999)).multiplyScalar(10000);
	const expected = p
		.clone()
		.add(instant)
		.add(new Vector3(0, -2, 0));
	expect(points(2).distanceTo(expected)).toBeLessThan(1e-6);
	expect(
		find(f.root, "stage-1")
			.getWorldQuaternion(new Quaternion())
			.angleTo(rot(0.4)),
	).toBeLessThan(0.00001);
	const state = signature(f.root);
	f.draw(4);
	f.draw(0.5);
	f.draw(2);
	expect(signature(f.root)).toEqual(state);
	f.draw(1.6);
	const a = at(f.root, "fairing-left");
	f.draw(1.59999);
	expect(a.distanceTo(at(f.root, "fairing-left"))).toBeLessThan(0.0003);
	f.dispose();
	expect(model.parent).toBeNull();
	disposeRocket(model);
});
test("GLB and generated Saturn V agree after rotation, scale, ice release and ignition", async () => {
	const glb = (
		await new GLTFLoader().parseAsync(
			await Bun.file("models/rockets/saturn-v.glb").arrayBuffer(),
			"",
		)
	).scene;
	const snapshots = [];
	for (const model of [glb, drawRocket(rocket({ preset: "saturn-v" }))]) {
		const outside = new Group();
		outside.position.set(8, 7, 6);
		outside.rotation.x = 0.55;
		outside.scale.setScalar(0.45);
		const f = flight(model, {
			course: (t) => ({ position: [0, 3 * t * t, 0], rotation: rot(0.12) }),
			jets: engines(model, "stage-1", {
				radius: 1.4,
				length: 35,
				power: (t) => +(t < 1 || t >= 2),
			}),
			altitude: (t) => 50000 * t,
			frost: [
				{
					part: "stage-1",
					radius: 5.05,
					band: [26, 32],
					arc: [-0.2, 0.3],
					start: 1,
					end: 1.1,
					patches: 6,
				},
			],
			smoke: [{ start: 0, end: 0.5, radius: 2, point: [0, 0, 0] }],
		});
		outside.add(f.root);
		const flame = find(f.root, "plume-stage-1-engine-2") as Mesh<
			never,
			ShaderMaterial
		>;
		const width = () => flame.material.uniforms.spread!.value as number;
		const zero = width();
		expect(
			f.root.children.filter((n) => n.name.startsWith("plume-")),
		).toHaveLength(5);
		const ice = particles(f.root, "ice");
		expect(ice).toHaveLength(96);
		f.draw(0.5);
		expect(particles(f.root, "ice")[0]!.y - ice[0]!.y).toBeCloseTo(0.75, 4);
		f.draw(1.6);
		expect(flame.visible).toBe(false);
		f.draw(2.5);
		expect(flame.visible).toBe(true);
		expect(width()).toBeGreaterThan(zero);
		expect(
			at(f.root, flame.name).distanceTo(at(f.root, "stage-1-engine-2")),
		).toBeLessThan(1e-6);
		const axis = new Vector3(0, 1, 0).applyQuaternion(
			flame.getWorldQuaternion(new Quaternion()),
		);
		const expectedDirection = new Vector3(0, -1, 0)
			.applyQuaternion(rot(0.12))
			.applyQuaternion(outside.quaternion);
		expect(axis.distanceTo(expectedDirection)).toBeLessThan(1e-6);
		const before = particles(f.root, "ice")[0]!,
			after = ice[0]!;
		expect(before.y - after.y).toBeLessThan(10);
		const s = signature(f.root);
		f.draw(5);
		expect(particles(f.root, "ice")).toHaveLength(0);
		f.draw(2.5);
		expect(signature(f.root)).toEqual(s);
		snapshots.push([...at(f.root, flame.name).toArray(), ...before.toArray()]);
		f.dispose();
		expect(outside.children).toHaveLength(0);
		disposeRocket(model);
	}
	for (let k = 0; k < 6; k++)
		expect(snapshots[0]![k]).toBeCloseTo(snapshots[1]![k]!, 5);
});
test("condensation is brief and smoke remains at the pad without automatically adding ice", () => {
	const model = drawRocket(rocket({ preset: "mv-5" }));
	const f = flight(model, {
		course: (t) => ({ position: [0, 100 * t, 0] }),
		smoke: [{ start: 0, end: 0.5, point: [0, 0, 0], radius: 1, life: 2 }],
		condensation: {
			part: "stage-1",
			point: [0, 2, 0],
			radius: 1.4,
			start: 1,
			end: 2,
		},
	});
	expect(f.root.getObjectByName("ice")).toBeUndefined();
	f.draw(1.5);
	const points = particles(f.root, "vapour");
	expect(points.filter((p) => p.y < 6)).toHaveLength(96);
	expect(points.filter((p) => p.y > 140)).toHaveLength(64);
	f.draw(2.9);
	expect(particles(f.root, "vapour")).toHaveLength(0);
	f.dispose();
	disposeRocket(model);
});
test("RCS is aligned with the local port and switches independently of the main engines", () => {
	const model = drawRocket(rocket({ preset: "shuttle" }));
	const f = flight(model, {
		course: (t) => ({ rotation: rot(t) }),
		jets: [
			{
				part: "orbiter",
				port: [1, 34, 0],
				direction: [1, 0, 0],
				cold: true,
				radius: 0.1,
				length: 4,
				power: (t) => +(t < 2),
			},
		],
	});
	f.draw(1);
	const jet = find(f.root, "plume-orbiter");
	expect(
		at(f.root, jet.name).distanceTo(
			find(model, "orbiter").localToWorld(new Vector3(1, 34, 0)),
		),
	).toBeLessThan(1e-6);
	const actual = new Vector3(0, 1, 0).applyQuaternion(jet.quaternion);
	expect(
		actual.distanceTo(new Vector3(1, 0, 0).applyQuaternion(rot(1))),
	).toBeLessThan(1e-6);
	f.draw(2);
	expect(jet.visible).toBe(false);
	expect(f.root.getObjectByName("plume-orbiter-engine-1")).toBeUndefined();
	f.dispose();
	disposeRocket(model);
});
test("the capsule keeps its wake after breakup and light levels can be sought independently", () => {
	const options = {
		position: (t: number) => [10 * t, 0, 0] as const,
		radius: 0.6,
		trail: 2,
		strength: () => 1,
	};
	const body = reentry({ ...options, breakup: 1 }),
		capsule = reentry(options);
	body.draw(2);
	const before = signature(body.root);
	body.draw(6);
	capsule.draw(6);
	expect(particles(body.root, "radiance")).toHaveLength(0);
	const trail = particles(capsule.root, "radiance");
	expect(Math.max(...trail.map((p) => p.x))).toBeCloseTo(60);
	expect(Math.min(...trail.map((p) => p.x))).toBeLessThan(41);
	body.draw(2);
	expect(signature(body.root)).toEqual(before);
	const light = orbitLight(
		[1, 2, 3],
		(t) => 1 - t,
		(t) => t,
	);
	const [sun, earth] = light.root.children as (Object3D & {
		intensity: number;
	})[];
	expect(sun!.intensity).toBeGreaterThan(2);
	expect(earth!.intensity).toBe(0);
	light.draw(1);
	expect(sun!.intensity).toBe(0);
	expect(earth!.intensity).toBeGreaterThan(1);
	body.dispose();
	capsule.dispose();
	light.dispose();
});
test("the silent film sample covers the complete flight sequence", () => {
	expect(sample.fps).toBe(24);
	expect(takes.off.duration).toBe(sample.duration);
	for (const [time, word] of [
		[0, "剥離"],
		[9, "M-V"],
		[14, "分離"],
		[20, "再点火"],
		[22, "姿勢制御"],
		[27.5, "接近"],
		[31, "太陽電池"],
		[38, "Starship"],
		[45, "着陸脚"],
		[51, "再突入"],
	] as const) {
		expect(sample.subtitle!({ time, frame: time * 24 })).toContain(word);
	}
});

test("after a fairing separates a later release of its parent cannot move it again", () => {
	const model = drawRocket(rocket({ preset: "falcon-9" }));
	const f = flight(model, {
		course: (t) => ({ position: [0, 4 * t, 0] }),
		releases: [
			{ part: "stage-2", time: 2, push: [0, 10, 0], spin: [0, 0, -0.4] },
			{ part: "fairing-left", time: 1, push: [-3, 0, 0] },
		],
	});
	f.draw(1);
	const a = at(f.root, "fairing-left");
	f.draw(4);
	expect(
		at(f.root, "fairing-left").distanceTo(a.add(new Vector3(-9, 12, 0))),
	).toBeLessThan(1e-6);
	f.dispose();
	expect(() =>
		flight(model, {
			course: () => ({}),
			jets: [{ part: "stage-1", power: () => 1, radius: 1, length: 4 }],
		}),
	).toThrow("invalid jet");
	expect(model.parent).toBeNull();
	disposeRocket(model);
});

async function animatedModel(
	preset: "hubble" | "jwst" | "curiosity",
	pose: (
		t: number,
	) => NonNullable<Parameters<ReturnType<typeof controlRocket>["pose"]>[0]>,
) {
	const glb = (
		await new GLTFLoader().parseAsync(
			await Bun.file("models/rockets/" + preset + ".glb").arrayBuffer(),
			"",
		)
	).scene;
	const models = [glb, drawRocket(rocket({ preset }))];
	const rigs = models.map(controlRocket);
	const home = models.map(signature);
	// The GLB writer rounds the 1.09 µm ground correction for the rover to zero.
	const tolerance = preset === "curiosity" ? 2e-6 : 1e-6;
	const root = models[0]!;
	const part = (name: string) => find(root, preset + "-" + name);
	const size = (name: string) =>
		new Box3().setFromObject(part(name), true).getSize(new Vector3());
	const seek = (t: number) => {
		for (const rig of rigs) rig.pose(pose(t));
		for (const id of rigs[0]!.names) {
			const transform = (m: Object3D) => find(m, id).matrixWorld.elements;
			const a = transform(glb),
				b = transform(models[1]!);
			expect(
				Math.max(...a.map((v, i) => Math.abs(v - b[i]!))),
				id,
			).toBeLessThan(tolerance);
		}
	};
	const dispose = () => {
		for (const rig of rigs) rig.pose();
		expect(models.map(signature)).toEqual(home);
		for (const model of models) disposeRocket(model);
	};
	const checkHome = () => expect(models.map(signature)).toEqual(home);
	return { root, seek, size, part, dispose, checkHome };
}

test("Curiosity rolls without sliding, looks down, observes the ground and retracts its arm", async () => {
	const { root, seek, part, dispose, checkHome } = await animatedModel(
		"curiosity",
		curiosityPose,
	);
	const wrist = () => at(root, "curiosity-turret");
	const forward = (name: string) =>
		new Vector3(0, 0, 1).transformDirection(part(name).matrixWorld);
	seek(0);
	checkHome();
	const start = wrist();
	seek(1.9);
	const distance = at(root, "curiosity").z;
	expect(distance).toBeGreaterThan(0);
	expect(distance).toBeLessThan(1.2);
	for (const side of ["left", "right"]) {
		for (const wheel of ["front", "middle", "rear"]) {
			const node = part("wheel-" + side + "-" + wheel);
			const ground = new Vector3(0, -1, 0).transformDirection(node.matrixWorld);
			expect(ground.z).toBeCloseTo(-Math.sin(distance / 0.25), 5);
		}
	}
	seek(4.2);
	expect(forward("camera").x).toBeLessThan(-0.4);
	seek(5.5);
	expect(forward("camera").x).toBeGreaterThan(0.4);
	seek(6.3);
	const rest = wrist();
	expect(rest.z - start.z).toBeCloseTo(1.2);
	expect(forward("camera").y).toBeLessThan(-0.5);
	seek(9.5);
	expect(wrist().z - rest.z).toBeGreaterThan(1.6);
	expect(wrist().y).toBeCloseTo(rest.y);
	seek(observation);
	const low = signature(root);
	expect(forward("turret").y).toBeLessThan(-0.98);
	expect(new Box3().setFromObject(part("turret"), true).min.y).toBeCloseTo(
		0.06,
		2,
	);
	for (const t of [
		6.3, 7.1, 8, 8.5, 9.5, 10.5, 11.7, 12.4, 14.4, 15.5, 16.8, 17.8,
	]) {
		seek(t);
		expect(
			new Box3().setFromObject(part("turret"), true).min.y,
		).toBeGreaterThan(0.05);
		expect(
			rocketContacts(root, [
				["curiosity-shoulder", "curiosity-wheel-left-front"],
				["curiosity-shoulder", "curiosity-wheel-right-front"],
			]),
			"arm at " + t,
		).toEqual([]);
	}
	seek(curiosityDuration);
	expect(wrist().distanceTo(rest)).toBeLessThan(1e-6);
	seek(observation);
	expect(signature(root)).toEqual(low);
	seek(0);
	checkHome();
	dispose();
});

test("Hubble opens the rigid pairs separately, extends the dishes and only then uncovers the tube", async () => {
	const { root, seek, size, part, dispose, checkHome } = await animatedModel(
		"hubble",
		hubblePose,
	);
	const front = () => at(root, "hubble-antenna-front").z;
	const back = () => at(root, "hubble-antenna-back").z;
	seek(0);
	const stowed = signature(root);
	for (const side of ["left", "right"])
		expect(size("solar-" + side).y).toBeLessThan(1.6);
	expect(front()).toBeLessThan(2.5);
	expect(back()).toBeGreaterThan(-2.5);
	expect(size("door").y).toBeLessThan(0.2);
	seek(3);
	expect(size("solar-left").y).toBeGreaterThan(6.7);
	expect(size("solar-right").y).toBeLessThan(1.6);
	seek(7.2);
	expect(size("solar-right").y).toBeCloseTo(7.18, 1);
	expect(front()).toBeLessThan(2.5);
	seek(8.3);
	const midway = signature(root);
	expect(front()).toBeGreaterThan(3);
	expect(front()).toBeLessThan(4.8);
	seek(9.5);
	expect(front()).toBeCloseTo(4.8);
	expect(back()).toBeCloseTo(-4.8);
	expect(size("door").y).toBeLessThan(0.2);
	seek(10.7);
	expect(part("door").rotation.x).toBeGreaterThan(0.1);
	expect(size("door").y).toBeGreaterThan(2);
	seek(hubbleDuration);
	checkHome();
	seek(8.3);
	expect(signature(root)).toEqual(midway);
	for (const t of [0, 1.5, 3, 4.5, 5.75, 6.5, 7.2, 8.3, 9.5, 10.7, 12]) {
		seek(t);
		expect(
			rocketContacts(root, [
				["hubble-solar-left-upper", "hubble-solar-left-lower"],
				["hubble-solar-right-upper", "hubble-solar-right-lower"],
				["hubble-boom-front", "hubble-tube"],
				["hubble-boom-back", "hubble-tube"],
				["hubble-door", "hubble-tube"],
			]),
			"Hubble at " + t,
		).toEqual([]);
	}
	seek(0);
	expect(signature(root)).toEqual(stowed);
	dispose();
});

test("Webb deploys in sequence and seeking restores the panels, mirror supports and all five layers", async () => {
	const { root, seek, size, part, dispose, checkHome } = await animatedModel(
		"jwst",
		webbPose,
	);
	seek(0);
	const stowed = signature(root);
	expect(size("shield-1").x).toBeLessThan(2.3);
	expect(size("shield-1").z).toBeLessThan(5);
	expect(size("solar-1").z).toBeLessThan(0.6);
	const tower = part("tower").position.y;
	seek(2.8);
	expect(size("solar-1").z).toBeGreaterThan(6);
	expect(size("shield-1").z).toBeLessThan(5);
	seek(4.4);
	expect(size("shield-1").z).toBeGreaterThan(13);
	expect(size("shield-1").z).toBeLessThan(15);
	seek(5.9);
	expect(size("shield-1").z).toBeGreaterThan(21);
	expect(part("tower").position.y).toBe(tower);
	seek(9.5);
	expect(part("tower").position.y).toBeGreaterThan(tower + 0.9);
	expect(size("film-1-left-middle").x).toBeGreaterThan(7);
	expect(size("film-1-right-middle").x).toBeLessThan(1.2);
	seek(11.5);
	expect(size("shield-1").x).toBeGreaterThan(14);
	expect(size("shield-5").y).toBeLessThan(0.2);
	seek(13.5);
	expect(size("shield-5").y).toBeGreaterThan(1.8);
	expect(size("secondary").z).toBeLessThan(2.5);
	seek(14.8);
	const mid = signature(root);
	seek(16);
	expect(size("secondary").z).toBeGreaterThan(7);
	expect(part("wing-left").rotation.y).toBeCloseTo(-Math.PI / 2);
	seek(17.9);
	expect(part("wing-left").rotation.y).toBeCloseTo(0);
	expect(part("wing-right").rotation.y).toBeCloseTo(Math.PI / 2);
	seek(webbDuration);
	checkHome();
	seek(14.8);
	expect(signature(root)).toEqual(mid);
	seek(0);
	expect(signature(root)).toEqual(stowed);
	dispose();
});
