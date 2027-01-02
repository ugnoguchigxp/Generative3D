/** Who has their hand on a thing in the tale of the wire that goes round has it there all the time: where they stand or sit in that scene, and as tall as they are. */
import { expect, test } from "bun:test";
import { acting } from "../src/acting/act";
import { registered } from "../scripts/play/registered";
import tale from "../scripts/play/tales/faraday.json";
import { check, sceneAt, timetables } from "../src/play";
import { withOwn } from "../src/play/own-stages";
import type { PersonDrawn } from "../src/player";
import { placing } from "../src/player/places";
import { drawnModel } from "../src/props/modelled";
import { type Model, models } from "../src/props/modelled/plans";
import { SPIN } from "../src/props/modelled/faraday-seen";
import { FRAME, placed, player } from "./acting.fixture";

type Told = { id: string; do: string; how?: string; who?: string; to?: string };
type Prop = Parameters<typeof drawnModel>[0];
const judged = check(tale, registered);
if (!judged.work) throw new Error("that is no work");
const { stages } = withOwn(judged.work, registered);
const cast = new Map(tale.cast.map((it) => [it.id, player(it.person)]));
const tables = timetables(judged, registered, {
	bodies: Object.fromEntries(
		[...cast].map(([id, { built }]) => [id, built.body]),
	),
});
const heights = { groundAt: () => 0, waterAt: () => 0 };

test("the experiment models fit on the table in every shot that uses them", () => {
	for (const { id, prop, values } of tale.props) {
		const model: Model | undefined = models[prop as Prop];
		if (!model?.scale) continue;
		const [wide, , deep] = registered.props[prop]!.room!(values ?? {}).size;
		const shown = tables.filter((table) => table.things.has(id));
		expect(shown.length).toBeGreaterThan(0);
		for (const table of shown) {
			const place = stages[table.stage]!.places!["table-middle"]!;
			const [[left, back], [right, front]] = place.table!;
			const thing = sceneAt(table, table.from).things.get(id);
			if (!thing?.at) throw new Error(`${table.scene} has no place for ${id}`);
			const {
				at: [x, z],
				yaw,
				high,
			} = thing;
			const along = Math.abs(Math.cos(yaw));
			const across = Math.abs(Math.sin(yaw));
			const halfWide = (wide * along + deep * across) / 2;
			const halfDeep = (wide * across + deep * along) / 2;
			expect(high).toBe(place.high);
			expect(x).toBeWithin(left + halfWide - 0.005, right - halfWide + 0.005);
			expect(z).toBeWithin(back + halfDeep - 0.005, front - halfDeep + 0.005);
		}
	}
});
/** Each scene in which a hand is on something, by how long that goes at the least. */
const works = [
	["s2b", 15],
	["s5e", 5],
	["s10b", SPIN.still - SPIN.from - 1],
	["s12a", 4],
] as const;

test.each(works)(
	"the fingers do not leave what they turn, swing or draw with: %s",
	(name, least) => {
		const scene = tale.scenes.find(({ id }) => id === name)!;
		const told = scene.beats.flatMap(({ events }) => events as Told[]);
		const { who, to: what } = told.find(({ how }) => how === "handle")!;
		const one = cast.get(who!)!;
		const { prop, values } = tale.props.find(({ id }) => id === what)! as {
			prop: Prop;
			values?: Record<string, unknown>;
		};
		const thing = drawnModel(prop)(values ?? {});
		const table = tables[tale.scenes.indexOf(scene)]!;
		const { eyes, stature } = one.built;
		const places = placing(
			stages[table.stage]!,
			heights,
			new Map([[who!, { eyes, stature } as PersonDrawn]]),
			new Map([[what!, thing]]),
		);
		const act = acting(one.built);
		const opened = table.events.find(({ id }) =>
			told.some((it) => it.id === id && it.do === "comeOpen"),
		)!;
		const till = Math.max(
			...table.events
				.filter(({ id }) =>
					told.some((it) => it.id === id && it.how === "handle"),
				)
				.map(({ to }) => to),
		);
		let [off, held] = [0, 0];
		for (let t = opened.from; t < till; t += 6 * FRAME) {
			const now = sceneAt(table, t);
			const things = new Map([...now.things].filter(([id]) => id === what));
			thing.runs?.(t - opened.from);
			const { around } = places({ ...now, things }, t);
			const { joint } = placed(one, act(now.people.get(who!)!, t, around));
			const goal = around.handled?.(what!);
			if (!goal || goal.much < 0.999 || goal.grips < 0.999) continue;
			const tips = joint("right_hand_thumb_4").lerp(
				joint("right_hand_index_4"),
				0.5,
			);
			off = Math.max(off, tips.distanceTo(goal.at));
			held += 6 * FRAME;
		}
		expect(held).toBeGreaterThan(least);
		expect(off).toBeLessThan(0.03);
	},
);
