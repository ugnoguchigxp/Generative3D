/** Lines of the three kinds of writing on the stone that ./rosetta.py makes, pale on dark: the signs of ./signs.json with
 * the ring of Ptolemy among them, a quick hand that joins its strokes, and the first words of the Greek ones. */
import { join } from "node:path";
import sharp from "sharp";
import { randomOf } from "../../src/algorithms/random";
import { signs, writing } from "./signs.json";

type Sign = {
	wide: number;
	fills?: number[][][];
	lines?: { thick: number; path: number[][]; closed?: boolean }[];
};
const known = signs as Record<string, Sign>;
const DARK = "#413f42";
const PALE = "#c9c3b4";
const { points: WIDE, blank: BLANK, rows, ring } = writing;

const drawn = (name: string, x: number, foot: number, size: number) => {
	const { fills = [], lines = [] } = known[name]!;
	const to = (path: number[][]) =>
		path
			.map(
				([a, b]) =>
					`${(x + a! * size).toFixed(1)},${(foot - b! * size).toFixed(1)}`,
			)
			.join(" ");
	return (
		fills.map((it) => `<polygon points="${to(it)}"/>`).join("") +
		lines
			.map(
				({ thick, path, closed }) =>
					`<poly${closed ? "gon" : "line"} points="${to(path)}" fill="none" stroke="${PALE}" stroke-width="${Math.max(1.5, thick * size).toFixed(1)}"/>`,
			)
			.join("")
	);
};
const highOf = (name: string) => {
	const { fills = [], lines = [] } = known[name]!;
	return Math.max(
		...[...fills, ...lines.map((it) => it.path)].flat().map((it) => it[1]!),
	);
};
/** Signs under each other where they are low, as those who carved them did it. */
const stacks = [
	["n", "t"],
	["a"],
	["r", "slab"],
	["ankh"],
	["s"],
	["p", "t"],
	["snake"],
	["k"],
	["twist"],
	["e"],
	["d", "n"],
	["i"],
	["sun", "slab"],
	["l"],
	["egg"],
	["o"],
	["m", "r"],
	["plough"],
	["t", "n"],
	["ms"],
];
const PTOLEMY = [["p", "t"], ["o"], ["l"], ["m"], ["i"], ["s"]];

/** One stack, in the middle of a row that is so high; and where the next one is. */
function stacked(names: string[], x: number, foot: number, high: number) {
	const gap = names.length > 1 ? 1.5 : 0;
	const tall = names.reduce((sum, it) => sum + highOf(it), 0);
	const size = Math.min(high * 0.92, (high - gap) / tall);
	const wide = Math.max(...names.map((it) => known[it]!.wide)) * size;
	let at = foot - (high - tall * size - gap) / 2;
	let out = "";
	for (const name of names.toReversed()) {
		out += drawn(name, x + (wide - known[name]!.wide * size) / 2, at, size);
		at -= highOf(name) * size + gap;
	}
	return [out, x + wide] as const;
}
function picturesRow(row: number, top: number, high: number) {
	const next = randomOf(41, row);
	let [out, x] = ["", 3];
	const foot = top + high - 3;
	while (x < WIDE - 12) {
		if (row === 0 && x > ring[0]! - 26 && x < ring[1]!) {
			let own = "";
			let at = ring[0]! + 6;
			for (const it of PTOLEMY) {
				const [more, end] = stacked(it, at, foot - 3, high - 11);
				own += more;
				at = end + 2.5;
			}
			const [w, h] = [ring[1]! - ring[0]! - 3, high - 5];
			out += `${own}<rect x="${ring[0]}" y="${top + 2}" width="${w}" height="${h}" rx="${h * 0.45}" fill="none" stroke="${PALE}" stroke-width="1.6"/><rect x="${ring[1]! - 3}" y="${top + 2}" width="1.8" height="${h}"/>`;
			x = ring[1]! + 5;
			continue;
		}
		const [more, end] = stacked(
			stacks[Math.floor(next() * stacks.length)]!,
			x,
			foot,
			high - 6,
		);
		out += more;
		x = end + 4;
	}
	return out;
}
/** Strokes of the quick hand, in a square of 1 by 1. */
const strokes = [
	"M.9 .1 L.2 .9",
	"M.8 .2 Q.1 .1 .3 .6 T.1 1",
	"M.9 .5 L.1 .5 M.5 .1 L.4 .5",
	"M.7 .1 Q.2 .4 .7 .6 Q.9 .9 .2 .9",
	"M.2 .2 L.8 .3 M.2 .6 L.8 .7",
	"M.9 .2 Q.5 .9 .1 .3",
	"M.6 .0 L.4 1.1",
	"M.8 .4 A.25 .25 0 1 0 .3 .6 L.9 .9",
	"M.9 .8 Q.6 .1 .4 .6 T.0 .5",
	"M.5 .3 L.5 .45 M.2 .7 L.8 .65",
];
function peopleRow(row: number, top: number, high: number) {
	const next = randomOf(7, row);
	let [out, x] = ["", 2];
	while (x < WIDE - 6) {
		const wide = high * (0.42 + next() * 0.34);
		out += `<path transform="translate(${x.toFixed(1)} ${(top + 2 + next() * 1.4).toFixed(1)}) scale(${wide.toFixed(1)} ${high - 5})" d="${strokes[Math.floor(next() * strokes.length)]}" vector-effect="non-scaling-stroke"/>`;
		x += wide + 0.6;
	}
	return `<g fill="none" stroke="${PALE}" stroke-width="1.3">${out}</g>`;
}
const GREEK =
	"ΒΑΣΙΛΕΥΟΝΤΟΣΤΟΥΝΕΟΥΚΑΙΠΑΡΑΛΑΒΟΝΤΟΣΤΗΝΒΑΣΙΛΕΙΑΝΠΑΡΑΤΟΥΠΑΤΡΟΣΚΥΡΙΟΥΒΑΣΙΛΕΙΩΝΜΕΓΑΛΟΔΟΞΟΥΤΟΥΤΗΝΑΙΓΥΠΤΟΝΚΑΤΑΣΤΗΣΑΜΕΝΟΥΚΑΙΤΑΠΡΟΣΤΟΥΣΘΕΟΥΣΕΥΣΕΒΟΥΣΑΝΤΙΠΑΛΩΝΥΠΕΡΤΕΡΟΥ";
/** Letters each in a place of its own, as they were cut, without a gap between the words. */
function greekRow(row: number, top: number, high: number) {
	const step = 9;
	return Array.from({ length: Math.floor((WIDE - 4) / step) }, (_, i) => {
		const one = GREEK[(row * Math.floor((WIDE - 4) / step) + i) % GREEK.length];
		return `<text x="${3 + (i + 0.5) * step}" y="${top + high - 1.8}" text-anchor="middle" font-family="Helvetica, sans-serif" font-weight="bold" font-size="${high - 0.6}">${one}</text>`;
	}).join("");
}

/** Where each kind begins and ends, in points from the top: ./rosetta.py reckons the same. */
export async function lines(work: string) {
	let top = 0;
	let out = "";
	const kinds = { pictures: picturesRow, people: peopleRow, greek: greekRow };
	for (const [name, draw] of Object.entries(kinds)) {
		const [high, many] = rows[name as keyof typeof rows] as [number, number];
		for (let i = 0; i < many; i++) out += draw(i, top + i * high, high);
		top += high * many + BLANK;
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${top}"><rect width="100%" height="100%" fill="${DARK}"/><g fill="${PALE}">${out}</g></svg>`;
	// (Of two colours and nothing between them it is pressed smaller without a loss than with one.)
	const { data, info } = await sharp(Buffer.from(svg))
		.greyscale()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const of = (hex: string) =>
		[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
	const [dark, pale] = [of(DARK), of(PALE)];
	const own = Buffer.from(
		Array.from({ length: info.width * info.height }, (_, i) =>
			data[i * info.channels]! > 118 ? pale : dark,
		).flat(),
	);
	await sharp(own, {
		raw: { width: info.width, height: info.height, channels: 3 },
	})
		.png()
		.toFile(join(work, "rosetta.png"));
}
