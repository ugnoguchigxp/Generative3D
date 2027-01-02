/** What may be asked of the pictures that give their own light, in numbers and names alone: ./index.ts draws them. */
import type { Choice, Values } from "../../algorithms/values";
import type { Page, PropPlan, Size } from "../../play/registered";

/** A picture that stands there by itself; its middle is half as high as it is. */
export const [WIDE, HIGH] = [3.6, 2] as const;
/** The same as the screen of a stand: so many times as large, its middle so high. */
export const STAND = { scale: 0.5, middle: 1.12 } as const;

/** The same in the dark that goes on all round it: so many times as large, its middle so high. */
export const DARK = { scale: 0.3, middle: 1.12 } as const;

/** When each of the two cars in `soundwaves` is heard, for how long, and when both are there: its sounds go by them too. */
export const SOUNDS = {
	first: 1.1,
	second: 6.6,
	lasts: 4,
	both: 10.7,
} as const;

const as = (usual: As) =>
	({
		means:
			"whether it is a dark picture by itself, two metres high and lit from within, for a shot that has nothing else in it (picture), or a screen on a stand that people can be about, half as large (on-stand)",
		usual,
		of: ["picture", "on-stand"],
	}) as const satisfies Choice;
/** For what is told by pictures alone, one after the other in one dark room. */
const asToo = (usual: As) =>
	({
		means: `${as(usual).means}, or a third as large with the dark going on all round it, so that no edge of it is seen, for a dark room with several of them in it (in-the-dark)`,
		usual,
		of: [...as(usual).of, "in-the-dark"],
	}) as const satisfies Choice;
export type As = "picture" | "on-stand" | "in-the-dark";
export const sizeOf = (as: As): Size =>
	as === "on-stand"
		? [1.86, 1.65, 0.42]
		: as === "in-the-dark"
			? [WIDE * DARK.scale, DARK.middle + (HIGH * DARK.scale) / 2, 0.2]
			: [WIDE, HIGH, 0.26];
/** Taken with `chest` there is all of it in the picture, and next to nothing of what is round it. */
const pageOf = (as: As): Page =>
	as === "on-stand"
		? { from: 0.36, to: 1.88, wide: 2.7 }
		: as === "in-the-dark"
			? { from: 0.72, to: 1.52, wide: 1.42 }
			: { from: -0.36, to: 2.36, wide: 4.9 };

export const asksOf = {
	cutbalance: {
		does: {
			means:
				"A sphere and a cylinder emerging from a manuscript (undertext), sections of three solids through their centres (equator), higher and lower with the corresponding lever arms (opposite-cuts), thirds of the cylinder in six pieces (split-thirds), or balancing four weights with one (four-weights)",
			usual: "equator",
			of: [
				"undertext",
				"equator",
				"opposite-cuts",
				"split-thirds",
				"four-weights",
			],
		},
		as: asToo("picture"),
	},
	foldstring: {
		does: {
			means:
				"how the one string goes on: it folds itself slowly, in 5.5 seconds (folds-up); it lies there and sways, and then folds in a third of a second (snaps); it folds in 1.6 seconds, and a small ball comes and clicks into its hollow at 3.2 (docks); or it is folded, and comes loose in 1.8 (loosens)",
			usual: "folds-up",
			of: ["folds-up", "snaps", "docks", "loosens"],
		},
		as: asToo("picture"),
	},
	foldwall: {
		does: {
			means:
				"what is seen of a wall of 14,400 strings: one that is folded and lit, the second beside it, which lights up at once and is folded at 2.4 seconds, and from 3.4 to 10 the whole wall, dark but for those two (one-more); twelve that are lit, as many of these as there are known of all, and from 1.2 to 7 the dark wall round them (few-known); the wall dark, and from 0.6 one, two, four, eight and so on until all are folded and lit at 6.6 (all-fold); or the lit wall, from which some go to nine windows of all kinds, there at 4 (shared-out)",
			usual: "all-fold",
			of: ["one-more", "few-known", "all-fold", "shared-out"],
		},
		as: asToo("picture"),
	},
	letterwall: {
		does: {
			means:
				"what is seen of the letters A, C, G and T: a double helix that unwinds into a row of letters from 6 to 13.5 seconds (unwinds); a row that goes by (passes); one letter that turns over from C to T from 4 to 5.2 seconds (changes); the row, and from 0.5 to 6 a whole wall of rows about it (gathers); lights of all strengths over the wall from its left end to its right, in 4.5 seconds, only a few of them strong (lights); or one of the strong ones, nearer and nearer until 4, as the rest go dark (finds)",
			usual: "lights",
			of: ["unwinds", "passes", "changes", "gathers", "lights", "finds"],
		},
		as: asToo("picture"),
	},
	movetree: {
		game: {
			means:
				"of which game it is what may come next: chess, with about 35 moves to choose from each time, or go, with about 250. From the board at the foot of the picture as many lines go up by 1.6 seconds, and from the end of each as many again by 4: those of chess can be gone through one by one, from 4.4 on, and one is chosen at 7; those of go fill the picture",
			usual: "chess",
			of: ["chess", "go"],
		},
		as: asToo("picture"),
	},
	shapescreen: {
		does: {
			means:
				"what is on it: two shapes of one folded string, laid on each other, that are not quite the same (misfit), or far from it (far-off), or that come from there to be the same in four steps, at 1, 2, 3 and 4 seconds (closes-in); bars of how well each group did, the first far ahead and called AlphaFold (ranking); a cloud of dim dots, onto which a shape comes down at 1 second and fits at 2.4 (fits); a shape with gaps, seen as through a mist, which clears from 0.8 to 2.4 as another comes and fills them (gaps); one shape that turns round (shape-turns); a card with the number 427, which turns over at 0.8 and says AlphaFold (card); the longest of ladders, which goes up towards the moon by 2.9 seconds and ends far below it (far-moon); or a 1 and 300 noughts after it, written in 6 seconds (noughts-300)",
			usual: "shape-turns",
			of: [
				"misfit",
				"far-off",
				"closes-in",
				"ranking",
				"fits",
				"gaps",
				"shape-turns",
				"card",
				"far-moon",
				"noughts-300",
			],
		},
		as: asToo("on-stand"),
	},
	paddlegame: {
		does: {
			means:
				"what goes on in a game of a ball and two bats, or of a ball, a bat and a wall of bricks: the near bat shakes and goes the wrong way, the ball goes by it at 2 seconds and the count beside it is 0 to 21 (bat-misses); it hits the ball at 1.5, the ball goes by the other bat at 3 and the count is 1 to 0 (first-point); it goes on from there and wins point after point, up to the ninth at 9 (wins-on); or the ball goes through a gap at the end of the bricks at 1.7 and breaks them one after the other from behind (tunnel)",
			usual: "bat-misses",
			of: ["bat-misses", "first-point", "wins-on", "tunnel"],
		},
		as: asToo("on-stand"),
	},
	soundwaves: {
		does: {
			means:
				"what is heard in two cars: the first comes in from the left from 1.1 to 5.1 seconds, the second from 6.6 to 10.6, and from 10.7 on there are both of them, one over the other, with lines along them that show that neither is louder (compares)",
			usual: "compares",
			of: ["compares"],
		},
		as: as("on-stand"),
	},
	fivethousand: {
		does: {
			means:
				"five thousand small dots in the dark, one for each car that is to be built in a week: twenty of them light up from 0.6 to 2.5 seconds (twenty), or these are lit, and from 0.8 to 5.4 all the others too (all-lit)",
			usual: "twenty",
			of: ["twenty", "all-lit"],
		},
		as: as("on-stand"),
	},
	periodictable: {
		does: {
			means:
				"The 118 elements in their places, with oganesson highlighted from 1.1 seconds after it comes open",
			usual: "shows",
			of: ["shows"],
		},
		as: asToo("picture"),
	},
} as const satisfies Record<string, Values>;
export type ScreenName = keyof typeof asksOf;
export type Of<N extends ScreenName, K extends string = "does"> =
	(typeof asksOf)[N] extends Record<K, { of: readonly (infer W)[] }>
		? W
		: never;

const planOf = (name: ScreenName, means: string): PropPlan => {
	const values: Values = asksOf[name];
	const asIt = (asked: Readonly<Record<string, unknown>>): As => {
		const own = values.as as Choice;
		return (own.of.includes(asked.as as string) ? asked.as : own.usual) as As;
	};
	return {
		version: name === "letterwall" ? 2 : 1,
		means: `${means}; nobody can carry it, nor stand where it is`,
		can: ["comeOpen"],
		values,
		straight: 0,
		page: (asked) => pageOf(asIt(asked)),
		room: (asked) => ({ size: sizeOf(asIt(asked)) }),
	};
};
export const screens: Readonly<Record<ScreenName, PropPlan>> = {
	cutbalance: planOf(
		"cutbalance",
		"An animated diagram comparing the areas of slices of a sphere, cone and cylinder on a lever",
	),
	foldstring: planOf(
		"foldstring",
		"One string in the dark that folds itself up into the one shape that is its own, as a protein does",
	),
	foldwall: planOf(
		"foldwall",
		"A wall of strings without an end, each of which has a shape of its own to be folded into",
	),
	letterwall: planOf(
		"letterwall",
		"The letters that the plan of a body is written with, A, C, G and T, in the dark: a row of them, or a wall",
	),
	movetree: planOf(
		"movetree",
		"All the moves that there are to choose from in a game, as lines that go up from its board, and those that come after each",
	),
	shapescreen: planOf(
		"shapescreen",
		"What those who look for the shapes of proteins have on their screens",
	),
	paddlegame: planOf(
		"paddlegame",
		"An old game on a screen, plainer than any that was ever sold, which a machine learns to play",
	),
	soundwaves: planOf(
		"soundwaves",
		"What two cars sound like within, as waves on a screen: neither is louder",
	),
	fivethousand: planOf(
		"fivethousand",
		"Five thousand lights in the dark, all of them or all but a few unlit",
	),
	periodictable: planOf(
		"periodictable",
		"The modern periodic table, with the last element marked in its place",
	),
};
