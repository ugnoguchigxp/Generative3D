/**
 * CLI subcommand for generating all visual inspection sheets into `verification-reports/animals/`:
 *   - lineup-23.webp
 *   - golden.webp
 *   - scale-compare.webp
 *   - patterns.webp
 *   - gaits.webp
 *   - crowd-36.webp
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { catBreeds, type CatOptions } from "../../src/animals/cats";
import { catGestures, type CatGesture } from "../../src/animals/cat-motion";
import { COAT_PATTERNS } from "../../src/animals/dials";
import type { LookSheet } from "./look-page";
import { ALL_SPECIES_NAMES, another } from "../../src/animals/species";
import { DEFAULT_ANIMALS_BIN, openAnimalStudio } from "./studio";

const outDir = "verification-reports/animals";
mkdirSync(outDir, { recursive: true });

function woodlandSheet(clay: boolean, heads = false): LookSheet {
	return {
		columns: 3,
		width: 416,
		height: 330,
		cells: ["fox", "tanuki", "boar", "rabbit", "squirrel", "mouse"].flatMap(
			(species) =>
				(heads ? [0, -90, -90] : [-90, -45, 135]).map((yawDeg, i) => ({
					asked: { species, seed: 12 },
					label: species,
					yawDeg,
					pitchDeg: heads || yawDeg === -90 ? 0 : 5,
					topView: heads && i === 2,
					view: heads ? ("head" as const) : ("full" as const),
					ortho: true,
					clay,
				})),
		),
	};
}

export async function runLook(which: string[] = [], bin = DEFAULT_ANIMALS_BIN) {
	const all: Record<string, LookSheet> = {
		woodland: woodlandSheet(false),
		"woodland-clay": woodlandSheet(true),
		"woodland-heads": woodlandSheet(false, true),
		cats: {
			columns: 4,
			width: 360,
			height: 292,
			cells: (Object.keys(catBreeds) as CatOptions["breed"][]).flatMap(
				(breed) =>
					[0, -45].map((yawDeg) => ({
						asked: { species: "cat", seed: 27, sex: -0.5, cat: { breed } },
						label: catBreeds[breed].label,
						yawDeg,
						pitchDeg: 0,
						view: "head" as const,
					})),
			),
		},
		"cat-gestures": {
			columns: 3,
			width: 360,
			height: 292,
			cells: (Object.keys(catGestures) as CatGesture[]).flatMap((gesture) =>
				[
					gesture === "listen" ? 0.14 : 0.65,
					gesture === "meow" ? 0.8 : 1.2,
					2.95,
				].map((second) => ({
					asked: {
						species: "cat",
						seed: 27,
						sex: -0.5,
						cat: { breed: "americanShorthair" as const },
					},
					label: catGestures[gesture] + "  " + second + "s",
					yawDeg: 0,
					pitchDeg: 0,
					view: "head" as const,
					gesture,
					second,
				})),
			),
		},
		"lineup-23": {
			columns: 4,
			width: 340,
			height: 280,
			cells: ALL_SPECIES_NAMES.map((species) => ({
				asked: { species, seed: 7, sex: 0.6 },
				label: `${species}`,
				yawDeg: 45,
				pitchDeg: 14,
				view: "full",
			})),
		},
		golden: {
			columns: 3,
			width: 456,
			height: 336,
			cells: ["retriever", "golden"].flatMap((species) =>
				[-90, 0, 47].map((yawDeg) => ({
					asked: { species, seed: 12, sex: 0.6 },
					label: species,
					yawDeg,
					pitchDeg: yawDeg === -90 ? 0 : 5,
					view: "full" as const,
					ortho: true,
				})),
			),
		},
		"scale-compare": {
			columns: 1,
			width: 1280,
			height: 480,
			sharedScale: true,
			cells: [],
			sharedCells: [
				{
					asked: { species: "chihuahua", seed: 1 },
					x: -2.2,
					label: "chihuahua",
				},
				{ asked: { species: "shiba", seed: 2 }, x: -1.45, label: "shiba" },
				{ asked: { species: "wolf", seed: 3 }, x: -0.45, label: "wolf" },
				{
					asked: { species: "lion", seed: 4, sex: 0.9 },
					x: 0.9,
					label: "lion",
				},
				{
					asked: { species: "deer", seed: 5, sex: 0.9 },
					x: 2.25,
					label: "deer",
				},
			],
		},
		patterns: {
			columns: 4,
			width: 320,
			height: 260,
			cells: [
				...COAT_PATTERNS.map((pattern, i) => ({
					asked: {
						species:
							pattern === "spotted"
								? "deer"
								: pattern === "tiger"
									? "tiger"
									: pattern === "tabby" || pattern === "calico"
										? "cat"
										: "shiba",
						seed: 20 + i,
						coat: { pattern },
					},
					label: `pattern: ${pattern}`,
					yawDeg: 58,
					pitchDeg: 14,
					view: "full" as const,
				})),
				{
					asked: { species: "cat", seed: 1, look: { pupil: "vertical" } },
					label: "pupil: vertical (cat)",
					yawDeg: 10,
					pitchDeg: 4,
					view: "head" as const,
				},
				{
					asked: { species: "wolf", seed: 1, look: { pupil: "round" } },
					label: "pupil: round (wolf)",
					yawDeg: 10,
					pitchDeg: 4,
					view: "head" as const,
				},
				{
					asked: { species: "goat", seed: 1, look: { pupil: "horizontal" } },
					label: "pupil: horizontal (goat)",
					yawDeg: 35,
					pitchDeg: 4,
					view: "head" as const,
				},
			],
		},
		gaits: {
			columns: 6,
			width: 280,
			height: 230,
			cells: ["shiba", "chihuahua", "dachshund", "cat", "lion", "deer"].flatMap(
				(species) => [
					{
						asked: { species, seed: 3, sex: 0.8 },
						label: `${species} walk 0%`,
						yawDeg: 85,
						pitchDeg: 8,
						view: "full",
						motion: "walk",
						second: 0.0,
					},
					{
						asked: { species, seed: 3, sex: 0.8 },
						label: `${species} walk 0.25s`,
						yawDeg: 85,
						pitchDeg: 8,
						view: "full",
						motion: "walk",
						second: 0.25,
					},
					{
						asked: { species, seed: 3, sex: 0.8 },
						label: `${species} trot`,
						yawDeg: 85,
						pitchDeg: 8,
						view: "full",
						motion: "trot",
						second: 0.15,
					},
					{
						asked: { species, seed: 3, sex: 0.8 },
						label: `${species} sit`,
						yawDeg: 72,
						pitchDeg: 10,
						view: "full",
						motion: "sit",
						second: 0.5,
					},
					{
						asked: { species, seed: 3, sex: 0.8, pose: "lie" },
						label: `${species} lie`,
						yawDeg: 72,
						pitchDeg: 8,
						view: "full",
					},
					{
						asked: { species, seed: 3, sex: 0.8 },
						label: `${species} graze`,
						yawDeg: 78,
						pitchDeg: 10,
						view: "full",
						motion: "graze",
						second: 0.8,
					},
				],
			),
		},
		"crowd-36": {
			columns: 6,
			width: 220,
			height: 185,
			cells: Array.from({ length: 36 }, (_, i) => {
				const sp = ALL_SPECIES_NAMES[i % ALL_SPECIES_NAMES.length]!;
				const v = another(sp, 100 + i * 17);
				return {
					asked: {
						species: v.species,
						seed: v.seed,
						shoulderHeight: v.shoulderHeight,
						dials: v.dials,
						coat: { baseColour: v.baseColour, subColour: v.subColour },
					},
					label: `${sp} #${i}`,
					yawDeg: 35 + ((i * 23) % 50) - 25,
					pitchDeg: 14,
					view: "full",
				};
			}),
		},
		"3view-shiba": {
			columns: 3,
			width: 480,
			height: 360,
			cells: [
				{
					asked: { species: "shiba", seed: 12, sex: 0.6 },
					label: "現在3D：横（右向き）",
					yawDeg: -90,
					pitchDeg: 0,
					view: "full",
					ortho: true,
				},
				{
					asked: { species: "shiba", seed: 12, sex: 0.6 },
					label: "現在3D：正面",
					yawDeg: 0,
					pitchDeg: 0,
					view: "full",
					ortho: true,
				},
				{
					asked: { species: "shiba", seed: 12, sex: 0.6 },
					label: "現在3D：上面（右向き）",
					yawDeg: -90,
					pitchDeg: 89.9,
					view: "full",
					ortho: true,
					topView: true,
				},
			],
		},
		"3view-cat": {
			columns: 3,
			width: 480,
			height: 360,
			cells: [
				{
					asked: {
						species: "cat",
						seed: 27,
						sex: -0.5,
						coat: {
							pattern: "tabby",
							baseColour: "#93887a",
							subColour: "#d7d1c5",
							accentColour: "#5e564d",
						},
					},
					label: "現在3D：横（右向き）",
					yawDeg: -90,
					pitchDeg: 0,
					view: "full",
					ortho: true,
				},
				{
					asked: {
						species: "cat",
						seed: 27,
						sex: -0.5,
						coat: {
							pattern: "tabby",
							baseColour: "#93887a",
							subColour: "#d7d1c5",
							accentColour: "#5e564d",
						},
					},
					label: "現在3D：正面",
					yawDeg: 0,
					pitchDeg: 0,
					view: "full",
					ortho: true,
				},
				{
					asked: {
						species: "cat",
						seed: 27,
						sex: -0.5,
						coat: {
							pattern: "tabby",
							baseColour: "#93887a",
							subColour: "#d7d1c5",
							accentColour: "#5e564d",
						},
					},
					label: "現在3D：上面（右向き）",
					yawDeg: -90,
					pitchDeg: 89.9,
					view: "full",
					ortho: true,
					topView: true,
				},
			],
		},
	};

	const targets = which.length ? which : Object.keys(all);
	const studio = await openAnimalStudio(bin);
	try {
		for (const name of targets) {
			const sheet =
				all[name === "lineup-16" || name === "lineup-17" ? "lineup-23" : name];
			if (!sheet) {
				console.warn(`Unknown sheet: ${name}`);
				continue;
			}
			const out = join(outDir, `${name}.webp`);
			await studio.drawSheet(sheet, out);
			console.log(`Rendered ${out}`);
		}
	} finally {
		await studio.close();
	}
}
