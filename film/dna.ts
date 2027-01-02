/** DNA double helix and the matching genome sequence. 教材用の二重らせんとゲノムの文字列。 */
import {
	CanvasTexture,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	SRGBColorSpace,
} from "three";
import { genome, type WindowOfDna } from "../src/algorithms/dna";
import { counted, positive } from "../src/algorithms/limits";
import { baseColors, dnaModel as model } from "../src/parts/dna/three";
export { baseColors, drawDna } from "../src/parts/dna/three";

export const dnaModel = model;

/** A window on the first strand. The mark has the same absolute start and count as dnaModel. */
export function genomePanel(
	values: WindowOfDna & {
		columns?: number;
		width?: number;
		mark?: { start: number; count: number };
	} = {},
	seed = 0,
) {
	const bases = genome(values, seed);
	const {
		columns = Math.min(bases.length, 32),
		width = 3,
		start = 0,
		mark,
	} = values;
	counted("columns", columns, 1, 128);
	positive("width", width);
	const rows = Math.ceil(bases.length / columns);
	counted("rows", rows, 1, 128);
	if (mark) {
		counted("mark.start", mark.start, start, start + (bases.length - 1));
		counted("mark.count", mark.count, 1, bases.length - (mark.start - start));
	}
	const canvas = document.createElement("canvas");
	const cell = Math.min(80, Math.floor(4096 / Math.max(columns, rows)));
	canvas.width = cell * columns;
	canvas.height = cell * rows;
	const c = canvas.getContext("2d")!;
	c.font = `bold ${cell * 0.72}px monospace`;
	c.textAlign = "center";
	c.textBaseline = "middle";
	for (const [i, base] of bases.entries()) {
		const x = (i % columns) * cell,
			y = Math.floor(i / columns) * cell;
		const inside =
			mark && start + i >= mark.start && start + i - mark.start < mark.count;
		c.fillStyle = inside ? baseColors[base] : "#193746";
		c.beginPath();
		c.roundRect(
			x + cell * 0.035,
			y + cell * 0.03,
			cell * 0.93,
			cell * 0.94,
			cell * 0.13,
		);
		c.fill();
		c.fillStyle = inside ? "#102d38" : baseColors[base];
		c.fillText(base, x + cell * 0.5, y + cell * 0.54);
	}
	const map = new CanvasTexture(canvas);
	map.colorSpace = SRGBColorSpace;
	const height = (width * rows) / columns;
	const object = new Mesh(
		new PlaneGeometry(width, height),
		new MeshBasicMaterial({ map, transparent: true, toneMapped: false }),
	);
	return {
		object,
		bases,
		height,
		dispose() {
			map.dispose();
			object.material.dispose();
			object.geometry.dispose();
		},
	};
}
