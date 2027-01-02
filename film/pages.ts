/** Ink drawn into the UVs of the shared book or folded sheet. Marginalia are illustrative. */
import { randomOf } from "../src/algorithms/random";
import { painted, printOn, spread, surface } from "./tabletop";
import type { Group } from "three";

export type Writing =
	| "notes"
	| "print"
	| "ledger"
	| "journal"
	| "columns"
	| "words"
	| "nothing"
	| "table";
export function strokes(
	c: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	seed: number,
	hand: boolean,
) {
	const next = randomOf(seed);
	c.lineCap = "round";
	c.lineWidth = h * 0.105;
	let u = x;
	while (u < x + w - h) {
		const word = Math.min(x + w - u, h * (1.6 + next() * 3.5));
		c.beginPath();
		c.moveTo(u, y);
		for (let d = 0; d < word - h * 0.32; d += h * 0.32) {
			const tall = h * (0.3 + next() * 0.26 + (next() < 0.24 ? 0.38 : 0));
			if (hand)
				c.bezierCurveTo(
					u + d + h * 0.4,
					y - tall,
					u + d + h * 0.67,
					y - tall,
					u + d + h * 0.32,
					y + (next() - 0.42) * h * 0.55,
				);
			else {
				c.moveTo(u + d, y);
				c.lineTo(u + d, y - tall);
				c.moveTo(u + d, y - h * 0.28);
				c.quadraticCurveTo(u + d + h * 0.34, y - h * 0.56, u + d + h * 0.22, y);
			}
		}
		c.stroke();
		u += word + h * (0.26 + next() * 0.5);
	}
}

export function lines(
	c: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	n: number,
	seed: number,
	hand = true,
) {
	const next = randomOf(seed);
	const step = h / n;
	for (let i = 0; i < n; i++) {
		const indent = i % 7 === 0 ? w * 0.065 : 0;
		const width =
			w *
				(i === n - 1 || i % 7 === 6
					? 0.49 + 0.28 * next()
					: 0.93 + 0.07 * next()) -
			indent;
		strokes(
			c,
			x + indent,
			y + step * (i + 0.72),
			width,
			step * (hand ? 0.91 : 0.8),
			seed * 41 + i,
			hand,
		);
	}
}

export function pageArt(kind: Writing, seed = 6, paper = "#ebdfc6") {
	return painted(640, 880, (c) => {
		c.fillStyle = paper;
		c.fillRect(0, 0, 640, 880);
		c.strokeStyle = c.fillStyle = "#544535";
		if (kind === "columns") {
			const next = randomOf(seed);
			for (let j = 0; j < 12; j++)
				for (let i = 0; i < (j === 11 ? 6 : 16); i++) {
					c.save();
					c.translate(555 - j * 42, 68 + i * 46);
					for (let k = 0; k < 6; k++) {
						c.lineWidth = 1.3 + next() * 2;
						c.beginPath();
						c.moveTo(next() * 24, next() * 20);
						c.quadraticCurveTo(
							next() * 40,
							next() * 30,
							next() * 31,
							next() * 35,
						);
						c.stroke();
					}
					c.restore();
				}
		} else if (kind === "ledger" || kind === "table") {
			const table = kind === "table";
			c.strokeStyle = "#876145";
			c.lineWidth = 2;
			const cols = table ? 9 : 4;
			for (let i = 0; i <= cols; i++)
				c.fillRect(60 + (i * 520) / cols, 93, 1.5, 698);
			const next = randomOf(seed);
			for (let j = 0; j <= 17; j++) {
				c.fillRect(60, 93 + j * 41, 520, 1.4);
				if (j === 17) continue;
				if (!table) strokes(c, 74, 121 + j * 41, 108, 22, j + seed, true);
				// Suggest entries without inventing legible experimental results.
				for (let k = table ? 0 : 1; k < cols; k++) {
					if (table && next() < 0.25) continue;
					const w = 520 / cols;
					strokes(
						c,
						60 + (k + 0.18) * w,
						120 + j * 41,
						w * (0.41 + next() * 0.3),
						table ? 15 : 19,
						seed + j * cols + k,
						!table,
					);
				}
			}
		} else if (kind === "journal") {
			lines(c, 65, 73, 490, 56, 2, seed, false);
			c.fillRect(65, 150, 510, 2);
			for (const i of [0, 1])
				lines(c, 65 + 265 * i, 178, 242, 619, 29, seed + i, false);
		} else if (kind === "print") {
			lines(c, 68, 87, 504, 687, 26, seed, false);
		} else if (kind !== "nothing") {
			const large = kind === "words";
			strokes(c, 370, 96, 182, 28, seed, true);
			strokes(c, 64, 166, 223, 36, seed + 2, true);
			lines(c, 74, 212, 498, 439, large ? 5 : 11, seed);
			strokes(c, 341, 749, 194, 48, seed + 5, true);
		}
	});
}

export function reading(
	book: Group,
	w: number,
	h: number,
	d: number,
	kind: Writing,
	colour: string,
) {
	spread(book, w, h, d, colour);
	printOn(book, "left-page", pageArt(kind, 8));
	printOn(book, "right-page", pageArt(kind, 12));
	return book;
}

/** A letter, or a slightly fanned sheaf. Keep the middle flat enough to write on. */
export function sheets(
	root: Group,
	w: number,
	d: number,
	kind: Writing,
	paper: string,
	many = 1,
) {
	const pile = root.clone();
	pile.clear();
	root.scale.set(w / 0.14, 0.32, d / 0.196);
	surface(root, "sheets").color.set(paper);
	printOn(root, "message", pageArt(kind, 3, paper));
	for (let i = 0; i < many; i++) {
		const sheet = i === many - 1 ? root : root.clone();
		sheet.position.y = 0.00084 * i;
		sheet.rotation.y = (i - many + 1) * 0.011;
		pile.add(sheet);
	}
	return pile;
}
