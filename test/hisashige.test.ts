import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { Vector3 } from "three";
import {
	drops,
	GULPS,
	hisashige,
	level,
	ofDay,
	plateAt,
} from "../src/props/modelled/hisashige";
import {
	karakuri,
	lift,
	ONE,
	SEVEN,
	TWO,
} from "../src/props/modelled/karakuri";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { type Plays, playedAt, playing } from "../src/props/modelled/playing";
import { check, timetables } from "../src/play";
import { VOICE_REST } from "../src/play/timetable";
import { registered } from "../scripts/play/registered";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { saidIn } from "../scripts/sound/score";
import { scoreOf } from "../scripts/sound/score-of";
import { body } from "./play.fixture";

/** What each way to play it does, with any part to be asked for. */
const asPlays = <K extends string>(
	plays: Readonly<Record<K, Plays>>,
): Readonly<Record<K, Plays>> => plays;
const all = { ...karakuri, ...hisashige };
const names = Object.keys(all) as (keyof typeof all)[];
const fileAt = (name: string) =>
	join(import.meta.dir, "../src/props/modelled/assets", `${name}.glb`);
/** Each part of it, by its name, with where it begins and ends. */
async function partsOf(name: string) {
	await MeshoptDecoder.ready;
	const io = new NodeIO()
		.registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
		.registerDependencies({ "meshopt.decoder": MeshoptDecoder });
	const root = (await io.read(fileAt(name))).getRoot();
	return new Map(
		root.listNodes().map((node) => {
			const { min, max } = getBounds(node);
			return [
				node.getName(),
				{ node, min: new Vector3(...min), max: new Vector3(...max) },
			];
		}),
	);
}

const mechanisms = new Set([
	"dragonpump",
	"everlamp",
	"foldcandle",
	"icebowls",
	"lockdrawer",
	"mouselamp",
	"onecam",
	"papercam",
	"pickletubs",
	"sevencams",
	"springbox",
	"steamship",
	"stretchdial",
	"summersnow",
	"threetricks",
	"toolsword",
]);

test.each(names)(
	"%s has a Blender source, one GLB within budget, and all the parts that it moves",
	async (name) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/stage-props", `${name}.blend`),
		);
		expect(await source.exists()).toBe(true);
		const closeUp = ["bowdoll", "dollface", "yearclock"].includes(name);
		expect(Bun.file(fileAt(name)).size).toBeLessThanOrEqual(
			closeUp ? 100_000 : mechanisms.has(name) ? 50_000 : 20_000,
		);
		const parts = await partsOf(name);
		const model: Model = all[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			for (const part of Object.keys(model.plays?.[does] ?? {}))
				expect(parts.has(part)).toBe(true);
		}
	},
);

test("the hand of the archer is at the arrow, and takes that to the string", async () => {
	const { hit } = asPlays(karakuri.bowdoll.plays);
	const parts = await partsOf("bowdoll");
	const motion = playing(hit, [0, 0, 0]);
	// (Where the middle of the hand is in the file, with the arm stretched.)
	const grip = new Vector3(-0.535, 1.11, 0.34);
	expect(parts.get("fore")!.max.x).toBeCloseTo(grip.x + 0.04, 1);
	const nock = parts.get("arrow-0")!.min;
	const at = (part: string, place: Vector3) =>
		place.clone().applyMatrix4(motion.groups.get(part)!.matrixWorld);
	for (const t of [0.9, 1, 2, 2.2]) {
		motion.set(t);
		motion.object.updateMatrixWorld(true);
		const [hand, end] = [
			at("fore", grip),
			at(
				"arrow-0",
				new Vector3(nock.x, (nock.y + parts.get("arrow-0")!.max.y) / 2, 0.34),
			),
		];
		expect(Math.hypot(hand.x - end.x, hand.y - end.y)).toBeLessThan(0.05);
	}
});

test("its head goes just so whether it hits or not, and nothing in its face is a part of its own", async () => {
	const { hit, miss } = asPlays(karakuri.bowdoll.plays);
	for (let t = 0; t < 8; t += 0.1) {
		const [one, other] = [playedAt(hit.head!, t), playedAt(miss.head!, t)];
		expect([one.spin, one.turn]).toEqual([other.spin, other.turn]);
	}
	const { same } = asPlays(karakuri.dollface.plays);
	for (let t = 0; t < 8; t += 0.1) {
		const [one, other] = [
			playedAt(same["head-0"]!, t),
			playedAt(same["head-1"]!, t),
		];
		expect([one.spin, one.turn]).toEqual([other.spin, other.turn]);
	}
	const parts = await partsOf("dollface");
	expect([...parts.keys()].join(" ")).not.toMatch(/eye|brow|mouth|lip|lid/);
	const head = parts.get("head-0")!.node.getMesh();
	expect(head).not.toBeNull();
	expect(parts.get("head-1")!.node.getMesh()).toBe(head);
});

test("a board with one bump lifts the arm once in a round, one with two bumps twice; the seven are all different", () => {
	const times = (windows: typeof ONE) => {
		let many = 0;
		for (let i = 0; i < 720; i++)
			if (lift(windows, i / 720) < 0.5 && lift(windows, (i + 1) / 720) >= 0.5)
				many++;
		return many;
	};
	expect([times(ONE), times(TWO)]).toEqual([1, 2]);
	expect(new Set(SEVEN.map((it) => JSON.stringify(it))).size).toBe(7);
	const { one } = asPlays(karakuri.onecam.plays);
	for (let t = 0; t < 8; t += 0.05) {
		// A string can only be drawn: it goes down, and never up from where it hangs.
		const down = playedAt(one.string!, t).to[1];
		expect(down).toBeLessThanOrEqual(0.0001);
		if (down < -0.02) expect(playedAt(one.arm!, t).turn).toBeLessThan(0);
	}
});

test("the singing bird leaves its box still and the dancer rocks once per revolution of the wheel", async () => {
	const { old, become } = asPlays(hisashige.threetricks.plays);
	const parts = await partsOf("threetricks");
	expect(old["old-1"]).toBeUndefined();
	expect(playedAt(old.bird!, 0.4).turn).toBeCloseTo(5);
	const rotor = parts.get("wheel")!;
	const dancer = parts.get("dancer")!;
	for (const plays of [old, become]) {
		const [x, y] = plays.wheel!.about!;
		expect((rotor.min.x + rotor.max.x) / 2).toBeCloseTo(x, 2);
		expect((rotor.min.y + rotor.max.y) / 2).toBeCloseTo(y, 2);
		expect(dancer.min.y).toBeCloseTo(plays.dancer!.about![1], 2);
		expect(playedAt(plays.wheel!, 3).turn).toBeCloseTo(360);
		const angle = (t: number) => playedAt(plays.dancer!, t).spin;
		expect(angle(0.75)).toBeCloseTo(26);
		expect(angle(2.25)).toBeCloseTo(-26);
		expect(angle(3)).toBeCloseTo(0);
	}
	for (const part of ["bird", "wheel", "dancer"]) {
		const parent = become[part]!.with!;
		expect(parent).toBe(part === "bird" ? "old-1" : "old-2");
		expect(playedAt(become[parent]!, 14).size).toEqual([0, 0, 0]);
	}
});

test("each drop leaves the mouth and reaches the moving oil surface in both views", async () => {
	const parts = await partsOf("mouselamp");
	const drop = parts.get("drop-0")!;
	const oil = parts.get("oil")!;
	expect(oil.max.y).toBeCloseTo(level(0), 3);
	for (const plays of Object.values(asPlays(hisashige.mouselamp.plays))) {
		for (const [i, at] of drops.entries()) {
			const p = plays[`drop-${i}`]!;
			const release = playedAt(p, at);
			expect(drop.max.y + release.to[1]).toBeCloseTo(p.about![1], 2);
			const lands = playedAt(p, at + 0.3);
			expect(drop.min.y + lands.to[1]).toBeCloseTo(level(at), 3);
		}
	}
});

test("oil drips from the mouse only once air has gone in, and the dish does not run over", () => {
	expect(drops).toHaveLength(GULPS.length);
	for (const [i, at] of drops.entries()) expect(at).toBeGreaterThan(GULPS[i]!);
	const levels = Array.from({ length: 200 }, (_, i) => level(i * 0.05));
	for (const height of levels)
		expect(height).toBeLessThanOrEqual(level(0) + 1e-6);
	// It is at its lowest as the first air goes in, and as high as it was in the end.
	expect(level(GULPS[0]!)).toBeLessThan(level(0));
	expect(level(5.9)).toBeCloseTo(level(0), 6);
});

test("twelve plates stand about the dial, in summer far apart by day and near by night, in winter the other way", () => {
	const gaps = (season: number) =>
		Array.from(
			{ length: 12 },
			(_, k) => (k === 11 ? 360 : plateAt(k + 1, season)) - plateAt(k, season),
		);
	for (const season of [-1, 0, 1]) {
		const all = gaps(season);
		expect(all.reduce((sum, gap) => sum + gap, 0)).toBeCloseTo(360, 6);
		// (From noon till the sun goes down, the night, and from when it comes up till noon.)
		const [day, night] = [
			[...all.slice(0, 3), ...all.slice(9)],
			all.slice(3, 9),
		];
		for (const gap of day) expect(gap).toBeCloseTo(ofDay(season), 6);
		for (const gap of night) expect(gap).toBeCloseTo(60 - ofDay(season), 6);
	}
	expect(ofDay(1)).toBeGreaterThan(30);
	expect(ofDay(-1)).toBeLessThan(30);
	// The hand goes as fast in summer as it does in winter.
	const { summer, winter } = asPlays(hisashige.stretchdial.plays);
	for (const t of [0, 1, 2, 3])
		expect(playedAt(summer.hand!, t).turn).toBe(playedAt(winter.hand!, t).turn);
	expect(playedAt(summer["hour-1"]!, 5).turn).toBeGreaterThan(
		playedAt(winter["hour-1"]!, 5).turn,
	);
});

test("the works of the dial: the axle always goes the same way, the beetle as fast there and back, and the days with it", () => {
	const { inside } = asPlays(hisashige.stretchdial.plays);
	const at = (t: number) => ({
		axle: Math.abs(playedAt(inside.axle!, t).spin),
		beetle: playedAt(inside.beetle!, t).turn,
		plate: playedAt(inside["hour-1"]!, t).turn,
	});
	const year = Array.from({ length: 48 }, (_, k) => at(k / 4));
	for (const [k, now] of year.entries()) {
		expect(now.axle).toBeCloseTo((360 * k) / 48, 4);
		// So a tooth stays between the same two legs for as long as it pushes them.
		expect(now.beetle).toBeCloseTo(Math.min(now.axle, 360 - now.axle), 4);
		if (k === 0) continue;
		const before = year[k - 1]!;
		expect(Math.sign(now.plate - before.plate)).toBe(
			Math.sign(now.beetle - before.beetle),
		);
	}
});

/** Every second of the tale, as long as its voices are. */
async function told() {
	const raw = await Bun.file(
		join(import.meta.dir, "../scripts/play/tales/hisashige.json"),
	).json();
	const { heard } = await scoreOf("hisashige");
	const long = new Map<string, number>();
	for (const { name, events, voice } of saidIn(raw, heard)) {
		const spoken = await Bun.file(
			join(
				import.meta.dir,
				"../scripts/play/tales/hisashige/voices",
				`${name}.mp3`,
			),
		).bytes();
		for (const event of events)
			long.set(event, secondsOfMp3(spoken)! / (voice.pace ?? 1));
	}
	const judged = check(raw, registered);
	if (!judged.work) throw new Error(JSON.stringify(judged.faults));
	const tables = timetables(judged, registered, {
		bodies: Object.fromEntries(judged.work.cast.map(({ id }) => [id, body])),
		saying: (_, __, event) => long.get(event!)! + VOICE_REST,
	});
	const all = new Map(
		tables.flatMap(({ events }) => events.map((it) => [it.id, it] as const)),
	);
	return (event: string) => all.get(event)!;
}

test("the clock carries two separate orbits under a clear dome", async () => {
	const parts = await partsOf("yearclock");
	const clock = parts.get("clock")!;
	const glass = clock.node
		.getMesh()!
		.listPrimitives()
		.find((p) => p.getMaterial()?.getName() === "glow-clear");
	expect(glass).toBeDefined();
	const sun = parts.get("sun")!;
	const moon = parts.get("moon")!;
	expect(sun.max.y).toBeLessThan(moon.min.y);
	expect(moon.max.y).toBeLessThan(clock.max.y);
	const plays = asPlays(hisashige.yearclock.plays)[""];
	for (const name of ["sun", "moon"]) {
		const orbit = plays[name]!;
		expect(orbit.with).toBe("clock");
		expect(playedAt(orbit, 2).spin).not.toBe(playedAt(orbit, 0).spin);
	}
});

test("the clock turns the face to those who watch that is told of, and stands still meanwhile", async () => {
	const { clock } = asPlays(hisashige.yearclock.plays)[""];
	const at = await told();
	const shown = at("ten-thousand-years-1-show").from;
	// Which side of the clock each is (scripts/stage-props/hisashige.py): the west, the country, the week, the moon, the seasons, the date.
	for (const [i, side] of [1, 0, 5, 4, 3, 2].entries()) {
		const { from, to } = at(`ten-thousand-years-2-voice${i + 2}`);
		for (const t of [from, (from + to) / 2, to - 0.4])
			expect(playedAt(clock!, t - shown).spin).toBeCloseTo(
				60 * (side - 6 * Math.ceil((11 + i) / 6)),
				3,
			);
	}
});

test("the face looks up as one is asked about it, whether the arrow has hit or missed, and only later down", async () => {
	const { asks } = asPlays(karakuri.dollface.plays);
	const at = await told();
	const turned = (since: string, t: number) =>
		playedAt(asks["head-0"]!, t - at(since).from).turn;
	const hit = at("first-arrow-3-voice");
	expect(turned("first-arrow-3-show", hit.to)).toBeCloseTo(-20, 3);
	expect(turned("first-arrow-3-show", at("first-arrow-4-wait").to)).toBeCloseTo(
		-20,
		3,
	);
	const miss = at("second-arrow-2-voice");
	expect(turned("second-arrow-1-show2", miss.from)).toBeCloseTo(-20, 3);
	expect(
		turned("second-arrow-1-show2", at("second-arrow-3-voice").from),
	).toBeCloseTo(25, 3);
});

test("the ends of the thread are where its beads are, till it is straight", async () => {
	const plays = asPlays(hisashige.knotstring.plays)[""];
	const parts = await partsOf("knotstring");
	for (const t of [0.2, 1, 1.8, 2.4, 3, 3.45, 4, 4.6, 5.5, 7]) {
		const threads = [...parts.keys()].filter(
			(part) => /^knot-|^line$/.test(part) && playedAt(plays[part]!, t).seen,
		);
		expect(threads).toHaveLength(1);
		const end =
			parts.get(threads[0]!)!.max.x * playedAt(plays[threads[0]!]!, t).size[0];
		expect(Math.abs(1 + playedAt(plays["end-1"]!, t).to[0] - end)).toBeLessThan(
			0.05,
		);
	}
	expect(playedAt(plays.line!, 7).seen).toBe(true);
});

test("the bowl stands in the tub before its water freezes, from the edge to the middle", async () => {
	const plays = asPlays(hisashige.icebowls.plays)[""];
	const down = (t: number) => playedAt(plays.bowl!, t);
	expect(playedAt(plays.water!, 1)).toEqual(down(1));
	const ice = [0, 1, 2, 3].map((k) => {
		const from = plays[`ice-${k}`]!.keys.find(({ seen }) => seen)!.at;
		expect(playedAt(plays[`ice-${k}`]!, from - 0.1).seen).toBe(false);
		return from;
	});
	expect(ice).toEqual([...ice].sort((a, b) => a - b));
	expect(down(ice[0]! - 0.1).to).toEqual(down(60).to);
});

test("the town burns for as long as it is looked at, and the day after neither a house nor a flame stands", () => {
	const { burns, after } = asPlays(hisashige.townfire.plays);
	expect(playedAt(burns.posts!, 5).seen).toBe(false);
	expect(playedAt(after.houses!, 0).seen).toBe(false);
	for (let k = 0; k < 9; k++) {
		expect(playedAt(burns[`flame-${k}`]!, 20).size).not.toEqual(
			playedAt(burns[`flame-${k}`]!, 21).size,
		);
		expect(playedAt(after[`flame-${k}`]!, 0).seen).toBe(false);
	}
});

test("the wheel of the ship goes round its own axle, and the smoke leaves from over the funnel", async () => {
	const plays = asPlays(hisashige.steamship.plays)[""];
	const parts = await partsOf("steamship");
	const wheel = parts.get("wheel")!;
	const [x, y] = plays.wheel!.about!;
	expect((wheel.min.x + wheel.max.x) / 2).toBeCloseTo(x, 1);
	expect((wheel.min.y + wheel.max.y) / 2).toBeCloseTo(y, 1);
	expect(playedAt(plays.wheel!, 4.3).turn).toBeCloseTo(360, 4);
	const puff = parts.get("puff-0")!;
	const [over, top] = plays["puff-0"]!.about!;
	expect((puff.min.x + puff.max.x) / 2).toBeCloseTo(over, 1);
	expect((puff.min.y + puff.max.y) / 2).toBeCloseTo(top, 1);
	expect(playedAt(plays["puff-0"]!, 1).to[1]).toBeGreaterThan(0);
});

test("a paper box is put together in the order in which it is told: the pencil, the box, the bird, its foot", () => {
	const { builds } = asPlays(karakuri.papercam.plays);
	const first = (part: string) => {
		const { keys } = builds[part]!;
		return keys.find(({ at }) => at > 0)!.at;
	};
	const order = ["pencil", "bird", "foot"].map(first);
	expect(order).toEqual([...order].sort((a, b) => a - b));
	for (const part of ["pencil", "wheel", "bird", "foot"])
		expect(playedAt(builds[part]!, 30).to).toEqual([0, 0, 0]);
});
