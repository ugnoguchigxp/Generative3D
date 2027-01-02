/** What the tale of the wire that goes round a magnet has: what is seen has to go as it does in the world. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { NodeIO, type Root } from "@gltf-transform/core";
import {
	EXTMeshoptCompression,
	KHRMeshQuantization,
} from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { Box3, Color, Matrix4, Vector3 } from "three";
import { plungedAt } from "../src/play/chores";
import { faraday } from "../src/props/modelled/faraday";
import {
	ALONG,
	ARCS,
	BLOCKED,
	CROSSED,
	cutAt,
	CUTS,
	DIPPED,
	DRAWS,
	FOLLOWS,
	HEIGHTS,
	KICK,
	LEAP,
	leapt,
	LINGERS,
	LINKS,
	metAt,
	NEEDLES,
	OPENS,
	passedAt,
	PASSES,
	PLUNGE,
	RAISED,
	RING,
	ROUND,
	SLOWLY,
	SPARKLES,
	SPARKS,
	STOOD,
	STROKE,
	swelledAt,
	SWELLS,
	swung,
	TAPS,
	WAVES,
} from "../src/props/modelled/faraday-moving";
import {
	ASIDE,
	DRAWN,
	goneAt,
	LOOPS,
	LOWERS,
	MEETS,
	MET,
	metIn,
	metOut,
	reachedAt,
	SPIN,
	STRIKES,
	TURNS,
	WIDENS,
} from "../src/props/modelled/faraday-seen";
import { fileOf, type Model } from "../src/props/modelled/plans";
import { type Plays, playedAt } from "../src/props/modelled/playing";

/** What each way to play it does, with any part to be asked for. */
const asPlays = <K extends string>(
	plays: Readonly<Record<K, Plays>>,
): Readonly<Record<K, Plays>> => plays;
const names = Object.keys(faraday) as (keyof typeof faraday)[];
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
/** The box that it is in, and so much more on all sides. */
const grown = ({ min, max }: { min: Vector3; max: Vector3 }, by: number) =>
	new Box3(min.clone(), max.clone()).expandByScalar(by);
const middle = ({ min, max }: { min: Vector3; max: Vector3 }) =>
	min.clone().add(max).multiplyScalar(0.5);
const turnAt = (plays: Plays, part: string, t: number) =>
	playedAt(plays[part]!, t).turn;
/** All that is as high as that: where the edges of the shape go over that height. */
function edgesAt(
	{ node }: { node: ReturnType<Root["listNodes"]>[number] },
	high: number,
) {
	const to = new Matrix4().fromArray(node.getWorldMatrix());
	return node
		.getMesh()!
		.listPrimitives()
		.flatMap((it) => {
			const [places, indices] = [it.getAttribute("POSITION")!, it.getIndices()];
			const place = (i: number) =>
				new Vector3()
					.fromArray(places.getElement(indices ? indices.getScalar(i) : i, []))
					.applyMatrix4(to);
			const many = indices ? indices.getCount() : places.getCount();
			return Array.from({ length: many }, (_, i) => {
				const [a, b] = [place(i), place(i - (i % 3) + ((i + 1) % 3))];
				return (a.y - high) * (b.y - high) < 0
					? [a.clone().lerp(b, (high - a.y) / (b.y - a.y))]
					: [];
			}).flat();
		});
}

test.each(names)(
	"%s has a Blender source, one GLB of at most 20,000 bytes, and all the parts that it moves",
	async (name) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/stage-props", `${name}.blend`),
		);
		expect(await source.exists()).toBe(true);
		expect(Bun.file(fileAt(name)).size).toBeLessThanOrEqual(20_000);
		const parts = await partsOf(name);
		const model: Model = faraday[name];
		for (const does of model.of?.of ?? [""]) {
			expect(fileOf(name, { does })).toBe(name);
			for (const [part, { with: along }] of Object.entries(
				model.plays?.[does] ?? {},
			))
				for (const it of [part, along ?? part])
					expect(parts.has(it)).toBe(true);
		}
	},
);

test.each(names)(
	"%s: no second of what goes on comes before the one that is told before it",
	(name) => {
		const { plays: does = {} }: Model = faraday[name];
		for (const plays of Object.values(does))
			for (const { keys } of Object.values(plays))
				for (const [i, { at }] of keys.entries())
					if (i) expect(at).toBeGreaterThanOrEqual(keys[i - 1]!.at);
	},
);

test.each([
	["wiredance", "turns", "wire-live"],
	["circlepage", "runs", "runner-large"],
	["circlerises", "turns", "wire-live"],
	["needlering", "eight", "lap"],
	["horsering", "", "horse"],
	["coilneedle", "often", "bar"],
	["tuggedline", "tugs", "line"],
	["ringlines", "", "loop-1"],
	["radiowave", "", "wave-2"],
	["wheelhouse", "", "magnet"],
	["linestosigns", "goes-out", "wave-0"],
	["unseenlines", "swells", "line-4"],
	["followmagnet", "", "magnet"],
	["fantrain", "", "train"],
] as const)(
	"%s %s goes on for as long as anybody looks",
	(name, does, part) => {
		const plays: Readonly<Record<string, Plays>> = faraday[name].plays;
		const at = (t: number) => playedAt(plays[does]![part]!, t);
		const all = Array.from({ length: 60 }, (_, i) => at(80 + 0.1 * i));
		expect(all.some((it) => !Bun.deepEquals(it, all[0]))).toBe(true);
	},
);

test("with the current down and the north of the magnet up, all goes round with the clock as seen from above", async () => {
	// A needle lies along the round, its red end first, wherever it stands: from where north is (67.5 degrees) it goes by `swung`.
	for (let k = 0; k < NEEDLES; k++) {
		const place = -90 - (360 * k) / NEEDLES;
		const points = ((67.5 - swung(k)) * Math.PI) / 180;
		const at = (place * Math.PI) / 180;
		// (With the clock: from the front to the left.)
		expect(Math.cos(points)).toBeCloseTo(Math.sin(at), 6);
		expect(Math.sin(points)).toBeCloseTo(-Math.cos(at), 6);
		// Each of them has some way to go: none is there already, and none has to choose a side.
		expect(Math.abs(swung(k))).toBeGreaterThan(20);
		expect(Math.abs(swung(k))).toBeLessThan(160);
	}
	const wires = [
		asPlays(faraday.wiredance.plays).starts["wire-live"]!,
		asPlays(faraday.wiredance.plays).turns["wire-live"]!,
		asPlays(faraday.circlerises.plays).turns["wire-live"]!,
	];
	for (const wire of wires)
		expect(playedAt(wire, 12).spin).toBeGreaterThan(playedAt(wire, 11).spin);
	const { runner, large } = {
		runner: asPlays(faraday.circlepage.plays).blocked["runner-small"]!,
		large: asPlays(faraday.circlepage.plays).runs["runner-large"]!,
	};
	expect(playedAt(runner, 2).turn).toBeGreaterThan(playedAt(runner, 1).turn);
	expect(playedAt(large, 6).turn).toBeGreaterThan(playedAt(large, 5).turn);
	expect(
		playedAt(asPlays(faraday.horsering.plays)[""].horse!, 2).spin,
	).toBeGreaterThan(0);
	// The red end of the magnet, that is its north, is up where the wire goes.
	const parts = await partsOf("circlerises");
	const { node, min, max } = parts.get("stands")!;
	expect(max.y).toBeGreaterThan(parts.get("quick")!.max.y);
	const [upper, lower] = [new Color(0, 0, 0), new Color(0, 0, 0)];
	for (const it of node.getMesh()!.listPrimitives()) {
		const [places, colors] = [
			it.getAttribute("POSITION")!,
			it.getAttribute("COLOR_0")!,
		];
		const to = new Matrix4().fromArray(node.getWorldMatrix());
		for (let i = 0; i < places.getCount(); i++) {
			const { y } = new Vector3()
				.fromArray(places.getElement(i, []))
				.applyMatrix4(to);
			const color = new Color().fromArray(colors.getElement(i, []));
			if (y > min.y + 0.8 * (max.y - min.y)) upper.add(color);
			if (y < min.y + 0.2 * (max.y - min.y)) lower.add(color);
		}
	}
	expect(upper.r).toBeGreaterThan(upper.b);
	expect(lower.b).toBeGreaterThan(lower.r);
});

test("nothing goes round before the current flows, and the wire that glows is where the other was", () => {
	const { starts, waits } = asPlays(faraday.wiredance.plays);
	expect(playedAt(waits["wire-live"]!, 30).seen).toBe(false);
	for (const t of [0, 1.1]) {
		expect(playedAt(starts.wire!, t)).toMatchObject({ seen: true, spin: 0 });
		expect(playedAt(starts["wire-live"]!, t).seen).toBe(false);
	}
	expect(playedAt(starts.lead!, 0).turn).not.toBe(0);
	expect(playedAt(starts.lead!, 1.2).turn).toBe(0);
	expect(playedAt(starts.wire!, 1.2).seen).toBe(false);
	expect(playedAt(starts["wire-live"]!, 1.2)).toMatchObject({
		seen: true,
		spin: 0,
	});
	const at = (t: number) => playedAt(starts["wire-live"]!, t).spin;
	expect(at(20 + ROUND) - at(20)).toBeCloseTo(360, 3);
});

test("the wire that is drawn stops at the magnet that lies there, and goes on for ever round one that stands", async () => {
	const parts = await partsOf("circlepage");
	const { blocked, runs } = asPlays(faraday.circlepage.plays);
	const pole = new Vector3(0.74, 0.98, 0);
	const start = middle(parts.get("runner-small")!).setZ(0).sub(pole);
	const angle = (-BLOCKED * Math.PI) / 180;
	const stops = start
		.clone()
		.applyAxisAngle(new Vector3(0, 0, 1), angle)
		.add(pole);
	const { min, max } = parts.get("lying")!;
	const { min: from, max: to } = parts.get("runner-small")!;
	const wide = (to.y - from.y) / 2;
	expect(playedAt(blocked["runner-small"]!, 9).turn).toBe(BLOCKED);
	expect(stops.x).toBeGreaterThan(min.x);
	expect(stops.x).toBeLessThan(max.x);
	// It touches the bar (0.055 to either side) from below, and is not on it.
	expect(0.98 - 0.055 - stops.y - wide).toBeGreaterThan(-0.03);
	expect(0.98 - 0.055 - stops.y - wide).toBeLessThan(0.08);
	expect(playedAt(runs.lying!, 1).seen).toBe(false);
	const round = middle(parts.get("standing")!);
	expect([round.x, round.y]).toEqual([
		expect.closeTo(0, 2),
		expect.closeTo(0.98, 2),
	]);
	expect(playedAt(runs["runner-large"]!, 60).turn).toBeGreaterThan(360 * 25);
	// The magnet that lies there is gone just as the one that stands is seen, and only then does the wire go round.
	const { rights } = asPlays(faraday.circlepage.plays);
	for (const [t, lies] of [
		[0, true],
		[STOOD.till, true],
		[STOOD.till + 0.02, false],
	] as const)
		expect(playedAt(rights.lying!, t).seen).toBe(lies);
	expect(playedAt(rights.standing!, STOOD.till - 0.01).seen).toBe(false);
	expect(playedAt(rights.standing!, STOOD.till).seen).toBe(true);
	expect(playedAt(rights["runner-large"]!, STOOD.till).turn).toBe(0);
	expect(playedAt(rights["runner-large"]!, 60).turn).toBeGreaterThan(360 * 25);
});

test("the wire goes round right over the round on the page", async () => {
	const parts = await partsOf("circlerises");
	const rim = parts.get("rim")!;
	const wire = parts.get("wire-live")!;
	const [radius, reach] = [(rim.max.x - rim.min.x) / 2, wire.max.x];
	expect(reach).toBeLessThan(radius);
	expect(reach).toBeGreaterThan(radius * 0.6);
	expect(wire.min.y).toBeLessThan(parts.get("quick")!.max.y);
	const { rises: plays, turns } = asPlays(faraday.circlerises.plays);
	// The glass is up before anything is poured into it, and the wire comes when it is full.
	expect(playedAt(plays.rim!, 2).to[1]).toBeGreaterThan(0.4);
	expect(playedAt(plays.quick!, 3.2).seen).toBe(false);
	expect(playedAt(plays.quick!, 4.4).size[1]).toBe(1);
	expect(playedAt(plays.wire!, 4.4).seen).toBe(false);
	// It hangs there and does not move, for as long as anybody talks; what turns begins as that has ended.
	expect(playedAt(plays.wire!, 30)).toMatchObject({ seen: true, spin: 0 });
	expect(playedAt(plays["wire-live"]!, 30).seen).toBe(false);
	expect(playedAt(turns.rim!, 0).to).toEqual(playedAt(plays.rim!, 30).to);
	expect(playedAt(turns.wire!, 1.1)).toMatchObject({ seen: true, spin: 0 });
});

test("a magnet that lies in the coil does nothing; the needle leans while that goes in or out, to either side, and comes back", () => {
	const { lies, moves } = asPlays(faraday.coilneedle.plays);
	expect(lies.pointer).toBeUndefined();
	const lean = (t: number) => turnAt(moves, "pointer", t);
	expect(lean(PLUNGE.in)).toBe(0);
	expect(lean(PLUNGE.in + 0.16)).toBe(KICK);
	expect(lean(PLUNGE.in + 1.5)).toBe(0);
	expect(playedAt(moves.bar!, PLUNGE.in + STROKE).to[1]).toBe(0);
	expect(playedAt(moves.bar!, 3.5).to[1]).toBe(0);
	expect(lean(3.5)).toBe(0);
	expect(lean(PLUNGE.out + 0.16)).toBe(-KICK);
	expect(lean(PLUNGE.out + 1.5)).toBe(0);
});

test("at the ring the needle leans as the current comes and as it goes, and not while it flows", () => {
	const { joins, cuts } = asPlays(faraday.ringcoils.plays);
	for (const part of ["live", "core-live"]) {
		const flows = (plays: Plays, t: number) => playedAt(plays[part]!, t).seen;
		expect([0, 1, RING, 30].map((t) => flows(joins, t))).toEqual([
			false,
			false,
			true,
			true,
		]);
		expect([0, 1, RING, 30].map((t) => flows(cuts, t))).toEqual([
			true,
			true,
			false,
			false,
		]);
	}
	const lead = (plays: Plays, t: number) => turnAt(plays, "lead", t);
	expect(lead(joins, 0)).not.toBe(0);
	expect([lead(joins, RING), lead(joins, 30), lead(cuts, RING)]).toEqual([
		0, 0, 0,
	]);
	expect(lead(cuts, 30)).toBe(lead(joins, 0));
	for (const [plays, way] of [
		[joins, 1],
		[cuts, -1],
	] as const) {
		const lean = (t: number) => turnAt(plays, "pointer", t);
		expect(lean(RING + 0.16)).toBe(way * KICK);
		expect(lean(RING + LINGERS)).toBe(way * KICK);
		expect([lean(0), lean(RING), lean(RING + 2.3), lean(30)]).toEqual([
			0, 0, 0, 0,
		]);
	}
});

/** Where a place of that part has come to by then: the part's own way, and that of those that it goes with. */
function carried(plays: Plays, part: string, place: Vector3, t: number) {
	for (let it: string | undefined = part; it; it = plays[it]?.with) {
		if (!plays[it]) break;
		const { to, turn, spin } = playedAt(plays[it]!, t);
		const about = new Vector3(...(plays[it]!.about ?? [0, 0, 0]));
		place
			.sub(about)
			.applyAxisAngle(new Vector3(0, 0, 1), (-turn * Math.PI) / 180)
			.applyAxisAngle(new Vector3(0, 1, 0), (spin * Math.PI) / 180)
			.add(about)
			.add(new Vector3(...to));
	}
	return place;
}

test("the needle leans over for as long as a hand turns the plate, and goes back when that stops", async () => {
	const plays = asPlays(faraday.spundisc.plays)[""];
	expect(turnAt(plays, "plate", 1)).toBe(0);
	expect(Math.abs(turnAt(plays, "pointer", 1))).toBeLessThan(1);
	for (const t of [4, 9, 14, SPIN.stops - 1.1]) {
		expect(turnAt(plays, "plate", t + 1)).toBeGreaterThan(
			turnAt(plays, "plate", t),
		);
		expect(Math.abs(turnAt(plays, "pointer", t) - SPIN.leans)).toBeLessThan(2);
	}
	expect(turnAt(plays, "plate", 60)).toBe(turnAt(plays, "plate", SPIN.still));
	expect(turnAt(plays, "pointer", SPIN.still + 0.5)).toBe(0);
	// The hand is on the handle, which is the foremost part of the plate, and has hold of it from first to last.
	const [held] = faraday.spundisc.handled[""];
	const { min, max } = (await partsOf("spundisc")).get("plate")!;
	expect(new Box3(min, max).containsPoint(new Vector3(...held.at))).toBe(true);
	expect(max.z - held.at[2]).toBeLessThan(0.06);
	expect([held.from, held.to]).toEqual([SPIN.from, SPIN.still]);
});

test("one place of the plate lights up as it is on a line, and the needle leans over from then on", async () => {
	const parts = await partsOf("platelines");
	const plays = asPlays(faraday.platelines.plays)[""];
	const { min, max } = parts.get("spot")!;
	const face = (max.z + min.z) / 2;
	// (The model is made as it lies before it is turned aside; the lines go through it where that has come to.)
	for (const [k, far] of MET.entries()) {
		const t = goneAt(far);
		const spot = carried(
			plays,
			"spot",
			new Vector3((min.x + max.x) / 2, max.y - 0.1, face),
			t,
		);
		const line = parts.get(`line-${k}`)!;
		expect(spot.y).toBeGreaterThan(line.min.y - 0.07);
		expect(spot.y).toBeLessThan(line.max.y + 0.07);
		expect(spot.x).toBeGreaterThan(line.min.x);
		expect(spot.x).toBeLessThan(line.max.x);
		for (const lit of [`lit-${k}`, "spot-lit"]) {
			expect(playedAt(plays[lit]!, t).seen).toBe(true);
			expect(playedAt(plays[lit]!, TURNS.from).seen).toBe(false);
		}
	}
	expect(playedAt(plays.hub!, 5).spin).toBe(ASIDE);
	expect(Math.abs(turnAt(plays, "pointer", TURNS.from))).toBeLessThan(1);
	for (const t of [4, 9, 20])
		expect(Math.abs(turnAt(plays, "pointer", t) - SPIN.leans)).toBeLessThan(2);
});

test("the lines come down with the magnet, and light up as they are at the orange turn of the tube", async () => {
	const parts = await partsOf("tubelines");
	const plays = asPlays(faraday.tubelines.plays)[""];
	const turn = parts.get("turn")!;
	for (const [k, high] of MEETS.entries()) {
		const lit = plays[`lit-${k + 2}`]!;
		expect(lit.with).toBe("bar");
		for (const t of [metIn(high), metOut(high)]) {
			expect(playedAt(plays.bar!, t).to[1]).toBeCloseTo(high, 2);
			expect(playedAt(lit, t + 0.01).seen).toBe(true);
			expect(playedAt(lit, t - 0.05).seen).toBe(false);
		}
		// By then it is as far down as that turn is, on its way to the lowest of it.
		const line = parts.get(`lit-${k + 2}`)!;
		expect(line.min.y + high).toBeLessThan(turn.max.y);
		expect(line.max.y + LOWERS.high).toBeGreaterThan(turn.max.y);
	}
	const lean = (t: number) => turnAt(plays, "pointer", t);
	expect(lean(LOWERS.in + LOWERS.long)).toBeGreaterThan(KICK / 2);
	expect(lean((LOWERS.in + LOWERS.long + LOWERS.out) / 2)).toBe(0);
	expect(lean(LOWERS.out + 0.5)).toBeLessThan(-KICK / 2);
	expect(lean(30)).toBe(0);
});

test("the lines of the ring swell to the orange turn of the wire, and go over it again as they shrink", async () => {
	const parts = await partsOf("ringlines");
	const plays = asPlays(faraday.ringlines.plays)[""];
	const { min, max } = parts.get("turn")!;
	const right = (k: number, t: number) => {
		const loop = plays[`loop-${k}`]!;
		const [x] = loop.about!;
		const [wide] = playedAt(loop, t).size;
		return x + (parts.get(`loop-${k}`)!.max.x - x) * wide;
	};
	for (const [k, wide] of LOOPS.entries())
		for (const t of reachedAt(wide)) {
			expect(right(k, t)).toBeCloseTo(min.x, 1);
			expect(right(k, WIDENS.comes + 0.2)).toBeLessThan(min.x);
			expect(right(k, WIDENS.goes)).toBeLessThan(max.x);
			expect(right(k, WIDENS.goes)).toBeGreaterThan(min.x);
		}
	const lean = (t: number) => turnAt(plays, "pointer", t);
	expect(lean(WIDENS.comes + WIDENS.long)).toBeGreaterThan(KICK / 2);
	expect(lean(WIDENS.goes - 0.1)).toBe(0);
	expect(lean(reachedAt(LOOPS[2])[1])).toBeLessThan(-KICK / 2);
	expect(playedAt(plays.live!, WIDENS.comes).seen).toBe(true);
	expect(playedAt(plays.live!, WIDENS.goes).seen).toBe(false);
});

test("the pen is where each arrow begins as that is begun, and where it ends as it is done", async () => {
	const parts = await partsOf("sketchbook");
	const plays = asPlays(faraday.sketchbook.plays)[""];
	const pen = parts.get("pen")!;
	// (Its tip is the lowest of it, at its left and far end.)
	const tip = new Vector3(pen.min.x, pen.min.y, pen.min.z);
	for (const k of [0, 1, 2, 3]) {
		const at = DRAWN.from + DRAWN.each * k;
		const mark = parts.get(`mark-${k}`)!;
		const wide = grown(mark, 0.02);
		for (const t of [at, at + DRAWN.long])
			expect(wide.containsPoint(carried(plays, "pen", tip.clone(), t))).toBe(
				true,
			);
		expect(playedAt(plays[`mark-${k}`]!, at - 0.05).seen).toBe(false);
		expect(playedAt(plays[`mark-${k}`]!, at + DRAWN.long).size).toEqual([
			1, 1, 1,
		]);
	}
	const [held] = faraday.sketchbook.handled[""];
	expect(grown(pen, 0.012).containsPoint(new Vector3(...held.at))).toBe(true);
});

test("the hammer is on the iron as the sparks come, and in the hand all the time", async () => {
	const parts = await partsOf("smithanvil");
	const plays = asPlays(faraday.smithanvil.plays)[""];
	const { min, max } = parts.get("hammer")!;
	const [held] = faraday.smithanvil.handled[""];
	expect(grown({ min, max }, 0.02).containsPoint(new Vector3(...held.at))).toBe(
		true,
	);
	expect(min.y).toBeCloseTo(parts.get("anvil")!.max.y, 2);
	for (const k of [0, 1, 7]) {
		const at = STRIKES.from + STRIKES.every * k;
		expect(playedAt(plays.hammer!, at)).toMatchObject({
			to: [0, 0, 0],
			turn: 0,
		});
		expect(playedAt(plays.sparks!, at + 0.02).seen).toBe(true);
		expect(playedAt(plays.sparks!, at - 0.02).seen).toBe(false);
		// (It goes up between two strokes, and nowhere below the iron.)
		const up = carried(plays, "hammer", max.clone().setY(min.y), at - 0.3);
		expect(up.y).toBeGreaterThan(min.y + 0.2);
	}
});

test("the filings lie as they fell till the paper is tapped, and more of them are on the lines after each tap", () => {
	const plays = asPlays(faraday.hometray.plays)[""];
	for (const [k, at] of TAPS.entries()) {
		expect(playedAt(plays[`lined-${k}`]!, at).seen).toBe(false);
		expect(playedAt(plays[`loose-${k}`]!, at).seen).toBe(true);
		expect(playedAt(plays[`lined-${k}`]!, at + 0.1).seen).toBe(true);
		expect(playedAt(plays[`loose-${k}`]!, at + 0.1).seen).toBe(false);
		expect(playedAt(plays.stick!, at).to).toEqual([0, 0, 0]);
	}
	expect(playedAt(plays.pot!, TAPS[0]).seen).toBe(false);
});

test("the needle of the coil leans for as long as the magnet moves, and neither before nor after", () => {
	const { slowly } = asPlays(faraday.coilneedle.plays);
	for (const [i, { at, long, in: into }] of SLOWLY.entries()) {
		const lean = turnAt(slowly, "pointer", at + long / 2);
		expect(Math.sign(lean)).toBe(into ? 1 : -1);
		expect(Math.abs(lean)).toBeGreaterThan(KICK / 2);
		const next = SLOWLY[i + 1]?.at ?? at + long + 2;
		if (next - at - long > 0.6) expect(turnAt(slowly, "pointer", next)).toBe(0);
		expect(playedAt(slowly.bar!, at + long).to[1] === 0).toBe(into);
	}
});

test("a wire that crosses lines moves the needle and lights up what it cuts; one that goes along a line does neither", async () => {
	const parts = await partsOf("unseenlines");
	const { cuts, along } = asPlays(faraday.unseenlines.plays);
	const foot = middle(parts.get("rod")!).y;
	for (const [k, high] of HEIGHTS.entries()) {
		// (The line goes over the middle of the magnet as far as that says.)
		expect(parts.get(`lit-${k}`)!.max.y - foot).toBeCloseTo(high, 1);
		const t = cutAt(high);
		if (t > CUTS.till) {
			expect(playedAt(cuts[`lit-${k}`]!, 4).seen).toBe(false);
			continue;
		}
		expect(playedAt(cuts.rod!, t).to[1]).toBeCloseTo(high, 6);
		expect(playedAt(cuts[`lit-${k}`]!, t).seen).toBe(true);
		expect(playedAt(cuts[`lit-${k}`]!, t - 0.05).seen).toBe(false);
	}
	expect(turnAt(cuts, "pointer", 1)).toBe(0);
	for (let t = 1.6; t < CUTS.till; t += 0.1)
		expect(turnAt(cuts, "pointer", t)).toBeGreaterThan(KICK / 2);
	expect(turnAt(cuts, "pointer", CUTS.till + 0.5)).toBe(0);
	expect(along.pointer).toBeUndefined();
	// The way it goes is along the third line: it is as high as that in the middle, and even on either side.
	expect(Math.max(...ALONG.map(([, y]) => y))).toBeCloseTo(HEIGHTS[2], 3);
	for (const [i, [x, y]] of ALONG.entries()) {
		const [u, v] = ALONG[ALONG.length - 1 - i]!;
		expect(x).toBeCloseTo(-u, 1);
		expect(y).toBeCloseTo(v, 1);
	}
	for (const plays of [cuts, along])
		for (const t of [0, 2, 3.3, 5]) {
			const [rod, cords] = [playedAt(plays.rod!, t), playedAt(plays.cords!, t)];
			expect(cords.to[0]).toBeCloseTo(rod.to[0], 6);
			expect(0.02 + 0.82 * cords.size[1]).toBeCloseTo(foot + rod.to[1], 2);
		}
});

test("a wire that stays is crossed all the same: by the lines of a magnet that comes, and by those that swell out", async () => {
	const parts = await partsOf("unseenlines");
	const { passes, swells } = asPlays(faraday.unseenlines.plays);
	const seen = (plays: Plays, name: string, t: number) =>
		playedAt(plays[name]!, t).seen;
	const lean = (plays: Plays, t: number) => turnAt(plays, "pointer", t);
	// The wire does not go anywhere, and the magnet comes near and never to it.
	expect(passes.rod!.keys).toHaveLength(1);
	expect(swells.rod!.keys).toHaveLength(1);
	const foot = middle(parts.get("rod")!).y;
	const at = (plays: Plays, name: string, t: number, y: number) => {
		const { to, size } = playedAt(plays[name]!, t);
		return (y - foot) * size[1] + to[1];
	};
	expect(PASSES.goes).toBeLessThan(PASSES.back);
	for (let t = 0; t < 12; t += 0.1) {
		expect(at(passes, "magnet", t, parts.get("magnet")!.min.y)).toBeGreaterThan(
			PASSES.wire + 0.05,
		);
		// (All of it is on the board.)
		expect(
			at(passes, "line-4", t, 2 * foot - parts.get("lit-4")!.max.y),
		).toBeGreaterThan(-0.84);
	}
	for (const [k, high] of HEIGHTS.entries()) {
		if (metAt(high) < PASSES.low) {
			expect(k).toBeLessThan(2);
			expect(seen(passes, `lit-${k}`, PASSES.goes + 1)).toBe(false);
			continue;
		}
		// The line is at the wire just then. (It lies in the file as it goes over the magnet, and is turned half round to go under that.)
		for (const t of passedAt(high)) {
			expect(at(passes, "magnet", t, foot - high)).toBeCloseTo(PASSES.wire, 6);
			expect(seen(passes, `lit-${k}`, t + 0.01)).toBe(true);
			expect(seen(passes, `lit-${k}`, t - 0.01)).toBe(false);
			expect(Math.abs(lean(passes, t + 0.01))).toBeGreaterThan(KICK / 2);
		}
	}
	for (const [k, high] of HEIGHTS.entries()) {
		if (high < -SWELLS.wire) {
			expect(seen(swells, `lit-${k}`, 2)).toBe(false);
			continue;
		}
		for (const t of swelledAt(high)) {
			expect(high * playedAt(swells[`line-${k}`]!, t).size[1]).toBeCloseTo(
				-SWELLS.wire,
				6,
			);
			expect(seen(swells, `lit-${k}`, t + 0.01)).toBe(true);
			expect(seen(swells, `lit-${k}`, t - 0.01)).toBe(false);
		}
	}
	// To the one side as they come, to the other as they go, and nothing before, between and after.
	for (const [plays, comes, goes, none] of [
		[passes, 4.4, 7.5, [0, 2.4, 5.3, 6.8, 9.5]],
		[swells, 2.05, 4.9, [0, 1.2, 3, 3.6, 7]],
	] as const) {
		expect(lean(plays, comes)).toBeGreaterThan(KICK / 2);
		expect(lean(plays, goes)).toBeLessThan(-KICK / 2);
		for (const t of none) expect(lean(plays, t)).toBe(0);
	}
	// It is iron, and no magnet, till the current comes and after that has gone.
	for (const [t, is] of [
		[1, false],
		[1.3, true],
		[4.5, true],
		[4.7, false],
	] as const)
		expect(seen(swells, "magnet", t)).toBe(is);
	expect(seen(swells, "line-4", 1)).toBe(false);
	expect(seen(swells, "line-4", 6)).toBe(false);
});

test("the wire on the page is a dot when it has sunk in, and one that is only thought to spin does nothing", () => {
	const { stands } = asPlays(faraday.circlepage.plays);
	// The page lies on its back till it is raised, with all that is on it.
	expect(playedAt(stands.notebook!, RAISED.from).tip).toBe(-90);
	expect(playedAt(stands.notebook!, RAISED.till).tip).toBeCloseTo(0, 6);
	for (const it of ["lying", "upright", "runner-small"] as const)
		expect(stands[it]!.with).toBe("notebook");
	expect(playedAt(stands.upright!, 0).size[2]).toBe(RAISED.long);
	expect(playedAt(stands["runner-small"]!, RAISED.till - 0.1).seen).toBe(false);
	expect(playedAt(stands["runner-small"]!, RAISED.till).seen).toBe(true);
	expect(playedAt(stands.upright!, RAISED.till - 0.1).seen).toBe(true);
	expect(playedAt(stands.upright!, RAISED.till + 0.1).seen).toBe(false);
	const { thought } = asPlays(faraday.needlering.plays);
	expect(playedAt(thought.whirl!, 2).spin).toBeGreaterThan(0);
	expect(playedAt(thought.whirl!, 4.2).seen).toBe(false);
	expect(playedAt(thought.live!, 4.1).seen).toBe(false);
	expect(playedAt(thought.live!, 4.2).seen).toBe(true);
	expect(playedAt(thought.near!, 6)).toMatchObject({
		seen: true,
		to: [0, 0, 0],
	});
	// The light goes along the round when all the needles lie in it, and the way that they point.
	const { eight } = asPlays(faraday.needlering.plays);
	expect(playedAt(eight.lap!, 5.5).seen).toBe(false);
	expect(playedAt(eight.lap!, 7).spin).toBeGreaterThan(0);
	for (let k = 0; k < NEEDLES; k++)
		expect(playedAt(eight[`needle-${k}`]!, 5.6).spin).toBeCloseTo(swung(k), 6);
});

test("dust lies anyhow till it lies in lines, and those are on the sheet once that has turned its back", () => {
	const { strews, sticks } = asPlays(faraday.irondust.plays);
	const seen = (plays: Plays, name: string, t: number) =>
		playedAt(plays[name]!, t).seen;
	for (const k of [0, 1, 2, 3, 4]) {
		expect(seen(strews, `loose-${k}`, 2.9)).toBe(true);
		expect(seen(strews, `lined-${k}`, 2.9)).toBe(false);
		expect(seen(strews, `loose-${k}`, 6)).toBe(false);
		expect(seen(strews, `lined-${k}`, 6)).toBe(true);
		expect(seen(sticks, `lined-${k}`, 1.7)).toBe(true);
		expect(seen(sticks, `lined-${k}`, 3.2)).toBe(false);
		expect(playedAt(sticks[`lined-${k}`]!, 6)).toMatchObject({
			seen: true,
			spin: 0,
		});
	}
	expect(playedAt(sticks.gummed!, 6).spin).toBe(180);
	// The lines are before the sheet then, and not in it.
	expect(playedAt(sticks["lined-0"]!, 6).to[2]).toBeGreaterThan(
		playedAt(sticks.gummed!, 6).to[2],
	);
});

test("what it is that tugs is not seen before it leaps, and hangs from the line after that", async () => {
	const { tugs, leaps } = asPlays(faraday.tuggedline.plays);
	for (const part of Object.values(leaps))
		expect(playedAt(part, -0.01).seen).toBe(false);
	for (const name of ["frame", "sea", "line", "shade"])
		expect(playedAt(leaps[name]!, 0).seen).toBe(true);
	expect(playedAt(tugs.fish!, 20).seen).toBe(false);
	expect(playedAt(leaps.fish!, LEAP.from - 0.1).seen).toBe(false);
	expect(playedAt(leaps.shade!, LEAP.from - 0.1).seen).toBe(true);
	expect(playedAt(leaps.shade!, LEAP.from + 0.1).seen).toBe(false);
	const parts = await partsOf("tuggedline");
	const shade = parts.get("shade")!;
	// Its mouth begins where the shade was, it goes up out of the water, and is there for as long as anybody looks.
	for (const [i, axis] of (["x", "y"] as const).entries()) {
		expect(leapt(0)[i]!).toBeGreaterThan(shade.min[axis] - 0.1);
		expect(leapt(0)[i]!).toBeLessThan(shade.max[axis] + 0.1);
	}
	expect(leapt(0.5)[1]).toBeGreaterThan(leapt(0)[1]);
	expect(playedAt(leaps.fish!, 60).seen).toBe(true);
	expect(leapt(1)[0]).toBeCloseTo(LEAP.hangs[0], 6);
	expect(leapt(1)[1]).toBeCloseTo(LEAP.hangs[1], 6);
	// The line, a metre long, always goes from the tip of the rod to its mouth.
	const [tip, mouth] = [leaps.taut!.about!, leaps.fish!.about!];
	for (const much of [0, 0.3, 0.6, 1]) {
		const t = LEAP.from + (LEAP.till - LEAP.from) * much;
		const [line, fish] = [playedAt(leaps.taut!, t), playedAt(leaps.fish!, t)];
		const turn = (line.turn * Math.PI) / 180;
		const end = [
			tip[0] - Math.sin(turn) * line.size[1],
			tip[1] - Math.cos(turn) * line.size[1],
		];
		expect(end[0]).toBeCloseTo(mouth[0] + fish.to[0], 1);
		expect(end[1]).toBeCloseTo(mouth[1] + fish.to[1], 1);
	}
});

test("the round grows as fast as the pencil goes along it", () => {
	const plays = asPlays(faraday.drawnround.plays)[""];
	const pencil = (t: number) => {
		const [x, y] = playedAt(plays.pencil!, t).to;
		return [x, y + 0.5] as const;
	};
	const on = (part: number) => DRAWS.from + DRAWS.long * part;
	for (const part of [0.1, 0.3, 0.55, 0.8, 0.99]) {
		const [x, y] = pencil(on(part));
		expect(Math.hypot(x, y - 0.98)).toBeCloseTo(0.56, 2);
		const degrees = (Math.atan2(x, y - 0.98) * 180) / Math.PI;
		expect((degrees + 360) % 360).toBeCloseTo(360 * part, 0);
		// So much of the round is there: each piece as far as it has come out from under those before it.
		const drawn = Math.max(
			0,
			...ARCS.map((long, k) => {
				const it = playedAt(plays[`arc-${k}`]!, on(part));
				return it.seen ? (k ? 2 * long : long) + it.turn : 0;
			}),
		);
		expect(Math.abs(drawn - 360 * part)).toBeLessThan(360 / 2 ** 5 + 0.01);
		expect(drawn).toBeLessThan(360 * part + 0.01);
	}
	expect(ARCS.reduce((sum, long) => sum + long, 0)).toBe(360);
});

test("the needle of the tube leans as somebody plunges the magnet into that, and to the other side as it comes out", async () => {
	const plays = asPlays(faraday.woundtube.plays)[""];
	const lean = (t: number) => turnAt(plays, "pointer", t);
	const [goesIn, isIn, goesOut, isOut] = plungedAt as [
		number,
		number,
		number,
		number,
	];
	expect(lean(goesIn)).toBe(0);
	// It stays so for a moment, for all to see, though there is nothing to hold it.
	expect(lean(DIPPED.in + DIPPED.stays)).toBeGreaterThan(KICK / 2);
	expect(lean(isIn)).toBeGreaterThan(KICK / 2);
	expect(lean(goesOut)).toBe(0);
	expect(lean(isOut)).toBeLessThan(-KICK / 2);
	expect(lean(isOut + 2)).toBe(0);
	// The end that is told to go in is the magnet's own.
	const [bar, tube] = [await partsOf("barmagnet"), await partsOf("woundtube")];
	const all = [...bar.values()].reduce(
		(all, { min, max }) => ({
			min: all.min.min(min),
			max: all.max.max(max),
		}),
		{ min: new Vector3(9, 9, 9), max: new Vector3(-9, -9, -9) },
	);
	expect(faraday.barmagnet.plunges[0]).toBeCloseTo(all.min.x, 2);
	// It goes to the mouth of the tube: in the middle of that, at its upper edge; and the tube is wider than it.
	const { min, max } = tube.get("tube")!;
	const [x, y, z] = faraday.woundtube.hollow;
	expect(y).toBeCloseTo(max.y, 2);
	const rim = new Box3().setFromPoints(
		edgesAt(tube.get("tube")!, max.y - 0.002),
	);
	expect(x).toBeCloseTo((rim.min.x + rim.max.x) / 2, 3);
	expect(z).toBeCloseTo((rim.min.z + rim.max.z) / 2, 3);
	expect(min.y).toBeLessThan(0.01);
	const thick = Math.max(all.max.y - all.min.y, all.max.z - all.min.z);
	expect(rim.max.x - rim.min.x).toBeGreaterThan(thick * 1.2);
});

test("the magnet over the plate goes after it, the same way and more slowly", () => {
	const plays = asPlays(faraday.followmagnet.plays)[""];
	const spin = (part: string, t: number) => playedAt(plays[part]!, t).spin;
	expect(spin("plate", FOLLOWS.plate)).toBe(spin("plate", 0));
	expect(spin("magnet", FOLLOWS.magnet)).toBe(spin("magnet", 0));
	expect(FOLLOWS.magnet).toBeGreaterThan(FOLLOWS.plate);
	for (const t of [5, 20, 60]) {
		const [plate, magnet] = ["plate", "magnet"].map(
			(it) => spin(it, t + 1) - spin(it, t),
		) as [number, number];
		expect(magnet).toBeGreaterThan(0);
		expect(plate).toBeGreaterThan(magnet);
	}
});

test("the waves go out before the telephone comes, and it is lit after that; all three needles lean at once", () => {
	const plays = asPlays(faraday.linestosigns.plays)["goes-out"];
	expect(playedAt(plays["wave-0"]!, WAVES.from + 0.05).seen).toBe(true);
	expect(playedAt(plays.phone!, WAVES.phone - 0.1).seen).toBe(false);
	expect(playedAt(plays.phone!, WAVES.phone).seen).toBe(true);
	expect(playedAt(plays.screen!, WAVES.lit - 0.1).seen).toBe(false);
	expect(playedAt(plays.screen!, WAVES.lit).seen).toBe(true);
	const crossed = asPlays(faraday.threecrossed.plays).comes;
	for (const k of [0, 1, 2]) {
		expect(turnAt(crossed, `needle-${k}`, CROSSED)).toBe(0);
		expect(turnAt(crossed, `needle-${k}`, CROSSED + 0.16)).toBe(KICK);
		const { together } = asPlays(faraday.threecrossed.plays);
		expect(together[`case-${k}`]).toBeUndefined();
		expect(turnAt(together, `needle-${k}`, 1.36)).toBe(KICK);
	}
});

test("a spark comes only while the bottle is turned", () => {
	const plays = asPlays(faraday.bottlespark.plays)[""];
	const spins = (part: string, t: number) => playedAt(plays[part]!, t).spin;
	expect(spins("bottle", 0.5)).toBe(0);
	for (const at of SPARKS) {
		expect(playedAt(plays.spark!, at + 0.1).seen).toBe(true);
		expect(playedAt(plays.spark!, at + SPARKLES + 0.05).seen).toBe(false);
		expect(spins("bottle", at)).toBeGreaterThan(spins("wheel", at));
		expect(spins("wheel", at)).toBeGreaterThan(0);
	}
});

test("a ring of iron opens out to the bar that the lines swell from, and one place of the plate is the wire that cuts them", async () => {
	const { ring, disc } = asPlays(faraday.madeplain.plays);
	const [parts, lines] = [
		await partsOf("madeplain"),
		await partsOf("unseenlines"),
	];
	const { swells, cuts } = asPlays(faraday.unseenlines.plays);
	const bar = (t: number) => {
		const all = Array.from({ length: LINKS }, (_, k) => {
			const { x, y } = middle(parts.get(`link-${k}`)!);
			const { to } = playedAt(ring[`link-${k}`]!, t);
			return new Vector3(x + to[0], y + to[1], 0);
		});
		return { first: all[0]!, last: all.at(-1)!, all };
	};
	// Its two ends touch at first, and all of it is as far from its middle.
	const closed = bar(0);
	expect(closed.first.distanceTo(closed.last)).toBeLessThan(0.16);
	const hub = new Vector3(0, 0.84 + OPENS.up, 0);
	for (const it of closed.all)
		expect(it.distanceTo(hub)).toBeCloseTo(OPENS.ring, 2);
	// In the end it lies as the iron of the other board does, no longer and no shorter.
	const { min, max } = lines.get("iron")!;
	const open = bar(OPENS.till);
	const half = (parts.get("link-0")!.max.x - parts.get("link-0")!.min.x) / 2;
	expect(open.first.x - half).toBeCloseTo(min.x, 1);
	expect(open.last.x + half).toBeCloseTo(max.x, 1);
	for (const it of open.all) expect(it.y).toBeCloseTo((min.y + max.y) / 2, 2);
	// The wire is where the next picture has it, and so is what is left of the plate.
	expect(playedAt(ring.rod!, 9).to).toEqual(playedAt(swells.rod!, 0).to);
	expect(playedAt(disc.rod!, 9).to).toEqual(playedAt(cuts.rod!, 0).to);
	expect(playedAt(disc.rod!, 9).seen).toBe(true);
	expect(playedAt(disc.plate!, 9).seen).toBe(false);
});
