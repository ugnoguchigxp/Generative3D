/** Pictures of a model: what is written on them, and one sheet of its best moments to be looked at by somebody else. */
import { Box3, Vector3, WebGLRenderer, type PerspectiveCamera } from "three";
import {
	captioned,
	firstValues,
	type Per,
	type Values,
	written,
} from "./forms";
import { cameraFor, type Label, openScene } from "./player";
import type { Program } from "./program";

type Size = { width: number; height: number };
/** Where labels are written, from their left and top, so that none covers another as far as there is room. */
export function placed(
	labels: readonly Label[],
	camera: PerspectiveCamera,
	{ width, height }: Size,
	sizeOf: (text: string) => Size,
) {
	const taken: { x: number; y: number; w: number; h: number }[] = [];
	return labels.map(({ text, at }) => {
		const point = new Vector3(...at).project(camera);
		const { width: w, height: h } = sizeOf(text);
		const [across, down] = [
			((point.x + 1) / 2) * width - w / 2,
			((1 - point.y) / 2) * height - h / 2,
		];
		const x = Math.min(Math.max(4, across), Math.max(4, width - w - 4));
		const begin = Math.min(Math.max(4, down), Math.max(4, height - h - 4));
		let y = begin;
		for (let i = 1; i < 24; i++) {
			const free = taken.every(
				(it) =>
					x >= it.x + it.w ||
					x + w <= it.x ||
					y >= it.y + it.h ||
					y + h <= it.y,
			);
			if (free && y >= 0 && y + h <= height) break;
			y = begin + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (h / 2);
		}
		taken.push({ x, y, w: w + 2, h: h + 2 });
		// (Behind the camera there is nothing to name.)
		return { text, x, y, hidden: point.z > 1 };
	});
}

const [W, H] = [800, 450];
type At = { values: Values; t: number };
/** So many moments of a model, each with all that is written on it, one after the other from the left and the top. */
export async function picturesOf(program: Program, per: Per, views: At[]) {
	const { described } = program;
	const first = firstValues(described);
	const looks = described.looks.map((t) => ({ values: first, t }));
	const moments = await program.moments([...looks, ...views], per);
	const shown = openScene(described, per);
	const renderer = new WebGLRenderer({ antialias: true });
	const sheet = document.createElement("canvas");
	[sheet.width, sheet.height] = [
		2 * W + 6,
		Math.ceil(views.length / 2) * (H + 6),
	];
	const pen = sheet.getContext("2d")!;
	const write = (text: string, x: number, y: number, dark = false) => {
		pen.fillStyle = dark ? "#222222dd" : "#ffffffd9";
		pen.fillRect(x, y, pen.measureText(text).width + 10, 20);
		pen.fillStyle = dark ? "#fff" : "#111";
		pen.fillText(text, x + 5, y + 3);
	};
	const sizeOf = (text: string) => ({
		width: pen.measureText(text).width + 10,
		height: 20,
	});
	try {
		renderer.setSize(W, H, false);
		const box = new Box3();
		for (const moment of moments.splice(0, looks.length)) {
			shown.show(moment);
			box.union(shown.box());
		}
		const { camera } = cameraFor(described, W / H, box);
		pen.textBaseline = "top";
		for (const [i, moment] of moments.entries()) {
			const [left, top] = [(i % 2) * (W + 6), Math.floor(i / 2) * (H + 6)];
			const labels = shown.show(moment);
			renderer.render(shown.scene, camera);
			pen.drawImage(renderer.domElement, left, top);
			pen.font = "600 14px sans-serif";
			const room = { width: W, height: H - 40 };
			for (const it of placed(labels, camera, room, sizeOf))
				if (!it.hidden) write(it.text, left + it.x, top + it.y);
			pen.font = "500 13px sans-serif";
			const all = Object.entries(described.quantities);
			for (const [k, [key, it]] of all.entries())
				write(
					`${it.label} ${written(it, moment.q[key] ?? Number.NaN)}`,
					left + 6,
					top + 6 + k * 21,
				);
			pen.font = "500 15px sans-serif";
			const caption = captioned(described, moment);
			const wide = pen.measureText(caption).width;
			write(caption, left + Math.max(4, (W - wide) / 2), top + H - 28, true);
		}
		return sheet;
	} finally {
		shown.close();
		renderer.dispose();
		renderer.forceContextLoss();
	}
}

/** Rows of before and after: one for each of so many claims. */
const CLAIMS = 2;
/**
 * Four moments of a model at the first values, and below them what comes of other values, before on the left and after
 * on the right. `changes` are the numbers of what was expected there.
 */
export async function sheetOf(program: Program, per: Per) {
	const { described } = program;
	const { looks } = described;
	const first = firstValues(described);
	const claims = described.claims
		.filter(({ way }) => way !== "same")
		.slice(0, CLAIMS);
	const views = [
		// (Always four: an odd one would shift the pairs.)
		...[0, 1, 2, 3].map((i) => ({
			values: first,
			t: looks[i % looks.length]!,
		})),
		// (What goes on for a while is seen best at its end.)
		...claims.flatMap(({ set, against, at: t = looks.at(-1)! }) =>
			[against, set].map((some) => ({ values: { ...first, ...some }, t })),
		),
	];
	const sheet = await picturesOf(program, per, views);
	return {
		picture: {
			type: "image/jpeg" as const,
			data: sheet.toDataURL("image/jpeg", 0.88).split(",")[1]!,
		},
		changes: claims.map(({ of }) => of),
	};
}
