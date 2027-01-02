import { expect, test } from "bun:test";
import type { Vector3 } from "three";
import type { Episode } from "../film/episode";
import { linesIn } from "../scripts/film/lines";
import { readPart } from "../scripts/film/json/source";

type Beat = { id: string; who: string; text: string; from: number; to: number };
type Shot = { n: number; from: number; to: number };
const { beats, cue, duration, fps, here, shots } = await readPart<{
	beats: Beat[];
	cue(n: number): Shot;
	duration: number;
	fps: number;
	here(t: number): Shot;
	shots: Shot[];
}>("works/raman/timing.json");
const { episode } = await readPart<{ episode: Episode }>(
	"works/raman/episode.json",
);

test("実験台のガラスはつまみを握っている間だけ動き、受け台に収まる", async () => {
	const { benchFilters } = await readPart<{
		benchFilters(kit: { box(): void; disc(): void }): {
			set(n: number, u: number): { handle: Vector3; grasp: number };
		};
	}>("works/raman/filters.json");
	const bench = benchFilters({ box() {}, disc() {} });
	for (const cut of [50, 67, 85]) {
		let previous = bench.set(cut, 0);
		for (let frame = 1; frame <= 100; frame++) {
			const current = bench.set(cut, frame / 100);
			if (current.handle.distanceTo(previous.handle) > 1e-6) {
				expect(previous.grasp).toBe(1);
				expect(current.grasp).toBe(1);
			}
			previous = current;
		}
		expect(previous.grasp).toBe(0);
	}
	const at = (cut: number, part: number) =>
		bench.set(cut, part).handle.toArray();
	expect(at(49, 1)).toEqual(at(50, 0));
	expect(at(50, 1)).toEqual(at(67, 0));
	expect(at(67, 1)).toEqual(at(69, 0));
	expect(at(85, 1)).toEqual(at(50, 1));
});

test("現行の台本にある117行を、そのまま同じ話者で収録と本編に渡す", async () => {
	const screenplay = await Bun.file("works/raman/screenplay.md").text();
	const spoken = Array.from(
		screenplay.matchAll(/^\*\*(語り|ラマン|クリシュナン)\*\*「(.*)」$/gm),
		([, who, text]) => ({ who: who!, text: text! }),
	);
	const words = ({ who, text }: { who?: string; text: string }) => ({
		who,
		text,
	});
	expect(spoken).toHaveLength(117);
	expect((await linesIn("works/raman"))?.map(words)).toEqual(spoken);
	expect(episode.scenes.flatMap(({ lines }) => lines.map(words))).toEqual(
		spoken,
	);
});

test("オープニングと144カットをシークでき、場を越えて台詞が重ならない", () => {
	expect(episode.scenes).toHaveLength(10);
	expect(shots).toHaveLength(145);
	expect(shots.at(-1)?.to).toBe(duration);
	for (const [index, shot] of shots.entries()) {
		expect(shot.from).toBe(index === 0 ? 0 : shots[index - 1]!.to);
		expect(here(shot.from).n).toBe(shot.n);
		expect(here(shot.to - 1 / fps).n).toBe(shot.n);
	}
	for (let i = 1; i < beats.length; i++)
		expect(beats[i]!.from).toBeGreaterThanOrEqual(beats[i - 1]!.to);
	for (let i = 1; i < episode.scenes.length; i++) {
		const before = episode.scenes[i - 1]!;
		const after = episode.scenes[i]!;
		expect(after.from).toBe(before.to);
		expect(
			after.lines[0]!.from - before.lines.at(-1)!.to,
		).toBeGreaterThanOrEqual(1);
	}
});

test("共通の5秒の題を0秒から出して、2.6秒をサムネイルに使う", () => {
	const opening = cue(0);
	expect(opening.from).toBe(0);
	expect(opening.to).toBe(5);
	expect(episode.titleAt).toBe(2.6);
	expect(here(episode.titleAt!)).toBe(opening);
	expect(beats[0]!.from).toBeGreaterThanOrEqual(opening.to);
});

test("水、光、石の予想を待つ間と、最後の出典を語りから分ける", () => {
	for (const [n, minimum] of [
		[17, 7],
		[44, 3],
		[70, 4],
		[71, 4],
		[82, 5],
		[100, 2],
		[103, 4],
		[120, 6],
		[132, 6],
		[143, 3],
		[144, 10],
	] as const) {
		const shot = cue(n);
		expect(shot.to - shot.from).toBeGreaterThanOrEqual(minimum - 1e-7);
		expect(beats.some(({ from, to }) => from < shot.to && to > shot.from)).toBe(
			false,
		);
	}
	for (const [n, silence] of [
		[57, 2],
		[135, 2],
	] as const) {
		const { from } = cue(n);
		expect(
			beats.some((line) => line.from < from + silence && line.to > from),
		).toBe(false);
	}
	expect(beats.at(-1)?.text).toBe("光を見て、石の中に、水を探すんです。");
});
