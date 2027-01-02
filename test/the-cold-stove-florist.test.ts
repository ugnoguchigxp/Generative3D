import { test, expect } from "bun:test";
import { makeAnimal } from "../src/animals/animal";
import { readAnimalBank } from "../src/animals/model";
import {
	BONE_COUNT,
	BONE_INDEX as B,
	rotateBoneChain,
} from "../src/animals/rig";
import { settled } from "../src/animals/asked";
import type { PersonNow } from "../src/play";
import { lines } from "../scripts/film/the-cold-stove-florist/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import roles from "../works/the-cold-stove-florist/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Cat,
	Cue,
	DeskWork,
	EpisodePart,
	LensName as Lens,
	Motion,
	Performance,
	RecordPart,
	Script,
	Shop,
	Timing,
	Track,
} from "../scripts/film/the-cold-stove-florist/parts";

const { tabby, floristCat } = await readPart<Cat>(
	"works/the-cold-stove-florist/cat.json",
);
const { drawIn, seven, shy, slipPoint } = await readPart<DeskWork>(
	"works/the-cold-stove-florist/desk-work.json",
);
const { episode } = await readPart<EpisodePart>(
	"works/the-cold-stove-florist/episode.json",
);
const { air, cold, coldFoot, jump, landX, rim, stoveX } =
	await readPart<Motion>("works/the-cold-stove-florist/motion.json");
const { records } = await readPart<RecordPart>(
	"works/the-cold-stove-florist/record.json",
);
const { performance } = await readPart<Performance>(
	"works/the-cold-stove-florist/performance.json",
);
const { J, S } = await readPart<Script>(
	"works/the-cold-stove-florist/script.json",
);
const { beats, caption, cuts, duration, fps, freeze, marks, shotAt } =
	await readPart<Timing>("works/the-cold-stove-florist/timing.json");
const { clips } = await readPart<Track>(
	"works/the-cold-stove-florist/track.json",
);

test("the florist and mentor retain the original two portraits", () => {
	// Hash of the two complete portraits inherited from the removed JSON tale.
	expect(Bun.hash(JSON.stringify(roles)).toString(16)).toBe("ab6f82cc7976d11");
	expect(episode.title).toBe("うまくいく方法だけでは、危ない");
});

test("voice files, captions, scene changes and the silent credit use one clock", async () => {
	expect(clips).toHaveLength(lines.length);
	expect(episode.scenes.flatMap((s) => s.lines).map((l) => l.text)).toEqual(
		lines.map((l) => l.text),
	);
	expect(episode.scenes.at(-1)!.to).toBe(duration);
	expect(duration - freeze).toBe(12);
	expect((duration * fps) % 1).toBe(0);
	const [title] = beats;
	expect(title).toMatchObject({ view: "title", start: 0, end: 5 });
	let last = title!.end,
		scene = title!.scene;
	for (const [i, b] of beats.filter((b) => b.text).entries()) {
		const { take, start } = b.speech!;
		expect(take.view).toBe(lines[i]!.view);
		expect(Bun.file(take.url).name).toBe(lines[i]!.file);
		expect(take.offset + take.seconds).toBeLessThanOrEqual(
			secondsOfMp3(await Bun.file(take.url).bytes())! + 0.00001,
		);
		expect(start - last).toBeGreaterThanOrEqual(b.scene === scene ? 0 : 1);
		expect(start - last).toBeLessThanOrEqual(5);
		last = start + take.seconds;
		scene = b.scene;
		expect(last).toBeLessThan(b.end);
		const seen = new Set<string>();
		for (let f = Math.ceil(start * fps); f < last * fps; f++)
			seen.add(caption(shotAt(f)));
		expect([...seen].join("").replaceAll(/\s/g, "")).toBe(
			b.text.replaceAll(/\s/g, ""),
		);
	}
	expect(beats.at(-1)!.text).toBe("今のところは。");
	expect(last).toBeLessThan(freeze);
	let end = 0;
	for (const c of cuts) {
		expect(c.from).toBe(end);
		expect(c.to).toBeGreaterThan(c.from);
		expect(shotAt(c.from).lens).toBe(c.lens);
		expect(shotAt(c.to - 1).lens).toBe(c.lens);
		end = c.to;
	}
	expect(freeze * fps - end).toBeLessThan(3);
	expect(caption(shotAt(freeze * fps))).toBe("");
});

test("the same raised finger starts hesitant and returns with the speaker looking up", () => {
	const at = (cue: Cue, seconds: number, role: typeof J | typeof S) => {
		const b = shotAt(Math.round((marks[cue].start + seconds) * fps));
		const part: PersonNow = { at: [0, 0], yaw: 0 };
		return { lens: b.lens, body: performance(b, role, part), part };
	};
	const listening = at("howMany", 4.33, S);
	expect(listening.lens).toBe("two");
	expect(listening.part.gesture?.how).toBe("listen");
	expect(listening.body.lean).toBeGreaterThan(0.12);
	const first = at("once", 0.5, J);
	expect(first.lens).toBe("worry");
	expect(first.body.one).toBe(1);
	expect(first.body.lift).toBe(0);
	expect(at("once", 1.08, J).body.lift).toBeGreaterThan(0.2);
	const last = at("now", 0.5, J);
	expect(last.lens).toBe("smile");
	expect(last.body.one).toBe(1);
	expect(last.body.lift).toBeGreaterThan(0.2);
	expect(at("now", 2.1, J).body.one).toBe(0);
	expect(at("once", 0.5, J)).toEqual(first);
	expect(at("sugar", 3.45, J).part.gesture?.how).toBe("face-palm");
	expect(at("different", 0.74, J).body.one).toBe(0);
	const junior = at("send", 1.95, J);
	expect(junior.lens).toBe("two");
	expect(junior.part.gesture?.how).toBe("fist-pump");
	expect(at("send", 1.95, S).part.gesture?.how).toBe("clap");
});

const animals = Bun.file(
	new URL("../src/animals/assets/animals.bin", import.meta.url),
);
test("the cat pushes off the lid, lands forepaws first and hesitates on returning", async () => {
	const bank = readAnimalBank(await animals.bytes());
	const cat = makeAnimal(bank, settled(floristCat), {
		applyPose: false,
		includePieces: true,
	});
	expect(cat.settled.species).toBe("cat");
	expect(cat.rest.head.length).toBe(3 * BONE_COUNT);
	const draw = tabby(cat);
	expect(jump(-3).sit).toBe(1);
	expect(draw(0, false).feet[1]).toBeCloseTo(rim);
	expect(jump(0).x).toBe(stoveX);
	expect(jump(air).x).toBeCloseTo(landX);
	const dt = 1 / fps;
	for (let f = 1; f < air * fps; f++) {
		const t = f * dt;
		expect(
			(jump(t + dt).y - 2 * jump(t).y + jump(t - dt).y) / dt ** 2,
		).toBeCloseTo(-9.81);
		expect(Math.min(...draw(t, false).feet)).toBeGreaterThan(0);
	}
	const contact = draw(air, false);
	for (const i of [0, 2]) {
		expect(contact.feet[i]).toBeCloseTo(0);
		expect(contact.feet[i + 1]).toBeGreaterThan(0.08);
	}
	for (const y of draw(air + 0.14, false).feet) expect(y).toBeCloseTo(0);
	for (let f = 0; f <= 8; f++) {
		const { frame, feet } = draw(air + f / fps, false);
		const { positions } = rotateBoneChain(cat.rest, frame.rotations);
		for (const [i, shoulder] of [B.upper_arm_l, B.upper_arm_r].entries()) {
			expect(feet[i * 2]).toBeCloseTo(0, 5);
			const elbow = positions[(shoulder + 1) * 3 + 1]! + frame.rootOffsetY;
			expect(elbow).toBeGreaterThan(0.05);
		}
	}
	const halt = draw(3.65, true);
	expect(halt.x).toBeLessThan(draw(1, true).x);
	expect(halt.feet[0]).toBeGreaterThan(0.07);
	expect(halt.feet[2]).toBeCloseTo(0);
	expect(draw(6.8, true).x).toBeGreaterThan(halt.x + 0.6);
	expect(draw(air, false)).toEqual(contact);
	expect(marks.learn.start - marks.flight.start).toBeGreaterThan(air + 1);
	// Measure the skinned rig's joints against the independent path of each paw.
	for (let f = 0; f <= 6.86 * fps; f++) {
		const t = f / fps;
		const { frame, feet, pos, yaw } = draw(t, true);
		const { positions } = rotateBoneChain(cat.rest, frame.rotations);
		const body = cold(t);
		const limbs = [B.upper_arm_l, B.thigh_l, B.upper_arm_r, B.thigh_r];
		for (const [i, limb] of limbs.entries()) {
			const foot = coldFoot(body, i % 2 === 0, i < 2 ? -1 : 1);
			const p = 3 * (limb + 3),
				x = positions[p]!,
				z = positions[p + 2]!;
			expect(feet[i]).toBeCloseTo(foot.y, 5);
			expect(pos[0] + x * Math.cos(yaw) + z * Math.sin(yaw)).toBeCloseTo(
				body.x + foot.x * Math.cos(body.yaw) + foot.z * Math.sin(body.yaw),
				5,
			);
			expect(pos[2] - x * Math.sin(yaw) + z * Math.cos(yaw)).toBeCloseTo(
				0.062 + foot.z * Math.cos(body.yaw) - foot.x * Math.sin(body.yaw),
				5,
			);
		}
	}
});

test("stepping back and turning preserve planted paw positions in the room", () => {
	const point = (t: number, front: boolean, side: number) => {
		const state = cold(t),
			{ x, y, z } = coldFoot(state, front, side),
			c = Math.cos(state.yaw),
			s = Math.sin(state.yaw);
		return { x: state.x + x * c + z * s, y, z: z * c - x * s };
	};
	for (let f = 0; f <= 6.86 * fps; f++) {
		let down = 0;
		for (const front of [true, false])
			for (const side of [-1, 1]) {
				const a = point(f / fps, front, side);
				expect(a.y).toBeGreaterThanOrEqual(0);
				if (a.y > 1e-9) continue;
				down++;
				const b = point((f + 1) / fps, front, side);
				if (b.y > 1e-9) continue;
				expect(b.x).toBeCloseTo(a.x, 7);
				expect(b.z).toBeCloseTo(a.z, 7);
			}
		expect(down).toBeGreaterThanOrEqual(2);
	}
});

test("the records actually painted on the desk show the missing trials and the two corrections", () => {
	const text: string[] = [];
	const ink = {
		fillText(s: string) {
			text.push(s);
		},
		fillRect() {},
		beginPath() {},
		ellipse() {},
		stroke() {},
	};
	const panel = { ink, tex: {} };
	const update = records({ sheet: panel, screen: panel } as unknown as Shop);
	function read(lens: Lens) {
		text.length = 0;
		const cut = cuts.find((c) => c.lens === lens)!;
		update(shotAt(cut.to - 1));
		return text.join(" ");
	}
	const empty = read("blank");
	expect(empty).toContain(
		"手入力 20分 15分 12分 10分 音声 25分 試さなかった日",
	);
	expect(read("typo")).toContain("砂糖 様");
	expect(read("count")).toContain("50 本");
	expect(read("fixed")).toContain("佐藤 様 バラ 15 本");
	expect(read("compare")).toContain("手入力 6分 4分 10分 音声 3分 9分 12分");
	expect(read("seven")).toContain("併用 3分 4分 7分");
	expect(read("correct")).toContain("佐藤 様 バラ 15 本");
	expect(read("sent")).toContain("送信しました ４軒分　  18:29");
	expect(read("blank")).toEqual(empty);
});

test("the cold paw comes before the caption and the wordless decision", () => {
	const at = (view: Cue, t: number) =>
		shotAt(Math.round((marks[view].start + t) * fps));
	expect(duration).toBeLessThan(185);
	expect(at("cold", 3.65).lens).toBe("shun");
	expect(caption(at("cold", 3.65))).toBe("すっかり冷たくなったストーブにも、");
	expect(at("cold", 4.48).lens).toBe("hover");
	expect(shy(4.48).length()).toBeLessThan(0.05);
	expect(shy(5).length()).toBeGreaterThan(0.15);
	expect(caption(at("cold", 5.31))).toBe("二度と座らない。");
	expect(caption(at("seven", 1.55))).toBe("読み返して……よし。");
	expect(caption(at("seven", 2.42))).toBe("七分！");
	expect(at("me", 1.4).lens).toBe("take");
	expect(at("me", 2.52).lens).toBe("decide");
	expect(marks.me.speech).toBeUndefined();
	expect(marks.me.end - marks.me.start).toBeGreaterThan(3);
	expect(drawIn(0).x).toBe(drawIn(0.86).x);
	expect(drawIn(1.5).x).toBeLessThan(drawIn(0.86).x);
	expect(drawIn(2.16).x).toBeLessThan(drawIn(0.86).x - 0.15);
	expect(drawIn(2.16)).toEqual(drawIn(10));
});
test("the paper bends without stretching and the nib lifts only after the last stroke", () => {
	for (let i = 0; i <= 36; i++) {
		const t = 1.56 + i / fps;
		const edge = slipPoint(0, 0, t);
		expect(edge.z).toBeCloseTo(-0.132, 6);
		expect(edge.y).toBeCloseTo(0.003, 6);
		let p = edge,
			length = 0;
		for (let j = 1; j <= 36; j++) {
			const next = slipPoint(0, j / 36, t);
			length += next.distanceTo(p);
			expect(next.y).toBeGreaterThanOrEqual(0.0029);
			p = next;
		}
		expect(length).toBeCloseTo(0.264, 4);
	}
	expect(slipPoint(0, 1, 2.27).y).toBeGreaterThan(0.24);
	expect(slipPoint(0, 1, 3).z).toBeCloseTo(-0.396);
	expect(seven(0.93).lift).toBeGreaterThan(0.01);
	expect(seven(1.17)).toMatchObject({ x: 1172, y: 710, lift: 0 });
	expect(seven(1.55)).toMatchObject({ x: 1221, y: 707, lift: 0 });
	expect(seven(2.17)).toMatchObject({ x: 1190, y: 773, lift: 0 });
	expect(seven(2.4).lift).toBeGreaterThan(0.02);
});
