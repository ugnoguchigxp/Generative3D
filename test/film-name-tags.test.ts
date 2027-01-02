import { expect, test } from "bun:test";
import { openingUmbrella } from "../film/umbrella";
import { score } from "../scripts/film/name-tags/music";
import lengths from "../works/name-tags/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	CutsC,
	CutsD,
	CutsG,
	Othello,
	Script,
	Timing,
} from "../scripts/film/name-tags/parts";

const { cuts } = await readPart<Cuts>("works/name-tags/cuts.json");
const { SNAP } = await readPart<CutsC>("works/name-tags/cuts-c.json");
const { raise } = await readPart<CutsD>("works/name-tags/cuts-d.json");
const { ALONE, offers, OPENS7, RISE7, TAKEN } = await readPart<CutsG>(
	"works/name-tags/cuts-g.json",
);
const { game, swayed } = await readPart<Othello>(
	"works/name-tags/othello.json",
);
const { scenes } = await readPart<Script>("works/name-tags/script.json");
const { beats, duration, off, on, spoken } = await readPart<Timing>(
	"works/name-tags/timing.json",
);

test("台本の言葉が、画面と収録の言葉に一致する", async () => {
	const script = await Bun.file(
		new URL("../works/name-tags/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^(?:\*\*[^*]+\*\*)?「(.+)」$/gm)].map(
		(it) => it[1]!,
	);
	const said = scenes.flatMap(({ lines }) => lines.map(({ text }) => text));
	const plain = (all: string[]) => all.join("").replace(/\s/g, "");
	expect(plain(said)).toBe(plain(words));
	expect(Object.keys(lengths)).toEqual(beats.map(({ id }) => id));
});
test("カットは時刻の順で、短すぎず、終わりまで続く", () => {
	for (const [i, { at }] of cuts.entries()) {
		const next = cuts[i + 1]?.at ?? duration;
		expect(next - at).toBeGreaterThan(0.6);
	}
	expect(duration - spoken).toBeGreaterThan(10);
});
test("見る人が考える間と、割れる音の所には、曲を置かない", () => {
	for (const [from, to] of [
		[off("1-5") + 0.6, on("1-6")],
		[off("3-5") + 0.5, on("3-6") + 0.1],
		[off("4-3") + 0.5, on("4-4")],
		[off("6-6"), on("6-8") - 0.3],
		[on("7-14"), RISE7 + 1],
	] as const)
		for (const [name, , a, b] of score)
			expect(a < to && b > from, name).toBe(false);
	expect(score.some(([, , a, b]) => a < SNAP + 1 && b > SNAP - 1)).toBe(false);
	for (const [i, [name, , from, to]] of score.entries()) {
		expect(to - from, name).toBeGreaterThan(5);
		if (i) expect(from, name).toBeGreaterThanOrEqual(score[i - 1]![3]);
	}
});
test("オセロの盤は決まりどおりで、石を一つ裏返すと、打てる所が変わる", () => {
	const play = game();
	expect(new Set(play.record).size).toBe(play.record.length);
	expect(play.cells.filter(Boolean)).toHaveLength(4 + play.record.length);
	const { flip, from, to } = swayed(play);
	expect(play.cells[flip]).not.toBe(0);
	expect(play.cells[from]).toBe(0);
	expect(play.cells[to]).toBe(0);
	expect(from).not.toBe(to);
});
/** 髪までふくめた頭。撮影で測った、頭のまん中の高さと丸さ。 */
const HAIR = 0.05;
test("傘の布は、さす人の頭にも、さしかけられる人の頭にも、ふれない", () => {
	const shade = openingUmbrella({ stuff: "clay-red", trim: "cotton" });
	const steps = Array.from({ length: 21 }, (_, i) => i / 20);
	const clear = (ball: number, at: readonly [number, number, number]) =>
		expect(shade.clear(at, ball + HAIR)).toBeGreaterThan(0.02);
	for (const [open, over] of [
		...steps.map((u) => [u, 0] as const),
		...steps.map((u) => [1, u] as const),
	]) {
		raise({ shade }, [0, 0], 0, open, over);
		clear(0.135, [0, 1.82, 0.08]);
	}
	for (const u of steps) {
		const { grip, open, roll } = offers(OPENS7 + u * (TAKEN + 1.3 - OPENS7));
		shade.object.position.copy(grip);
		shade.object.rotation.set(0, 0, roll);
		shade.open(open);
		clear(0.129, [ALONE[0] - 0.1, 1.55, ALONE[1] - 0.05]);
	}
	// わたされた人は、自分の頭の上に、まっすぐさす。布のまん中が、頭から離れすぎない。
	const { grip } = offers(TAKEN + 1.3);
	expect(Math.hypot(grip.x - ALONE[0], grip.z - ALONE[1])).toBeLessThan(0.26);
	shade.dispose();
});
