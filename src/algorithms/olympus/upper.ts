/** The houses about the palace: of Zeus, Hera, Poseidon, Artemis and Apollo, each with the sign by which one knows it. */
import { board, point, within } from "../house/pieces";
import { altar, gifts, god, vessels } from "./adorn";
import {
	basin,
	bed,
	bench,
	block,
	roundBasin,
	thrown,
	tripod,
	water,
} from "./furnish";
import { lyre } from "./signs";
import { type Court, enclosed, kept, plinth } from "./grounds";
import { house } from "./houses";
import { palace, seat } from "./palace";
import { type HouseName } from "./plan";
import { deer, peacock } from "./sculpted";
import {
	ashlar,
	bronze,
	gilt,
	grey,
	marble,
	metal,
	pale,
	plants,
	smoothStone,
	stands,
	verdigris,
} from "./yard";

export const upper = {
	zeus({ yard, f }) {
		palace(yard, f);
		// Before it an altar, and laurels and cypresses beside the way.
		altar(yard, f, [0, 45], 1.15, true);
		for (const s of [1, -1]) {
			for (const z of [-34, -20, -6, 8, 22])
				plants(yard, "cypress", f, [s * 23.6, z], 9 + 2 * yard.chance());
			for (const z of [-27, -13, 1, 15])
				bed(
					yard,
					f,
					[s * 23.6, z],
					[0.9, 4.6],
					[
						["silver", 3],
						["shrub", 2],
						["white", 1],
					],
				);
			seat(yard, within(f, [s * 12, 0, 45.4], Math.PI));
		}
	},
	hera(it) {
		const { yard, f } = it;
		house(yard, it.plan, "hera", it.seed, it.ruin);
		enclosed(it, 2, 2.4);
		roundBasin(yard, f, [0, 19], 2, 0.42);
		roundBasin(yard, f, [0, 19], 0.8, 0.26, 0.95);
		for (const s of [1, -1]) {
			peacock(yard, within(f, [s * 9.7, 0, 15.6], -s * 0.2), [2.9, 2.5]);
			stands(yard, f, [s * 9.7, 15.6], [1.5, 0.3]);
			bed(yard, f, [s * 6.2, 20.6], [2.3, 1.6], [["white", 1]]);
			bed(
				yard,
				f,
				[s * 10.7, 19.6],
				[1.4, 2.6],
				[
					["white", 5],
					["silver", 2],
				],
			);
			plants(yard, "laurel", f, [s * 10.7, 19.6], 4.4);
			bed(
				yard,
				f,
				[s * 10.6, -9],
				[1.3, 5],
				[
					["white", 3],
					["shrub", 2],
				],
			);
			bench(yard, within(f, [s * 3.7, 0, 16], (s * Math.PI) / 2), [0, 0], 2);
			gifts(yard, within(f, [s * 5.6, 0, 16.4], s * 0.1), [0, 0]);
		}
		kept(it, {
			floor: [
				[-3, 3],
				[13.4, 23],
			],
			poles: [
				[-3.6, 22.4],
				[3.6, 22.4],
			],
			cloth: "saffron",
			other: "saffron",
		});
	},
	poseidon(it) {
		const { yard, f } = it;
		const { out } = yard;
		house(yard, it.plan, "poseidon", it.seed, it.ruin);
		enclosed(it, 1.6, 2.2);
		basin(yard, f, [0, 19.4], [4.6, 1.7], 0.6);
		// Rocks in it, on which his three-pronged spear is set up.
		const { chance } = yard;
		for (let k = 0; k < 7; k++) {
			const [a, r] = [chance() * 6.3, 0.3 + 0.35 * chance()];
			thrown(
				yard,
				f,
				[Math.sin(a) * 0.7, 0.3, 19.4 + Math.cos(a) * 0.5],
				[
					[r, 0],
					[r * 1.04, r * 0.4],
					[r * 0.7, r * 0.9],
					[0.02, r * 1.1],
				],
				ashlar(grey, 7),
				9,
			);
		}
		god(yard, "poseidon", within(f, [0, 0.52, 0]), [0, 19.4], 1.05);
		kept(it, {
			floor: [
				[-9, 9],
				[12.6, 16.2],
			],
			poles: [
				[-6.2, 21.6],
				[6.2, 21.6],
			],
			cloth: "indigo",
			other: "myrtle",
		});
		gifts(yard, f, [6.9, 18.9]);
		vessels(yard, f, [-6.7, 18.6], { size: 1.1, many: 4 });
		// From the basin the water runs over the edge of the court, and down into the valley's clouds.
		const lip = 25.1;
		for (const s of [1, -1])
			board(
				out,
				f,
				[s > 0 ? 1.2 : -1.44, 0.3, 21],
				[s > 0 ? 1.44 : -1.2, 0.74, lip],
				smoothStone(marble),
			);
		board(out, f, [-1.3, 0.2, 21], [1.3, 0.46, lip], smoothStone(marble));
		board(out, f, [-1.2, 0.46, 20.9], [1.2, 0.56, lip + 0.02], water, {
			but: "dfblr",
		});
		block(yard, f, [-1.2, 0, 21.4], [1.2, 0.2, 23.4], ashlar(pale, 60));
		yard.puts.falls.push({
			at: point(f, [0, 0.55, lip]),
			out: [f.z[0], 0, f.z[2]],
			half: 1.2,
			flow: 1.9,
		});
		for (const s of [1, -1]) {
			bench(yard, f, [s * 9, 22.3], 3);
			bed(
				yard,
				f,
				[s * 9.4, 17.2],
				[2.4, 0.9],
				[
					["silver", 4],
					["needles", 2],
					["violet", 1],
				],
			);
			plants(yard, "olive", f, [s * 11.4, -12], 4.6);
		}
	},
	artemis(it) {
		const { yard, f } = it;
		house(yard, it.plan, "artemis", it.seed, it.ruin);
		enclosed(it, 1.1, -4);
		const { chance } = yard;
		// A grove that has been let grow, and a clearing in it with deer.
		for (const [x, z] of [
			[-10.6, -10],
			[-7.8, -11],
			[-11, -6.4],
			[-8.4, -5],
			[-10.4, -1.4],
			[-11.2, 3.2],
			[-8.6, 2],
			[-10.4, 7.6],
			[-11.2, 12],
			[-8.6, 14.8],
			[8.4, -10.6],
			[10.8, -8],
			[7.8, -5.6],
			[11, 6],
			[10.4, 10.4],
			[11, 14.6],
			[3.4, -11.4],
			[-3.4, -11.2],
		] as const)
			plants(
				yard,
				"cypress",
				f,
				[x + chance() - 0.5, z + chance() - 0.5],
				7 + 5.5 * chance(),
			);
		const on = plinth(yard, f, [-4.4, 12.4], [0.55, 1.15], 0.8, 0.5);
		deer(yard, on, 1.25, metal(bronze));
		const other = plinth(yard, f, [-2.4, 14.6], [0.45, 0.9], 0.4, 1.4);
		deer(yard, other, 0.95, metal(verdigris), false);
		roundBasin(yard, f, [6.6, 11.6], 1.15, 0.36);
		altar(yard, f, [1.4, 13.6], 0.58, true);
		vessels(yard, f, [3.4, 13.8], { many: 4 });
		for (let k = 0; k < 90; k++) {
			const [x, z] = [(chance() * 2 - 1) * 11.8, -12 + 28 * chance()];
			if (Math.abs(x) < 5.4 || (x > 2 && Math.abs(z) < 2.6)) continue;
			yard.puts.plants.push({
				name: chance() < 0.6 ? "silver" : "shrub",
				at: point(f, [x, 0, z]),
				size: 0.3 + 0.3 * chance(),
			});
		}
	},
	apollo(it) {
		const { yard, f } = it;
		house(yard, it.plan, "apollo", it.seed, it.ruin);
		enclosed(it, 1.5, 2);
		god(yard, "apollo", f, [4.8, 14.6], 1.5, -0.2);
		const on = plinth(yard, f, [-6.4, 15.8], [0.7, 0.5], 1.05);
		lyre(yard, on, 1.9, gilt(yard, 0.05, metal(bronze)));
		tripod(yard, f, [-9.3, 13.4], 2.6);
		kept(it, {
			floor: [
				[-3.4, 3],
				[11.6, 18.4],
			],
			poles: [
				[-3.9, 18.6],
				[2, 18.6],
			],
			cloth: "saffron",
			other: "indigo",
		});
		gifts(yard, f, [-9.2, 16.8]);
		for (const [x, z] of [
			[9.6, 12.6],
			[9.6, 16.6],
			[-10.4, 9.4],
			[10, 6.4],
			[10, 0],
			[10, -6.4],
			[-10.4, -7],
			[-10.4, -12],
		] as const)
			plants(yard, "laurel", f, [x, z], 4.4 + 1.2 * yard.chance());
		bed(
			yard,
			f,
			[9.6, 14.6],
			[1.7, 3.6],
			[
				["yellow", 3],
				["white", 2],
				["silver", 2],
			],
		);
		bed(
			yard,
			f,
			[10, 0],
			[1.3, 8],
			[
				["silver", 3],
				["yellow", 1],
				["shrub", 2],
			],
		);
		bed(
			yard,
			f,
			[-10.4, -9.4],
			[1.2, 4],
			[
				["silver", 3],
				["yellow", 1],
				["shrub", 2],
			],
		);
		bench(yard, f, [4.8, 17.4], 3);
	},
} satisfies Partial<Record<HouseName, (it: Court) => void>>;
