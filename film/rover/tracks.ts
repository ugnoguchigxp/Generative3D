/** What the rover's wheels leave behind in the sand: its ribs, and the dots and dashes of its holes, once round after another. */
import * as T from "three";
import {
	marks,
	ribLine,
	wheelForm,
} from "../../src/algorithms/rocket/rover-wheel";
import type { Ground } from ".";

const round = 2 * Math.PI * wheelForm.round;
let print: T.CanvasTexture | undefined;
function printed() {
	if (print) return print;
	const canvas = document.createElement("canvas");
	[canvas.width, canvas.height] = [512, 2048];
	const c = canvas.getContext("2d")!;
	const { width: w, height: h } = canvas;
	const x = (at: number) => (at / wheelForm.wide + 0.5) * w;
	const turn = (angle: number) => angle / (2 * Math.PI);
	c.fillStyle = "rgba(66,46,38,.5)";
	c.fillRect(w * 0.015, 0, w * 0.97, h);
	const across = (draw: () => void) => {
		for (const by of [-2, -1, 0, 1]) {
			c.save();
			c.translate(0, by * h);
			draw();
			c.restore();
		}
	};
	c.lineJoin = "round";
	for (let i = 0; i < wheelForm.ribs; i++)
		for (const [off, colour, wide] of [
			[7, "rgba(214,176,146,.55)", 7],
			[0, "rgba(38,24,20,.82)", 13],
		] as const)
			across(() => {
				c.beginPath();
				ribLine(i).forEach(([at, angle], k) => {
					const p = [x(at), turn(angle) * h + off] as const;
					if (k) c.lineTo(...p);
					else c.moveTo(...p);
				});
				c.strokeStyle = colour;
				c.lineWidth = wide;
				c.stroke();
			});
	// Where there is a hole the sand stands up.
	for (const { x: at, angle } of marks)
		across(() => {
			const box = [
				x(at[0]),
				turn(angle[0]) * h,
				x(at[1]) - x(at[0]),
				(turn(angle[1]) - turn(angle[0])) * h,
			] as const;
			c.fillStyle = "rgba(30,18,15,.8)";
			c.fillRect(box[0] - 5, box[1] + 5, box[2] + 10, box[3] + 7);
			c.fillStyle = "rgba(222,184,153,1)";
			c.fillRect(...box);
		});
	for (const side of [0.008, 0.992]) {
		c.fillStyle = "rgba(214,176,146,.5)";
		c.fillRect(w * side - 5, 0, 10, h);
	}
	print = new T.CanvasTexture(canvas);
	print.colorSpace = T.SRGBColorSpace;
	print.wrapT = T.RepeatWrapping;
	print.anisotropy = 16;
	return print;
}

/** The print of one wheel that has rolled straight ahead at `x`, from z to z; `upTo` shows it as far as it has got. */
export function track(
	ground: Ground,
	{ x, from, to }: { x: number; from: number; to: number },
) {
	const step = 0.02;
	const rows = Math.ceil((to - from) / step);
	const cols = 6;
	const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
	for (let j = 0; j <= rows; j++)
		for (let i = 0; i <= cols; i++) {
			const [px, pz] = [x + (i / cols - 0.5) * wheelForm.wide, from + j * step];
			position.push(px, ground(px, pz) + 0.004, pz);
			uv.push(i / cols, pz / round);
			if (i < cols && j < rows) {
				const k = j * (cols + 1) + i;
				index.push(k, k + cols + 1, k + cols + 2, k, k + cols + 2, k + 1);
			}
		}
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
	shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	shape.setIndex(index);
	shape.computeVertexNormals();
	const mesh = new T.Mesh(
		shape,
		new T.MeshStandardMaterial({
			map: printed(),
			transparent: true,
			roughness: 1,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2,
		}),
	);
	mesh.receiveShadow = true;
	return {
		mesh,
		/** Seen from z to z. */
		between(a: number, b: number) {
			const row = (z: number) =>
				T.MathUtils.clamp(Math.round((z - from) / step), 0, rows);
			const first = row(a);
			shape.setDrawRange(
				first * cols * 6,
				Math.max(0, row(b) - first) * cols * 6,
			);
			mesh.visible = row(b) > first;
		},
	};
}
