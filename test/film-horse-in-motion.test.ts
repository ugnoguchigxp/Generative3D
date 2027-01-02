import { expect, test } from "bun:test";
import { performer, contactError } from "./riding.fixture";
import { Mesh, Raycaster, SkinnedMesh, Texture, Vector3 } from "three";
import { riding } from "../film/riding";
import roles from "../works/horse-in-motion/cast.json";
import { drawHorse } from "../src/props/horse/drawn";
import { beats, seconds, stride, wrap } from "../film/gallop";
import { readPart } from "../scripts/film/json/source";
import type {
	Episode,
	Lengths,
	Main,
	PlateCamera,
	Rehearsal,
	Ride,
	Sallie,
	Script,
	Shutter,
	Subtitles,
	Timing,
	Titles,
	Track,
} from "../scripts/film/horse-in-motion/parts";

const { finishes } = await readPart<PlateCamera>(
	"works/horse-in-motion/plate-camera.json",
);
const { shutter } = await readPart<Shutter>(
	"works/horse-in-motion/shutter.json",
);
const { hang } = await readPart<Track>("works/horse-in-motion/track.json");
const { sallie, waiting } = await readPart<Sallie>(
	"works/horse-in-motion/sallie.json",
);
const { chest, photoAt, shutters, taps, travelled, wires } =
	await readPart<Rehearsal>("works/horse-in-motion/rehearsal.json");
const { episode, lines: dialogue } = await readPart<Episode>(
	"works/horse-in-motion/episode.json",
);
const { default: film } = await readPart<Main>(
	"works/horse-in-motion/main.json",
);
const { announced, shots } = await readPart<Script>(
	"works/horse-in-motion/script.json",
);
const {
	duration,
	edit,
	leaf,
	opening,
	shutters: exposures,
	taps: hits,
} = await readPart<Timing>("works/horse-in-motion/timing.json");
const { released } = await readPart<Ride>("works/horse-in-motion/ride.json");
const { words } = await readPart<Titles>("works/horse-in-motion/titles.json");
const { speech } = await readPart<Lengths>(
	"works/horse-in-motion/lengths.json",
);
const { splitAt } = await readPart<Subtitles>(
	"works/horse-in-motion/subtitles.json",
);

test("馬と騎手の骨格を別に保ち、全力疾走の一歩を通じて握りと鐙を保つ", async () => {
	const domm = await performer(roles.domm);
	const mare = sallie();
	const pair = riding(mare.horse, domm);
	try {
		expect(mare.horse.skin.position.length / 3).toBe(29921);
		expect(mare.horse.skin.index.length / 3).toBe(59920);
		expect(mare.horse.bones).toHaveLength(49);
		expect(pair.drawn.object.getObjectByName("hips")).toBeUndefined();
		expect(domm.actor.object.getObjectByName("hips")).toBeDefined();
		let worst = 0;
		for (let k = 0; k < 1100; k++) {
			const phase = k / 1100;
			pair.pose(mare.run(11 * phase), { phase, pace: 1 }, 84 + phase * seconds);
			pair.object.updateMatrixWorld(true);
			worst = Math.max(worst, contactError(pair, domm));
		}
		expect(worst).toBeLessThan(0.0001);
	} finally {
		pair.dispose();
		domm.actor.dispose();
	}
}, 20000);

test("胸の通過と撮影、足音と土の時刻は速度を変えてもずれない", () => {
	expect(shutters).toHaveLength(11);
	for (const [k, t] of shutters.entries())
		expect(travelled(t) + chest).toBeCloseTo(wires[k]!, 8);
	for (const { at, foot } of taps) {
		const target = beats.find((b) => b.foot === foot)!.down;
		expect(wrap(photoAt(at))).toBeCloseTo(target, 8);
	}
	expect(taps.filter(({ at }) => at >= 36 && at < 40)).toHaveLength(0);
	expect(taps.find(({ at }) => at >= 40)?.foot).toBe("RH");
	expect(taps.filter(({ at }) => at >= 0 && at < seconds)).toHaveLength(4);
});

function outline(mesh: SkinnedMesh) {
	// Keep this calibration independent of the fitting code. A single scale
	// applies to both axes; fitting the bounding box would hide elongation.
	const pts = Array.from(
		{ length: mesh.geometry.getAttribute("position").count },
		(_, i) => {
			const p = mesh.getVertexPosition(i, new Vector3());
			const bone =
				mesh.skeleton.bones[mesh.geometry.getAttribute("skinIndex").getX(i)]!
					.name;
			return { x: 565 + 365 * p.z, y: 786 - 365 * p.y, bone };
		},
	);
	const column = (x: number) =>
		pts.filter((p) => Math.abs(p.x - x) < 8).map((p) => p.y);
	const row = (y: number) =>
		pts
			.filter((p) => Math.abs(p.y - y) < 7 && !p.bone.startsWith("tail"))
			.map((p) => p.x);
	const edge = (actual: number, mark: number) =>
		expect(Math.abs(actual - mark)).toBeLessThan(6);
	edge(Math.max(...pts.map((p) => p.x)), 1119);
	edge(Math.max(...column(950)), 169);
	edge(Math.min(...column(398)), 184);
	edge(Math.max(...column(620)), 451);
	edge(Math.min(...row(320)), 237);
	edge(Math.min(...row(414)), 261);
	edge(Math.max(...row(320)), 861);
	for (const [leg, toe] of [
		["heelR", 251],
		["heelL", 357],
		["hoofR", 808],
		["hoofL", 759],
	] as const) {
		const shoe = pts.filter((p) => p.bone === leg && p.y > 783);
		edge(Math.max(...shoe.map((p) => p.x)), toe);
		expect(Math.abs(786 - Math.max(...shoe.map((p) => p.y)))).toBeLessThan(0.4);
	}
}

test("本編の馬で三面図と接地を再検査し、一歩の継ぎ目と全上映コマの位相をたどる", () => {
	const mare = sallie();
	const { horse } = mare;
	const body = drawHorse(horse);
	try {
		const mesh = body.object.children.find(
			(m): m is SkinnedMesh => m instanceof SkinnedMesh,
		)!;
		expect(mesh.geometry.getIndex()!.count / 3).toBeGreaterThan(50000);
		body.pose(mare.wait(0));
		body.object.updateMatrixWorld(true);
		outline(mesh);
		const at = (f: number) => {
			body.pose(mare.run(f));
			body.object.updateMatrixWorld(true);
		};
		const feet = beats.map(({ foot, down, up }) => {
			const fore = foot[1] === "F";
			const bone = body.object.getObjectByName(
				(fore ? "hoof" : "heel") + foot[0],
			)!;
			const fetlock = body.object.getObjectByName(
				(foot[1] === "F" ? "pastern" : "ankle") + foot[0],
			)!;
			at(down);
			const strike = fetlock.getWorldPosition(new Vector3());
			at((down + up) / 2);
			const loaded = fetlock.getWorldPosition(new Vector3());
			at(up);
			const release = fetlock.getWorldPosition(new Vector3());
			expect(strike.y - loaded.y).toBeGreaterThan(0.035);
			expect(release.y - loaded.y).toBeGreaterThan(0.045);

			const ids: number[] = [];
			const p = new Vector3();
			for (let i = 0; i < horse.skin.position.length / 3; i++) {
				p.fromArray(horse.skin.position, i * 3);
				if (p.x > 0 === (foot[0] === "L") && p.z > 0 === fore && p.y < 0.2)
					ids.push(i);
			}
			expect(ids.length).toBeGreaterThan(50);
			return { foot, bone, down, up, ids, marks: [] as number[] };
		});
		const point = new Vector3(),
			prints: string[] = [];
		at(0);
		const start = mesh.skeleton.bones.map((b) => b.matrixWorld.clone());
		at(11 - 0.000001);
		for (const [i, b] of mesh.skeleton.bones.entries())
			for (const [k, value] of b.matrixWorld.elements.entries())
				expect(Math.abs(value - start[i]!.elements[k]!)).toBeLessThan(0.00002);
		let gap = 0,
			sink = 0;
		for (let k = 0; k < 1100; k++) {
			const f = k / 100;
			at(f);
			let touching = "";
			for (const { foot, bone, down, up, ids, marks } of feet) {
				let h = Infinity;
				for (const i of ids)
					h = Math.min(h, mesh.getVertexPosition(i, point).y);
				if (h < 0.002) touching += foot;
				sink = Math.max(sink, -h);
				if (k === 100 || k === 200) expect(h).toBeGreaterThan(0.11);
				const u = wrap(f - down);
				if (u <= up - down) {
					gap = Math.max(gap, Math.abs(h));
					marks.push(bone.getWorldPosition(point).z + (u * stride) / 11);
				}
			}
			if (k % 100 === 0) prints.push(touching);
		}
		expect(prints).toEqual([
			"LF",
			"",
			"",
			"RH",
			"RH",
			"LH",
			"LHRF",
			"RF",
			"RF",
			"LF",
			"LF",
		]);
		expect(gap).toBeLessThan(0.00001);
		expect(sink).toBeLessThan(0.00001);
		for (const { marks } of feet) {
			expect(marks.length).toBeGreaterThan(200);
			expect(Math.max(...marks) - Math.min(...marks)).toBeLessThan(0.00001);
		}
		// A negative round-off at the right hind strike used to index past the final key.
		expect(wrap(wrap(edit(491).f) - beats[0].down)).toBe(0);
		for (let i = 0; i < duration * 24; i++) {
			const { f } = edit(i / 24);
			if (!f) continue;
			const pose = mare.run(f);
			if (!Object.values(pose.turns).every((q) => q.every(Number.isFinite)))
				throw Error("馬の姿勢 " + i);
		}
	} finally {
		body.dispose();
	}
}, 15000);

test("5秒のポスターに続く本編の章、台詞、カットは同じ8分44秒の中にあり、シークしても拍が変わらない", () => {
	expect(episode.scenes).toHaveLength(8);
	expect(shots).toHaveLength(84);
	expect(duration * 24).toBe(12576);
	expect(opening).toBe(5);
	expect(episode.titleAt).toBeLessThan(opening);
	expect(episode.title).toBe(announced.lead + announced.main);
	expect(film.duration).toBe(opening + duration);
	expect(episode.scenes.flatMap((s) => s.lines)).toEqual(
		dialogue.map((l) => ({
			...l,
			from: opening + l.from,
			to: opening + l.to,
		})),
	);
	expect(dialogue).toHaveLength(49);
	for (const [i, scene] of episode.scenes.entries()) {
		expect(i === 0 ? 0 : episode.scenes[i - 1]!.to).toBe(scene.from);
		for (const cue of scene.lines) {
			expect(cue.from).toBeGreaterThanOrEqual(scene.from);
			expect(cue.to).toBeGreaterThan(cue.from);
			expect(cue.to).toBeLessThanOrEqual(scene.to);
		}
	}
	expect(episode.scenes[1]!.from).toBe(opening + 62);
	expect(episode.scenes.at(-1)!.to).toBe(opening + duration);
	for (const [i, cue] of dialogue.entries())
		expect(cue.to).toBeLessThan(dialogue[i + 1]?.from ?? duration);
	for (const [i, [at]] of shots.entries()) {
		expect(edit(at).n).toBe(i + 1);
		if (at) expect(edit(at - 1 / 24).n).toBe(i);
	}
	const times = shots.map(([at]) => at + 0.5);
	expect(times.toReversed().map(edit)).toEqual(times.map(edit).reverse());
});
test("等速と再現で、切れる糸も、そのときのサリーの姿も一番から十一番の順になる", () => {
	expect(exposures).toHaveLength(22);
	for (const [k, { at, i }] of exposures.entries()) {
		expect(i).toBe(k % 11);
		expect(edit(at).metres + chest).toBeCloseTo(wires[i]!, 8);
		expect(edit(at).f).toBeCloseTo(i, 8);
		if (k > 0) expect(at).toBeGreaterThan(exposures[k - 1]!.at);
	}
	expect(exposures[10]!.at - exposures[0]!.at).toBeCloseTo(10 / 25, 7);
});
test("二枚の窓が重なる間だけ光軸が通り、切れた糸の端も接点に残る", () => {
	const make = shutter(finishes(new Texture()));
	const first = make(),
		next = make();
	const axis = new Raycaster(new Vector3(0, 0, 0.3), new Vector3(0, 0, -1));
	const open = (gate: typeof first) => {
		gate.object.updateMatrixWorld(true);
		return !axis.intersectObject(gate.object).length;
	};
	const thread = new Mesh();
	next.set(0, 0, 0);
	for (const step of [0, 0.1, 0.5, 0.9, 1, 0.5, 0]) {
		first.set(step, step, step);
		expect(open(first)).toBe(step === 0.5);
		expect(open(next)).toBe(false);
		hang(thread, first.hook, 5.26 - 4.94 * step, -1.07 * step, 0.15 * step);
		thread.updateMatrix();
		const start = new Vector3(-0.5, 0, 0).applyMatrix4(thread.matrix);
		expect(start.distanceTo(first.hook)).toBeLessThan(1e-10);
	}
});
test("八番は前脚一本、三番は滞空。四拍から風だけを残して後ろ脚で再開する", () => {
	const support = (at: number) =>
		beats
			.filter((b) => {
				const d = wrap(edit(at).f - b.down);
				return d < b.up - b.down;
			})
			.map((b) => b.foot);
	expect(support(235.8)).toEqual(["RF"]);
	for (let frame = 278 * 24; frame <= 293 * 24; frame++) {
		const t = frame / 24;
		expect(edit(t).f).toBe(2);
		expect(support(t)).toEqual([]);
	}
	expect(hits.filter((h) => h.at >= 271 && h.at <= 298)).toEqual([
		{ at: 298, foot: "RH", slow: true, trot: false },
	]);
	expect(
		hits.filter((h) => h.at >= 479 && h.at < 486).map((h) => h.foot),
	).toEqual(["RH", "LH", "RF", "LF"]);
	expect(hits.filter((h) => h.at >= 486 && h.at < 491)).toHaveLength(0);
	expect(dialogue.filter((h) => h.from < 491 && h.to > 486)).toHaveLength(0);
	expect(hits.find((h) => h.at >= 491)).toMatchObject({ at: 491, foot: "RH" });
	for (let frame = 486 * 24 + 1; frame < 491 * 24; frame++) {
		const t = frame / 24;
		expect(support(t)).toEqual([]);
		expect(edit(t).metres).toBeGreaterThan(edit(t - 1 / 24).metres);
	}
	for (let t = 503; t < duration; t++)
		expect(edit(t).metres - released(t)).toBeCloseTo(
			edit(502).metres - released(502),
			7,
		);
});
test("紙のうち、立っている十二番は最後のループには入らない", () => {
	expect(leaf(355).index).toBe(11);
	expect(leaf(359).index).toBe(9);
	expect(leaf(361).index).toBe(10);
	expect(leaf(363).index).toBe(11);
	const sequence = Array.from(
		{ length: 12 * 24 },
		(_, frame) => leaf(374 + frame / 24).index,
	);
	expect([...new Set(sequence)]).toEqual(
		Array.from({ length: 11 }, (_, i) => i),
	);
});

test("収録した声の順どおりに、写真の下端を隠さず一行ずつ字幕を送る", () => {
	expect(speech).toHaveLength(49);
	for (const [i, cue] of dialogue.entries()) {
		const [from, to, mid] = speech[i]!;
		expect(cue.from).toBe(from);
		expect(cue.to).toBe(to);
		const first = words(from)!;
		expect(first.length).toBeLessThanOrEqual(32);
		if (splitAt(cue.text)) {
			expect(mid).toBeGreaterThan(from);
			expect(mid).toBeLessThan(to);
			const last = words(to - 0.001)!;
			expect(last.length).toBeLessThanOrEqual(32);
			expect(first + last).toBe(cue.text);
		} else expect(first).toBe(cue.text);
	}
	expect(words(33.5)).toBeUndefined();
	expect(words(429.625)).toBeUndefined();
	expect(words(489)).toBeUndefined();
	expect(dialogue.at(-1)!.text).toBe(
		"その、静かなところも、サリーのひと足です。",
	);
});
test("出走前に左右の手を引き直しても、手綱は握りに留まり、構えを元に戻せる", async () => {
	const domm = await performer(roles.domm);
	const mare = sallie(),
		pair = riding(mare.horse, domm);
	try {
		const hold = (s: number) => {
			pair.pose(mare.wait(s), waiting(s), s);
			pair.object.updateMatrixWorld(true);
			expect(contactError(pair, domm)).toBeLessThan(0.0001);
			const state: number[] = [];
			pair.object.traverse((node) => {
				if (node.type === "Bone") state.push(...node.matrix.elements);
			});
			return state;
		};
		const rest = hold(0);
		expect(rest.length).toBeGreaterThan(16 * 100);
		for (const t of [2.1, 3.4, 4, 6.85, 0.5]) hold(t);
		expect(hold(0)).toEqual(rest);
	} finally {
		pair.dispose();
		domm.actor.dispose();
	}
}, 15000);
