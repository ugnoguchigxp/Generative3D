/** What people, and horses, can do: found as parts are, by the event of a script and what it is called there (`gesture/wave`). */
import {
	creatureActs,
	deeds,
	doings,
	faces,
	gestures,
	pairings,
	startles,
} from "../play/japanese";
import { read } from "./known";

const { walk, look, pickUp, putDown, give, sit, stand, float } = deeds;
/** Of each event: whose motions they are, their names with what each does, and the parts of a guide that tell more. Those of `do` are events by themselves. */
const lists = [
	[
		"do",
		"人の動き",
		{ walk, look, pickUp, putDown, give, sit, stand, float },
		"play",
		["作品"],
	],
	["gesture", "人の身ぶり", gestures, "play", ["身ぶり"]],
	["use", "人が物を使う動き", doings, "play", ["物を使う", "身に着ける物"]],
	["together", "2人でする動き", pairings, "play", ["2人で"]],
	[
		"startle",
		"人が驚く、倒れる動き",
		startles,
		"play",
		["倒れる", "揺れをこらえる"],
	],
	["feel", "人の表情", faces, "play", ["作品"]],
	["act", "馬の動き", creatureActs, "horses", ["動き"]],
] as const;
export const isMotion = (name: string) =>
	lists.some(([event]) => name.startsWith(`${event}/`));

/** The rows of the tables under these headings, by each name in their first cell. */
function rowsIn(path: string, headings: readonly string[]) {
	const rows = new Map<string, string[]>();
	for (const part of read(path).split(/^(?=#{2,3} )/m)) {
		if (!headings.includes(/^#+ (.+)/.exec(part)?.[1] ?? "")) continue;
		for (const [, first, rest] of part.matchAll(/^\|([^|]+)\|(.+)\|$/gm))
			for (const [, name] of first!.matchAll(/`([\w-]+)`/g))
				rows.set(name!, [
					...(rows.get(name!) ?? []),
					rest!
						.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
						.replaceAll("`", "")
						.trim(),
				]);
	}
	return rows;
}

export function motions() {
	return lists.flatMap(([event, whose, words, guide, headings]) => {
		const path = `docs/${guide}.md`;
		const rows = rowsIn(path, headings);
		// (Those with a ball are told where the players are.)
		const game = "球を使う動き";
		const balls =
			event === "gesture" ? rowsIn("docs/players.md", [game]) : undefined;
		return Object.entries(words).map(([how, does]) => {
			const ball = balls?.get(how);
			const told = ball ?? rows.get(how) ?? [];
			// What it is stands first in a row; what it needs and how long it takes help only those who look for that word.
			const means = told.map((it) => it.split(" | ")[0]!.trim());
			return {
				name: `${event}/${how}`,
				source: ball ? `docs/players.md#${game}` : `${path}#${headings[0]}`,
				title: `${does}（${whose}）`,
				about: [`${does}（${whose}）`, ...means].join("\n"),
				details: told.join("\n"),
			};
		});
	});
}
