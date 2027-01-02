/** Which garments an outfit comes to, and what each is cut like for whoever wears it. */
import type { Person } from "./asked";
import { heldAt } from "./leg-wraps";
import type { Outfit } from "./outfit";
import type { Woven } from "./wear-cloth";
import {
	type BottomCut,
	type Choice,
	inBoots,
	type Kind,
	kind,
	overBoots,
	type TopCut,
} from "./wear-kind";
import { along } from "./wear-body";
import { belts, garments } from "./wear-kinds";
import { KNEE } from "./wear-mesh";

/** What a garment is made of. */
export interface Stuff extends Woven {
	/** Names out of the lists of ./wear-blocks.ts. */
	blocks: string;
	blocksColour: string;
	mark: string;
	/** Figures for the back, "" for none: ./wear-number.ts. */
	number: string;
	numberFront: string;
	numberColour: string;
	numberFrontColour: string;
	numberEdgeColour: string;
}
/** One garment to be made, and how it is to sit with the others. */
export interface Order {
	kind: Kind;
	top?: TopCut;
	bottom?: BottomCut;
	cloth: Stuff;
	trim: string;
	/** Without sleeves, as they are inside those of what is worn over. */
	bare: boolean;
	/** Something is worn over it: its collar lies under that one's, or `out` on what has none. */
	within: boolean | "out";
	/** The name in `belts` of what is round the waist. */
	belt: string;
	/** The wearer fills it, so that nothing bunches about the waist. */
	stout: boolean;
}

/** What is seen of it is what comes out of the sleeves and the neck of the top. */
export const undershirts: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "long", label: "長袖" },
	{ name: "half", label: "五分袖" },
];
const beneath = kind({
	name: "undershirt",
	label: "下に着る長袖",
	top: {
		hem: 0.87,
		ease: 0.004,
		loose: 0.15,
		neck: "crew",
		collar: "rib",
		sleeve: 1.98,
		sleeveEase: 0.006,
	},
	colours: [],
});
/** With what round the neck a shirt is buttoned up to the throat. */
export const buttonsUp = (necklace: string) => /(tie|cravat)$/i.test(necklace);
/** What the wearer's wish for a fit makes of a cut. */
function fitting(
	whole: TopCut,
	{ fit, pushed, necklace, undone, over }: Outfit,
): TopCut {
	const cut = pushedUp(whole, pushed);
	if (undone > 0.5) {
		if (cut.open) cut.open = apart(cut.open);
		else if (over === "none" && cut.neck === "shirt")
			Object.assign(cut, { neck: "open", collar: "open" });
	}
	// A tie closes a collar that lies open: its knot would sit on the bare breast.
	if (cut.collar === "open" && buttonsUp(necklace) && !cut.open)
		Object.assign(cut, { neck: "shirt", collar: "shirt" });
	const buttoned = cut.neck !== "shirt" || buttonsUp(necklace);
	// A wide fit is as the cut says; the usual one stands closer than that.
	return {
		...cut,
		neck: buttoned ? cut.neck : "unbuttoned",
		ease: Math.max(0.005, cut.ease * 0.88 + fit * 0.01),
		// What flares out, a dress or a long coat, falls freely as it is.
		loose: Math.min(
			1,
			Math.max(
				0,
				cut.loose * ((cut.flare ?? 0) > 0.07 ? 1 : 0.78) + fit * 0.35,
			),
		),
		sleeveEase: cut.sleeve
			? Math.max(0.006, cut.sleeveEase! * 0.95 + fit * 0.01)
			: undefined,
	};
}
/** Sleeves that stretch can be pushed up the arm: there they sit tight, and bag over it. */
function pushedUp(cut: TopCut, pushed: number): TopCut {
	if (pushed < 0.1 || cut.sleeve < 1.6 || cut.padded !== undefined)
		return { ...cut };
	if (!/rib|plain/.test(cut.cuff ?? "plain")) return { ...cut };
	return {
		...cut,
		sleeve: cut.sleeve - 0.72 * pushed,
		sleeveEase: cut.sleeveEase! + 0.007 * pushed,
		cuff: "rib",
	};
}
function fittingLegs(kind: Kind, wear: Outfit): BottomCut {
	const { fit, shoes } = wear;
	const cut = kind.bottom!;
	const by = (ease: number, much: number) => Math.max(0.004, ease + fit * much);
	// Over boots the legs end higher, and stand off them.
	const booted = overBoots(cut, shoes);
	const { shape, end = 0 } = cut;
	// Close ones end within a tall boot.
	if (inBoots(cut, shoes))
		return {
			...cut,
			hem: Math.min(0.1, cut.hem),
			booted: shoes === "westernBoots" ? 0.2 : 0.33,
			ease: by(cut.ease, 0.006),
			knee: Math.min(0.02, by(cut.knee!, 0.009)),
			end: 0.002,
		};
	// Straps press them to the shins under a catcher's guards.
	if (wear.wraps === "shinGuards" && shape === "trousers" && cut.hem < 0.2)
		return {
			...cut,
			// (As within a boot, but all the way down: nothing of them is left out.)
			booted: 0.05,
			ease: by(cut.ease, 0.006),
			knee: Math.min(0.014, cut.knee!),
			end: 0.006,
		};
	// Where bands are wound round the legs they end a little within.
	const held = heldAt(cut, wear);
	if (held)
		return {
			...cut,
			held,
			hem: held - 0.034,
			ease: by(cut.ease, 0.006),
			knee: by(cut.knee!, 0.009),
			end: 0.003,
		};
	const hem = cut.hem + (booted ? 0.024 : 0);
	return {
		...cut,
		hem,
		// A wide or a pressed one falls straight to the shoe.
		stacked:
			shape === "trousers" &&
			end > 0.02 &&
			end < 0.07 &&
			hem < 0.12 &&
			!kind.details.includes("crease"),
		ease: by(cut.ease, 0.006),
		knee: cut.knee === undefined ? undefined : by(cut.knee, 0.009),
		end:
			cut.end === undefined
				? undefined
				: Math.max(booted ? 0.024 : 0, by(cut.end, 0.009)),
		flare: cut.flare === undefined ? undefined : cut.flare + fit * 0.04,
	};
}

/** Unbuttoned, both sides hang apart from the breast down, and as they were at the neck. */
const apart = (open: NonNullable<TopCut["open"]>): TopCut["open"] => [
	[open[0]![0], 0.094],
	[1.12, Math.max(0.056, along(open, 1.12))],
	...open
		.filter(([y]) => y > 1.2)
		.map(([y, gap]): [number, number] => [y, Math.max(0.05, gap)]),
];
/** Trousers with their ends rolled up over the ankle. */
function rolledUp(kind: Kind, { rolled, shoes }: Outfit): Kind {
	const { bottom, details } = kind;
	if (rolled <= 0.5 || bottom?.shape !== "trousers" || bottom.hem > 0.2)
		return kind;
	// (Nor over a tall boot: they would end in it, and it is made no higher than those that come down over it need it.)
	if (details.includes("cuffRib") || inBoots(bottom, shoes)) return kind;
	if (shoes === "tallBoots") return kind;
	return {
		...kind,
		details: [...new Set([...details, "turnup" as const])],
		bottom: { ...bottom, hem: bottom.hem + 0.055 },
	};
}

const stepped = (n: number, by: number) => Math.round(n / by) * by;
/** What is cut to measure, as long, as wide and with such bands as are asked for. */
function measured(kind: Kind, wear: Outfit): TopCut {
	const cut = kind.top!;
	const { hemLong, hemWide, bandWide } = wear;
	if (!kind.measured) return cut;
	return {
		...cut,
		// Without a belt it hangs straight down.
		...(wear.belt === "none" && kind.details.includes("girt")
			? { waist: undefined, gathers: undefined }
			: {}),
		// Never down to the ground, nor up over the hip. (In steps, for each has weights of its own: ./wear.ts.)
		hem: stepped(
			Math.min(0.86, Math.max(0.045, cut.hem - 0.13 * hemLong)),
			0.005,
		),
		flare: stepped(Math.max(0, cut.flare! + 0.12 * hemWide), 0.01),
		bands: 0.046 * Math.min(1, Math.max(0, bandWide)),
	};
}

/** The strong fill a jacket's shoulders by themselves, and the small need less in them. */
export const padsOf = ({ age, body }: Person) =>
	Math.min(1, Math.max(0, 1.9 - (body.muscle ?? 0))) *
	(1 + 0.2 * Math.max(-3, Math.min(0, body.height ?? 0))) *
	(1 - 0.5 * Math.min(1, Math.max(0, (age - 60) / 15)));
/** Which garments an outfit comes to, the ones underneath first. */
export function orders(wear: Outfit, pads: number, stout: boolean): Order[] {
	const find = (slot: "top" | "over" | "bottom", name: string) =>
		garments[slot].find((k) => k.name === name && name !== "none");
	const legs = find("bottom", wear.bottom);
	const low = legs && rolledUp(legs, wear);
	const over = find("over", wear.over);
	const up = low?.alone ? undefined : find("top", wear.top);
	const belted = belts.some((b) => b.name === wear.belt) ? wear.belt : "none";
	// It goes over what hangs down past the hips, and holds that.
	const girt = !!up?.details.includes("girt");
	const make = (
		kind: Kind,
		cloth: Pick<Stuff, "colour" | "pattern"> & Partial<Stuff>,
		more: Partial<Order>,
	): Order => ({
		kind,
		cloth: {
			second: wear.patternColour,
			size: wear.patternSize,
			bold: wear.patternBold,
			blocks: "none",
			blocksColour: cloth.colour,
			mark: "none",
			number: "",
			numberFront: "none",
			numberColour: wear.numberColour,
			numberFrontColour: wear.numberFrontColour,
			numberEdgeColour: wear.numberEdgeColour,
			...cloth,
		},
		trim: wear.trimColour,
		bare: false,
		within: false,
		belt: "none",
		stout,
		...more,
	});
	const figures = { number: wear.number, numberFront: wear.numberFront };
	const under = {
		blocks: wear.blocks,
		blocksColour: wear.blocksColour,
		mark: over ? "none" : wear.mark,
		...(over ? {} : figures),
	};
	const lower = { colour: wear.bottomColour, pattern: wear.bottomPattern };
	// Work clothes in one colour have their bands on the legs as well.
	const lit =
		wear.overBlocks === "reflective" && wear.overColour === wear.bottomColour;
	const dress = up?.dress && !low?.holds;
	const bottom =
		low && !dress && !low.alone
			? make(
					low,
					{
						...lower,
						blocks: lit ? "reflective" : wear.bottomBlocks,
						blocksColour: lit ? wear.overBlocksColour : wear.bottomBlocksColour,
					},
					{
						bottom: fittingLegs(low, wear),
						belt: low.bottom!.bib || girt ? "none" : belted,
					},
				)
			: undefined;
	const tucked =
		!!up &&
		!!bottom &&
		!dress &&
		(up.tuck ||
			!!low!.holds ||
			!!low!.bottom!.bib ||
			((over?.name === "blazer" || over?.name === "waistcoat") &&
				up.top!.neck === "shirt") ||
			// Nothing hangs out from under a jacket that ends at the waist.
			(!!over?.top!.sleeve && over.top!.hem >= 0.93 && up.top!.ease < 0.02) ||
			(belted !== "none" && !girt && up.top!.ease < 0.018));
	let top: Order | undefined;
	if (up) {
		let cut = fitting(measured(up, wear), wear);
		// Inside a jacket it lies close, so that nothing of it comes through.
		// Its own sleeves are never seen, and hide no more of the arm than those over them.
		if (over?.top!.sleeve)
			cut = {
				...cut,
				ease: Math.min(cut.ease, 0.005),
				loose: cut.loose * 0.3,
				sleeve: Math.min(
					cut.sleeve,
					pushedUp(over.top!, wear.pushed).sleeve -
						// Into a wide sleeve one looks from its end: there is an arm in it.
						(over.top!.cuff === "hanging" ? 0.33 : 0),
				),
			};
		if (tucked) {
			const waist = low!.bottom!.top;
			cut = {
				...cut,
				waist: waist - 0.012,
				hem: waist - 0.085,
				flare: 0,
				tail: 0,
			};
		}
		top = make(
			up,
			{ colour: wear.topColour, pattern: wear.pattern, ...under },
			{
				top: cut,
				bare: !!over?.top!.sleeve,
				within: over ? (over.top!.collar === "none" ? "out" : true) : false,
				belt: dress || (girt && !tucked) ? belted : "none",
			},
		);
	}
	// It lies close under the top, and ends where that does.
	const lining =
		top?.top && !over && !dress && wear.undershirt !== "none"
			? make(
					beneath,
					{ colour: wear.undershirtColour, pattern: "plain" },
					{
						top: {
							...beneath.top!,
							...(/^(v|open|unbuttoned|shirt|laid|deep)$/.test(top.top.neck)
								? {}
								: { neck: "scoop", collar: "none" }),
							sleeve: wear.undershirt === "long" ? 1.98 : 1.12,
							hem: top.top.hem + 0.02,
							...(tucked ? { waist: top.top.waist, flare: 0, tail: 0 } : {}),
						},
						within: true,
					},
				)
			: undefined;
	const suit = low?.alone
		? make(
				low,
				{ ...lower, ...under },
				{
					top: fitting(low.top!, wear),
					bottom: fittingLegs(low, wear),
					belt: belted,
				},
			)
		: undefined;
	const first = tucked ? [lining, top, bottom] : [bottom, lining, top];
	const inner = up ?? suit;
	let outer: Order | undefined;
	if (over) {
		const cut = fitting(over.top!, wear);
		// What is under it already stands off the skin.
		if (inner) cut.ease = 0.01 + Math.max(0, cut.ease - 0.012) * 0.45;
		if (cut.padded !== undefined) cut.padded *= pads;
		outer = make(
			over,
			{
				colour: wear.overColour,
				pattern: wear.overPattern,
				blocks: wear.overBlocks,
				blocksColour: wear.overBlocksColour,
				mark: wear.mark,
				...figures,
			},
			{
				top: cut,
				belt: over.details.includes("belted") ? "cloth" : "none",
			},
		);
	}
	const all = [suit, ...first, outer].filter((o) => o !== undefined);
	const long = ({ top, bottom }: Order) =>
		bottom?.shape === "skirt" ? bottom.hem <= KNEE : !!top && top.hem <= KNEE;
	for (const [i, { top }] of all.entries())
		if (top && all.slice(0, i).some(long)) top.along = true;
	return all;
}
