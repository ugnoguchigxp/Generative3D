/**
 * What an AI and a model that it has written tell of themselves. A model is a program that is run in a cage (./cage.ts):
 * all that comes out of it is read by these forms, and is never more than numbers and words.
 */
import { z } from "zod";

const n = z.number();
const key = z.string().min(1).max(40);
const word = z.string().max(80);
const sentence = z.string().max(400);
const point = z.tuple([n, n, n]);
const flat = z.tuple([n, n]);
const color = z.string().max(40);

const value = z.union([n, z.string().max(40)]);
/** What the params of a model are set to, by their names. */
export const valuesForm = z.record(key, value);
export type Values = z.infer<typeof valuesForm>;

const param = z.union([
	z.object({
		label: word,
		of: z
			.array(z.object({ value, label: word }))
			.min(2)
			.max(8),
		initial: value,
	}),
	z
		.object({
			label: word,
			unit: word.default(""),
			min: n,
			max: n,
			step: n.positive(),
			initial: n,
		})
		.refine(
			({ min, max, initial }) => min < max && initial >= min && initial <= max,
			{
				message: "initial has to be from min to max",
			},
		),
]);
export type Param = z.infer<typeof param>;
/** The first so many: a few more than are shown are no fault. */
const some = <T extends z.ZodType>(of: T, most: number) =>
	z
		.array(of)
		.max(100)
		.transform((it) => it.slice(0, most));
const few = (most: number) => ({
	check: (it: object) => {
		const { length } = Object.keys(it);
		return length > 0 && length <= most;
	},
	says: { message: `there have to be 1 to ${most} of them` },
});
const [params, quantities] = [few(4), few(8)];

/** What a model says of itself before anything of it is drawn. */
export const describedForm = z.object({
	params: z.record(key, param).refine(params.check, params.says),
	quantities: z
		.record(
			key,
			z.object({
				label: word,
				unit: word.default(""),
				digits: z.int().min(0).max(6).default(0),
				/** The scale it is drawn by, if it is drawn as a length. */
				scale: key.optional(),
			}),
		)
		.refine(quantities.check, quantities.says),
	/** `reach`: the length in the scene of the largest at the first values. `most`: the longest there is room for. */
	scales: z
		.record(
			key,
			z.object({ unit: word, reach: n.positive(), most: n.positive() }),
		)
		.default({}),
	assumes: some(sentence, 6).default([]),
	camera: z.object({
		eye: point,
		to: point,
		fov: n.min(5).max(100).default(35),
	}),
	/** Seconds in which all of it is seen once. */
	long: n.positive().max(120),
	/** The moments at which the cause is seen best. */
	looks: some(n.min(0), 8).refine((it) => it.length > 0, {
		message: "there has to be one",
	}),
	/** What is to come of other values: the sums are tried with it, and the picture is looked at for it. */
	claims: some(
		z.object({
			/** Which of what was expected it is, counted from 0. */
			of: z.int().min(0),
			set: valuesForm,
			against: valuesForm.default({}),
			quantity: key,
			way: z.enum(["up", "down", "same"]),
			at: n.optional(),
		}),
		8,
	).default([]),
});
export type Described = z.infer<typeof describedForm>;

const placed = {
	id: word.optional(),
	at: point.default([0, 0, 0]),
	/** Degrees about x, y and z, or the direction that its own y axis points in. */
	turn: point.optional(),
	dir: point.optional(),
	/** The same as `dir`. No AI is told of it any more: they took it for a place, and arrows went astray. */
	toward: point.optional(),
	color: color.optional(),
	opacity: n.min(0).max(1).optional(),
	glow: z.boolean().optional(),
};
const many = <T extends z.ZodType>(of: T, most: number) =>
	z.array(of).max(most);
const thingForm = z.discriminatedUnion("is", [
	z.object({ ...placed, is: z.literal("box"), size: point }),
	z.object({ ...placed, is: z.literal("ball"), r: n }),
	z.object({
		...placed,
		is: z.literal("cylinder"),
		r: n,
		top: n.optional(),
		h: n,
		open: z.boolean().optional(),
	}),
	z.object({ ...placed, is: z.literal("cone"), r: n, h: n }),
	z.object({ ...placed, is: z.literal("ring"), r: n, thick: n.optional() }),
	z.object({
		...placed,
		is: z.literal("tube"),
		points: many(point, 200).min(2),
		r: n,
		closed: z.boolean().optional(),
	}),
	z.object({
		...placed,
		is: z.literal("turned"),
		profile: many(flat, 200).min(2),
		sweep: n.optional(),
	}),
	z.object({
		...placed,
		is: z.literal("plate"),
		outline: many(flat, 400).min(3),
		holes: many(many(flat, 200).min(3), 40).optional(),
		depth: n.optional(),
	}),
	z.object({
		...placed,
		is: z.literal("sheet"),
		rows: many(many(point, 80).min(2), 80).min(2),
	}),
	z.object({
		...placed,
		is: z.literal("balls"),
		points: many(point, 1500),
		r: z.union([n, many(n, 1500)]),
		color: z.union([color, many(color, 1500)]).optional(),
	}),
	z.object({
		...placed,
		is: z.literal("line"),
		points: many(point, 600),
		thick: n.optional(),
	}),
	z
		.object({
			...placed,
			is: z.literal("arrow"),
			of: key,
			value: n,
			thick: n.optional(),
		})
		.refine(({ dir, toward }) => dir ?? toward, {
			message: "an arrow needs a dir",
		}),
	z.object({
		...placed,
		is: z.literal("graph"),
		size: flat,
		x: flat,
		y: flat,
		lines: many(z.object({ color, points: many(flat, 600) }), 100).optional(),
		dots: many(z.object({ color, at: flat }), 200).optional(),
	}),
	z.object({ ...placed, is: z.literal("label"), text: word }),
]);
export type Thing = z.infer<typeof thingForm>;

/** All that a model has at one moment. */
export const momentForm = z.object({
	q: z.record(key, n),
	caption: sentence.default(""),
	things: many(thingForm, 800),
});
export type Moment = z.infer<typeof momentForm>;

/** Lengths in the scene of one unit of each scale. */
export const perForm = z.record(key, n.positive());
export type Per = z.infer<typeof perForm>;

/** What the cage answers when it is asked how large a model gets, and what is wrong with it. */
const sizes = z.record(key, n.min(0));
export const foundForm = z.object({ first: sizes, top: sizes, tried: n });
const long = z.string().transform((it) => it.slice(0, 600));
export const checkedForm = z.object({
	faults: z.array(long).max(40),
	/** The params that change nothing but words or colours. */
	idle: z.array(key).max(8),
	held: z.array(n).max(100),
	broken: z.array(z.object({ of: n, why: long })).max(100),
});
export type Checked = z.infer<typeof checkedForm>;

const kinds = ["model", "scene", "both", "words", "values", "rewrite"] as const;
/** What is said at once to somebody who asks, and what is to be made for them. */
export const planForm = z.object({
	kind: z.enum(kinds),
	title: z.string().max(60),
	says: z.string().max(1200),
	/** What has to be seen, or the question is not answered. */
	core: z.array(sentence).max(3).default([]),
	shows: z.array(sentence).max(4).default([]),
	values: z.array(sentence).max(4).default([]),
	expects: z
		.array(
			z.object({
				change: sentence,
				effect: sentence,
				sure: z.enum(["textbook", "depends", "disputed"]),
			}),
		)
		.max(6)
		.default([]),
	/** It is asked how two cases differ: they are seen beside each other from the beginning. */
	beside: z.boolean().default(false),
	/** Of the model that is there: what is changed, and what that is to be compared with. */
	set: z
		.array(z.object({ name: key, value }))
		.max(4)
		.default([]),
	against: z
		.array(z.object({ name: key, value }))
		.max(4)
		.default([]),
});
export type Plan = z.infer<typeof planForm>;

const doubtsForm = z.array(z.string().max(300)).max(8);
/** As many doubts as are kept, each as long as it may be, and none twice. */
export const fewDoubts = (all: readonly string[]) =>
	[...new Set(all.map((it) => it.slice(0, 300)))].slice(0, 8);

/** A model as it is kept. */
export const modelForm = z.object({
	/** Which player it was written for (./player.ts). */
	player: z.literal(1),
	code: z.string().min(1).max(200_000),
	plan: planForm,
	per: perForm,
	/** What is held to be wrong with it since it was tried: that stays with it, whoever looks at it later. */
	doubts: doubtsForm.optional(),
});
export type Model = z.infer<typeof modelForm>;

/** What somebody has made of a model that they look at. It is no version: it is changed all the time. */
export const viewForm = z.strictObject({
	version: z.int(),
	values: valuesForm,
	/** There if it is seen beside what it is compared with. */
	against: valuesForm.optional(),
	t: n.min(0),
	camera: z.strictObject({ eye: point, to: point }).optional(),
	/** What whoever looked at its numbers holds to be wrong, and whether somebody at the page said that it is. */
	doubts: doubtsForm.optional(),
	wrong: z.boolean().optional(),
});
export type View = z.infer<typeof viewForm>;

/** A quantity with its unit, as it is read. */
export const written = (
	{ unit, digits }: Described["quantities"][string],
	x: number,
) => `${x.toFixed(digits)}${unit && ` ${unit}`}`;

/** Puts the numbers in where a caption names their quantities. (Some write the unit after it, though it is told not to.) */
export const captioned = (
	{ quantities: all }: Pick<Described, "quantities">,
	{ q, caption }: Moment,
) =>
	caption.replace(/\{(\w+)\}([^{]*)/g, (_, name: string, after: string) => {
		const of = all[name];
		if (!of || q[name] === undefined) return `（${name}）${after}`;
		const rest = after.trimStart();
		return (
			written(of, q[name]) +
			(of.unit && rest.startsWith(of.unit) ? rest.slice(of.unit.length) : after)
		);
	});

export const firstValues = ({
	params: all,
}: Pick<Described, "params">): Values =>
	Object.fromEntries(
		Object.entries(all).map(([name, it]) => [name, it.initial]),
	);

/** The values on the way from some to others, `much` of it: what is a number goes there by its steps, a choice is made at once. */
export const between = (
	{ params: all }: Pick<Described, "params">,
	from: Values,
	to: Values,
	much: number,
): Values =>
	Object.fromEntries(
		Object.entries(to).map(([name, end]) => {
			const [param, begin] = [all[name], from[name]];
			if (much >= 1 || !param || "of" in param) return [name, end];
			if (typeof begin !== "number" || typeof end !== "number")
				return [name, end];
			const { min, step } = param;
			const x = begin + (end - begin) * Math.max(0, much);
			return [
				name,
				Number((min + Math.round((x - min) / step) * step).toPrecision(12)),
			];
		}),
	);
/** The two cases that a question is about, where it is about two: before and after, or the one and the other. */
export const askedFor = (
	described: Pick<Described, "params" | "claims">,
): { from: Values; to: Values } | undefined => {
	const claim =
		described.claims.find(({ of, way }) => of === 0 && way !== "same") ??
		described.claims.find(({ way }) => way !== "same");
	const first = firstValues(described);
	return (
		claim && {
			from: { ...first, ...claim.against },
			to: { ...first, ...claim.set },
		}
	);
};
