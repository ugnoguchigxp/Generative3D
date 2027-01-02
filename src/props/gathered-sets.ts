/** What places are known by, each put together of shapes that there are (./gathered.ts): shelves and what is on them, a kitchen, a workshop, what hangs on a wall, and what lies on a table. */
import type { V } from "../algorithms/vector";
import {
	block,
	meshOf,
	plate,
	post,
	rounds,
	solid,
	spun,
} from "../algorithms/solid";
import type { StuffName } from "../parts/household/kinds";
import { board } from "../things/board";
import { hammer } from "../things/hammer";
import { inkstone } from "../things/inkstone";
import type { Face, Part, Thing } from "../things/kit/thing";
import { pen } from "../things/pen";
import { planter } from "../things/planter";
import { sword } from "../things/sword";
import { wrench } from "../things/wrench";
import { along, gathered, type Ware } from "./gathered";
import { type Piece, type PieceName, placing } from "./pieces";

type More = Omit<Piece, "of" | "at">;
const put = (of: Piece["of"], at: V, more: More = {}): Piece => ({
	of,
	at,
	...more,
});
/** What only holds other things up: a rail, a peg, a board behind them. */
function plain(
	stuff: StuffName,
	make: (out: ReturnType<typeof solid>) => void,
) {
	const out = solid();
	make(out);
	const parts: Part[] = [{ name: "plain", stuff, shape: meshOf(out) }];
	return { parts } as unknown as Thing;
}
/** Where something made of its own place is put: its foot at its middle. */
const middleOf = ({ parts }: Thing): V => {
	const ends = [0, 1, 2].map((k) => {
		const all = parts.flatMap(({ shape }) =>
			Array.from(shape.position).filter((_, i) => i % 3 === k),
		);
		return [Math.min(...all), Math.max(...all)] as const;
	});
	const mid = (k: number) => (ends[k]![0] + ends[k]![1]) / 2;
	return [mid(0), ends[1]![0], mid(2)];
};
const asIs = (of: Thing): Piece => ({ of, at: middleOf(of) });

/** Covers of books and of picture books, and tins and packets, in the colours that there are of cloth and print. */
const books = (
	[
		"book-cloth",
		"wool-wine",
		"wool-green",
		"brown-leather",
		"wool-ink",
		"wool-gold",
		"cushion-red",
	] as const
).map((cloth, i): Ware => ({
	of: "S07_book_closed",
	up: true,
	turn: 90,
	by: 1 + (i % 3) * 0.12,
	as: { "book-cloth": cloth },
	many: 5,
}));
const pictured = (
	[
		"print-blue",
		"print-orange",
		"wool-rose",
		"wool-gold",
		"print-green",
	] as const
).map((print): Ware => ({
	of: "D08_picture_book_closed",
	up: true,
	as: { "print-blue": print },
}));
const dyed = (
	of: PieceName,
	from: StuffName,
	to: readonly StuffName[],
	many: number,
): Ware[] => to.map((stuff) => ({ of, many, as: { [from]: stuff } }));
const ware = (of: PieceName, many = 1, more: Omit<Ware, "of"> = {}): Ware => ({
	of,
	many,
	...more,
});

/** What may be on shelves. */
const shelved = {
	goods: [
		...dyed("K60_coffee_tin", "tin", ["tin", "print-orange", "paint-green"], 2),
		...dyed(
			"K51_food_bag",
			"kraft",
			["kraft", "print-orange", "print-blue"],
			3,
		),
		...dyed("K75_milk_carton", "print-blue", ["print-blue", "print-green"], 3),
		...dyed("D14_tissue_box", "box-cloth", ["wool-rose", "print-blue"], 1),
		ware("L26_sweets_tin", 3),
		ware("K58_kitchen_paper", 3),
		ware("E27_parcel", 2),
	],
	books,
	"picture-books": [...pictured, ...books.slice(0, 3)],
	dishes: [
		ware("K18_plate"),
		ware("K17_rice_bowl", 2),
		ware("K26_tea_cup", 3),
		ware("D17_mug", 2),
		ware("K25_teapot"),
		ware("K43_casserole"),
		ware("K47_utensil_crock"),
		ware("K27_serving_tray", 1, { up: true }),
	],
	crocks: [
		ware("pots"),
		ware("bowls"),
		ware("D25_flower_pot", 2),
		ware("K47_utensil_crock", 2),
		ware("K25_teapot", 1, { by: 1.3 }),
	],
	bottles: [
		...dyed("B18_perfume", "amber", ["amber", "ruby", "emerald"], 2).map(
			(it) => ({ ...it, by: 1.5 }),
		),
		...dyed("S16_ink_bottle", "ink", ["ink", "wool-wine", "green-tea"], 1).map(
			(it) => ({ ...it, by: 1.6 }),
		),
		ware("K53_oil_bottle"),
		ware("K47_utensil_crock", 2),
		...books.slice(1, 4).map((it) => ({ ...it, many: 2 })),
	],
	tools: [
		ware("toolbox", 1, { by: 0.42 }),
		ware("S06_small_drawers"),
		...dyed("K60_coffee_tin", "tin", ["tin", "paint-blue", "cushion-red"], 1),
		ware("G17_bucket", 1, { by: 0.9 }),
		ware("D28_garden_hose", 1, { by: 0.45 }),
		ware("E27_parcel"),
		ware("B25_tape_measure", 1, { by: 1.4 }),
		ware("G12_trowel", 1, { turn: 90 }),
	],
	shoes: [
		ware("E11_leather_shoes", 1, { by: 0.84 }),
		ware("E12_sandals", 1, { by: 0.9 }),
		ware("P10_slippers", 1, { by: 0.9 }),
		ware("D22_rain_boots"),
	],
	toys: [
		ware("C06_rabbit"),
		ware("C07_toy_car", 2),
		ware("C08_ball"),
		ware("C12_stacking_cups"),
		ware("C21_paper_crane", 2),
		ware("C11_spinning_top", 2),
		ware("C14_kendama"),
		ware("D05_block_cube", 4),
		...pictured.slice(0, 2),
	],
	lost: [
		ware("E18_handbag", 1, { by: 0.78 }),
		ware("C22_school_bag"),
		ware("E28_shopping_bag", 1, { up: true }),
		ware("E27_parcel"),
		ware("E11_leather_shoes", 1, { by: 0.84 }),
		ware("L10_cushion", 1, { by: 0.55 }),
		ware("E15_folding_umbrella", 1, { turn: 90 }),
		ware("C06_rabbit"),
		ware("G14_garden_gloves"),
	],
	files: [
		ware("S20_file_box", 5, { by: 0.72 }),
		ware("S08_paper_stack", 2),
		ware("E27_parcel", 2),
		...books.slice(0, 2),
	],
	nothing: [],
} satisfies Record<string, readonly Ware[]>;
type Shelved = keyof typeof shelved;

/** The bookshelf that there is: how high its boards are, and how much of them may be used. */
const SHELF = {
	wide: 0.8,
	high: 1.5,
	deep: 0.25,
	boards: [0.078, 0.448, 0.758, 1.028, 1.278, 1.5],
	half: 0.37,
	front: 0.13,
} as const;
const woods = {
	oak: {},
	walnut: { oak: "walnut", "oak-up": "walnut-up" },
	cedar: { oak: "cedar", "oak-up": "cedar-up" },
	white: { oak: "white-paint", "oak-up": "white-paint" },
	steel: { oak: "steel", "oak-up": "steel" },
} as const satisfies Record<string, Piece["as"]>;
type Wood = keyof typeof woods;

/** A board with words, as a part of something else: the piece, and what is written on it where that has come to be. */
function signed(of: Thing, at: V): { piece: Piece; faces: Face[] } {
	const piece = put(of, at);
	const to = placing(piece);
	return {
		piece,
		faces: (of.faces ?? []).map((it) => ({
			...it,
			at: to.at(it.at),
			up: to.way(it.up),
			out: to.way(it.out),
		})),
	};
}

export const shelves = gathered({
	means:
		"Shelves of wood, open to the front, with what a place keeps on them: the goods of a shop, books, picture books for children, dishes, crocks of clay as in former times, bottles of an apothecary or a witch, tools and tins of a workshop, shoes, toys, lost property, or files of an office. Nobody can take any of it. They stand against a wall",
	values: {
		holds: {
			means: "what is on them",
			usual: "goods",
			of: Object.keys(shelved) as Shelved[],
		},
		many: {
			means: "how many stand side by side, each 0.8 wide",
			usual: 2,
			least: 1,
			most: 3,
			whole: true,
		},
		wood: {
			means: "what they are of",
			usual: "oak",
			of: Object.keys(woods) as Wood[],
		},
		words: {
			means:
				"what a small board on top of them says, in large letters, such as 忘れ物 or 新刊; nothing, if there is none",
			usual: "",
			longest: 12,
		},
	},
	make(asked, chance) {
		const { holds, wood, words } = asked as unknown as {
			holds: Shelved;
			wood: Wood;
			words: string;
		};
		const many = Math.round(Number(asked.many));
		const wares: readonly Ware[] = shelved[holds];
		const pieces = Array.from({ length: many }, (_, i) => {
			const x = (i - (many - 1) / 2) * SHELF.wide;
			const { boards, half, front, deep } = SHELF;
			return [
				put("S03_bookshelf", [x, 0, 0], { as: woods[wood] }),
				...boards.slice(0, -1).flatMap((foot, k) =>
					along(
						wares,
						{
							from: x - half,
							to: x + half,
							foot,
							front,
							clear: boards[k + 1]! - foot - 0.02,
							deep,
						},
						chance,
						holds === "goods" || holds.endsWith("books") ? 0.95 : 0.8,
					),
				),
			];
		}).flat();
		if (!words.trim()) return { pieces };
		const wide = Math.min(many * SHELF.wide, 0.3 + words.length * 0.16);
		const { piece, faces } = signed(
			board({
				kind: wood === "steel" || wood === "white" ? "white" : "wood",
				stands: "none",
				words,
				wide,
				face: 0.2,
				letters: 0.15,
				from: "middle",
				tray: "none",
			}),
			[0, SHELF.high, 0.1],
		);
		return { pieces: [...pieces, piece], faces };
	},
});

/** The height of a counter, and how far its back is behind its middle. */
const COUNTER = 0.85;
const BACK = -0.325;
const wagon: Piece[] = [
	put("K14_wagon", [0, 0, 0]),
	put("K25_teapot", [-0.1, 0.693, 0]),
	put("K26_tea_cup", [0.07, 0.693, 0.05]),
	put("K26_tea_cup", [0.15, 0.693, -0.05]),
	put("K18_plate", [0, 0.403, 0]),
	put("K51_food_bag", [-0.1, 0.113, 0]),
	put("K60_coffee_tin", [0.1, 0.113, 0]),
];
const fitted = {
	line: [
		put("K11_base_unit", [-0.45, 0, 0]),
		put("K11_base_unit", [0.45, 0, 0]),
		put("K10_worktop", [0, COUNTER - 0.03, 0]),
		put("K01_sink", [-0.45, COUNTER - 0.25, 0.01]),
		put("K02_mixer_tap", [-0.2, COUNTER, -0.2]),
		put("K39_hob", [0.45, COUNTER, 0.01]),
		put("K41_saucepan", [0.32, COUNTER + 0.01, -0.08], { turn: 200 }),
		put("K62_kettle", [0.58, COUNTER + 0.01, 0.06]),
		put("K30_knife_block", [0.06, COUNTER, -0.22]),
		put("K47_utensil_crock", [0.82, COUNTER, -0.2]),
		put("K12_wall_unit", [-0.45, 1.45, BACK + 0.19]),
		put("K40_range_hood", [0.45, 1.5, BACK + 0.3]),
	],
	fridge: [put("K64_fridge", [0, 0, 0])],
	cupboard: [
		put("K13_crockery_cupboard", [0, 0, 0]),
		...[1.118, 1.348].flatMap((y) => [
			put("K17_rice_bowl", [-0.28, y, 0]),
			put("K18_plate", [0, y, 0]),
			put("D17_mug", [0.2, y, 0.02]),
			put("K26_tea_cup", [0.33, y, 0.02]),
		]),
		put("K63_rice_cooker", [-0.18, 0.818, 0]),
		put("K60_coffee_tin", [0.15, 0.818, 0]),
	],
	wagon,
} satisfies Record<string, Piece[]>;
type Fitted = keyof typeof fitted;

export const kitchenette = gathered({
	means:
		"What a kitchen of today is known by, against a wall: all in one line, with a sink, a hob with a pan and a kettle, cupboards and a hood (1.8 wide); or a fridge, a cupboard with dishes behind glass, or a trolley with tea things. It only stands there: nobody can turn anything on, open it or take anything from it",
	values: {
		kind: {
			means: "which of them",
			usual: "line",
			of: Object.keys(fitted) as Fitted[],
		},
	},
	make({ kind }) {
		const name = kind as Fitted;
		return {
			pieces: fitted[name],
			...(name === "line" && {
				top: { at: [0, COUNTER, 0], wide: 1.8, deep: 0.6 },
			}),
		};
	},
});

const worked = {
	workbench: [put("workbench", [0, 0, 0]), put("G17_bucket", [-1.15, 0, 0.1])],
	toolbox: [put("toolbox", [0, 0, 0], { by: 0.7 })],
	trolley: [put("trolley", [0, 0, 0], { by: 0.8 })],
	trestles: [
		put("trestle", [0, 0, 0]),
		put(
			plain("beech", (out) => {
				for (let i = 0; i < 4; i++)
					block(
						out,
						[-1.3, 0, -0.34 + i * 0.17],
						[1.3, 0.035, -0.19 + i * 0.17],
						0.002,
					);
			}),
			[0, 0.8, 0],
		),
		put("toolbox", [-0.5, 0.835, 0], { by: 0.45 }),
	],
	scaffold: [put("scaffold", [0, 0, 0])],
	hoses: [put("hoses", [0, 0, 0], { by: 0.6 })],
} satisfies Record<string, Piece[]>;
type Worked = keyof typeof worked;
export const worksite = gathered({
	means:
		"What a workshop, a garage or a place where something is built is known by: a long bench with what is being mended on it, a large box for tools, a low trolley, trestles with boards across them, hoses in a heap, or a scaffold on wheels with a ladder (3.2 high: out of doors or in a high hall). It only stands there",
	values: {
		kind: {
			means: "which of them",
			usual: "workbench",
			of: Object.keys(worked) as Worked[],
		},
	},
	make: ({ kind }) => ({ pieces: worked[kind as Worked] }),
});

const kept = {
	woodpile: [put("woodpile", [0, 0, 0], { by: 0.75 })],
	spears: [put("spearrack", [0, 0, 0], { by: 0.85 })],
	harvest: [put("hamper", [0, 0, 0])],
	crocks: [
		put("pots", [0, 0, 0], { by: 1.5 }),
		put("bowls", [0.1, 0, 0.42], { by: 1.2 }),
	],
	pails: [
		put("edo-bucket", [-0.2, 0, 0]),
		put("edo-bucket", [0.2, 0, 0.06], { turn: 25 }),
	],
} satisfies Record<string, Piece[]>;
type Kept = keyof typeof kept;
export const oldstore = gathered({
	means:
		"What stood about a house, a yard or a castle of former times: split wood under a roof, a rack with spears and shields, a wide basket full of what was harvested, pots and bowls of clay on the ground, or two wooden pails with lids. It only stands there",
	values: {
		kind: {
			means: "which of them",
			usual: "woodpile",
			of: Object.keys(kept) as Kept[],
		},
	},
	make: ({ kind }) => ({ pieces: kept[kind as Kept] }),
});

/** Paper lanterns in a row, on a rope between two poles. */
export const lanterns = gathered({
	means:
		"Red and orange paper lanterns in a row, on a rope between two poles, as at a festival, before an inn or along a street at night in Japan. They are over the heads of people; nobody lights them or takes them down",
	values: {
		many: {
			means: "how many lanterns there are",
			usual: 4,
			least: 2,
			most: 6,
			whole: true,
		},
		high: {
			means: "how high the poles are",
			usual: 2.5,
			least: 2.1,
			most: 3.2,
		},
	},
	make(asked) {
		const [many, high] = [Math.round(Number(asked.many)), Number(asked.high)];
		const wide = many * 0.55 + 0.3;
		const sags = (x: number) => high - 0.1 - 0.12 * (1 - (x / (wide / 2)) ** 2);
		const poles = plain("beech", (out) => {
			for (const g of [-1, 1])
				post(
					out,
					[(g * wide) / 2, 0, 0],
					[(g * wide) / 2, high, 0],
					[0.06, 0.05],
					{
						sides: 10,
					},
				);
		});
		const rope = plain("straw-dark", (out) => {
			for (let i = 0; i < 8; i++) {
				const [a, b] = [i, i + 1].map((k) => (k / 8 - 0.5) * wide);
				post(out, [a!, sags(a!), 0], [b!, sags(b!), 0], [0.014, 0.014], {
					sides: 6,
				});
			}
		});
		return {
			pieces: [
				asIs(poles),
				asIs(rope),
				...Array.from({ length: many }, (_, i) => {
					const x = (i - (many - 1) / 2) * 0.55;
					return put("edo-lantern", [x, sags(x) - 0.6, 0], { turn: i * 40 });
				}),
			],
		};
	},
});

const pegs = (wide: number, feet: readonly number[]) =>
	plain("walnut", (out) => {
		for (const foot of feet)
			for (const g of [-1, 1])
				block(
					out,
					[g * wide - 0.02, foot - 0.03, -0.1],
					[g * wide + 0.02, foot, 0.02],
					0.003,
				);
	});
const onWall = {
	clock: { up: 1.85, pieces: [put("L07_wall_clock", [0, 0, 0], { by: 1.2 })] },
	picture: {
		up: 1.3,
		pieces: [put("L08_wall_picture", [0, 0, 0], { by: 1.25 })],
	},
	pictures: {
		up: 1.3,
		pieces: [
			put("L08_wall_picture", [-0.55, 0.05, 0]),
			put("L08_wall_picture", [0, 0, 0], { by: 1.2 }),
			put("L08_wall_picture", [0.55, 0.05, 0]),
		],
	},
	cupboard: { up: 1.4, pieces: [put("K12_wall_unit", [0, 0, 0])] },
	hooks: {
		up: 1.2,
		pieces: [
			put("E09_coat_hooks", [0, 0.41, 0], { by: 1.4 }),
			put("E18_handbag", [-0.24, 0.08, 0.05]),
			put("G08_towel", [0.24, 0.01, 0.05]),
		],
	},
	tools: {
		up: 1.15,
		pieces: [
			asIs(
				plain("beech", (out) =>
					block(out, [-0.55, 0, -0.01], [0.55, 0.7, 0.01], 0.003),
				),
			),
			put(hammer({ long: 0.5, head: 0.14 }), [-0.24, 0.5, 0.05], { up: true }),
			put(wrench({ long: 0.3 }), [-0.3, 0.3, 0.02], { up: true }),
			put(wrench({ long: 0.24, jaw: "ring" }), [-0.3, 0.16, 0.02], {
				up: true,
			}),
			put("K36_kitchen_scissors", [0.1, 0.4, 0.02], { up: true, by: 1.5 }),
			put("G12_trowel", [0.28, 0.3, 0.03], { up: true }),
			put("G13_garden_shears", [0.44, 0.36, 0.02], { up: true, by: 1.3 }),
			put("D28_garden_hose", [0.16, 0.06, 0.02], { up: true, by: 0.5 }),
		],
	},
	swords: {
		up: 1.2,
		pieces: [
			asIs(pegs(0.3, [0.3, 0.02])),
			put(sword({ long: 1 }), [0, 0.3, 0]),
			put(sword({ long: 0.8, sheath: "walnut" }), [0, 0.02, 0]),
		],
	},
	"air-conditioner": {
		up: 2,
		pieces: [put("H11_air_conditioner", [0, 0, 0])],
	},
} satisfies Record<string, { up: number; pieces: Piece[] }>;
type OnWall = keyof typeof onWall;
export const wallthing = gathered({
	means:
		"What hangs on the wall of a room: a round clock, one framed picture or three, a cupboard, hooks with a bag and a towel, a board with tools hung on it as in a workshop, two swords on pegs as in a hall for fencing, or an air conditioner. It is at the height of a face or over it, takes up no floor, and there may be something low under it. Nobody can take it down",
	values: {
		kind: {
			means: "which of them",
			usual: "picture",
			of: Object.keys(onWall) as OnWall[],
		},
	},
	hung: ({ kind }) => onWall[kind as OnWall].up,
	make: ({ kind }) => ({ pieces: onWall[kind as OnWall].pieces }),
});

const spread = {
	tea: [
		put("K27_serving_tray", [0, 0, 0]),
		put("K25_teapot", [-0.08, 0.02, 0]),
		put("K26_tea_cup", [0.07, 0.02, 0.05]),
		put("K26_tea_cup", [0.1, 0.02, -0.05]),
		put("D18_small_dish", [0.3, 0, 0.02]),
	],
	meal: [
		put("K27_serving_tray", [0, 0, 0], { by: 1.15 }),
		put("K17_rice_bowl", [-0.13, 0.02, 0.05]),
		put("K19_soup_bowl", [0.12, 0.02, 0.05]),
		put("D18_small_dish", [0, 0.02, -0.07]),
		put("K72_egg", [0, 0.045, -0.07]),
		put("K21_chopsticks", [0, 0.025, 0.12]),
	],
	cooking: [
		put("K28_cutting_board", [-0.08, 0, 0.02], { by: 1.1 }),
		put("K29_kitchen_knife", [-0.02, 0.026, 0.08]),
		put("K77_onion", [-0.16, 0.026, -0.02]),
		put("K71_tomato", [-0.06, 0.026, -0.02]),
		put("K31_mixing_bowl", [0.24, 0, 0]),
		put("K71_tomato", [0.02, 0.026, -0.04]),
		put("K76_greens", [-0.34, 0, 0]),
	],
	papers: [
		put("S08_paper_stack", [-0.18, 0, 0], { turn: 6 }),
		put("S08_paper_stack", [0.02, 0, 0.03], { turn: -8 }),
		put("S08_paper_sheet", [0.02, 0.012, 0.03], { turn: 14 }),
		put("S07_book_closed", [0.24, 0, -0.02], { turn: 12 }),
		put("S07_book_closed", [0.24, 0.03, -0.02], {
			turn: -6,
			as: { "book-cloth": "wool-wine" },
		}),
		put("S15_fountain_pen", [0.05, 0.016, 0.06], { turn: 40 }),
		put("S09_pencil_pot", [-0.34, 0, -0.06]),
	],
	writing: [
		put("S08_paper_sheet", [0, 0, 0.02], { by: 1.5 }),
		put(inkstone(), [0.25, 0, 0]),
		put(pen({ like: "brush", long: 0.24 }), [0.17, 0.002, 0.04], { turn: 80 }),
		put("S08_paper_stack", [-0.28, 0, 0]),
	],
	sewing: [
		put("D02_thread_spool", [-0.2, 0, -0.04], { by: 1.3 }),
		put("D02_thread_spool", [-0.12, 0, -0.06], {
			by: 1.3,
			as: { "spool-thread": "wool-rose" },
		}),
		put("B22_pincushion", [-0.02, 0, -0.04], { by: 1.2 }),
		put("S19_paper_scissors", [0.1, 0, 0.04], { turn: 30 }),
		put("B25_tape_measure", [0.2, 0, -0.03], { by: 1.2 }),
		put("B11_pyjamas", [-0.28, 0, 0.1], { by: 0.8 }),
	],
	makeup: [
		put("B19_jewel_box", [-0.22, 0, -0.02], { by: 1.2 }),
		put("B18_perfume", [-0.08, 0, -0.06], { by: 1.2 }),
		put("B18_perfume", [-0.01, 0, -0.05], { as: { amber: "ruby" } }),
		put("B15_hair_brush", [0.1, 0, 0.03], { turn: 35 }),
		put("B17_hair_clip", [0.02, 0, 0.06], { by: 1.2 }),
		put("B14_hand_cream", [0.24, 0, -0.02], { turn: 70 }),
	],
	drawing: [
		put("C15_drawing_paper", [0, 0, 0]),
		put("C16_crayon_box", [0.3, 0, 0]),
		put("C18_paint_brush", [0.06, 0.02, 0.04], { turn: 50 }),
		put("C17_paint_tube", [-0.27, 0, 0.03], { turn: 20 }),
		put("C17_paint_tube", [-0.32, 0, -0.03], {
			turn: -30,
			as: { "print-orange": "print-blue" },
		}),
		put("S09_pencil_pot", [-0.25, 0, -0.1]),
	],
	till: [
		put("S06_small_drawers", [0, 0, 0], { by: 1.1 }),
		put("S30_calculator", [0, 0.26, 0.05], { by: 1.5 }),
		put("S08_paper_stack", [0.24, 0, 0.04], { by: 0.7 }),
		put("K26_tea_cup", [-0.24, 0, 0], {}),
	],
	vase: [
		// (A small one of what stands before a house: one sees it from across the room.)
		put(planter({ kind: "stone", plant: "flowers", wide: 0.3 }), [0, 0, 0], {
			by: 0.55,
			as: { granite: "celadon" },
		}),
	],
} satisfies Record<string, Piece[]>;
type Spread = keyof typeof spread;
export const tabletop = gathered({
	means:
		"What lies on a table all at once and tells what is done there: a tray with tea, a meal of rice and soup, what one cooks with, papers and books of an office or a scholar, paper with an inkstone and a brush, what one sews with, what one makes oneself up with, paper with crayons and paints, a small till with a calculator, or a vase with flowers. It goes on a table (`on`), 0.7 wide and 0.35 deep, and nobody can take any of it: what is used in the tale is a prop of its own",
	values: {
		kind: {
			means: "which of them",
			usual: "papers",
			of: Object.keys(spread) as Spread[],
		},
	},
	make: ({ kind }) => ({ pieces: spread[kind as Spread] }),
});

/** A fire on the ground: logs that lean on each other, and flames. */
const fire = (round: number): Piece[] => {
	const logs = plain("bark", (out) => {
		for (let i = 0; i < 6; i++) {
			const turn = (i / 6) * Math.PI * 2 + 0.3;
			const far = round * (0.85 + (i % 2) * 0.15);
			post(
				out,
				[Math.cos(turn) * far, 0.035, Math.sin(turn) * far],
				[Math.cos(turn) * 0.03, round * 0.55, Math.sin(turn) * 0.03],
				[0.07, 0.05],
				{ sides: 7 },
			);
		}
	});
	const flames = plain("lit-amber", (out) => {
		for (const [x, z, high, thick] of [
			[0, 0, 1.5, 0.34],
			[0.16, 0.06, 1.05, 0.24],
			[-0.15, 0.08, 1.15, 0.26],
			[0.02, -0.16, 1, 0.24],
		] as const) {
			const from = out.position.length / 3;
			spun(
				out,
				rounds([
					[0, round * 0.1],
					[round * thick, round * 0.35, 0.03],
					[round * thick * 0.72, round * high * 0.62, 0.03],
					[0, round * high],
				]),
				9,
			);
			for (let i = from; i < out.position.length / 3; i++) {
				out.position[i * 3]! += x * round;
				out.position[i * 3 + 2]! += z * round;
			}
		}
	});
	return [asIs(logs), asIs(flames)];
};
const ring = (round: number, many: number): Piece[] => [
	asIs(
		plain("river-stone", (out) => {
			for (let i = 0; i < many; i++) {
				const turn = (i / many) * Math.PI * 2;
				const from = out.position.length / 3;
				const size = 0.075 + ((i * 7) % 5) * 0.008;
				spun(
					out,
					rounds([
						[0, 0],
						[size, 0.01, 0.02],
						[size * 0.9, size * 1.1, 0.03],
						[0, size * 1.3],
					]),
					7,
				);
				for (let k = from; k < out.position.length / 3; k++) {
					out.position[k * 3]! += Math.cos(turn) * round;
					out.position[k * 3 + 2]! += Math.sin(turn) * round;
				}
			}
		}),
	),
];
const camped = {
	fire: [...ring(0.46, 12), ...fire(0.34)],
	pot: [
		...ring(0.46, 12),
		...fire(0.26),
		asIs(
			plain("iron", (out) => {
				for (let i = 0; i < 3; i++) {
					const turn = (i / 3) * Math.PI * 2 + 0.5;
					post(
						out,
						[Math.cos(turn) * 0.5, 0, Math.sin(turn) * 0.5],
						[0, 1.25, 0],
						[0.03, 0.022],
						{ sides: 7 },
					);
				}
				post(out, [0, 1.25, 0], [0, 0.78, 0], [0.01, 0.01], { sides: 6 });
			}),
		),
		put("K43_casserole", [0, 0.48, 0], { by: 1.7 }),
	],
	tent: [
		asIs(
			plain("canvas", (out) => {
				for (const g of [-1, 1]) {
					const from = out.position.length / 3;
					block(out, [-0.008, 0, -1.3], [0.008, 2.15, 1.3], 0);
					// (Each side leans on the ridge.)
					for (let i = from; i < out.position.length / 3; i++)
						out.position[i * 3]! +=
							g * (1.15 * (1 - out.position[i * 3 + 1]! / 2.15));
				}
				plate(
					out,
					[
						[-1.15, 0],
						[1.15, 0],
						[0, 2.15],
					],
					"z",
					[-1.3, -1.28],
				);
				for (const g of [-1, 1])
					plate(
						out,
						[
							[g * 1.15, 0],
							[g * 0.5, 0],
							[0, 2.15],
						].toSorted(() => (g > 0 ? 1 : -1)) as [number, number][],
						"z",
						[1.28, 1.3],
					);
			}),
		),
		asIs(
			plain("beech", (out) => {
				for (const z of [-1.3, 1.33])
					post(out, [0, 0, z], [0, 2.25, z], [0.06, 0.05], { sides: 8 });
				post(out, [0, 2.16, -1.4], [0, 2.16, 1.45], [0.05, 0.05], { sides: 8 });
			}),
		),
	],
} satisfies Record<string, Piece[]>;
type Camped = keyof typeof camped;
export const camp = gathered({
	means:
		"What people camp with: a fire on the ground in a ring of stones, a pot that hangs over such a fire on three legs of iron, or a tent of canvas that is open to the front (2.3 wide, 2.7 deep). The fire does not give light by itself; nobody cooks on it or goes into the tent",
	values: {
		kind: {
			means: "which of them",
			usual: "fire",
			of: Object.keys(camped) as Camped[],
		},
	},
	make: ({ kind }) => ({ pieces: camped[kind as Camped] }),
});

/** Three legs that meet so high up. */
const legs = (stuff: StuffName, high: number, round: number) =>
	asIs(
		plain(stuff, (out) => {
			for (let i = 0; i < 3; i++) {
				const turn = (i / 3) * Math.PI * 2 + Math.PI / 2;
				post(
					out,
					[Math.cos(turn) * round, 0, Math.sin(turn) * round],
					[Math.cos(turn) * 0.05, high, Math.sin(turn) * 0.05],
					[0.03, 0.036],
					{ sides: 8 },
				);
			}
		}),
	);
const lens = (high: number, from: number, to: number, round: number) => [
	asIs(
		plain("brass", (out) =>
			post(out, [0, high, from], [0, high, to], [round * 2.1, round * 2], {
				sides: 20,
			}),
		),
	),
	asIs(
		plain("black-glass", (out) =>
			post(
				out,
				[0, high, to - 0.01],
				[0, high, to + 0.004],
				[round * 1.6, round * 1.6],
				{ sides: 20 },
			),
		),
	),
];
const filmed = {
	"old-camera": [
		legs("walnut", 1.16, 0.42),
		asIs(
			plain("walnut", (out) => {
				block(out, [-0.19, 1.16, -0.26], [0.19, 1.19, 0.2], 0.003);
				block(out, [-0.19, 1.19, -0.26], [0.19, 1.55, -0.18], 0.004);
				block(out, [-0.14, 1.21, 0.12], [0.14, 1.5, 0.17], 0.004);
			}),
		),
		asIs(
			plain("wool-wine", (out) => {
				for (let i = 0; i < 7; i++) {
					const [z, t] = [-0.18 + i * 0.043, i / 7];
					const half = 0.165 - 0.045 * t - (i % 2) * 0.012;
					block(
						out,
						[-half, 1.37 - half, z],
						[half, 1.37 + half, z + 0.043],
						0,
					);
				}
			}),
		),
		...lens(1.37, 0.17, 0.25, 0.045),
		asIs(
			plain("outsole", (out) => {
				block(out, [-0.2, 1.55, -0.34], [0.2, 1.57, -0.06], 0.006);
				block(out, [-0.21, 0.98, -0.36], [0.21, 1.57, -0.34], 0.006);
				for (const g of [-1, 1])
					block(out, [g * 0.2, 1.05, -0.36], [g * 0.215, 1.57, -0.12], 0.003);
			}),
		),
	],
	"tv-camera": [
		legs("black-steel", 1.02, 0.45),
		asIs(
			plain("grey-body", (out) => {
				post(out, [0, 1, 0], [0, 1.2, 0], [0.13, 0.13], { sides: 16 });
				block(out, [-0.14, 1.2, -0.32], [0.14, 1.52, 0.2], 0.012);
				block(out, [-0.1, 1.52, -0.3], [0.1, 1.66, -0.06], 0.008);
			}),
		),
		asIs(
			plain("dark-plastic", (out) => {
				block(out, [-0.12, 1.24, 0.2], [0.12, 1.48, 0.46], 0.01);
				post(out, [0.18, 1.24, -0.3], [0.24, 1.08, -0.62], [0.025, 0.025]);
				post(out, [-0.18, 1.24, -0.3], [-0.24, 1.08, -0.62], [0.025, 0.025]);
			}),
		),
		asIs(
			plain("lit-red", (out) =>
				block(out, [-0.03, 1.66, -0.1], [0.03, 1.69, -0.06], 0.002),
			),
		),
		...lens(1.36, 0.44, 0.48, 0.09),
	],
	light: [
		legs("black-steel", 0.9, 0.42),
		asIs(
			plain("black-steel", (out) => {
				post(out, [0, 0.88, 0], [0, 1.95, 0], [0.03, 0.026]);
				block(out, [-0.3, 1.75, -0.16], [0.3, 2.3, -0.06], 0.01);
			}),
		),
		asIs(
			plain("glow", (out) =>
				block(out, [-0.27, 1.78, -0.06], [0.27, 2.27, -0.045], 0.002),
			),
		),
	],
} satisfies Record<string, Piece[]>;
type Filmed = keyof typeof filmed;
export const studiogear = gathered({
	means:
		"What a studio is known by: an old camera for photographs, a box with bellows and a black cloth on three legs of wood, as it was from 1850 to 1930; a camera of a television studio on its stand; or a large lamp on a stand, as both have it. Its lens or its light looks the way it faces. It only stands there: nobody works it",
	values: {
		kind: {
			means: "which of them",
			usual: "old-camera",
			of: Object.keys(filmed) as Filmed[],
		},
	},
	make: ({ kind }) => ({ pieces: filmed[kind as Filmed] }),
});
