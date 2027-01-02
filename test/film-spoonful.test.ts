import { expect, test } from "bun:test";
import { join } from "node:path";
import { Box3, Mesh, LatheGeometry } from "three";
import { glassShape } from "../src/things/kit/glassware";
import { lines as recorded } from "../scripts/film/spoonful/voices";
import { readPart } from "../scripts/film/json/source";
import type {
	Cues,
	EpisodePart,
	Kit,
	Script,
	Sound,
	Timing,
	Vessel,
} from "../scripts/film/spoonful/parts";

const { forget } = await readPart<Kit>("works/spoonful/kit.json");
const { distantVial, flask, hangingBottle } = await readPart<Vessel>(
	"works/spoonful/vessel.json",
);
const { allBreak, breaksToo, chainsBreak, firstBreaks, wallsBreak } =
	await readPart<Cues>("works/spoonful/cues.json");
const { episode } = await readPart<EpisodePart>("works/spoonful/episode.json");
const { credit, scenes, title } = await readPart<Script>(
	"works/spoonful/script.json",
);
const { effects, pieces, urlOf } = await readPart<Sound>(
	"works/spoonful/sound.json",
);
const { at, beats, close, cover, duration, line } = await readPart<Timing>(
	"works/spoonful/timing.json",
);

const said = scenes.flatMap(({ lines }) => lines);

test("台本の全行を録り、大ぜいの行は同じ言葉をその人数の声で録る", () => {
	const leads = recorded.filter(({ id }) => !id.includes("+"));
	expect(leads.map(({ id, text }) => [id, text])).toEqual(
		said.map(({ id, text }) => [id, text]),
	);
	for (const { id, read, file } of recorded) {
		const lead = leads.find((it) => it.id === id.split("+")[0])!;
		expect(read).toBe(lead.read);
		if (id !== lead.id) expect(file).not.toBe(lead.file);
	}
});
test("断りは最後の字幕だけに置き、題と終わりに間がある", () => {
	expect(said.some(({ text }) => text === credit)).toBe(false);
	expect(episode.title).toBe(title);
	expect(episode.scenes.flatMap(({ lines }) => lines)).toHaveLength(
		said.length,
	);
	expect(beats[0]!.spoken).toBeGreaterThan(cover);
	expect(close - line("12-3").stop).toBeGreaterThan(10);
	expect(duration).toBeGreaterThan(12 * 60);
	expect(duration).toBeLessThan(20 * 60);
});
test("行は切れ目なく続き、場面が替わる所は声が1秒以上空く", () => {
	for (const [i, beat] of beats.entries()) {
		expect(at(beat.start).id).toBe(beat.id);
		expect(beat.stop).toBeLessThanOrEqual(beat.end);
		const before = beats[i - 1];
		if (!before) continue;
		expect(beat.start).toBe(before.end);
		if (before.scene !== beat.scene)
			expect(beat.spoken - before.stop).toBeGreaterThan(1);
	}
});
test("曲と効果音は、映像の中に収まり、録音がある", async () => {
	for (const { name, from, to } of pieces) {
		expect(to - from).toBeGreaterThan(2.5);
		expect(to).toBeLessThanOrEqual(duration);
		expect(
			await Bun.file(
				join(import.meta.dir, `../works/spoonful/music/${name}.mp3`),
			).exists(),
		).toBe(true);
	}
	for (const [i, { from }] of pieces.slice(1).entries())
		expect(from).toBeGreaterThanOrEqual(pieces[i]!.to - 0.1);
	for (const { at: when, of } of effects) {
		expect(when).toBeGreaterThanOrEqual(0);
		expect(when).toBeLessThan(close);
		expect(await Bun.file(urlOf(of)).exists()).toBe(true);
	}
});
test("かべがはじける所には、いつも音があり、その前と、大事な言葉には曲がない", () => {
	const pops = effects.filter(({ of }) => of === "pops").map((it) => it.at);
	expect(pops).toEqual([
		...wallsBreak,
		firstBreaks,
		...chainsBreak,
		breaksToo,
		...allBreak,
	]);
	const quiet = (time: number) =>
		pieces.every(({ from, to }) => time < from || time > to);
	expect(quiet(firstBreaks)).toBe(true);
	expect(quiet(breaksToo)).toBe(true);
	for (const id of ["6-5", "7-6", "9-5", "11-5"])
		expect(quiet((line(id).spoken + line(id).stop) / 2)).toBe(true);
});

test("台のビーカー・試薬瓶・三角フラスコを空にしても、指定した液面へ戻る", () => {
	for (const [kind, size, share] of [
		["beaker", 0.17, 0.5],
		["jar", 0.2, 0.42],
		["cone", 0.24, 0.42],
	] as const) {
		const item = flask(kind, size, 0xb0823f, share, 0, 0.7, {
			graduations: false,
		});
		const surface = size * share;
		expect(item.set(surface, 3)).toBeCloseTo(surface, 10);
		expect(item.bottom).toBeGreaterThan(0);
		expect(item.set(0, 8)).toBe(item.bottom);
		expect(item.set(surface, 3)).toBeCloseTo(surface, 10);
		expect(item.radiusAt(surface)).toBeLessThan(item.radius);
		if (kind === "cone")
			expect(item.radiusAt(surface)).toBeLessThan(item.radiusAt(surface / 2));
		forget(item.root);
	}
});

test("逆さの抽出瓶と点滴瓶は、液面から下の口まで液がある", () => {
	for (const [height, radius, air] of [
		[0.24, 0.04, 0.04],
		[0.255, 0.052, 0.105],
	] as const) {
		const hook = hangingBottle(height, radius, air, 0xc9cdbd, 0.36);
		hook.updateMatrixWorld();
		const water = hook.children.find(
			(node) => node instanceof Mesh && node.geometry instanceof LatheGeometry,
		)!;
		const box = new Box3().setFromObject(water, true);
		expect(box.max.y).toBeCloseTo(-air, 7);
		expect(box.min.y).toBeCloseTo((-height * 0.072) / 0.075, 7);
		expect(box.max.x).toBeLessThan(radius);
		forget(hook);
	}
});

test("工場の遠景には栓の天面があり、手前の一本と同じ高さまで薬が入る", () => {
	const shape = glassShape({ kind: "vial" });
	const { wall, water, stopper } = distantVial(0.94);
	const high = shape.measure.heightAt(47);
	const body = wall.parameters.points;
	expect(Math.max(...body.map((p) => p.y))).toBeCloseTo(shape.height, 7);
	expect(body.filter((p) => p.y === 0)).toHaveLength(1);
	expect(water.parameters.points.at(-1)!.y).toBeCloseTo(high, 7);
	expect(stopper.parameters.points.at(-1)!.x).toBe(0);
	expect(stopper.parameters.points.at(-1)!.y).toBeCloseTo(
		shape.height + 0.012,
		7,
	);
	for (const g of [wall, stopper, water]) {
		expect(g.getAttribute("normal").array.every(Number.isFinite)).toBe(true);
		g.dispose();
	}
});
