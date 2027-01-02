/** The score of a tale (../play/tales) that says itself who speaks in it, and how: what is left to say is what else is heard. */
import { existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { form } from "../../src/play";
import { readPart } from "../film/json/source";
import { feet, inWater } from "./common";
import { type Heard, type Score, type Sound, takesOf } from "./score";
import { writtenIn } from "./written";

type Stage = keyof typeof feet;
type Told = {
	/** The stages on which somebody is heard to walk. */
	walks?: readonly Stage[];
	/** One hoof coming down, if there is a horse in it. */
	hoofs?: Sound;
	/** One knock on a table, if somebody raps on it. */
	knocks?: Sound;
	sounds: Readonly<Record<string, Sound>>;
	scenes: Heard["scenes"];
	/** What is sung of the words in the script, if there is a song in it. */
	sung?: Heard["sung"];
	/** What is done, what is heard of it, and how many seconds after that. */
	deeds: readonly (readonly [event: string, clip: string, after?: number])[];
};
export function taleScore(
	name: string,
	json: { title: string },
	{ walks = [], hoofs, knocks, sounds, scenes, sung, deeds }: Told,
): Score {
	const wades = walks.includes("river-bank");
	const strange = walks.filter((it) => !Object.hasOwn(feet, it));
	if (strange.length)
		throw new Error(
			`${name}: walks にある ${strange.join("、")} は、scripts/sound/common.ts の feet にありません。`,
		);
	const steps = walks.map((it) => [feet[it].name, feet[it].sound] as const);
	// Registering the whole shelf need not parse any of its scripts.
	let heard: Heard | undefined;
	return {
		title: json.title,
		work: `scripts/play/tales/${name}.json`,
		out: `verification-reports/sound/${name}`,
		sounds: {
			...sounds,
			...Object.fromEntries(steps),
			...(wades && { "step-water": inWater }),
			...(hoofs && { hoof: hoofs }),
			...(knocks && { knock: knocks }),
		},
		get heard() {
			return (heard ??= {
				...writtenIn(form.parse(json), {
					steps: Object.fromEntries(
						walks.map((it) => [it, takesOf(feet[it].name, feet[it].sound)]),
					),
					wet: wades ? takesOf("step-water", inWater) : [],
				}),
				...(hoofs && { hoofs: takesOf("hoof", hoofs) }),
				...(knocks && { knocks: takesOf("knock", knocks) }),
				scenes,
				...(sung && { sung }),
				deeds: deeds.map(([event, clip, after]) => ({
					event,
					clip,
					...(after !== undefined && { after }),
				})),
			});
		},
	};
}

/**
 * The scores that are in JSON (docs/film-json.md): `score` of <tale>/score.json, beside the script <tale>.json. Of a
 * tale that is gone only its folder may be left.
 */
export const scoresIn = async (tales: string): Promise<Record<string, Score>> =>
	Object.fromEntries(
		await Promise.all(
			[...new Bun.Glob("*/score.json").scanSync(tales)]
				.filter((path) => existsSync(join(tales, `${dirname(path)}.json`)))
				.sort()
				.map(async (path) => {
					const name = basename(dirname(path));
					const [{ score }, tale] = await Promise.all([
						readPart<{ score: Told }>(join(tales, path)),
						Bun.file(join(tales, `${name}.json`)).json(),
					]);
					return [name, taleScore(name, tale, score)] as const;
				}),
		),
	);
