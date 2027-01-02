/** Small stills for the menu and for browsers without WebGL. */
export const mug = new URL(
	"../../../docs/images/model-mug.webp",
	import.meta.url,
).href;
export const backdrops = [
	{
		id: "space",
		name: "宇宙旅行",
		image: new URL("../../../docs/images/space-comet.webp", import.meta.url)
			.href,
		description: "星系をめぐり、彗星や惑星のそばを通ります。",
	},
	{
		id: "train",
		name: "車窓",
		image: new URL("../../../docs/images/train-city.webp", import.meta.url)
			.href,
		description: "列車の窓から、街や山、海辺を眺めます。",
	},
	{
		id: "submarine",
		name: "海中探索",
		image: new URL(
			"../../../docs/images/submarine-dolphins.webp",
			import.meta.url,
		).href,
		description: "海面から潜り、魚の群れや海底の地形を眺めます。",
	},
	{
		id: "walk",
		name: "散歩",
		image: new URL(
			"../../../docs/images/walk-garden-pond.webp",
			import.meta.url,
		).href,
		description:
			"江戸の町や巨大都市、日本庭園、家の中など、8つの場所をめぐります。",
	},
	{
		id: "flight",
		name: "飛行",
		image: new URL("../../../docs/images/flight-glacier.webp", import.meta.url)
			.href,
		description: "雲の上から、氷河や火山を見下ろします。",
	},
] as const;
export type Backdrop = (typeof backdrops)[number];
