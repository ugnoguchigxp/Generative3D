/** Cut along the actual approach. In every cut walking into the castle means decreasing z. */
import {
	castleLayout,
	siteValues,
	type Site,
} from "../../algorithms/edo/castle-layout";
import { japaneseCastleValues } from "../../algorithms/landmark/japanese-castle";
import { mended, understood, type Asked } from "../../algorithms/values";
import type { V } from "../../algorithms/vector";
import type { StagePlan, Way } from "../../play";

const options = {
	...japaneseCastleValues,
	relief: {
		means: "山の高低差、小田原では総構の広がり",
		usual: 1,
		least: 0.9,
		most: 1.1,
	},
	...siteValues,
	place: {
		means: "登城路の撮影場所",
		usual: "approach",
		of: ["approach", "gate", "court", "stairs", "summit"],
	},
} as const;
type Place = Asked<typeof options>["place"];
type Cut = {
	at: V;
	turn: number;
	gate?: V;
	bridge?: boolean;
	flight?: { foot: number; run: number; rise: number };
};

function between(
	a: V,
	b: V,
	back = Math.hypot(a[0] - b[0], a[2] - b[2]) / 2,
): Cut {
	const turn = Math.atan2(a[0] - b[0], a[2] - b[2]);
	return {
		at: [b[0] + Math.sin(turn) * back, b[1], b[2] + Math.cos(turn) * back],
		turn,
	};
}

function cut(c: Site, place: Place): Cut {
	const path = c.kind === "edo" ? c.route : c.primary.points;
	const leg = (end: number, back?: number) =>
		between(path[end - 1]!, path[end]!, back);
	switch (place) {
		case "gate": {
			// Odawara's second entrance is the gate between the town and the horse enclosure.
			const gate: V =
				c.kind === "edo"
					? [c.entrance, 0, c.front]
					: c.buildings.filter(
							(b) => (b.kind === "portal" || b.kind === "gate") && b.turn === 0,
						)[c.style === "odawara" ? 1 : 0]!.at;
			return { at: [gate[0], gate[1], gate[2] + 3.3], turn: 0, gate };
		}
		case "approach": {
			if (c.kind === "edo")
				return {
					at: [c.entrance, 0, (c.shore + c.front) / 2],
					turn: 0,
					bridge: true,
				};
			const bridge = c.bridges[0];
			if (bridge)
				return {
					at: [bridge[0], 0, bridge[1] + bridge[2] / 2],
					turn: 0,
					bridge: true,
				};
			if (c.style === "gifu") return leg(3, 21);
			if (c.style === "odawara") return leg(1, 11);
			return leg(2, 19);
		}
		case "court": {
			if (c.kind === "edo") return leg(3, 15);
			// Select a characteristic stretch by the name of the ward, away from the gateposts.
			const ward =
				c.style === "gifu"
					? "尾根の砦"
					: c.style === "odawara"
						? "馬出"
						: c.style === "azuchi"
							? "屈曲部"
							: c.style === "osaka"
								? "枡形"
								: c.style === "himeji"
									? "三の丸"
									: "二の丸";
			const index = path.findIndex(
				(p, i) =>
					i > 0 &&
					c.primary.names[i] === ward &&
					p[1] === path[i - 1]![1] &&
					Math.hypot(p[0] - path[i - 1]![0], p[2] - path[i - 1]![2]) >= 18,
			);
			return leg(index);
		}
		case "stairs": {
			// Start on a landing, level for at least seven metres, with room to stop above.
			const i = path.findLastIndex((p, i) => {
				if (i < 2 || p[1] <= path[i - 1]![1]) return false;
				const a = path[i - 2]!,
					b = path[i - 1]!;
				return (
					a[1] === b[1] &&
					Math.hypot(b[0] - a[0], b[2] - a[2]) >= 7.5 &&
					Math.abs(
						(a[0] - b[0]) * (b[2] - p[2]) - (a[2] - b[2]) * (b[0] - p[0]),
					) < 0.001
				);
			});
			const a = path[i - 1]!,
				b = path[i]!;
			const foot = 3.7;
			return {
				...leg(i - 1, foot),
				flight: {
					foot,
					run: Math.hypot(b[0] - a[0], b[2] - a[2]),
					rise: b[1] - a[1],
				},
			};
		}
		case "summit": {
			const i = path.findLastIndex(
				(b, i) =>
					i > 0 &&
					b[1] === path[i - 1]![1] &&
					Math.hypot(path[i - 1]![0] - b[0], path[i - 1]![2] - b[2]) >= 12,
			);
			return leg(i, 5.2);
		}
	}
}

export function castleSite(given: Readonly<Record<string, unknown>> = {}) {
	const { style, place, relief, ...tower } = understood(
		options,
		mended(options, given),
	);
	// The reservation for the keep never affects the route. The renderer supplies its real size.
	const site = cut(castleLayout({ style, relief, width: 0, depth: 0 }), place);
	const {
		at: [x, y, z],
		turn,
		flight,
	} = site;
	const co = Math.cos(turn),
		si = Math.sin(turn);
	const put = { x: -co * x + si * z, y: -y, z: -si * x - co * z, turn: -turn };
	const end = flight
		? -flight.foot - flight.run - 1.9
		: site.gate
			? -7.4
			: -3.55;
	return { ...site, style, place, relief, tower, put, end };
}
const mark = (x: number, z: number, means: string) => ({
	at: [x, z] as const,
	spot: [x, z + 0.52] as const,
	means,
});
function plan(given?: Readonly<Record<string, unknown>>): StagePlan {
	const { gate, end, flight } = castleSite(given);
	const high = flight?.rise ?? 0;
	const marks = {
		"castle-host": mark(-0.49, 0, "迎える人"),
		"castle-guest": mark(0.49, 0, "訪れた人"),
		"castle-entry": mark(0, 2.95, "城下側の出入り"),
		"castle-watch": {
			...mark(-1.16, -1.92, "番人の位置"),
			spot: [-1.16, -2.47] as const,
		},
		"castle-inner": mark(0, end, "城内側の出入り、階段では上の踊り場"),
	};
	const ways: Way[] = [];
	const names = Object.keys(marks);
	for (const [i, a] of names.entries()) {
		for (const b of names.slice(i + 1)) {
			const across = b === "castle-inner";
			// Leave a lane on the right for a messenger to pass the two speakers.
			ways.push({
				between: [a, b],
				...(gate && across && { through: "castle-gate" }),
				...(gate &&
					a === "castle-watch" &&
					across && {
						by: [
							[0, -1.97],
							[0, -3.2],
						],
					}),
				...(a === "castle-entry" &&
					(across || b === "castle-watch") && {
						by: across
							? [
									[1.28, 0.97],
									[1.28, -0.96],
									[0, -2.62],
								]
							: [
									[-1.23, 1.06],
									[-1.23, -0.85],
								],
					}),
			});
		}
	}
	return {
		version: 1,
		means: "日本の城。城下から橋や門、曲輪、石段を経て主郭へ",
		values: options,
		as: plan,
		marks,
		ways,
		...(gate && {
			fixtures: {
				"castle-gate": {
					means: "番人が門前の取っ手を引くと両扉が内に開く",
					by: ["castle-watch"],
					at: [-1.16, -2.47],
					yaw: Math.PI,
					prop: "lever",
					values: { stuff: "iron" },
					closed: true,
				},
			},
		}),
		reach: [["castle-host", "castle-guest"]],
		streams: {},
		shots: {
			wide: {
				means: "二人と城の構え",
				eye: [0.2, 1.48, 5.8],
				to: [0, 1.54, 0],
				fov: 40,
			},
			medium: {
				means: "二人の会話",
				eye: [0.1, 1.46, 3.15],
				to: [0, 1.32, 0],
				fov: 30,
			},
			above: {
				means: "登城路と立ち位置を見下ろす",
				eye: [0.2, 6.45, 3.25],
				to: [0, 0.32, 0],
				fov: 48,
			},
			"castle-left": {
				means: "客の肩越しに迎え手を見る",
				eye: [1.36, 1.58, 0.95],
				to: [-0.46, 1.56, 0],
				fov: 34,
				alone: true,
			},
			"castle-right": {
				means: "迎え手の肩越しに客を見る",
				eye: [-1.36, 1.58, 0.95],
				to: [0.46, 1.56, 0],
				fov: 34,
				alone: true,
			},
			"castle-reverse": {
				means: "城下を背にした二人",
				eye: [-0.46, 1.45, -2.23],
				to: [0, 1.31, 0],
				fov: 39,
				alone: true,
			},
			"castle-up": {
				means: "足元から城を仰ぐ",
				eye: [-1.02, 0.55, 5.38],
				to: [0, 2.5, 0],
				fov: 61,
				alone: true,
			},
			"castle-beyond": {
				means: "門内や階段の上から迎える",
				eye: [0.65, high + 1.57, end - 3.25],
				to: [0, high + 0.93, end + 1.85],
				fov: 48,
				alone: true,
			},
		},
		opening: "wide",
		roam: {
			walls: [
				[-1.42, 3.4],
				[1.42, 3.4],
				[1.42, end - 1.1],
				[-1.42, end - 1.1],
			],
			...(gate && { high: 3.08 }),
			stands: gate
				? [{ from: [-1.16, -2.65], to: [-1.16, -2.32], wide: 0.36, head: 1.15 }]
				: [],
		},
	};
}
export const castlePlan = plan();
