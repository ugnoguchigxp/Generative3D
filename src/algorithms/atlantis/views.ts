/** From where the city is looked at, first of all: each place stands on its floor, or hangs in the air. */
import type { Atlantis } from ".";
import { bathOf } from "./market";
import { around, EYES, LANES } from "./plan";
import { eyesOver } from "./walk";
import type { V } from "../vector";

export type Seen = {
	eye: V;
	to: V;
	/** One goes round it, so far off it. */ round?: true;
};
type View = {
	name: string;
	short: string;
	about: string;
	seen: (city: Atlantis) => Seen;
};
/** Over a floor so high, or over the sea where that stands higher: what is looked at goes up with the eye. */
const level = (
	sea: number,
	floor: number,
	[x, z]: readonly [x: number, z: number],
	to: V,
): Seen => {
	const eyes = eyesOver(sea, floor);
	return { eye: [x, eyes, z], to: [to[0], eyes - EYES + to[1], to[2]] };
};
/** (Its eye stands `x` metres aside of the broad way's middle, and `z` from the middle of the island; what it looks at is so high over that floor.) */
const place =
	(
		of: (plan: Atlantis["plan"]) => {
			at: readonly [x: number, z: number];
			to: V;
		},
	) =>
	({ plan }: Atlantis): Seen => {
		const { at, to } = of(plan);
		return level(plan.sea, plan.floorAt(...at) ?? plan.sea, at, to);
	};

export const views = {
	whole: {
		name: "アトランティス",
		short: "全景",
		about: "山を背に、海へ開いた水の輪の町",
		seen: ({ plan: { k } }) => ({
			eye: [88 * k, 118 * k, 560 * k],
			to: [0, 18 * k, 20 * k],
			round: true,
		}),
	},
	above: {
		name: "鳥瞰",
		short: "鳥瞰",
		about: "神殿の山と二つの陸の輪、外港と海の町",
		seen: ({ plan: { k } }) => ({
			eye: [10 * k, 600 * k, 470 * k],
			to: [0, 0, -5 * k],
			round: true,
		}),
	},
	gate: {
		name: "海の門",
		short: "海の門",
		about: "海の町の二つの塔の間に、港と神殿の山",
		seen: ({ plan }) => ({
			eye: [6, plan.sea + 2.4, plan.shore + 84 * plan.k],
			to: [0, plan.sea + 17, plan.lands.outer.r1],
		}),
	},
	harbour: {
		name: "外港",
		short: "外港",
		about: "三段櫂船と、岸の下の船渠",
		seen: ({ plan }) => ({
			eye: [12, plan.sea + 2.4, plan.harbour - 22],
			to: [-44, plan.sea + 4, plan.lands.outer.r1 + 12],
		}),
	},
	canal: {
		name: "海の町の運河",
		short: "海の町",
		about: "外の町を貫く海の運河。太鼓橋の上から",
		seen: place(({ lands: { port }, portRows: { canal }, spans }) => {
			const middle = (canal[0] + canal[1]) / 2;
			const [x, z] = around(middle, spans[0]! + 0.0012);
			const [u, v] = around(middle, spans[0]! + 0.2);
			return { at: [x, z], to: [u, 0.8 + port.y / 10, v] };
		}),
	},
	square: {
		name: "海の町の岸",
		short: "港の岸",
		about: "荷を揚げる岸から、港の向こうに神殿の山",
		seen: place(({ landings, portRows: { quay }, lands: { outer } }) => ({
			at: around(quay[0] + 6, landings[0]! - 0.055),
			to: [-10, 11.5, outer.r0 - 30],
		})),
	},
	street: {
		name: "水路の通り",
		short: "水路の通り",
		about: "外の輪。水路の両側に店が並ぶ通り",
		seen: ({
			plan: {
				channels: { outer },
				k,
				sea,
			},
		}) => {
			// (On the first slab over the channel.)
			const middle = (outer.r0 + outer.r1) / 2;
			const [x, z] = around(middle, (2 * Math.PI) / LANES);
			return level(sea, outer.floor + 0.26, [x, z], [8 * k, 1.94, middle]);
		},
	},
	quay: {
		name: "運河の岸",
		short: "運河の岸",
		about: "油、布、染め物の店先",
		seen: place(({ lands: { outer }, k }) => ({
			at: [9.2, outer.r0 + 2.1],
			to: [33 * k, 1.5, outer.r0 + 3.6],
		})),
	},
	bridge: {
		name: "水道橋",
		short: "水道橋",
		about: "道の両脇を、島の水が渡る",
		seen: place(({ lands: { outer } }) => ({
			at: [2.6, outer.r0 + 5],
			to: [0, 6.2, outer.r0 - 50],
		})),
	},
	market: {
		name: "水の市場",
		short: "市場",
		about: "内の輪。錫の壁と、水路沿いの屋台",
		seen: place(({ innerRows: { garden } }) => ({
			at: [10.4, garden[1] + 1.6],
			to: [27, 1.1, garden[1] - 5],
		})),
	},
	bath: {
		name: "浴場",
		short: "浴場",
		about: "温かい泉の水を引いた湯",
		seen: (city) => {
			// (From the walk before it, aside of its middle arch.)
			const { x, y, z, turn, pool } = bathOf(city.plan);
			const [s, c] = [Math.sin(turn), Math.cos(turn)];
			return level(
				city.plan.sea,
				y,
				[x + 4.9 * c + 3.5 * s, z - 4.9 * s + 3.5 * c],
				[pool[0] - 1.2, 1.2, pool[2]],
			);
		},
	},
	hill: {
		name: "神殿の山",
		short: "神殿の山",
		about: "二つの泉の水が、段ごとの滝で山を下る",
		seen: place(({ lands: { inner }, hill, k }) => ({
			at: [1.8, inner.r0 + 15 * k],
			to: [0, hill[0]!.y - inner.y, 10 * k],
		})),
	},
	springs: {
		name: "泉の庭",
		short: "泉の庭",
		about: "町じゅうの水がここから出る",
		seen: place(({ court, temple }) => ({
			at: [5.9, court - 2.2],
			to: [16, 2, (court + temple.z0) / 2],
		})),
	},
	temple: {
		name: "ポセイドンの神殿",
		short: "神殿",
		about: "壁を落ちる水と、海の神の像",
		seen: place(({ court, temple }) => ({
			// (From the last of the stairs.)
			at: [1, court + 1.9],
			to: [0, 8.4, temple.z0 - 2],
		})),
	},
	back: {
		name: "振り返る",
		short: "振り返る",
		about: "山の上から、来た道と町と海を見る",
		seen: place(({ court }) => ({
			at: [1.6, court - 0.5],
			to: [0, -21, 130],
		})),
	},
	moat: {
		name: "滝の下",
		short: "滝の下",
		about: "島の城壁から落ちる水",
		seen: ({ plan }) => {
			const { island, inner } = plan.lands;
			const [x, z] = around((island.r1 + inner.r0) / 2 + 3, 0.47);
			return {
				eye: [x, plan.sea + 1.5, z],
				to: [12, plan.sea + 7, island.r1 - 2],
			};
		},
	},
} as const satisfies Record<string, View>;
export type ViewName = keyof typeof views;
export const viewNames = Object.keys(views) as ViewName[];
