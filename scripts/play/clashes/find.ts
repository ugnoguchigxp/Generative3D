/**
 * Finds what goes through what in a work without a page (./unseen.ts): each line of its input is { work, scenes?, every? },
 * or { all } with several of these, and for each it writes what it found as a line of JSON. A process of its own: it has
 * nothing to draw with, and leaves nothing behind. It ends with its input, or once nobody has asked for a while.
 */
import { createInterface } from "node:readline";
import { check, madeOf, type Work, withOwn } from "../../../src/play";
import type { Ground } from "../../judge/acting";
import type { Clash } from "./look";
import { performed, withoutPage } from "./unseen";

export type Wanted = {
	work: Work;
	/** Only these scenes: all of them, if it is not said. */
	scenes?: string[] | undefined;
	/** Seconds from one look to the next; and how many looks there are at the most in one scene, besides those as its shots begin. */
	every?: number | undefined;
	looks?: number | undefined;
	/** Seconds of the work at which it is looked at besides, and not as its shots begin. */
	at?: readonly number[] | undefined;
};

/** The work that is performed just then. */
let now: Work | undefined;
/** Those who performed the one before it, and who they were. */
let last: { of: string; by: Awaited<ReturnType<typeof performed>> } | undefined;
/** Who and what is in a work, by their names. */
const inIt = ({ cast, props }: Work) =>
	JSON.stringify([...cast, ...props].map(({ id }) => id));
/** Each is performed by those who are there from the one before it, if they are the same: most of the time goes into making them. */
async function findAll(all: readonly Wanted[]): Promise<Clash[][]> {
	const found: Clash[][] = [];
	for (const one of all) {
		const of = inIt(one.work);
		if (last && last.of !== of) {
			last.by.show.dispose();
			last = undefined;
		}
		const { clashes, performing } = await find(one, last?.by);
		found.push(clashes);
		if (performing) last = { of, by: performing };
	}
	return found;
}

/** Milliseconds that it waits for the next one. */
const WAITS = 20_000;
async function find(
	{ work, scenes, every = 2, looks = Infinity, at }: Wanted,
	before?: Awaited<ReturnType<typeof performed>>,
) {
	const [{ registered }, { grounds }, { look }, { roomOf }] = await Promise.all(
		[
			import("../registered"),
			import("../../judge/acting"),
			import("./look"),
			import("./shapes"),
		],
	);
	const judged = check(work, registered);
	if (!judged.work) return { clashes: [] };
	const own = withOwn(work, registered).stages;
	const all: Readonly<Record<string, Ground>> = grounds;
	const whole = { ...judged, work: judged.work };
	now = work;
	if (before) await before.show.put(whole, 0);
	const performing =
		before ??
		(await performed(whole, registered, (name) => {
			const { like, values, set } = madeOf(now!, name);
			// (That of a room goes up with the platforms in it.)
			const groundAt = set && like === "room" ? undefined : all[like];
			return (
				groundAt && {
					groundAt: (x: number, z: number) => groundAt(x, z, values),
					waterAt: () => 0,
				}
			);
		}));
	const { stages, show, camera } = performing;
	const rooms = new Map<string, ReturnType<typeof roomOf>>();
	const clashes = show.tables().flatMap((table) => {
		if (scenes && !scenes.includes(table.scene)) return [];
		const { stage } = table;
		const room = rooms.get(stage) ?? roomOf(work, stage, own[stage]!);
		rooms.set(stage, room);
		const { actors, groundAt } = stages.get(stage)!;
		const step = Math.max(every, (table.to - table.from) / looks);
		const stands = { show, actors, camera, room, groundAt };
		return look(table, step, stands, at).clashes;
	});
	return { clashes, performing };
}

if (import.meta.main) {
	// (What the parts tell of themselves is not the answer.)
	console.log = console.info = console.error;
	withoutPage();
	let waits: ReturnType<typeof setTimeout> | undefined;
	for await (const line of createInterface({ input: process.stdin })) {
		clearTimeout(waits);
		if (!line) continue;
		const given = JSON.parse(line) as Wanted | { all: Wanted[] };
		const found = await findAll("all" in given ? given.all : [given]);
		await Bun.write(
			Bun.stdout,
			`${JSON.stringify("all" in given ? found : found[0])}\n`,
		);
		waits = setTimeout(() => process.exit(0), WAITS);
	}
	process.exit(0);
}
