/** One person on file (../../catalog/people): who they are, and how an actor is asked for who looks like them. */
import { z } from "zod";
import type { Asked } from "../../src/people/asked";

const parts = [
	"origin",
	"kinds",
	"face",
	"body",
	"mood",
	"hair",
	"wear",
	"look",
] as const;
/** What belongs to a time of a life or to an occasion, and never to the person. */
const passing = ["age", "costume", "hair", "wear", "mood", "pose"] as const;

const line = z.string().trim().min(1);
/** Additional outfits explicitly chosen for the profile, separate from appearances in works. */
export const outfit = z.strictObject({
	age: z.int().min(18).max(85),
	label: line,
	costume: line,
	/** Grooming and signs of age may differ from the usual portrait. */
	look: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});
const asked = z.record(z.string(), z.unknown());
const year = z.int().min(-3000).max(2026);
export const person = z
	.strictObject({
		id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
		/** The first is shown; the others are only looked up. */
		names: z.array(line).min(1),
		kind: z.enum(["real", "legend", "fiction", "role"]),
		born: year.optional(),
		died: year.optional(),
		living: z.boolean().optional(),
		region: z.enum(["japan", "west", "other"]).optional(),
		line: line.max(60),
		profile: line.max(400).optional(),
		sources: z.array(line).optional(),
		/** What the face was made after: a photo, a portrait from life, how they are known to look (no picture was at hand), or nothing. */
		face: z.enum(["photo", "portrait", "memory", "imagined"]),
		/** What was seen in the picture, for whoever is made from that (./make.ts). */
		card: z.looseObject({ outfits: z.array(outfit).optional() }).optional(),
		base: asked,
		/** By age, for whoever asks for somebody when young. */
		variants: z.record(z.string().regex(/^\d+[a-z]?$/), asked),
		usual: z.string(),
		/** Where they act: the file and the part. */
		roles: z.array(line).optional(),
	})
	.superRefine((it, wrong) => {
		const say = (message: string) =>
			wrong.addIssue({ code: "custom", message });
		if (!it.variants[it.usual]) say(`usual ${it.usual} is no variant`);
		if (it.kind === "real") {
			if (!it.profile || !it.sources?.length)
				say("a real person needs a profile and its sources");
			if (it.living === undefined) say("a real person is living or is not");
			if (it.living && it.died !== undefined) say("living, and yet died");
		}
		if (
			it.born !== undefined &&
			it.died !== undefined &&
			(it.died < it.born || it.died - it.born > 120)
		)
			say("no life goes from born to died");
	});
export type OnFile = z.infer<typeof person>;

/** One layer of what is asked for over another. */
export function merged(base: Asked, over: Asked): Asked {
	const out: Record<string, unknown> = { ...base, ...over };
	for (const part of parts)
		if (base[part] && over[part]) out[part] = { ...base[part], ...over[part] };
	return out as Asked;
}

/** What all of these have in common of the person, and what each has besides: `merged` gives every one of them back. */
export function apart(all: readonly Asked[]) {
	const [first, ...rest] = all as readonly Record<string, unknown>[];
	const same = Bun.deepEquals;
	const base: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(first ?? {})) {
		if ((passing as readonly string[]).includes(key)) continue;
		if (!(parts as readonly string[]).includes(key)) {
			if (rest.every((it) => same(it[key], value))) base[key] = value;
			continue;
		}
		const common = Object.entries(value as object).filter(([name, own]) =>
			rest.every((it) =>
				same((it[key] as Record<string, unknown> | undefined)?.[name], own),
			),
		);
		if (common.length) base[key] = Object.fromEntries(common);
	}
	const over = (all as readonly Record<string, unknown>[]).map((it) =>
		Object.fromEntries(
			Object.entries(it).flatMap(([key, value]) => {
				if (!(key in base)) return [[key, value]];
				if (!(parts as readonly string[]).includes(key)) return [];
				const own = Object.entries(value as object).filter(
					([name]) => !(name in (base[key] as object)),
				);
				return own.length ? [[key, Object.fromEntries(own)]] : [];
			}),
		),
	);
	return { base: base as Asked, over: over as Asked[] };
}

/** How to ask for somebody on file: at the age nearest to the one wanted, or as they are best known. */
export function askFor(it: OnFile, age?: number, costume?: string): Asked {
	if (costume !== undefined) {
		const chosen = Object.values(it.variants).find(
			(v) => v.costume === costume && (age === undefined || v.age === age),
		);
		if (!chosen)
			throw new Error(`${it.id} に衣装 ${costume} の登録がありません`);
		return merged(it.base as Asked, chosen);
	}
	const nearest =
		age === undefined
			? it.usual
			: Object.keys(it.variants).reduce((a, b) =>
					Math.abs(parseInt(b) - age) < Math.abs(parseInt(a) - age) ? b : a,
				);
	return merged(it.base as Asked, it.variants[nearest] as Asked);
}
