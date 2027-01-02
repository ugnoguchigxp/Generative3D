import { block, meshOf, type Solid, solid } from "../algorithms/solid";
import { cross, sub, unit, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";

/** One flat piece of a net: thin, and seen from both sides. */
function sheet(out: Solid, places: readonly V[]) {
	const look = unit(
		cross(sub(places[1]!, places[0]!), sub(places[2]!, places[0]!)),
	);
	const first = out.position.length / 3;
	for (const at of places) {
		out.position.push(...at);
		out.normal.push(...look);
	}
	for (let i = 2; i < places.length; i++)
		out.index.push(first, first + i - 1, first + i);
}

export const ballgoal = thing({
	means:
		"A goal with its net for a game in a hall: handball, five-a-side football, goalball or ice hockey, by how wide and how high it is inside. It stands on the goal line, and opens to the front",
	values: {
		wide: {
			means: "how wide it is between its posts",
			usual: 3,
			least: 1.2,
			most: 9,
		},
		tall: {
			means: "how high it is under its bar",
			usual: 2,
			least: 0.9,
			most: 2.4,
		},
		deep: {
			means: "how far back it goes at the floor",
			usual: 1,
			least: 0.5,
			most: 1.5,
		},
		bands: {
			means:
				"whether its posts are of two colours by turns, as handball has them",
			usual: "red",
			of: ["red", "none"],
		},
		frame: {
			means: "what colour its posts are",
			usual: "white-paint",
			of: ["white-paint", "sign-red", "sign-yellow"],
		},
	},
	make({ wide, tall, deep, bands, frame }) {
		const t = 0.08;
		const half = wide / 2;
		const [posts, red, back, net] = [solid(), solid(), solid(), solid()];
		for (const s of [-1, 1])
			block(posts, [s * half, 0, -t], [s * (half + t), tall + t, 0], 0);
		block(posts, [-half, tall, -t], [half, tall + t, 0], 0);
		if (bands === "red") {
			// Each 20 cm; the corner is 28 cm both ways, and of one colour.
			const e = 0.002;
			const up = (tall - 0.2) / Math.round((tall - 0.2) / 0.2);
			for (const s of [-1, 1]) {
				const [a, b] = [s * (half - e), s * (half + t + e)];
				for (let y = tall - 0.2 - up; y > -0.01; y -= 2 * up)
					block(
						red,
						[a, Math.max(0, y), -t - e],
						[b, y + up, e],
						0,
						y < 0.01 ? ["-y"] : [],
					);
			}
			const along = wide - 0.4;
			const many = Math.max(1, Math.round(along / 0.2 / 2 - 0.5) * 2 + 1);
			const each = along / many;
			for (let k = 0; k < many; k += 2)
				block(
					red,
					[-half + 0.2 + k * each, tall - e, -t - e],
					[-half + 0.2 + (k + 1) * each, tall + t + e, e],
					0,
				);
		}
		const roof = deep * 0.75;
		const b = 0.04;
		for (const s of [-1, 1]) {
			const x = s * half;
			const out = s * (half + b);
			block(back, [x, 0, -deep], [out, b, -t], 0);
			block(back, [x, tall, -roof], [out, tall + b, -t], 0);
			// (The one at the back leans, as the net does.)
			const at: V[] = [
				[x, b, -deep],
				[x, b, -deep + b],
				[x, tall, -roof + b],
				[x, tall, -roof],
			];
			const far = at.map(([, y, z]): V => [out, y, z]);
			const turn = (list: V[]) => (s > 0 ? list : list.toReversed());
			sheet(back, turn(at.toReversed()));
			sheet(back, turn(far));
			for (const [i, j] of [
				[0, 1],
				[1, 2],
				[2, 3],
				[3, 0],
			] as const)
				sheet(back, turn([at[i]!, at[j]!, far[j]!, far[i]!]));
			sheet(net, [
				[x, b, -t],
				[x, b, -deep],
				[x, tall, -roof],
				[x, tall, -t],
			]);
		}
		block(back, [-half, 0, -deep], [half, b, -deep + b], 0);
		sheet(net, [
			[-half, b, -deep + b / 2],
			[half, b, -deep + b / 2],
			[half, tall, -roof + b / 2],
			[-half, tall, -roof + b / 2],
		]);
		sheet(net, [
			[-half, tall + 0.01, -t],
			[half, tall + 0.01, -t],
			[half, tall + 0.01, -roof],
			[-half, tall + 0.01, -roof],
		]);
		return {
			parts: [
				{ name: "posts", stuff: frame, shape: meshOf(posts) },
				...(bands === "red"
					? [
							{
								name: "bands",
								stuff:
									frame === "sign-red"
										? ("white-paint" as const)
										: ("sign-red" as const),
								shape: meshOf(red),
							},
						]
					: []),
				{ name: "back", stuff: "grey-body", shape: meshOf(back) },
				{ name: "net", stuff: "mesh", shape: meshOf(net) },
			],
		};
	},
});
