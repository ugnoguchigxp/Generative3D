/** What a work is called and whom it is about, as solid letters, in numbers and names alone: ./index.ts draws it. */
import { types } from "../../algorithms/writing";
import { mended, understood, type WordedValues } from "../../algorithms/values";
import type { PropPlan } from "../../play/registered";

/** What stands between two rows. */
export const ROWS = "／";
/** So many of them there may be of the title, and of the names. */
export const MOST = { title: 3, names: 3 } as const;

/** What the letters are on: how far it goes to either side of its middle and up from that, without its rim. */
export const grounds = {
	round: { wide: 1, high: 1 },
	board: { wide: 1.72, high: 0.94 },
} as const;
/** How broad the rim is, how far the whole is off the ground, and how thick that is with its feet. */
export const [RIM, OFF, DEEP] = [0.075, 0.06, 0.42];

/**
 * What else is seen of what a work is about, by its name. `means`: whoever chooses goes by it. `keeps`: how much of the
 * ground is left free of letters, at either side and above; `over`: how far it goes up beyond that. Metres.
 */
type Motion = {
	means: string;
	keeps?: readonly [side: number, above: number];
	over?: number;
};
export const motions = {
	"letters-alone": { means: "nothing" },
	swimmers: {
		means:
			"small animals as in a drop of water under a lens, and the letters come after one of them",
	},
	balance: {
		means:
			"a long beam on a wedge along the top, a ship on its short end and a small weight on the long one, until it is level",
		over: 0.68,
	},
	bee: { means: "cells of wax, and the letters come after a bee that dances" },
	beetles: {
		means:
			"a beetle runs to the place of each letter, and all that still kick are held as a pen taps",
	},
	years: {
		means: "the sun goes round again and again, and a tree gets tall",
		keeps: [0.12, 0.14],
	},
	marks: {
		means:
			"a ring with a cross stands for each letter, as for a word that one cannot read, until that comes",
	},
	hoof: {
		means:
			"the leg of a horse taps five times, and strokes of chalk are counted",
		keeps: [0.62, 0],
	},
	spike: {
		means:
			"the bones of a large animal, and a pointed one goes from its nose to its hand",
	},
	serpent: {
		means: "a serpent goes round along eight barrels, and empties them",
		keeps: [0.2, 0.2],
	},
	bearings: {
		means:
			"a chart, a ship that blows five times, and three lines of sight that meet at it",
		keeps: [0.14, 0],
	},
	rocket: {
		means:
			"three rockets that do not get far, and a fourth that goes all round",
		keeps: [0.2, 0.2],
	},
	folding: {
		means:
			"stones on the lines of a board, and a string of beads along the top that folds into a ball",
		over: 0.46,
	},
	paws: {
		means: "the prints of an animal go round to those who are named",
		keeps: [0.2, 0.2],
	},
	curtain: {
		means: "the curtain of a stage opens, and the lamps at its foot are lit",
		keeps: [0.26, 0.14],
	},
	leaning: {
		means: "two walls lean over and stay so, and water runs backwards",
		keeps: [0.5, 0],
	},
	tape: {
		means:
			"a tape with holes runs through, and a frame stops at one letter after the other",
		keeps: [0, 0.18],
	},
	bridges: {
		means:
			"a town on a river with seven bridges, and a line that does not get over all of them",
	},
	pendulum: {
		means: "a weight on a long wire swings, and pins fall before it",
		keeps: [0.3, 0.06],
	},
	turning: {
		means:
			"a ring of coils lit by turns, a magnet that turns after them, and the sun going down",
		keeps: [0.24, 0.24],
	},
	needles: {
		means:
			"a ring of compass needles, each of which turns as the end of a wire goes by, round and round",
		keeps: [0.2, 0.26],
	},
	olive: {
		means:
			"the boughs of a rooted tree grow up along the edge, leaf after leaf",
		keeps: [0.2, 0.2],
	},
	cat: {
		means: "a cat walks along the top, and does not trust a stove that is cold",
		over: 0.56,
	},
	cells: {
		means:
			"rows of empty cells, into which a card comes down with each letter, and the last of them stays empty",
		keeps: [0.03, 0.03],
	},
	mats: {
		means:
			"soft tufts lie where the letters will be, and a gripper takes them away",
	},
	hammer: {
		means: "a hammer comes flying, strikes with lightning, and flies back",
	},
	hooked: {
		means:
			"a ship goes along the top with a spear caught in its ropes, and the letters come where that has hung past",
		keeps: [0.24, 0],
		over: 0.56,
	},
	leaf: { means: "a large leaf under water, and bubbles that rise from it" },
	doors: { means: "two doors open, one after the other" },
	drops: {
		means:
			"drops of water fall, and each stops in the air as its letter comes, while marks go up along the edge",
		keeps: [0.07, 0.08],
	},
	glyphs: {
		means: "the signs of an old writing turn over and are letters",
		keeps: [0.36, 0],
	},
	level: {
		means: "water sinks behind the letters, and sways",
		keeps: [0.16, 0],
	},
	dial: {
		means:
			"the hand of a dial goes round, and markers are pushed to their places",
		keeps: [0.2, 0.2],
	},
	cams: {
		means:
			"boards with a bump go round beside the name, and push up a rod each, one after another",
		keeps: [0, 0],
	},
	gasbag: {
		means:
			"a bag of gas breathes out, and the letters come after a puff from it; at last a tooth is out",
		keeps: [0.5, 0],
	},
	noon: {
		means:
			"the sun goes over two posts on the round earth, and only one has a shadow at last",
		keeps: [0.1, 0.22],
	},
} as const satisfies Readonly<Record<string, Motion>>;
export type Moving = keyof typeof motions;
export const motionOf = (name: Moving): Motion => motions[name];

export const asks = {
	title: {
		means: `what the work is called, in rows with ${ROWS} between them, three at the most`,
		usual: "題名",
		longest: 40,
	},
	names: {
		means: `whom it is about, on a plate under that; more than one with ${ROWS} between them, three at the most; none, and there is no plate`,
		usual: "",
		longest: 60,
	},
	type: {
		means: "how the letters of the title are cut",
		usual: "heavy",
		of: Object.keys(types) as (keyof typeof types)[],
	},
	on: {
		means:
			"what they are on: something round with a rim, or a board that is wider than high",
		usual: "round",
		of: Object.keys(grounds) as (keyof typeof grounds)[],
	},
	colour: {
		means: "the colour of that",
		usual: "sea",
		of: ["sea", "ink", "moss", "wine", "clay", "slate"],
	},
	with: {
		means: `what else is seen of what the work is about: ${Object.entries(
			motions,
		)
			.map(([name, { means }]) => `${name} (${means})`)
			.join("; ")}`,
		usual: "letters-alone",
		of: Object.keys(motions) as Moving[],
	},
} as const satisfies WordedValues;

/** What is asked, as far as it is to be had. */
export const saidOf = (asked: Readonly<Record<string, unknown>>) =>
	understood(asks, mended(asks, asked));
export type Said = ReturnType<typeof saidOf>;

/** How wide, high and deep all of it is. */
export const sizeOf = ({ on, with: moves }: Pick<Said, "on" | "with">) => {
	const { wide, high } = grounds[on];
	const { over = 0 } = motionOf(moves);
	return [2 * (wide + RIM), 2 * (high + RIM) + OFF + over, DEEP] as const;
};

export const titlepiece: PropPlan = {
	version: 1,
	means:
		"The title of a work and the names of those whom it is about, as solid letters that come one after the other once it comes open, and are all there after two and a half seconds; for the scene that a work begins with. Nobody can carry it, nor stand where it is",
	can: ["comeOpen"],
	values: asks,
	straight: 0,
	page: (asked) => {
		const [wide, high] = sizeOf(saidOf(asked));
		return { from: 0, to: high, wide };
	},
	room: (asked) => ({ size: sizeOf(saidOf(asked)) }),
};
