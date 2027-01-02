/** A laboratory test tube. Both the loose prop and the measured liquid use this section in metres. */
import {
	meshOf,
	post,
	rounds,
	solid,
	spun,
	type Row,
} from "../../algorithms/solid";
import type { Asked } from "../../algorithms/values";

export const tubeValues = {
	diameter: {
		means: "outside diameter below the lip",
		usual: 0.016,
		least: 0.01,
		most: 0.025,
	},
	high: {
		means: "overall height from the round bottom, including the cap if fitted",
		usual: 0.15,
		least: 0.075,
		most: 0.2,
	},
	wall: {
		means: "glass thickness, including the round bottom",
		usual: 0.001,
		least: 0.00065,
		most: 0.0015,
	},
	rim: {
		means: "a rolled bead or a plain fire-polished mouth",
		usual: "rolled",
		of: ["rolled", "plain"],
	},
	cap: {
		means: "a removable ribbed press-fit cap, or an open mouth",
		usual: "none",
		of: [
			"none",
			"blue-plastic",
			"terra-plastic",
			"green-plastic",
			"white-plastic",
		],
	},
} as const;

// The inner plug seats in the straight bore. The skirt clears the bead on
// the way down. Leave a shallow recessed writing face inside the top ring.
function closure(
	bore: number,
	outside: number,
	lip: number,
	wall: number,
	high: number,
) {
	const part = solid();
	const skirt = outside + 0.00145;
	const low = lip - 0.005 - 0.32 * bore;
	const seal = lip - 3 * wall;
	spun(
		part,
		rounds(
			[
				[0, seal],
				[bore - 0.00024, seal, 0.00025],
				[bore, seal + 0.0006, 0.00015],
				[bore, lip, 0.00012],
				[outside + 0.00018, lip, 0.00012],
				[outside + 0.00018, low, 0.00033],
				[skirt, low, 0.00038],
				[skirt, low + 0.001, 0.00022],
				[skirt - 0.00025, low + 0.00125, 0.00012],
				[skirt - 0.00025, high - 0.0011, 0.00015],
				[skirt, high - 0.0009, 0.00015],
				[skirt, high, 0.00044],
				[skirt - 0.0015, high, 0.00028],
				[skirt - 0.0018, high - 0.00052, 0.00024],
				[0, high - 0.00052],
			],
			3,
		),
		64,
	);
	const count = 32;
	for (let i = 0; i < count; i++) {
		const a = (2 * Math.PI * i) / count;
		const x = (skirt - 0.00019) * Math.cos(a),
			z = (skirt - 0.00019) * Math.sin(a);
		post(
			part,
			[x, low + 0.00153, z],
			[x, high - 0.00137, z],
			[0.00076, 0.00076],
			{ sides: 10, bevel: 0.00015 },
		);
	}
	return meshOf(part);
}

export function tubeSection(
	{ diameter, high: total, wall, rim, cap }: Asked<typeof tubeValues>,
	steps: number,
) {
	const high = cap === "none" ? total : total - 0.0028;
	const r = diameter / 2,
		bore = r - wall;
	// Two hemispheres about the same centre keep the wall equally thick at the pole.
	const bottom = (radius: number) =>
		Array.from({ length: steps + 1 }, (_, i): Row => {
			const a = (i * Math.PI) / (2 * steps);
			return [
				radius * Math.sin(a),
				r - radius * Math.cos(a),
				Math.sin(a),
				-Math.cos(a),
			];
		});
	const rolled = rim === "rolled";
	const bead = rolled ? wall * 1.1 : 0;
	const lip = rounds(
		[
			[r, r],
			...(rolled
				? ([
						[r, high - 2.65 * wall, wall * 0.75],
						[r + bead, high - 1.88 * wall, wall * 0.94],
					] as const)
				: []),
			[r + bead, high, (wall + bead) * 0.48],
			[bore, high, (wall + bead) * 0.48],
			[bore, high - 3 * wall],
		],
		Math.max(3, Math.round(steps / 3)),
	);
	const inner: Row[] = [...bottom(bore), [bore, high - 3 * wall, 1, 0]];
	const profile = [
		...bottom(r),
		...lip.slice(1),
		...inner
			.slice(0, -1)
			.reverse()
			.map(([x, y, n, m]): Row => [x, y, -n, -m]),
	];
	return {
		profile,
		inner,
		high,
		cap:
			cap === "none" ? undefined : closure(bore, r + bead, high, wall, total),
	};
}
