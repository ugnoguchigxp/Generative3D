/** From what was seen in a picture, in words, to an actor who looks like them. */
import { join } from "node:path";
import { z } from "zod";
import { settled, short } from "../../src/people/asked";
import { blends } from "../../src/people/choices";
import { belonging, costumes } from "../../src/people/costumes";
import { hairKinds } from "../../src/people/hair";
import { readModel } from "../../src/people/model";
import { portraitCard } from "../people/portrait-card";
import { portraitSearch } from "../people/portrait-search";
import { understood } from "../../src/people/understood";
import { misasked } from "../play/asked";
import { merged, type OnFile, outfit, person } from "./form";
import { kept } from "./keep";
import { called, type Facts } from "./facts";

const oneOf = (list: readonly { name: string }[], what: string) =>
	z
		.string()
		.refine((it) => list.some(({ name }) => name === it), `no such ${what}`);
export const card = z.strictObject({
	id: person.shape.id,
	/** Of a myth or a tale Wikidata has no facts: all their names are written here. */
	kind: z.enum(["real", "legend", "fiction"]).default("real"),
	region: z.enum(["japan", "west", "other"]),
	/** The name to show, where the one on Wikidata is in another script or is out of date. */
	name: z.string().min(1).optional(),
	/** Besides those that Wikidata knows: the family name alone, a pen name. */
	names: z.array(z.string().min(1)).default([]),
	/** Where Wikidata has the wrong year. Null is a year that nobody knows. */
	born: z.int().nullable().optional(),
	died: z.int().nullable().optional(),
	line: person.shape.line,
	profile: z.string().min(40).max(400),
	/** The texts that tell of a legendary or literary character. */
	sources: person.shape.sources,
	face: person.shape.face,
	blend: oneOf(blends, "blend"),
	costume: oneOf(costumes, "costume"),
	outfits: z
		.array(outfit.extend({ costume: oneOf(costumes, "costume") }))
		.optional(),
	looks: portraitCard,
	/** What a picture shows and no search finds: the cut of the hair, the clothes. Left to chance they would be anybody's. */
	hair: z.looseObject({ kind: oneOf(hairKinds, "hair") }),
	wear: z.looseObject({
		top: z.string(),
		topColour: z.string(),
		over: z.string(),
		overColour: z.string().optional(),
		bottom: z.string(),
		bottomColour: z.string().optional(),
	}),
	/** Any other of a person's dials. (Hair and clothes have a place of their own, and here they would be lost.) */
	over: z
		.record(z.string(), z.unknown())
		.refine(
			(it) => !("hair" in it || "wear" in it),
			"hair と wear は over の中でなく、カードに直接書く",
		)
		.default({}),
});
export type Card = z.infer<typeof card>;

/** All of somebody that takes no drawing. */
export function told(it: Card, facts?: Facts) {
	const { blend, costume, looks, hair, wear, over } = it;
	const names = [
		...(it.name ? [it.name] : []),
		...called(facts?.names ?? []),
		...it.names,
	];
	const year = (own: number | null | undefined, known?: number) =>
		own === undefined ? known : (own ?? undefined);
	return {
		id: it.id,
		names: [...new Set(names)],
		kind: it.kind,
		region: it.region,
		born: year(it.born, facts?.born),
		died: year(it.died, facts?.died),
		living: facts && !facts.dead,
		line: it.line,
		profile: it.profile,
		sources: it.kind === "real" ? facts?.sources : it.sources,
		face: it.face,
		card: {
			blend,
			costume,
			looks,
			hair,
			wear,
			over,
			...(it.outfits && { outfits: it.outfits }),
		},
	};
}

/** Nothing that nobody has seen on them. */
const plain = {
	pattern: "plain",
	overPattern: "plain",
	bottomPattern: "plain",
	blocks: "none",
	overBlocks: "none",
	mark: "none",
	glasses: "none",
	frameColour: "#1f1c1c",
	earrings: "none",
	necklace: "none",
	watch: "none",
	gloves: "none",
	slung: "none",
	shoulders: "none",
	waist: "none",
} as const;

/** The same number for the same person, whenever and wherever they are made. */
const seedOf = (id: string) => Number(Bun.hash.crc32(id)) % 2 ** 31;

export async function making() {
	const find = portraitSearch(
		readModel(
			await Bun.file(
				join(import.meta.dir, "../../src/people/assets/people.bin"),
			).bytes(),
		),
	);
	return (it: Card, facts?: Facts): OnFile => {
		const { sex, age } = it.looks;
		const from = settled({
			seed: seedOf(it.id),
			portrait: true,
			sex: sex === "man" ? 1 : sex === "woman" ? -1 : 0,
			age,
			blend: it.blend,
			costume: it.costume,
			// (Nothing of the face is left to chance: what the card does not name is middling.)
			variety: 0,
			looks: 0.75,
			drawn: 0.5,
			likeness: 0.8,
			kinds: {
				contour: "own",
				eyes: "own",
				nose: "own",
				mouth: "own",
				ears: "own",
			},
			body: {},
			mood: {},
			pose: "plain",
			wear: plain,
			look: { relief: 0.6, freckles: 0, tattoo: "none", beard: "none" },
		});
		const found = short(find(it.looks, from).person);
		const own = {
			...it.over,
			hair: { hat: "none", ...it.hair },
			wear: it.wear,
		};
		const wrong = misasked(own);
		for (const { look } of it.outfits ?? [])
			if (look) wrong.push(...misasked({ look }));
		if (wrong.length)
			throw new Error(
				wrong
					.map(({ why, may }) => why + (may ? ` (${may.join(", ")})` : ""))
					.join("; "),
			);
		const usual = merged(found, understood(own));
		// The outfit selector needs the age even when short() omitted the seed's default.
		const looks = [{ age, asked: { ...usual, age } }];
		for (const other of it.outfits ?? []) {
			if (
				looks.some(
					({ age, asked }) =>
						age === other.age && asked.costume === other.costume,
				)
			)
				throw new Error(
					`${other.age}歳の衣装 ${other.costume} が重複しています`,
				);
			// The hat and layers come from the new role. Preserve the haircut at the same age.
			const { wear: _wear, hair, ...same } = usual;
			if (other.look)
				same.look = { ...same.look, ...understood({ look: other.look }).look };
			const { hat: _hat, hatColour: _colour, ...cut } = hair ?? {};
			// A different age may have its own historical haircut as well as a uniform.
			const { roles } = belonging(other.costume);
			const style = roles.length === 1 ? roles[0]?.hairStyle : undefined;
			looks.push({
				age: other.age,
				asked: {
					...same,
					age: other.age,
					costume: other.costume,
					hair: other.age === age ? cut : { kind: style?.kind ?? it.hair.kind },
				},
			});
		}
		const { base, variants, keys } = kept(looks);
		return person.parse({
			...told(it, facts),
			base,
			variants,
			usual: keys[0],
		});
	};
}
