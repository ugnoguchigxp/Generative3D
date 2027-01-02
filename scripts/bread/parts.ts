/** What the parts of works/bread give to its scripts and its tests, as far as those take it. */

export type Lines =
	| "ship"
	| "bunker"
	| "title"
	| "tube"
	| "bang"
	| "tubeWhy"
	| "promise"
	| "stake"
	| "wheatAir"
	| "wheatAsk"
	| "pair"
	| "tug"
	| "drift"
	| "rootSip"
	| "rise"
	| "nature"
	| "taken"
	| "limit"
	| "worry"
	| "crisis"
	| "idea"
	| "haber"
	| "ammonia"
	| "trace"
	| "quit"
	| "again"
	| "press"
	| "drop"
	| "bigger"
	| "believe"
	| "steel"
	| "run"
	| "burst"
	| "brittle"
	| "suspects"
	| "blame"
	| "guess"
	| "noNitrogen"
	| "scopeGood"
	| "scopeBad"
	| "culprit"
	| "sneak"
	| "crack"
	| "dilemma"
	| "tried"
	| "stuck"
	| "jobs"
	| "splitQuote"
	| "liner"
	| "seep"
	| "jacket"
	| "drill"
	| "why"
	| "without"
	| "with"
	| "hold"
	| "free"
	| "safe"
	| "simpleQuote"
	| "onward"
	| "works"
	| "mark"
	| "convert"
	| "fert"
	| "soak"
	| "climb"
	| "bake"
	| "found"
	| "half"
	| "powder"
	| "war"
	| "vow"
	| "gas"
	| "loss"
	| "years"
	| "regret"
	| "progress"
	| "path"
	| "roads"
	| "choose"
	| "notice"
	| "holdEnd"
	| "fadeEnd";
export type Take = { seconds: number };
export type Beat = {
	id: string;
	scene: number;
	start: number;
	end: number;
	view: Lines;
	text: string;
	voice: string;
	speech?: { start: number; take: Take };
};
export type Assets = {
	assets: Record<
		| "wheat"
		| "grain"
		| "soil"
		| "thunder"
		| "cart"
		| "saltpeter"
		| "bench"
		| "contact"
		| "bunker"
		| "microscope"
		| "twowall"
		| "factory"
		| "sack"
		| "crate"
		| "loaf"
		| "rice"
		| "ramen"
		| "fried-chicken"
		| "salad"
		| "grilled-fish"
		| "corn"
		| "toast"
		| "foods"
		| "meals",
		URL
	>;
};
export type ExtraFood = {
	extraFood: Record<
		| "burger"
		| "hotdog"
		| "pizza"
		| "crackers"
		| "biscuits"
		| "cookies"
		| "cake"
		| "cream-puff"
		| "sandwich"
		| "curry"
		| "naan"
		| "baguette"
		| "kebab"
		| "tacos"
		| "wine-bottle"
		| "wine-glass"
		| "beer-mug"
		| "tea"
		| "dango"
		| "steak"
		| "lamb-chop"
		| "baked-potato"
		| "fries"
		| "chips"
		| "cola"
		| "shot-glass"
		| "coffee-server"
		| "bean-soup"
		| "broccoli"
		| "asparagus"
		| "cabbage"
		| "lettuce"
		| "sushi"
		| "spaghetti"
		| "cheese"
		| "egg"
		| "wine-cup"
		| "carob",
		URL
	>;
};
export type Food = {
	tableFood: Record<
		| "loaf"
		| "rice"
		| "ramen"
		| "fried-chicken"
		| "salad"
		| "grilled-fish"
		| "corn",
		URL
	>;
};
export type Main = { default: { duration: number } };
export type Music = { music: { url: URL; start: number; duration: number }[] };
export type Script = {
	bosch: "ボッシュの講演（1932年）";
	credit: string;
	familyNote: readonly [string, "創業者ロバート・ボッシュの甥（おい）です。"];
	haber: "ハーバーの講演（1920年）";
	later: "ボッシュの演説の原稿（1932年）";
	scenes: readonly {
		lines: readonly (readonly [
			Lines,
			string,
			(
				| ""
				| "ハーバーの講演（1920年）"
				| "ボッシュの講演（1932年）"
				| "ボッシュの演説の原稿（1932年）"
			)?,
			number?,
		])[];
	}[];
};
export type Spare = {
	spare: Record<
		"ship" | "osmium" | "river" | "chemists" | "bosch" | "farmer",
		URL
	>;
};
export type Timing = {
	at: (time: number) => Beat;
	beats: Beat[];
	chapters: { start: number }[];
	duration: number;
	fps: number;
	starts: Record<Lines, number>;
};
