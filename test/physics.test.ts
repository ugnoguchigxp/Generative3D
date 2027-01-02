import { expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { Group, Vector3 } from "three";
import { physicsClip } from "../film/physics";
import { lessonRequest } from "../scripts/explain/lesson-request";
import { local } from "../scripts/explain/requests";
import { bake, python, scene } from "../scripts/physics/bake";
import boxes from "../scripts/physics/boxes.json";
import { drive, example } from "../scripts/physics/car";
import { vehicleGlb } from "../scripts/physics/glb";
import { trials } from "../scripts/physics/trials";
import records from "../src/explain/models/drive-records.json";
import { registry } from "../src/explain/registry";

async function loadMotion(bytes: Uint8Array) {
	const { issues } = await validateBytes(bytes);
	expect(issues.messages.filter((m) => m.severity <= 1)).toEqual([]);
	const take = await physicsClip(Uint8Array.from(bytes).buffer);
	expect(take.duration).toBeCloseTo(3);
	return take;
}

test("MuJoCo の指令の範囲、ミリ秒と最終サンプル", async () => {
	const config = example();
	const start = config.commands[0]!;
	for (const end of [
		start,
		{ ...start, at: 0.0005 },
		{ ...start, at: 31 },
		{ ...start, at: 1, speed: 90 },
	])
		await expect(
			drive({ ...config, commands: [start, end] }),
		).rejects.toThrow();
	await expect(drive({ ...config, friction: -1 })).rejects.toThrow();
	await expect(drive({ ...config, xml: "<mujoco/>" })).rejects.toThrow();
	const run = await drive({
		...config,
		commands: [start, { ...start, at: 1.001 }],
	});
	expect(run.frames.at(-1)!.t).toBe(1.001);
});

test("操舵内輪、カメラ台の向き、任意時刻の再生と巻き戻し", async () => {
	const run = await drive(example());
	expect(run.frames).toHaveLength(151);
	const [inner, outer, pan] = run.frames.at(-1)!.angles;
	expect(inner!).toBeGreaterThan(outer!);
	expect(outer!).toBeGreaterThan(0);
	expect(pan!).toBeCloseTo(0.8, 2);
	const take = await loadMotion(await vehicleGlb(run));
	const car = take.object.getObjectByName("chassis")!;
	const eye = take.object.getObjectByName("onboard")!;
	const mount = take.object.getObjectByName("pan")!;
	const direction = () => new Vector3(0, 0, -1).applyQuaternion(eye.quaternion);
	new Group().add(take.object);
	expect(direction().x).toBeCloseTo(1);
	expect(eye.position.y).toBeCloseTo(0.0851, 5);
	take.set(3);
	expect(car.position.x).toBeCloseTo(0.738, 3);
	expect(car.position.z).toBeCloseTo(-0.836, 3);
	expect(
		direction().distanceTo(
			new Vector3(1, 0, 0).applyQuaternion(mount.quaternion),
		),
	).toBeLessThan(1e-5);
	take.set(1.28);
	const location = car.position.clone();
	take.set(0);
	expect(car.position.x).toBeCloseTo(0, 6);
	take.set(1.28);
	expect(car.position.equals(location)).toBe(true);
	take.dispose();
	expect(take.object.parent).toBeNull();
});

test("Physika の事前計算に渡す物の名前、寸法、固定条件と破片の制限", () => {
	const [floor, box] = boxes.bodies;
	for (const bodies of [
		[box, box],
		[floor, { ...box, size: [0, 1, 1] }],
		[{ ...floor, velocity: [1, 0, 0] }, box],
		[{ ...floor, pieces: 5 }, box],
		[floor, { ...box, pieces: 129 }],
		[floor, { ...box, script: "example.py" }],
	])
		expect(scene.safeParse({ ...boxes, bodies }).success).toBe(false);
	expect(scene.parse(boxes).bodies).toHaveLength(4);
});

test.skipIf(!existsSync(python))(
	"Physika の球と箱の衝突を Y 上向きの GLB で再生する",
	async () => {
		const base = "verification-reports/physics-choice-2027-01-02";
		mkdirSync(base, { recursive: true });
		const folder = mkdtempSync(join(base, "test-"));
		await bake(boxes, folder);
		expect(Bun.file(join(folder, "scene.vsim")).size).toBeGreaterThan(0);
		const take = await loadMotion(
			await Bun.file(join(folder, "motion.glb")).bytes(),
		);
		const part = (id: string) =>
			take.object.children.find((o) => o.name.startsWith(id + "_"))!.position;
		expect(part("ball").y).toBeCloseTo(0.68);
		expect(part("ball").z).toBeCloseTo(-0.06);
		expect(part("upper").y).toBeCloseTo(0.45);
		take.set(3);
		expect(part("upper").x).toBeGreaterThan(0.3);
		expect(part("upper").y).toBeLessThan(0.3);
		take.set(0);
		expect(part("upper").x).toBeCloseTo(0);
		take.dispose();
	},
);

test("chat の6条件は MuJoCo の記録と一致し、比較で時刻をそろえる", async () => {
	expect(JSON.stringify(await trials())).toBe(JSON.stringify(records));
	expect(lessonRequest("４輪ラジコンを左折させて")).toEqual({
		topic: "drive",
		ops: [{ op: "direction", value: "left" }],
	});
	for (const q of [
		"左折して",
		"ラジコンの摩擦係数を0.38にして",
		"ラジコンを左に曲が",
		"ラジコンを直進させて壁に当てて",
	])
		expect(lessonRequest(q)).toBeUndefined();
	const { session, summaries } = registry.drive();
	const request = (q: string) =>
		session.apply(local(q, session.state, session.comparing));
	request("左折して");
	request("摩擦係数を0.35にして");
	request("前と比べて");
	session.seek(3);
	expect(summaries()).toEqual([
		"左折・摩擦係数 0.8　前方 738 mm・左 836 mm",
		"左折・摩擦係数 0.35　前方 717 mm・左 859 mm",
	]);
	session.seek(0.35);
	expect(session.comparison?.time).toBe(0.35);
	request("右折して");
	expect(session.comparing).toBe(false);
	expect(session.state.direction).toBe("right");
	request("一つ戻す");
	expect(session.state.direction).toBe("left");
	expect(() => session.apply([{ op: "friction", value: "0.38" }])).toThrow();
});
