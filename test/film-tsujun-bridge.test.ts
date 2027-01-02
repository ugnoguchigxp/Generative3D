import { expect, spyOn, test } from "bun:test";
import * as T from "three";
import { companyOf } from "../film/company";
import { letGo } from "../film/strata/kit";
import { readPart } from "../scripts/film/json/source";
import { linesIn } from "../scripts/film/lines";
import roles from "../works/tsujun-bridge/cast.json";

const work = "works/tsujun-bridge";
type Beat = {
	id: string;
	text: string;
	from: number;
	to: number;
	scene: number;
};
type Cut = {
	key: number;
	action: string;
	from: number;
	to: number;
	voices: Beat[];
	caption?: string;
};
const { cuts, beats, fps, duration } = await readPart<{
	cuts: Cut[];
	beats: Beat[];
	fps: number;
	duration: number;
}>(work + "/timing.json");

test("一覧のサムネイルは、語りが始まる前の5秒の題から撮る", async () => {
	const { episode } = await readPart<{
		episode: { title: string; titleAt: number };
	}>(work + "/episode.json");
	const { announced } = await readPart<{
		announced: { lead: string; main: string; under: string };
	}>(work + "/script.json");
	const opening = cuts[0]!;
	expect(opening).toMatchObject({ from: 0, to: 5, cast: ["futa"], voices: [] });
	expect(episode.titleAt).toBe(2.6);
	expect(cuts.find((cut) => cut.to > episode.titleAt)).toBe(opening);
	expect(episode.title).toBe(announced.lead + announced.main);
	expect(opening.action).toContain(announced.lead + "／" + announced.main);
	expect(opening.action).toContain(announced.under);
});

test("読む台本、収録と本編の字幕は同じ順。出典は声にしない", async () => {
	const script = await Bun.file(work + "/screenplay.md").text();
	const lines = Array.from(
		script.matchAll(/^(?:「|\*\*[^*]+\*\*　『)(.+?)[」』]/gm),
		(m) => m[1]!,
	);
	expect(lines).toHaveLength(136);
	expect(beats.map((l) => l.text)).toEqual(lines);
	const voice = await linesIn(work);
	expect(voice?.map((l) => [l.id, l.text])).toEqual(
		beats.map((l) => [l.id, l.text]),
	);
	expect(script).toContain("字幕　" + cuts.at(-1)?.caption);
	for (const cut of cuts) expect(script).toContain(cut.action);
	expect(
		cuts.filter((cut) => !cut.voices.length).map((cut) => cut.key),
	).toEqual([101, 407, 804, 1104, 1106]);
});

test("引く力を示す間も、鉄の目地は石の上面から離れない", async () => {
	const { repair } = await readPart<{
		repair: (
			scene: T.Scene,
		) => (
			state: { k: number; u: number; s: number; t: number },
			hit: number,
			pop: number,
		) => void;
	}>(work + "/seams.json");
	const scene = new T.Scene();
	try {
		const move = repair(scene);
		const cut = cuts.find((c) => c.key === 505)!;
		const top = (u: number) => {
			const s = u * (cut.to - cut.from);
			move({ k: cut.key, u, s, t: cut.from + s }, 0, 0);
			scene.updateMatrixWorld();
			const bounds = new T.Box3();
			scene.traverseVisible((item) => {
				if (item instanceof T.Mesh) bounds.expandByObject(item);
			});
			return bounds.max.y;
		};
		const start = top(0);
		expect(start).toBeGreaterThan(0.9);
		for (const t of [0.43, 0.8, 0.27, 0.37, 0.5])
			expect(top(t)).toBeCloseTo(start, 5);
	} finally {
		letGo(scene);
	}
});

test("二度の試験で板が曲がりまでつながり、破れた斜面の板から水が出る", async () => {
	const { trial } = await readPart<{
		trial: (
			scene: T.Scene,
		) => (on: boolean, thick: boolean, hit: number) => void;
	}>(work + "/riverbank.json");
	const scene = new T.Scene();
	try {
		const move = trial(scene);
		const visible = () => {
			scene.updateMatrixWorld(true);
			const walls: T.Mesh[] = [];
			const sheets: T.Mesh[] = [];
			scene.traverseVisible((item) => {
				if (item instanceof T.Mesh && item.material instanceof T.Material)
					(item.material.transparent ? sheets : walls).push(item);
			});
			return { walls, sheets };
		};
		const inside = (x: number, y: number, walls: T.Mesh[]) =>
			new T.Raycaster(new T.Vector3(x, y, 0), new T.Vector3(0, 0, 1))
				.intersectObjects(walls)
				.at(0)?.distance;
		for (const thick of [false, true]) {
			move(true, thick, -0.05);
			const dry = visible();
			expect(dry.sheets).toHaveLength(0);
			for (const height of [-0.1, 0, 0.1]) {
				const join = -height * Math.tan(0.448 / 2);
				for (const offset of [-0.004, 0.004])
					expect(inside(join + offset, 0.45 + height, dry.walls)).toBeCloseTo(
						thick ? 0.15 : 0.18,
						4,
					);
			}
			move(true, thick, 0.24);
			const wet = visible();
			expect(wet.sheets).toHaveLength(1);
			const sheet = wet.sheets[0]!.geometry;
			const p = sheet.getAttribute("position");
			expect(sheet.drawRange.count).toBeGreaterThan(0);
			expect(p.getZ(7)).toBeCloseTo(0.21, 2);
			expect(p.getZ(p.count - 8) - p.getZ(7)).toBeGreaterThan(0.5);
			expect(p.getY(p.count - 8)).toBeLessThan(p.getY(7));
			move(true, thick, 2.5);
			expect(visible().sheets).toHaveLength(0);
			move(true, thick, -0.05);
			expect(visible().sheets).toHaveLength(0);
		}
	} finally {
		letGo(scene);
	}
});

test("二つの時代の手は粉を握ってから開く。数を言う一秒前に三つ、四つ目は江戸だけ", async () => {
	const { grip } = await readPart<{
		grip: (
			key: number,
			u: number,
		) => {
			opening: number;
			closing: number;
			part: number;
			split: number;
		};
	}>(work + "/palm.json");
	for (const key of [705, 1005]) {
		const reveal = cuts.find((c) => c.key === key + 1)!;
		const count = reveal.voices[key === 705 ? 0 : 1]!.from;
		expect(grip(key, 0)).toEqual({ opening: 1, closing: 0, part: 0, split: 0 });
		expect(grip(key, key === 705 ? 0.66 : 0.94)).toEqual({
			opening: 0,
			closing: 1,
			part: 0,
			split: 0,
		});
		expect(grip(key, 1)).toEqual(grip(key + 1, 0));
		const before = (count - 1 - reveal.from) / (reveal.to - reveal.from);
		expect(grip(key + 1, before)).toEqual({
			opening: 1,
			closing: 1,
			part: 1,
			split: 0,
		});
		expect(grip(key + 1, 1).split).toBe(key === 705 ? 1 : 0);
	}
});

test("修理の道具は指の間にあり、上端が顔から離れる", async () => {
	type Crew = Awaited<ReturnType<typeof companyOf<keyof typeof roles>>>;
	const { toolKit } = await readPart<{
		toolKit: (
			scene: T.Scene,
		) => (
			state: { k: number; s: number; t: number; u: number },
			crew: Crew,
			gap: number,
		) => void;
	}>(work + "/stonework.json");
	const context = new Proxy({}, { get: () => () => {}, set: () => true });
	const canvas = spyOn(
		HTMLCanvasElement.prototype,
		"getContext",
	).mockReturnValue(context as CanvasRenderingContext2D);
	const scene = new T.Scene();
	let crew: Crew | undefined;
	try {
		crew = await companyOf({
			roles,
			names: {},
			beats: [],
			cap: () => undefined,
		});
		scene.add(crew.holder);
		const move = toolKit(scene);
		const handSkin = crew
			.person("repair")
			.actor.object.children.find(
				(child): child is T.SkinnedMesh => child instanceof T.SkinnedMesh,
			)!;
		const vertices = new Set(handSkin.geometry.index!.array);
		const skinIndex = handSkin.geometry.getAttribute("skinIndex");
		const bone = (name: string) => crew!.bone("repair", name);
		const point = new T.Vector3();
		for (const t of [698.5, 702.2, 706, 740.42, 741, 748.3, 755]) {
			const cut = cuts.find(({ from, to }) => from <= t && t < to)!;
			const s = t - cut.from;
			move({ k: cut.key, s, t, u: s / (cut.to - cut.from) }, crew, 0.001);
			const scraping = cut.key === 1003;
			const tool = scene.getObjectByName(
				scraping ? "joint-scraper" : "tamping-rod",
			)!;
			const tip = tool.localToWorld(
				new T.Vector3(0, scraping ? 0.249 : 0.394, 0),
			);
			expect(tip.distanceTo(bone("head"))).toBeGreaterThan(0.3);
			for (const side of scraping || t === 755
				? ["right"]
				: ["left", "right"]) {
				const wrist = bone(side + "_hand");
				const forearm = wrist.clone().sub(bone(side + "_elbow"));
				const aim = bone(side + "_hand_middle_1").sub(wrist);
				expect(aim.angleTo(forearm)).toBeLessThan(Math.PI / 4);
				let nearest = Infinity;
				for (const i of vertices) {
					const name = handSkin.skeleton.bones[skinIndex.getX(i)]?.name;
					if (!name?.startsWith(side + "_hand")) continue;
					tool.worldToLocal(
						handSkin.localToWorld(handSkin.getVertexPosition(i, point)),
					);
					if (point.y > 0.1 && point.y < (scraping ? 0.249 : 0.394))
						nearest = Math.min(nearest, Math.hypot(point.x, point.z));
				}
				// The skin can compress slightly where the fingers press into the handle.
				expect(nearest).toBeGreaterThan(0.009);
				expect(nearest).toBeLessThan(0.016);
			}
		}
	} finally {
		if (crew) {
			scene.remove(crew.holder);
			crew.dispose();
		}
		letGo(scene);
		canvas.mockRestore();
	}
});

test("場の間に一秒、最後の苗に五秒を残し、どのコマからでも一つのカットに決まる", () => {
	expect(cuts).toHaveLength(72);
	expect(new Set(beats.map((beat) => beat.scene)).size).toBe(11);
	let cursor = 0;
	for (const cut of cuts) {
		expect(cut.from).toBe(cursor);
		expect(cut.to).toBeGreaterThan(cut.from);
		expect(cut.to * fps).toBeCloseTo(Math.round(cut.to * fps), 6);
		for (const voice of cut.voices) {
			expect(voice.from).toBeGreaterThanOrEqual(cursor);
			expect(voice.to).toBeLessThanOrEqual(cut.to);
			cursor = voice.to;
		}
		cursor = cut.to;
	}
	expect(cursor).toBe(duration);
	for (const [i, beat] of beats.entries()) {
		const prior = beats[i - 1];
		if (prior && prior.scene !== beat.scene)
			expect(beat.from - prior.to).toBeGreaterThanOrEqual(1);
	}
	expect(cuts.at(-2)!.to - beats.at(-1)!.to).toBeGreaterThanOrEqual(5 - 1e-6);
});

test("通水穴は一辺三十センチ。両石の半円の溝が向かい合い、詰める穴になる", async () => {
	const { pipeStone, groove } = await readPart<{
		pipeStone: () => T.BufferGeometry;
		groove: number[];
	}>(work + "/conduit.json");
	const block = pipeStone();
	const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
	try {
		const pair = [new T.Mesh(block, material), new T.Mesh(block, material)];
		pair[0]!.scale.x = -1;
		for (const stone of pair) stone.updateMatrixWorld();
		const hit = (x: number, y: number, z: number, sign = 1) =>
			new T.Raycaster(
				new T.Vector3(x, y, z),
				new T.Vector3(sign, 0, 0),
			).intersectObjects(pair, false)[0]?.distance;
		for (const sign of [-1, 1]) {
			expect(hit(-1, 0.45 + sign * 0.149, 0)).toBeUndefined();
			expect(hit(-1, 0.45, sign * 0.149)).toBeUndefined();
			expect(hit(-1, 0.45 + sign * 0.151, 0)).toBeDefined();
			expect(hit(-1, 0.45, sign * 0.151)).toBeDefined();
			expect(groove).toHaveLength(4);
			for (const z of groove) {
				const radius = hit(0, 0.45, z, sign)!;
				expect(radius).toBeGreaterThan(0);
				expect(radius).toBeCloseTo(hit(0, 0.45 + z, 0, -sign)!, 5);
				expect(hit(0, 0.45, z + radius / 2, sign)!).toBeCloseTo(
					radius * Math.sqrt(0.75),
					3,
				);
			}
		}
	} finally {
		block.dispose();
		material.dispose();
	}
});
