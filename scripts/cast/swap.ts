/** Somebody on file plays a part of a work instead of who is in it. Only the looks change: the part keeps its name, its lines and its voice. */
import { join } from "node:path";
import type { Asked } from "../../src/people/asked";
import { kitted } from "../../src/people/kits";
import { castOf } from "../../src/acting";
import { askFor, type OnFile } from "./form";

const root = join(import.meta.dir, "../..");

/** How somebody looks in a part: as they stand there, and in their own clothes or in those of the part. */
export function recast(part: Asked, by: Asked, clothes: "own" | "part"): Asked {
	const { pose: _, ...own } = by;
	const posed = part.pose && { pose: part.pose };
	if (clothes === "own") return { ...own, ...posed };
	// All that is worn, asked for or not: what is not asked for would be thrown anew with the other's number.
	const { costume } = kitted(part);
	const { wear, hair } = castOf(part);
	const { glasses, frameColour } = castOf(by).wear;
	const { kit: _kit, ...person } = own;
	return {
		...person,
		...posed,
		...(costume && { costume }),
		// Glasses belong to the face, and a hat to the clothes.
		wear: { ...wear, glasses, frameColour },
		hair: {
			...by.hair,
			hat: hair.hat,
			hatColour: hair.hatColour,
			hatTrimColour: hair.hatTrimColour,
		},
	};
}

const GROWN = 18;
/** Somebody at an age, from the nearest look there is. Nobody is made a child who is on file as a grown-up only. */
export function aged(by: OnFile, age?: number): Asked | undefined {
	const own = askFor(by, age);
	if (age === undefined) return own;
	return age < GROWN && (own.age ?? GROWN) >= GROWN
		? undefined
		: { ...own, age };
}

/** The file of a part, and its key there: "tales/archimedes#letter", "works/xray/main#guest". */
export function placeOf(role: string) {
	const [way = "", key = ""] = role.split("#");
	const [kind, work = "", own = "cast"] = way.split("/");
	return {
		file:
			kind === "tales"
				? `scripts/play/tales/${work}.json`
				: `works/${work}/${own}.json`,
		work,
		key,
	};
}

type Tree = { [key: string]: unknown };
const inside = (it: unknown): it is Tree => !!it && typeof it === "object";

/** Put somebody at a key, wherever in the file it is; true if there was such a part. */
function put(
	at: unknown,
	key: string,
	change: (person: Asked) => Asked,
): boolean {
	if (!inside(at)) return false;
	if (Array.isArray(at)) {
		const part = at.find(
			(it): it is Tree => inside(it) && it.id === key && inside(it.person),
		);
		if (part) {
			part.person = change(part.person as Asked);
			return true;
		}
	} else if (inside(at[key]) && typeof (at[key] as Tree).seed === "number") {
		at[key] = change(at[key] as Asked);
		return true;
	}
	return Object.values(at).some((it) => put(it, key, change));
}

/** The files of a work with somebody else in the parts named, and what was there before. */
export async function swapped(
	roles: readonly string[],
	by: OnFile,
	{ age, clothes }: { age?: number; clothes: "own" | "part" },
) {
	const files = new Map<string, unknown>();
	const before: Asked[] = [];
	/** Parts of children that nobody took. */
	const kept: string[] = [];
	for (const role of roles) {
		const { file, key } = placeOf(role);
		if (!files.has(file))
			files.set(file, await Bun.file(join(root, file)).json());
		const done = put(files.get(file), key, (person) => {
			// Whoever plays somebody young and old is asked for at the age of each part.
			const own = aged(by, age ?? (roles.length > 1 ? person.age : undefined));
			if (!own) {
				kept.push(role);
				return person;
			}
			before.push(person);
			return recast(person, own, clothes);
		});
		if (!done) throw new Error(`${file} に ${key} がいません`);
	}
	return { files, before, kept };
}
