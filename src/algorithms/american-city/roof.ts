/** Fit plant into the clear strips between the roof house and the parapet. */
import {
	bar,
	board,
	turned,
	within,
	type Built,
	type Frame,
	type Of,
} from "../house/pieces";
import type { Building, Plate } from "../nyc";
import { wallOf } from "../nyc/writer";
import { dark, roofTank, sill } from "./upper";

const zinc: Of = { stuff: "iron", tint: [0.54, 0.57, 0.56] };
const grille: Of = { stuff: "iron", tint: [0.3, 0.33, 0.34] };

function condenser(out: Built, f: Frame) {
	for (const s of [-1, 1]) {
		board(
			out,
			f,
			[-1.18, 0, 0.78 * s - 0.1],
			[1.18, 0.21, 0.78 * s + 0.1],
			dark,
		);
	}
	board(out, f, [-1.13, 0.21, -0.94], [1.13, 1.36, 0.94], zinc);
	board(out, f, [-1.04, 0.34, 0.936], [1.04, 1.23, 0.95], dark);
	for (let k = 0; k < 6; k++)
		board(
			out,
			f,
			[-1.06, 0.38 + k * 0.146, 0.95],
			[1.06, 0.416 + k * 0.146, 1.01],
			grille,
		);
	for (const x of [-0.53, 0.53]) {
		turned(
			out,
			f,
			[x, 1.36, 0],
			[
				[0.48, 0],
				[0.48, 0.135],
				[0.41, 0.135],
				[0.41, 0.05],
			],
			grille,
			16,
		);
		turned(
			out,
			f,
			[x, 1.36, 0],
			[
				[0.414, 0],
				[0.414, 0.05],
				[0, 0.05],
			],
			dark,
			16,
		);
		for (let k = 0; k < 4; k++) {
			const dx = Math.cos((k * Math.PI) / 4) * 0.44,
				dz = Math.sin((k * Math.PI) / 4) * 0.44;
			bar(out, f, [x - dx, 1.46, -dz], [x + dx, 1.46, dz], 0.037, 0.035, zinc);
		}
	}
}

/** Ductwork goes from the back of a unit through the nearest wall. */
function duct(out: Built, f: Frame, z: number) {
	board(out, f, [-0.36, 0.24, -0.04], [0.36, 0.96, z - 0.9], zinc);
	const count = Math.ceil((z - 0.94) / 1.57);
	for (let i = 0; i < count; i++) {
		const d = ((i + 0.5) * (z - 0.94)) / count;
		board(out, f, [-0.403, 0.19, d - 0.045], [0.403, 1.005, d + 0.045], grille);
		board(out, f, [-0.46, 0, d - 0.12], [0.46, 0.19, d + 0.12], sill);
	}
}

export function roofPlant(out: Built, site: Frame, b: Building, house: Plate) {
	const plate = b.tiers.at(-1)!;
	const h = b.crown.high;
	const runs = (["front", "right", "back", "left"] as const)
		.map((side, k) => {
			const wall = wallOf(house, side);
			const gap = [
				plate.z1 - house.z1,
				plate.x1 - house.x1,
				house.z0 - plate.z0,
				house.x0 - plate.x0,
			][k]!;
			return {
				f: within(site, wall.at(wall.long / 2, 0, 0), (k * Math.PI) / 2),
				span: wall.long,
				gap,
			};
		})
		.sort((a, b) => b.gap - a.gap);
	const capacity = 2 + (b.seed % 4);
	let units = 0,
		tank = false;
	for (const { f, span, gap } of runs) {
		const half = span / 2;
		board(out, f, [-half, h - 0.18, 0], [half, h + 0.04, 0.17], sill);
		if (gap < 1.45) continue;
		const water =
			!tank &&
			b.skin === "brick" &&
			span >= 5 &&
			gap > 5.9 &&
			(b.seed % 3 === 2 || gap > 10);
		// Louvred vents in the walls of the plant room.
		for (let x = 1.4 - half; x < half - 0.88; x += 4.5) {
			if (water && Math.abs(x + 1.32) < 1.5) continue;
			board(
				out,
				f,
				[x - 0.84, h - 1.64, -0.03],
				[x + 0.84, h - 0.52, 0.075],
				dark,
			);
			for (let i = 0; i < 7; i++)
				board(
					out,
					f,
					[x - 0.82, h - 1.55 + i * 0.146, 0.075],
					[x + 0.82, h - 1.51 + i * 0.146, 0.15],
					grille,
				);
		}
		if (water) {
			const distance = gap * 0.48;
			roofTank(out, within(f, [0, 0, distance]));
			board(out, f, [-1.96, 0, -0.02], [-0.68, 2.37, 0.07], dark);
			board(out, f, [-1.86, 0.1, 0.07], [-0.78, 2.28, 0.09], grille);
			board(out, f, [-1.01, 0.98, 0.09], [-0.87, 1.04, 0.18], zinc);
			for (let j = 0; j < distance - 0.85; j += 0.74)
				board(out, f, [-1.81, 0, j + 0.05], [-0.83, 0.061, j + 0.75], sill);
			// Connect the riser below the tank to the plant room, on concrete sleepers.
			board(out, f, [0.407, 0.22, -0.08], [0.593, 0.404, distance], grille);
			for (let d = 0.52; d < distance; d += 1.86) {
				board(out, f, [0.25, 0, d - 0.11], [0.75, 0.22, d + 0.11], sill);
				board(
					out,
					f,
					[0.384, 0.213, d - 0.047],
					[0.616, 0.433, d + 0.047],
					zinc,
				);
			}
			if (span > 11) {
				for (const s of [-1, 1]) {
					const g = within(f, [s * (half - 1.68), 0, 0]);
					const reach = Math.min(4.53, gap * 0.63);
					duct(out, g, reach);
					condenser(out, within(g, [0, 0, reach]));
					units++;
				}
			}
			tank = true;
			continue;
		}
		if (gap < 3.35 || units >= capacity) continue;
		const count = Math.min(Math.floor(span / 3.2), capacity - units);
		const z = Math.min(gap - 1.66, 3.54 + 0.35 * (b.seed % 6));
		for (let j = 0; j < count; j++) {
			const g = within(f, [(j - (count - 1) / 2) * 3.2, 0, 0]);
			duct(out, g, z);
			condenser(out, within(g, [0, 0, z]));
			units++;
		}
	}
	// A flue and a short radio mast, kept clear of the central cooling equipment.
	const { f, span, gap } = runs[0]!;
	if (gap < 1.8 || span < 4) return;
	const x = span / 2 - 0.32;
	turned(
		out,
		f,
		[x, 0, 0.44],
		[
			[0.235, 0],
			[0.235, h + 1.15],
			[0.33, h + 1.16],
			[0.33, h + 1.31],
			[0.175, h + 1.31],
			[0.175, h + 0.93],
		],
		grille,
		12,
	);
	for (const y of [0.39, h - 0.37])
		board(out, f, [x - 0.14, y, -0.07], [x + 0.14, y + 0.11, 0.44], dark);
	if (b.seed % 2 === 0) {
		const base = within(f, [-x, 0, 0.25]);
		board(out, base, [-0.057, 0, -0.057], [0.057, h + 4.32, 0.057], zinc);
		for (const y of [0.34, h - 0.4])
			board(out, base, [-0.1, y, -0.28], [0.1, y + 0.1, 0], dark);
		for (let i = 0; i < 4; i++)
			board(
				out,
				base,
				[-0.86 + i * 0.12, h + 2.44 + 0.5 * i, -0.022],
				[0.86 - i * 0.12, h + 2.485 + 0.5 * i, 0.022],
				grille,
			);
	}
}
