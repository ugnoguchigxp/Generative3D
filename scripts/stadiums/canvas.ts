/**
 * As much of a canvas as the shared pictures of leaves (../../src/parts/trees/sprays.ts) are painted with, for a script
 * that has no page: paths filled and lines drawn, each dot as far as it is covered. Only broad leaves, no needles.
 */
type P = readonly [number, number];
type Matrix = readonly [number, number, number, number, number, number];
/** Each dot is looked at in so many places, each way. */
const LOOKS = 4;

class Path {
	lines: P[][] = [];
	moveTo(x: number, y: number) {
		this.lines.push([[x, y]]);
	}
	lineTo(x: number, y: number) {
		this.lines.at(-1)!.push([x, y]);
	}
	bezierCurveTo(...c: [number, number, number, number, number, number]) {
		const [x0, y0] = this.lines.at(-1)!.at(-1)!;
		for (let i = 1; i <= 8; i++) {
			const t = i / 8;
			const at = (a: number, b: number, d: number, e: number) =>
				a * (1 - t) ** 3 +
				3 * b * t * (1 - t) ** 2 +
				3 * d * t * t * (1 - t) +
				e * t ** 3;
			this.lineTo(at(x0, c[0], c[2], c[4]), at(y0, c[1], c[3], c[5]));
		}
	}
	arc(x: number, y: number, r: number) {
		for (let i = 0; i <= 20; i++) {
			const turn = (i / 20) * 2 * Math.PI;
			const at: P = [x + r * Math.cos(turn), y + r * Math.sin(turn)];
			if (i) this.lineTo(...at);
			else this.moveTo(...at);
		}
	}
	closePath() {}
}
type State = {
	matrix: Matrix;
	globalAlpha: number;
	globalCompositeOperation: string;
	fillStyle: string;
	strokeStyle: string;
	lineWidth: number;
};
const colourOf = (text: string) =>
	text === "#000" ? [0, 0, 0] : text.match(/\d+/g)!.map(Number);

class Pen {
	matrix: Matrix = [1, 0, 0, 1, 0, 0];
	globalAlpha = 1;
	globalCompositeOperation = "source-over";
	fillStyle = "#000";
	strokeStyle = "#000";
	lineWidth = 1;
	lineCap = "round";
	#kept: State[] = [];
	#path = new Path();
	#data: Float32Array;
	constructor(
		readonly wide: number,
		readonly high: number,
	) {
		this.#data = new Float32Array(wide * high * 3);
	}
	save() {
		const { matrix, globalAlpha, globalCompositeOperation } = this;
		const { fillStyle, strokeStyle, lineWidth } = this;
		this.#kept.push({
			matrix,
			globalAlpha,
			globalCompositeOperation,
			fillStyle,
			strokeStyle,
			lineWidth,
		});
	}
	restore() {
		Object.assign(this, this.#kept.pop());
	}
	setTransform(...m: [number, number, number, number, number, number]) {
		this.matrix = m;
	}
	transform(...m: [number, number, number, number, number, number]) {
		const [a, b, c, d, e, f] = this.matrix;
		this.matrix = [
			a * m[0] + c * m[1],
			b * m[0] + d * m[1],
			a * m[2] + c * m[3],
			b * m[2] + d * m[3],
			a * m[4] + c * m[5] + e,
			b * m[4] + d * m[5] + f,
		];
	}
	translate(x: number, y: number) {
		this.transform(1, 0, 0, 1, x, y);
	}
	scale(x: number, y: number) {
		this.transform(x, 0, 0, y, 0, 0);
	}
	rotate(turn: number) {
		const [c, s] = [Math.cos(turn), Math.sin(turn)];
		this.transform(c, s, -s, c, 0, 0);
	}
	beginPath() {
		this.#path = new Path();
	}
	moveTo(x: number, y: number) {
		this.#path.moveTo(x, y);
	}
	lineTo(x: number, y: number) {
		this.#path.lineTo(x, y);
	}
	arc(x: number, y: number, r: number) {
		this.#path.arc(x, y, r);
	}
	fillRect(x: number, y: number, w: number, h: number) {
		const path = new Path();
		path.lines = [
			[
				[x, y],
				[x + w, y],
				[x + w, y + h],
				[x, y + h],
			],
		];
		this.fill(path);
	}
	fill(path = this.#path) {
		const [a, b, c, d, e, f] = this.matrix;
		this.#cover(
			path.lines.map((line) =>
				line.map(([x, y]): P => [a * x + c * y + e, b * x + d * y + f]),
			),
			this.fillStyle,
		);
	}
	/** Each stretch of the line by itself, its ends cut off square. */
	stroke(path = this.#path) {
		const [a, b, c, d, e, f] = this.matrix;
		const half = (this.lineWidth * Math.sqrt(Math.abs(a * d - b * c))) / 2;
		for (const line of path.lines)
			for (let i = 1; i < line.length; i++) {
				const [p, q] = [line[i - 1]!, line[i]!].map(([x, y]): P => [
					a * x + c * y + e,
					b * x + d * y + f,
				]) as [P, P];
				const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
				const nx = (-(q[1] - p[1]) / long) * half;
				const ny = ((q[0] - p[0]) / long) * half;
				this.#cover(
					[
						[
							[p[0] + nx, p[1] + ny],
							[q[0] + nx, q[1] + ny],
							[q[0] - nx, q[1] - ny],
							[p[0] - nx, p[1] - ny],
						],
					],
					this.strokeStyle,
				);
			}
	}
	#cover(lines: readonly P[][], style: string) {
		const all = lines.flat();
		const [x0, x1] = [0, this.wide - 1].map((edge, k) =>
			k
				? Math.min(edge, Math.floor(Math.max(...all.map(([x]) => x))))
				: Math.max(edge, Math.floor(Math.min(...all.map(([x]) => x)))),
		) as [number, number];
		const y0 = Math.max(0, Math.floor(Math.min(...all.map(([, y]) => y))));
		const y1 = Math.min(
			this.high - 1,
			Math.floor(Math.max(...all.map(([, y]) => y))),
		);
		const own = colourOf(style);
		const row = new Float32Array(this.wide);
		for (let y = y0; y <= y1; y++) {
			row.fill(0);
			for (let j = 0; j < LOOKS; j++) {
				const v = y + (j + 0.5) / LOOKS;
				// (How many times the line goes round a place tells whether that is inside.)
				const crossed: [number, number][] = [];
				for (const line of lines)
					for (let i = 0; i < line.length; i++) {
						const [p, q] = [line[i]!, line[(i + 1) % line.length]!];
						if (p[1] <= v === q[1] <= v) continue;
						crossed.push([
							p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0]),
							p[1] <= v ? 1 : -1,
						]);
					}
				crossed.sort(([a], [b]) => a - b);
				let round = 0;
				for (let i = 0; i + 1 < crossed.length; i++) {
					round += crossed[i]![1];
					if (!round) continue;
					const [from, to] = [crossed[i]![0], crossed[i + 1]![0]];
					for (
						let x = Math.max(x0, Math.floor(from));
						x <= Math.min(x1, Math.floor(to));
						x++
					)
						row[x]! +=
							Math.max(0, Math.min(to, x + 1) - Math.max(from, x)) / LOOKS;
				}
			}
			for (let x = x0; x <= x1; x++) {
				const by = Math.min(1, row[x]!) * this.globalAlpha;
				if (!by) continue;
				for (let n = 0; n < 3; n++) {
					const at = (y * this.wide + x) * 3 + n;
					const [under, over] = [this.#data[at]!, own[n]!];
					this.#data[at] =
						this.globalCompositeOperation === "lighter"
							? Math.min(255, under + over * by)
							: this.globalCompositeOperation === "lighten"
								? under + (Math.max(under, over) - under) * by
								: under + (over - under) * by;
				}
			}
		}
	}
	getImageData() {
		const data = new Uint8ClampedArray(this.wide * this.high * 4);
		for (let i = 0; i < this.wide * this.high; i++) {
			for (let n = 0; n < 3; n++) data[i * 4 + n] = this.#data[i * 3 + n]!;
			data[i * 4 + 3] = 255;
		}
		return { data };
	}
}

/** While `paint` runs the leaves can be painted, where there is no page that could do it. */
export function withCanvas(paint: () => void) {
	if ("OffscreenCanvas" in globalThis) return paint();
	const lent = {
		Path2D: Path,
		OffscreenCanvas: class {
			constructor(
				readonly width: number,
				readonly height: number,
			) {}
			getContext() {
				return new Pen(this.width, this.height);
			}
		},
	};
	Object.assign(globalThis, lent);
	try {
		paint();
	} finally {
		for (const name of Object.keys(lent))
			Reflect.deleteProperty(globalThis, name);
	}
}
