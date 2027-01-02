/** What somebody has on, by name and colour. */
export interface Outfit {
	/** Names out of the lists of ./wear.ts, ./shoes.ts and ./extras.ts; "none" for nothing. */
	top: string;
	over: string;
	bottom: string;
	shoes: string;
	topColour: string;
	overColour: string;
	bottomColour: string;
	shoeColour: string;
	/** A second colour for soles and trimmings. */
	trimColour: string;
	/** One of `patterns`, on the top or the dress. */
	pattern: string;
	/** The same for what is over it, and for the trousers or the skirt. */
	overPattern: string;
	bottomPattern: string;
	/** The second colour of all patterns; when nobody names one, that of the trimmings. */
	patternColour: string;
	/** Times as large as usual, and 0 fine to 1 bold. What is woven or knitted has its own size. */
	patternSize: number;
	patternBold: number;
	/** One of `blockings`: where the top, and what is over it, is of a second cloth. */
	blocks: string;
	blocksColour: string;
	overBlocks: string;
	overBlocksColour: string;
	/** One of `marks`: a sign on the breast of whatever is outermost there. */
	mark: string;
	/** One of `bottomBlockings`: where the trousers are of a second cloth. */
	bottomBlocks: string;
	bottomBlocksColour: string;
	/** Figures on the back of what is outermost, up to three, "" for none; and one of `numberFronts`, where they stand before. */
	number: string;
	numberFront: string;
	numberColour: string;
	/** Of the one before, where a team has that in another colour. */
	numberFrontColour: string;
	/** Drawn round each figure, unless it is the figures' own. */
	numberEdgeColour: string;
	/** One of `undershirts`: what is seen of it is its sleeves, out of those of the top. */
	undershirt: string;
	undershirtColour: string;
	/** Laid over it all: over the shoulders, tied round the waist, and what hangs by a strap. */
	shoulders: string;
	shouldersColour: string;
	waist: string;
	waistColour: string;
	slung: string;
	slungColour: string;
	/** Tight -1 to wide 1. */
	fit: number;
	/** Above 0.5 whatever buttons in front stands open: the coat, or without one the shirt. */
	undone: number;
	/**
	 * Of what is cut to measure (`measured` in ./wear-kind.ts): longer or shorter -1 to 1, narrower or wider at its hem
	 * -1 to 1, and how broad the woven bands at its edges are, 0 for none to 1.
	 */
	hemLong: number;
	hemWide: number;
	bandWide: number;
	/** Of turned shoes: how high they come, how pointed the toe is, both 0 to 1, and one of `shoeTies`. */
	shoeHigh: number;
	shoeToe: number;
	shoeTie: string;
	/** One of `legWraps`, how near to the knee it goes and how broad each band is, both 0 to 1. */
	wraps: string;
	wrapsColour: string;
	wrapsHigh: number;
	wrapsWide: number;
	/** Above 0.5 the trousers are rolled up over the ankle. */
	rolled: number;
	/** How far the sleeves of soft clothes are pushed up, 0 to 1: to below the elbow. */
	pushed: number;
	glasses: string;
	frameColour: string;
	earrings: string;
	/** The metal of the earrings, and how big they are, 0 to 1. */
	jewelColour: string;
	jewelSize: number;
	watch: string;
	gloves: string;
	glovesColour: string;
	necklace: string;
	/** Colour of the fabric for a tie or scarf. Omit to keep the wearer's usual colour. */
	neckwearColour?: string;
	belt: string;
	/** One of `tights` of ./choices.ts, on the bare legs. */
	tights: string;
	/** One of `stockings` of ./stockings.ts: up to under the knee, over shins and into the shoes. */
	stockings: string;
	stockingsColour: string;
	stockingsTrimColour: string;
	/** One of `mitts`, and the hand that it is on. */
	mitt: string;
	mittColour: string;
	mittHand: string;
}
export const plainWear: Outfit = {
	top: "none",
	over: "none",
	bottom: "none",
	shoes: "none",
	topColour: "#5b6b78",
	overColour: "#6f6a5c",
	bottomColour: "#4b5058",
	shoeColour: "#4a3a30",
	trimColour: "#d9d3c6",
	pattern: "plain",
	overPattern: "plain",
	bottomPattern: "plain",
	patternColour: "#d9d3c6",
	patternSize: 1,
	patternBold: 0.5,
	blocks: "none",
	blocksColour: "#8a8781",
	overBlocks: "none",
	overBlocksColour: "#8a8781",
	mark: "none",
	bottomBlocks: "none",
	bottomBlocksColour: "#8a8781",
	number: "",
	numberFront: "none",
	numberColour: "#ece9e1",
	numberFrontColour: "#ece9e1",
	numberEdgeColour: "#ece9e1",
	undershirt: "none",
	undershirtColour: "#ece9e1",
	shoulders: "none",
	shouldersColour: "#7a353f",
	waist: "none",
	waistColour: "#ece9e1",
	slung: "none",
	slungColour: "#6d5238",
	fit: 0,
	pushed: 0,
	undone: 0,
	rolled: 0,
	hemLong: 0,
	hemWide: 0,
	bandWide: 0.5,
	shoeHigh: 0.6,
	shoeToe: 0.35,
	shoeTie: "toggles",
	wraps: "none",
	wrapsColour: "#8a8068",
	wrapsHigh: 0.8,
	wrapsWide: 0.5,
	glasses: "none",
	frameColour: "#2f2724",
	earrings: "none",
	jewelColour: "#c3a062",
	jewelSize: 0.5,
	watch: "none",
	gloves: "none",
	glovesColour: "#ece9e1",
	necklace: "none",
	belt: "none",
	tights: "none",
	stockings: "none",
	stockingsColour: "#ece9e1",
	stockingsTrimColour: "#394367",
	mitt: "none",
	mittColour: "#8a5a32",
	mittHand: "left",
};
