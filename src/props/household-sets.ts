/** Things of a household that are asked for as one of their kind (./household.ts): what each set is called, and how hands have them. */
import { type HeldBy, household, householdSet, type Kind } from "./household";

/** Flat in one hand, which has it by its face there. */
const flat = (x: number, y: number): HeldBy => ({ flat: [x, y] });
/** One hand closes round it there, as thick as it is so high up. */
const round = (x: number, y: number): HeldBy => ({ round: [x, y] });
/** By a handle that is so far to its right and so high: its other end points away from whoever holds it. */
const handled = (x: number, y: number): HeldBy => ({
	flat: [x, y],
	along: [-1, 0, 0],
	about: 0.024,
});
const both = (x: number, y: number): HeldBy => ({ both: [x, y] });

export const groceries = householdSet(
	"One piece of fruit, a vegetable or an egg, raw and whole: nobody can cut it, eat it or break it",
	{ hand: "one", shows: true },
	{
		lemon: {
			file: "K70_lemon",
			size: [0.0878, 0.058, 0.059],
			held: round(0.0438, 0.029),
		},
		tomato: {
			file: "K71_tomato",
			size: [0.0685, 0.0609, 0.0686],
			held: round(0.0333, 0.03),
		},
		onion: {
			file: "K77_onion",
			size: [0.076, 0.089, 0.0759],
			held: round(0.0374, 0.035),
		},
		egg: {
			file: "K72_egg",
			size: [0.0574, 0.0446, 0.044],
			held: round(0.0276, 0.0223),
		},
	},
);

export const smallThing = householdSet(
	"A small thing of today that one has in a hand or a pocket: a key on a ring, a wallet, a flat case for a pass or name cards, a hair brush, scissors, a remote control, an alarm clock, a pocket calculator, or a short, thick candle that is not lit. It is only held, shown and laid down",
	{ hand: "one", shows: true },
	{
		key: {
			file: "D23_key",
			size: [0.0738, 0.022, 0.0232],
			held: flat(-0.02, 0.0054),
		},
		wallet: {
			file: "E23_wallet",
			size: [0.1008, 0.0203, 0.094],
			held: flat(0, 0.02),
		},
		"card-case": {
			file: "E22_card_case",
			size: [0.104, 0.0047, 0.072],
			held: flat(0, 0.0042),
		},
		"hair-brush": {
			file: "B15_hair_brush",
			size: [0.062, 0.0325, 0.202],
			held: flat(0, 0.0154),
		},
		scissors: {
			file: "S19_paper_scissors",
			size: [0.0772, 0.0091, 0.1649],
			held: flat(0, 0.006),
		},
		"remote-control": {
			file: "D13_remote",
			size: [0.046, 0.0188, 0.18],
			held: flat(0, 0.0187),
		},
		"alarm-clock": {
			file: "B13_alarm_clock",
			size: [0.0904, 0.1036, 0.0531],
			held: round(0.0437, 0.045),
		},
		calculator: {
			file: "S30_calculator",
			size: [0.104, 0.0229, 0.15],
			held: flat(0, 0.0177),
		},
		candle: {
			file: "L28_candle",
			size: [0.076, 0.088, 0.076],
			held: round(0.0375, 0.044),
		},
	},
);

export const toy = householdSet(
	"A toy for one hand: a rabbit of cloth, a car or a train of wood, a crane folded out of paper, a cup and ball (kendama), a spinning top or dice. Nobody can play with it, and it does not move by itself: it is held, shown, given and laid down",
	{ hand: "one", shows: true },
	{
		rabbit: {
			file: "C06_rabbit",
			size: [0.1464, 0.2204, 0.1558],
			held: round(0.0467, 0.09),
		},
		car: {
			file: "C07_toy_car",
			size: [0.1066, 0.066, 0.0666],
			held: flat(0, 0.066),
		},
		train: {
			file: "D06_wooden_train",
			size: [0.11, 0.08, 0.078],
			held: flat(0, 0.0796),
		},
		"paper-crane": {
			file: "C21_paper_crane",
			size: [0.172, 0.0761, 0.151],
			held: flat(0.02, 0.0309),
		},
		kendama: {
			file: "C14_kendama",
			size: [0.1274, 0.0604, 0.1584],
			held: flat(-0.03, 0.0308),
		},
		top: {
			file: "C11_spinning_top",
			size: [0.0577, 0.0533, 0.0523],
			held: round(0.0252, 0.0266),
		},
		dice: {
			file: "C13_dice",
			size: [0.0458, 0.016, 0.0278],
			held: flat(0.014, 0.016),
		},
	},
);

export const pan = householdSet(
	"An empty pan with a long handle, to hold by that: a flat one to fry in, or a deep one with its lid on. Nothing is in it, and nothing can be put into it",
	{ hand: "one" },
	{
		"frying-pan": {
			file: "K42_frying_pan",
			size: [0.4329, 0.0742, 0.2448],
			held: handled(0.23, 0.0648),
		},
		saucepan: {
			file: "K41_saucepan",
			size: [0.3199, 0.1186, 0.1554],
			held: handled(0.18, 0.0848),
		},
	},
);

export const handbag = household("E18_handbag", {
	means:
		"A handbag of today, carried by its handles at the end of one arm. It is shut, and nobody can put anything into it",
	size: [0.3208, 0.3674, 0.1152],
	held: { hangs: 0.361, before: 0.046, about: 0.012 },
});

export const armful = householdSet(
	"Something for both hands: a small parcel that is shut, a ball, a picture book that is shut, a flat tablet computer, an empty tray, a bucket, an empty laundry basket, a cushion, or a small bag as children have for kindergarten. It is only carried, given and laid down",
	{},
	{
		parcel: {
			file: "E27_parcel",
			size: [0.2209, 0.092, 0.16],
			held: both(0.11, 0.046),
		},
		ball: {
			file: "C08_ball",
			size: [0.1799, 0.1835, 0.1788],
			held: both(0.0888, 0.0918),
		},
		"picture-book": {
			file: "D08_picture_book_closed",
			size: [0.1802, 0.0099, 0.21],
			held: both(0.09, 0.008),
		},
		tablet: {
			file: "S29_tablet",
			size: [0.25, 0.0076, 0.1766],
			held: both(0.125, 0.0038),
		},
		tray: {
			file: "K27_serving_tray",
			size: [0.386, 0.046, 0.27],
			held: both(0.1924, 0.04),
		},
		bucket: {
			file: "G17_bucket",
			size: [0.2568, 0.2398, 0.2808],
			held: both(0.1067, 0.12),
		},
		"laundry-basket": {
			file: "G18_laundry_basket",
			size: [0.442, 0.282, 0.32],
			held: both(0.2054, 0.141),
		},
		cushion: {
			file: "L10_cushion",
			size: [0.448, 0.1352, 0.448],
			held: both(0.1984, 0.0676),
		},
		"school-bag": {
			file: "C22_school_bag",
			size: [0.2552, 0.2091, 0.1197],
			held: both(0.125, 0.1),
		},
	},
);

/** What only stands there: no hand has it. */
const standing = <const K extends string>(
	means: string,
	kinds: Readonly<Record<K, Kind>>,
) => householdSet(means, { stands: true }, kinds);

export const appliance = standing(
	"A household appliance of today, to stand on a table or, the television, on a low one: a television that is off, a microwave oven, a toaster oven, a coffee maker or a small loudspeaker. It only stands there: nobody can turn it on, open it or carry it",
	{
		television: { file: "L04_television", size: [1.1, 0.7, 0.23] },
		microwave: { file: "K65_microwave", size: [0.48, 0.28, 0.388] },
		"toaster-oven": { file: "K66_toaster_oven", size: [0.35, 0.218, 0.3105] },
		"coffee-maker": { file: "K67_coffee_maker", size: [0.18, 0.338, 0.2514] },
		loudspeaker: { file: "L22_speaker", size: [0.092, 0.1136, 0.0924] },
	},
);

export const furnishing = standing(
	"Furniture of today that only stands there: a tall mirror in which nothing is seen, a floor lamp, a plant in a pot, an empty bookshelf, a rail for coats with nothing on it, a rack to dry laundry on, three steps to climb on, or a box for toys, which is shut. Nobody can use it, turn it on or carry it",
	{
		"tall-mirror": {
			file: "E07_standing_mirror",
			size: [0.42, 1.4935, 0.4335],
		},
		"floor-lamp": { file: "L06_floor_lamp", size: [0.439, 1.59, 0.4392] },
		"potted-plant": { file: "L31_house_plant", size: [0.4918, 0.6363, 0.4644] },
		bookshelf: { file: "S03_bookshelf", size: [0.8, 1.5, 0.28] },
		"coat-rail": { file: "B06_coat_rack", size: [0.916, 1.604, 0.436] },
		"drying-rack": { file: "G03_drying_rack", size: [2.33, 1.56, 0.472] },
		"step-stool": { file: "K79_step_stool", size: [0.47, 0.637, 0.8105] },
		"toy-box": { file: "C02_toy_box", size: [0.656, 0.378, 0.416] },
	},
);
