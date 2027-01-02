import { expect, test } from "bun:test";
import { Group, Vector3, Box3, Raycaster } from "three";
import { fossilFile } from "../scripts/film/bernissart/fossil";
import { lines } from "../scripts/film/bernissart/voices";
import { hand, skeleton } from "../film/iguanodon/skeleton";
import { dinosaur } from "../film/iguanodon/animal";
import { landings, speed, strideTime } from "../film/iguanodon/stride";
import lengths from "../works/bernissart/lengths.json" with { type: "json" };
import { readPart } from "../scripts/film/json/source";
import type {
	Cuts,
	EpisodePart,
	Exhibits,
	Main,
	Pick,
	Script,
	Timing,
	Titles,
} from "../scripts/film/bernissart/parts";

const { default: film } = await readPart<Main>("works/bernissart/main.json");
const { episode } = await readPart<EpisodePart>(
	"works/bernissart/episode.json",
);
const { beats, beatAt, moment, speaking } = await readPart<Timing>(
	"works/bernissart/timing.json",
);
const { cutAt, cuts, forestElapsed, forestPause, landingTime } =
	await readPart<Cuts>("works/bernissart/cuts.json");
const { numberedFingers } = await readPart<Titles>(
	"works/bernissart/titles.json",
);
const { credit } = await readPart<Script>("works/bernissart/script.json");
const { puzzlePose } = await readPart<Exhibits>(
	"works/bernissart/exhibits.json",
);
const { pickaxe, swing } = await readPart<Pick>("works/bernissart/pick.json");

test("つるはしは振り下ろしたあとに画面下へ退き、戻しても同じ姿勢になる", () => {
	const tool = pickaxe(new Group());
	const tip = (t: number) => {
		swing(tool, t);
		return new Box3().setFromObject(tool, true).max;
	};
	const raised = tip(0);
	const strike = tip(0.356);
	const lowered = tip(1);
	expect(strike.y).toBeLessThan(raised.y);
	expect(lowered.y).toBeLessThan(0.9);
	expect(tip(0.356).distanceTo(strike)).toBeLessThan(1e-8);
});

test("台本の99行を順に、声と再生画面に渡す。出典は最後の字幕だけ", async () => {
	const script = await Bun.file("works/bernissart/screenplay.md").text();
	const speech = Array.from(
		script.matchAll(/^\*\*(.+?)\*\*「(.+)」$/gm),
		(r) => [r[1], r[2]],
	);
	expect(speech).toHaveLength(99);
	const sheet = await Bun.file("works/bernissart/shots.md").text();
	expect(
		sheet.split("\n").filter((line) => /^\|\d\d:/.test(line)),
	).toHaveLength(cuts.length);
	const spoken = sheet
		.split("\n")
		.flatMap((line) =>
			Array.from(
				(line.split("|")[5] ?? "").matchAll(/「([^」]+)」/g),
				(m) => m[1],
			),
		);
	expect(spoken).toEqual(lines.map((l) => l.text));
	expect(Object.keys(lengths)).toEqual(lines.map((l) => l.id));
	expect(speech).toEqual(lines.map((l) => [l.who, l.text]));
	expect(episode.scenes).toHaveLength(12);
	expect(
		episode.scenes.flatMap((s) => s.lines.map((l) => [l.who, l.text])),
	).toEqual(speech);
	expect(new Set(beats.map((b) => b.id)).size).toBe(beats.length);
	expect(episode.scenes.at(-1)!.to).toBe(film.duration);
	expect(script.trimEnd().endsWith(credit)).toBe(true);
	expect(lines.at(-1)!.id).toBe("last");
	expect(beatAt(film.duration - 0.05).speech).toBeUndefined();
});

test("全コマに構図が一つある。角を外す手から、声が終わる前にリクの反応へ切る", () => {
	let frame = 0;
	for (const shot of cuts) {
		expect(shot.start).toBe(frame);
		expect(shot.end).toBeGreaterThan(frame);
		expect(cutAt(frame / film.fps)).toBe(shot);
		expect(cutAt((shot.end - 1) / film.fps)).toBe(shot);
		frame = shot.end;
	}
	expect(frame).toBe(Math.round(film.duration * film.fps));
	expect(cutAt(moment("gold")).view).toBe("miner");
	const pickup = beatAt(moment("pull"));
	expect(cutAt(pickup.start).view).toBe("pair");
	expect(cutAt((pickup.start + pickup.end) / 2).view).toBe("pinch");
	const end = pickup.speech!.start + pickup.speech!.take.seconds;
	expect(cutAt(end - 1 / film.fps).view).toBe("boy");
	expect(cutAt(moment("answer") - 1 / film.fps).view).toBe("source");
	expect(cutAt(moment("answer")).view).toBe("boy");
	expect(cutAt(moment("read")).view).toBe("reverse");
	expect(cutAt(moment("out") - 1 / film.fps).view).toBe("reverse");
});

test("自分で札を作り、選び直し、最後に次の子に問いを返す", () => {
	for (const id of [
		"guess",
		"wrong",
		"correct",
		"answer",
		"read",
		"last",
	] as const)
		expect(beatAt(moment(id)).voice).toBe("リク");
	expect(beatAt(moment("guess")).text).toContain("鼻");
	expect(beatAt(moment("wrong")).text).toContain("左");
	expect(beatAt(moment("read")).text).toContain("左右の親指");
	expect(beatAt(moment("last")).text).toEndWith("何に使う？");
	expect(
		cuts
			.filter((c) => c.view === "reverse")
			.every((c) => c.start / film.fps >= moment("write")),
	).toBe(true);
});

test("声のない間は口を閉じ、途中から再生しても次の発声から口を動かす", () => {
	const b = {
		...beatAt(moment("pull")),
		speech: {
			start: 2,
			take: {
				seconds: 4,
				phrases: [
					[0.1, 1.4],
					[2, 3.5],
				],
			},
		},
	};
	expect(speaking(b, 2.5)?.since).toBeCloseTo(0.4);
	expect(speaking(b, 3.8)).toBeUndefined();
	expect(speaking(b, 4.5)).toEqual({ since: 0.5, long: 1.5 });
	expect(speaking(b, 5.7)).toBeUndefined();
	expect(speaking(b, 4.5)).toEqual({ since: 0.5, long: 1.5 });
	expect(
		speaking(beatAt(moment("silent")), moment("silent") + 1),
	).toBeUndefined();
	for (const line of beats) {
		if (!line.speech?.take.phrases) continue;
		const { start, take } = line.speech;
		let prior = 0;
		for (const span of take.phrases!) {
			const [begin, end] = span as [number, number];
			expect(begin).toBeGreaterThanOrEqual(prior);
			expect(end).toBeLessThanOrEqual(take.seconds);
			expect(speaking(line, start + (begin + end) / 2)?.long).toBeCloseTo(
				end - begin,
				5,
			);
			if (begin > prior)
				expect(speaking(line, start + (prior + begin) / 2)).toBeUndefined();
			prior = end;
		}
		expect(prior).toBeGreaterThan(0);
	}
});
test("手紙は予想の一文。三種類の名前をくくってから、とげの問いに戻る", () => {
	const quote = beats.filter((b) => b.voice === "キュビエ" && b.speech);
	expect(quote.map((b) => b.id)).toEqual(["predict"]);
	expect(quote[0]!.text).toContain("一緒に見つかるでしょう");
	expect(beatAt(moment("before")).speech).toBeUndefined();
	expect(moment("lost") - moment("letter")).toBeLessThan(101);
});

test("発掘図を先に完成させない。両候補を3秒止め、A2を先に戻す", () => {
	for (const id of ["shuffle", "record", "plan", "unpack", "choose"] as const) {
		for (const t of [0, 0.25, 0.5, 0.75, 1]) {
			for (const i of [1, 4]) {
				const p = puzzlePose(id, t, i);
				expect(!p.visible || Math.abs(p.x) > 1.3).toBe(true);
			}
		}
	}
	const hold = beatAt(moment("choose"));
	expect(hold.speech).toBeUndefined();
	expect(hold.end - hold.start).toBe(3);
	for (const i of [1, 4]) {
		const p = puzzlePose("choose", 0, i);
		expect(p.visible && p.label).toBe(true);
		expect(puzzlePose("unpack", 1, i)).toEqual(p);
		expect(puzzlePose("choose", 1, i)).toEqual(p);
		expect(puzzlePose("restore", 0, i)).toEqual(p);
	}
	expect(puzzlePose("restore", 0.42, 1).x).toBeCloseTo(0);
	expect(Math.abs(puzzlePose("restore", 0.42, 4).x)).toBeGreaterThan(3);
	expect(puzzlePose("restore", 1, 4).x).toBeCloseTo(0);
});

test("答えの前に観客の考える時間を残し、場面をまたぐ声の間を1秒以上取る", () => {
	expect(episode.title).not.toContain("親指");
	expect(moment("strike")).toBe(5);
	expect(moment("answer") - moment("silent")).toBeGreaterThanOrEqual(2.6);
	expect(beatAt(moment("silent") + 1).text).toBe("");
	const fingers = beatAt(moment("fingers"));
	const numbers = Array.from({ length: 101 }, (_, i) =>
		numberedFingers(fingers, i / 100),
	);
	expect([...new Set(numbers)]).toEqual([0, 1, 2, 3, 4]);
	expect(numberedFingers(fingers, 0.43)).toBe(0);
	expect(numberedFingers(beatAt(moment("silent")), 1)).toBe(4);
	expect(numberedFingers(beatAt(moment("place")), 0.5)).toBe(5);
	expect(beats.find((b) => b.text.includes("親指"))?.id).toBe("answer");
	let previous = 0,
		scene = 0;
	for (const b of beats) {
		expect(beatAt(b.start).id).toBe(b.id);
		expect(b.end * film.fps).toBeCloseTo(Math.round(b.end * film.fps));
		if (!b.speech) continue;
		const { start, take } = b.speech;
		expect(start - previous).toBeGreaterThanOrEqual(
			scene === b.scene ? 0.2 : 1,
		);
		previous = start + take.seconds;
		scene = b.scene;
		expect(previous).toBeLessThanOrEqual(b.end);
	}
});

test("両手のとげは鏡映。しっぽは、立てたまま伸ばすと地面の下に出る", () => {
	const g = new Group();
	const a = hand(g, 1),
		b = hand(g, -1);
	// The wrist mirrors the entire hand, including the thumb. Update its
	// world matrix before measuring the spike alone without a render pass.
	g.updateMatrixWorld(true);
	const centre = (p: Group) =>
		new Box3().setFromObject(p).getCenter(new Vector3());
	expect(centre(a.spike).x).toBeGreaterThan(0.2);
	expect(centre(b.spike).x).toBeCloseTo(-centre(a.spike).x);
	expect(new Box3().setFromObject(b.spike, true).max.x).toBeLessThan(0);
	const model = skeleton(g);
	const end = (angle: number, bend: number) => {
		model.pose(angle, bend);
		// The corner of a rotated bounding box can reach below the actual vertices.
		return new Box3().setFromObject(model.g, true).min.y;
	};
	expect(end(0.76, 0)).toBeLessThan(-1);
	expect(Math.abs(end(0, 0))).toBeLessThan(0.01);
	expect(Math.abs(end(0.76, -0.76))).toBeLessThan(0.01);
});

test("頭骨を横から見ると側頭窓、眼窩、外鼻孔が貫通し、間には骨がある", () => {
	const mount = skeleton(new Group());
	const probe = new Raycaster();
	mount.g.updateMatrixWorld(true);
	const solid = (x: number, y: number) => {
		probe.set(new Vector3(x, y + 2.3, 1), new Vector3(0, 0, -1));
		return probe.intersectObject(mount.g).length > 0;
	};
	expect(solid(3.585, 0.49)).toBe(false);
	expect(solid(3.73, 0.49)).toBe(false);
	expect(solid(4.112, 0.38)).toBe(false);
	expect(solid(3.655, 0.49)).toBe(true);
	expect(solid(3.94, 0.41)).toBe(true);
	expect(solid(3.78, 0.24)).toBe(true);
});

test("全身骨格は左右の骨と腱を含めて圧縮後300 KB以内", async () => {
	const { bytes } = await fossilFile();
	expect(bytes.byteLength).toBeLessThanOrEqual(300_000);
});

test("歩行は同じ秒の姿に戻り、接地中の手足が地面を滑らない", () => {
	const animal = dinosaur(new Group(), "living");
	const points = (time: number) => {
		animal.g.position.x = speed * time;
		animal.walk(time);
		return animal.feet.map((f) => f.getWorldPosition(new Vector3()).toArray());
	};
	const a = points(0.39);
	points(2.38);
	expect(points(0.39)).toEqual(a);
	let contacts = 0;
	for (let frame = 0; frame < 48; frame++) {
		const before = points(frame / 24),
			after = points((frame + 1) / 24);
		for (const [i, [x, y]] of before.entries()) {
			if (y > 0.37201 || after[i]![1] > 0.37201) continue;
			expect(x).toBeCloseTo(after[i]![0], 6);
			contacts++;
		}
	}
	expect(contacts).toBeGreaterThan(100);
});

test("一歩目から暗転まで、足音と足跡が同じ脚の着地に合う", () => {
	const animal = dinosaur(new Group(), "living");
	const steps = landings(forestElapsed(moment("credit")));
	expect(forestPause).toBeGreaterThan(moment("uses"));
	expect(forestPause).toBeLessThan(moment("known"));
	expect(forestElapsed(moment("write"))).toBe(forestElapsed(forestPause));
	expect(forestElapsed(moment("out"))).toBe(forestElapsed(forestPause));
	const feet = (elapsed: number, index: number) => {
		const time = strideTime(elapsed);
		animal.g.position.x = speed * time;
		animal.walk(time);
		return animal.feet[index]!.getWorldPosition(new Vector3());
	};
	expect(strideTime(-1)).toBe(0);
	expect(strideTime(0)).toBe(0);
	expect(steps.some((s) => landingTime(s.at) < forestPause)).toBe(true);
	expect(steps.some((s) => landingTime(s.at) >= moment("out"))).toBe(true);
	for (const { at, near, front } of steps) {
		const atFilm = landingTime(at);
		expect(atFilm < forestPause || atFilm >= moment("out")).toBe(true);
		expect(forestElapsed(atFilm)).toBeCloseTo(at, 6);
		const index = (near ? 2 : 0) + (front ? 1 : 0);
		const point = feet(at, index);
		expect(feet(at - 0.1, index).y).toBeGreaterThan(point.y + 0.02);
		expect(point.y).toBeCloseTo(0.372, 6);
		expect(point.z).toBeCloseTo(near ? 0.56 : -0.56);
		expect(point.x).toBeCloseTo(
			speed * (strideTime(at) + 0.6) + (front ? 2.06 : 0),
			6,
		);
		expect(point.distanceTo(feet(at + 0.3, index))).toBeLessThan(0.000001);
	}
});
