/** The line that both teachers read, in words of today, as somebody has written it on a sheet (./sandroad.py puts it there). */
import { join } from "node:path";
import sharp from "sharp";
import { carved, readLetters } from "../../src/algorithms/writing";

/** Points as wide and as high as the sheet is: 0.42 by 0.297 metres. */
const [WIDE, HIGH] = [736, 520];
/** Words, each with its middle and how wide it may be, as shares of the sheet. (Two of them get a ring: `YOU` and `TOGETHER` in ./sandroad.py.) */
const WORDS = [
	["あなたの仲間が", 0.42, 0.21, 0.66],
	["あなたと", 0.26, 0.5, 0.36],
	["いっしょに", 0.71, 0.5, 0.42],
	["生きるように。", 0.57, 0.79, 0.66],
] as const;
/** How high a letter may be, in points. */
const LARGE = 84;

export async function lineSlip(work: string) {
	const letters = readLetters(
		await Bun.file(
			join(import.meta.dir, "../../src/parts/writing/assets/neat.bin"),
		).bytes(),
	);
	const drawn = WORDS.flatMap(([words, x, y, most]) => {
		const signs = carved(
			{ words, type: "round", high: LARGE, most: most * WIDE },
			letters,
		);
		const middle =
			(Math.min(...signs.map((it) => it.x[0])) +
				Math.max(...signs.map((it) => it.x[1]))) /
			2;
		return signs.flatMap(({ drawings }) =>
			drawings.map(
				(rings) =>
					`<path fill-rule="evenodd" d="${rings.map((ring) => `M${ring.map(([u, v]) => `${(x * WIDE + u - middle).toFixed(1)} ${(y * HIGH - v).toFixed(1)}`).join("L")}Z`).join("")}"/>`,
			),
		);
	});
	await sharp(
		Buffer.from(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}"><rect width="100%" height="100%" fill="#efe9dc"/><g fill="#3d3f4a">${drawn.join("")}</g></svg>`,
		),
	)
		.png()
		.toFile(join(work, "lineslip.png"));
}
