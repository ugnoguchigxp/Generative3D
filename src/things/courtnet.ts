import { block, meshOf, post, solid } from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { thing } from "./kit/thing";

export const courtnet = thing({
	means:
		"A net across a court, with its posts: for volleyball, badminton, tennis and the like, by how wide, how high and how deep it is",
	values: {
		wide: {
			means: "how far its posts are from one another",
			usual: 11,
			least: 3,
			most: 13,
		},
		top: {
			means: "how high its upper edge is",
			usual: 2.43,
			least: 0.8,
			most: 2.6,
		},
		deep: {
			means: "how far it goes down from there",
			usual: 1,
			least: 0.3,
			most: 1.2,
		},
		posts: {
			means: "its posts: plain ones, or thick ones with pads round them",
			usual: "plain",
			of: ["plain", "padded"],
		},
		rods: {
			means: "a rod with red bands stands up at each side line, 9 m apart",
			usual: "no",
			of: ["no", "yes"],
		},
		pads: {
			means: "what the pads are covered with",
			usual: "paint-blue",
			of: ["paint-blue", "dark-plastic", "sign-red", "sign-green"],
		},
	},
	make({ wide, top, deep, posts, rods, pads }) {
		const padded = posts === "padded";
		const half = wide / 2;
		const [steel, soft, net, tape, red] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const low = Math.max(0.02, top - deep);
		// Before pads it ends, and only its cords go on.
		const end = padded ? half - 0.6 : half - 0.02;
		const ways: V[] = [
			[-end, low, 0],
			[end, low, 0],
			[end, top - 0.02, 0],
			[-end, top - 0.02, 0],
		];
		for (const at of ways) {
			net.position.push(...at);
			net.normal.push(0, 0, 1);
		}
		net.index.push(0, 1, 2, 0, 2, 3);
		block(tape, [-end, top - 0.07, -0.011], [end, top, 0.011], 0);
		if (padded) block(tape, [-end, low, -0.005], [end, low + 0.05, 0.005], 0);
		for (const s of [-1, 1]) {
			const high = top + (padded ? 0.1 : 0.01);
			post(steel, [s * half, 0, 0], [s * half, high, 0], [0.08, 0.08], {
				sides: 8,
				bevel: 0,
			});
			if (padded) {
				post(
					soft,
					[s * half, 0.02, 0],
					[s * half, Math.min(2, top - 0.2), 0],
					[0.24, 0.24],
					{ sides: 8, bevel: 0.01 },
				);
				for (const y of [top - 0.035, low + 0.025])
					block(
						steel,
						[s * end, y - 0.008, -0.008],
						[s * half, y + 0.008, 0.008],
						0,
					);
			} else
				block(
					steel,
					[s * half - 0.15, 0, -0.25],
					[s * half + 0.15, 0.06, 0.25],
					0.005,
				);
			if (rods === "yes") {
				const x = s * Math.min(4.5, end - 0.05);
				const from = Math.max(0.03, top - 1);
				const each = (top + 0.8 - from) / 9;
				for (let k = 0; k < 9; k++)
					block(
						k % 2 ? tape : red,
						[x - 0.008, from + k * each, 0.008],
						[x + 0.008, from + (k + 1) * each, 0.024],
						0,
					);
			}
		}
		return {
			parts: [
				{ name: "posts", stuff: "grey-body", shape: meshOf(steel) },
				...(padded ? [{ name: "pads", stuff: pads, shape: meshOf(soft) }] : []),
				{ name: "net", stuff: "mesh-black", shape: meshOf(net) },
				{ name: "tape", stuff: "white-paint", shape: meshOf(tape) },
				...(rods === "yes"
					? [
							{
								name: "bands",
								stuff: "sign-red" as const,
								shape: meshOf(red),
							},
						]
					: []),
			],
		};
	},
});
