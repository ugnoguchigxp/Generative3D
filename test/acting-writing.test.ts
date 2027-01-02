/** In the close shot the fingers have to touch the shaft, even as the nib leaves the page. */
import { expect, test } from "bun:test";
import { Ray, Vector3 } from "three";
import { acting } from "../src/acting/act";
import { made } from "../scripts/play/made";
import { registered } from "../scripts/play/registered";
import faraday from "../scripts/play/tales/faraday.json" with { type: "json" };
import bridges from "../scripts/play/tales/seven-bridges.json" with { type: "json" };
import motion from "../scripts/play/tales/show-me-it-moves.json" with { type: "json" };
import wards from "../scripts/play/tales/two-wards.json" with { type: "json" };
import { check, sceneAt, timetables } from "../src/play";
import { withOwn } from "../src/play/own-stages";
import type { PersonDrawn, PropDrawn } from "../src/player";
import { placing } from "../src/player/places";
import { drawnBy } from "../src/props/made-drawn";
import { placed } from "./acting.fixture";
import { one, rig } from "./acting-two.fixture";

/** A fingertip can be close to the shaft even when the shaft goes through the thumb. */
function pierced(
	ray: Ray,
	length: number,
	skin: Float32Array,
	faces: Uint16Array,
) {
	const a = new Vector3(),
		b = new Vector3(),
		c = new Vector3(),
		hit = new Vector3();
	for (let i = 0; i < faces.length; i += 3) {
		a.fromArray(skin, 3 * faces[i]!);
		b.fromArray(skin, 3 * faces[i + 1]!);
		c.fromArray(skin, 3 * faces[i + 2]!);
		if (
			ray.intersectTriangle(a, b, c, false, hit) &&
			hit.distanceTo(ray.origin) < length
		)
			return true;
	}
	return false;
}

for (const [
	tale,
	who,
	chapter,
	paper,
	count,
	pen = "pen",
	putsPenDown = false,
] of [
	[bridges, "lina", "letterbox", "letter", 1],
	[motion, "galileo", "one-book", "pages", 2],
	[motion, "foucault", "the-invitation", "invitation", 1],
	[wards, "semmelweis-older", "the-book", "book", 1],
	[faraday, "faraday-21", "s3a", "jots", 1, "quill"],
	[faraday, "faraday-29", "s7b", "jots", 1, "quill", true],
] as const) {
	test(`${who} steadies the paper and keeps a tripod grip on the quill, with a straight wrist and three lifts between four lines`, () => {
		const judged = check(
			{
				...tale,
				scenes: tale.scenes.filter(({ id }) => id === chapter),
			},
			registered,
		);
		expect(judged.faults).toEqual([]);
		if (!judged.work) throw new Error("No letter scene");
		const work = judged.work;
		const writer = one(work.cast.find(({ id }) => id === who)!.person);
		const {
			built,
			dressed: { made: skin, bare },
		} = writer;
		const act = acting(built);
		const table = timetables(judged, registered, {
			bodies: { [who]: built.body },
		})[0]!;
		const moves = table.people
			.get(who)!
			.moves.filter((m) => m.act === "use" && m.how === "write");
		expect(moves).toHaveLength(count);
		const floor = withOwn(work, registered).stages[table.stage]!;
		const props = new Map<string, PropDrawn>();
		for (const { id, prop, values } of work.props)
			if (id === paper || id === pen)
				props.set(id, drawnBy(made[prop]!.make)(values));
		for (const [id, { prop, values }] of Object.entries(floor.fixtures ?? {}))
			props.set(id, drawnBy(made[prop]!.make)(values));
		const places = placing(
			floor,
			{ groundAt: () => 0, waterAt: () => 0 },
			new Map([
				[who, { eyes: built.eyes, stature: built.stature } as PersonDrawn],
			]),
			props,
		);
		const point = new Vector3(...props.get(pen)!.uses!.write!.at);
		const page = props.get(paper)!.uses!.show!.at[1];
		// Only count skin vertices bound primarily to the digit in question.
		const verticesOf = (digit: string) => {
			const vertices: number[] = [];
			for (let i = 0; i < skin.of.length; i++)
				if (
					skin.hold[i]! > 127 &&
					rig.names[skin.of[i]!]!.startsWith(digit + "_")
				)
					vertices.push(3 * Math.floor(i / 4));
			return vertices;
		};
		const digits = [
			"right_hand_index",
			"right_hand_thumb",
			"right_hand_middle",
		].map(verticesOf);
		const pads = ["left_hand_index", "left_hand_middle"].map(verticesOf);
		const margin = Math.abs(props.get(paper)!.grips.left!.palm[0]);
		for (const move of moves) {
			let lifts = 0,
				high = false;
			for (const delta of [
				-0.1, 0, 0.25, 0.65, 1.6, 2.2, 2.59, 3.2, 3.69, 4.1, 4.79, 5.5, 6, 6.95,
				7.35, 7.7,
			]) {
				const second = move.from + delta;
				const scene = sceneAt(table, second);
				// The timetable already includes the desk height. Only place the objects the writer uses.
				const things = new Map(
					[...scene.things].filter(([id]) => props.has(id)),
				);
				const { around } = places({ ...scene, things }, second);
				const now = scene.people.get(who)!;
				expect(now.grip).toBe(putsPenDown ? undefined : "tripod");
				if (second >= move.from && second < move.to)
					expect(now.use?.grip).toBe("tripod");
				// In this scene the fingers ease from the writing grip to the grip used to put the pen down.
				if (putsPenDown && (delta < 0.65 || delta > 6)) continue;
				const acted = act(now, second, around);
				const { joint, shape } = placed(writer, acted);
				const hand = shape(skin);
				const axis = new Ray(point.clone(), new Vector3(0, 0, -1)).applyMatrix4(
					acted.holds!,
				);
				expect(pierced(axis, 2 * point.z, hand, bare)).toBe(false);
				const back = acted.holds!.clone().invert();
				for (const vertices of digits) {
					let near = Infinity;
					for (const i of vertices) {
						const v = new Vector3().fromArray(hand, i).applyMatrix4(back);
						const along = point.z - v.z;
						if (along > 0.03 && along < 0.062)
							near = Math.min(near, Math.hypot(v.x, v.y));
					}
					expect(near).toBeLessThan(0.004);
				}
				if (delta < 1.6 || delta > 6) continue;
				const wrist = joint("right_hand");
				const forearm = wrist.clone().sub(joint("right_elbow"));
				expect(
					forearm.angleTo(joint("right_hand_middle_1").sub(wrist)),
				).toBeLessThan(Math.PI / 9);
				const sheet = around.lying(paper, now.use!.lies!).invert();
				const nib = point
					.clone()
					.applyMatrix4(acted.holds!)
					.applyMatrix4(sheet);
				// Both finger pads stay on the flat portion of the left margin, even during line breaks.
				for (const vertices of pads) {
					const pad = new Vector3(0, Infinity, 0);
					for (const i of vertices) {
						const v = new Vector3().fromArray(hand, i).applyMatrix4(sheet);
						if (v.y < pad.y) pad.copy(v);
					}
					expect(pad.y - page).toBeWithin(0, 0.003);
					expect(pad.x).toBeWithin(margin - 0.016, margin + 0.012);
					expect(Math.abs(pad.z)).toBeLessThan(0.04);
					expect(pad.distanceTo(nib)).toBeGreaterThan(0.025);
				}
				const above = nib.y - page;
				expect(above).toBeWithin(0, 0.011);
				if (above > 0.007 && !high) lifts++;
				high = above > 0.007;
				if (!high) expect(above).toBeLessThan(0.001);
			}
			expect(lifts).toBe(3);
		}
	});
}
