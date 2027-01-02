/** Fittings drawn at their actual sizes. Wall at z=0 and floor at y=0 respectively. */
import {
	solid,
	post,
	spun,
	rounds,
	swept,
	line,
	type V,
} from "../../src/algorithms/solid";
import { packed, ready, type Plain } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";

function make(name: string, far: boolean) {
	const out: Plain = { ...solid(), look: [], color: [] };
	const paint = (rgb: number[], draw: () => void) => {
		const start = out.position.length;
		draw();
		for (let i = start; i < out.position.length; i += 3) {
			out.color.push(...rgb, 255);
			out.look.push(0, 255, 0, 0);
		}
	};
	const sides = far ? 9 : 20;
	if (name === "cask") {
		paint([111, 61, 29], () =>
			spun(
				out,
				rounds([
					[0, 0],
					[0.216, 0],
					[0.25, 0.145],
					[0.258, 0.322],
					[0.245, 0.514],
					[0.214, 0.638],
					[0, 0.638],
				]),
				sides,
			),
		);
		for (const [y, radius] of [
			[0.038, 0.233],
			[0.16, 0.256],
			[0.457, 0.256],
			[0.57, 0.239],
		] as const)
			paint([37, 32, 27], () =>
				post(out, [0, y, 0], [0, y + 0.035, 0], [radius, radius], {
					sides,
					bevel: 0.003,
				}),
			);
		if (!far)
			for (let j = 0; j < 16; j++) {
				const a = (j * Math.PI) / 8;
				paint([72, 36, 15], () =>
					swept(
						out,
						line(
							[
								[0.221, 0.011],
								[0.252, 0.148],
								[0.26, 0.322],
								[0.247, 0.51],
								[0.218, 0.63],
							].map(([r, y]): V => [r! * Math.cos(a), y!, r! * Math.sin(a)]),
						),
						[0.004, 0.004],
						{ rows: 5, sides: 4 },
					),
				);
			}
	} else if (name === "produce") {
		paint([129, 76, 36], () =>
			spun(
				out,
				rounds([
					[0, 0],
					[0.185, 0],
					[0.287, 0.189],
					[0.283, 0.203],
					[0.26, 0.203],
					[0.24, 0.174],
					[0, 0.164],
				]),
				sides,
			),
		);
		for (let i = 0; i < 6; i++) {
			const y = 0.024 + 0.033 * i,
				r = 0.207 + 0.017 * i;
			paint(i % 2 ? [171, 106, 49] : [149, 88, 44], () =>
				post(out, [0, y, 0], [0, y + 0.019, 0], [r, r + 0.008], {
					sides,
					bevel: 0.003,
				}),
			);
		}
		if (!far)
			for (let j = 0; j < 18; j++) {
				const a = (j * Math.PI) / 9;
				paint([145, 86, 37], () =>
					post(
						out,
						[0.201 * Math.cos(a), 0.012, 0.201 * Math.sin(a)],
						[0.297 * Math.cos(a), 0.203, 0.297 * Math.sin(a)],
						[0.009, 0.009],
						{ sides: 5, bevel: 0 },
					),
				);
			}
		for (const [n, r, h] of [
			[11, 0.198, 0.22],
			[6, 0.108, 0.279],
			[1, 0, 0.305],
		] as const)
			for (let k = 0; k < n; k++) {
				const a = (k * 2 * Math.PI) / n + 0.6 * n;
				const x = r * Math.cos(a),
					z = r * Math.sin(a);
				const from = out.position.length;
				paint(k % 3 ? [157, 39, 13] : [135, 124, 33], () =>
					spun(
						out,
						rounds([
							[0, -0.054],
							[0.047, -0.035],
							[0.056, 0.012],
							[0.038, 0.05],
							[0, 0.043],
						]),
						far ? 5 : 9,
					),
				);
				if (!far)
					paint([72, 51, 23], () =>
						post(out, [0, 0.043, 0], [0.01, 0.07, 0], [0.004, 0.003], {
							sides: 4,
							bevel: 0,
						}),
					);
				for (let i = from; i < out.position.length; i += 3) {
					out.position[i]! += x;
					out.position[i + 1]! += h;
					out.position[i + 2]! += z;
				}
			}
	} else if (name === "potted") {
		paint([144, 54, 25], () =>
			spun(
				out,
				rounds([
					[0, 0],
					[0.123, 0],
					[0.138, 0.033],
					[0.186, 0.284],
					[0.21, 0.289],
					[0.212, 0.346],
					[0.183, 0.35],
					[0.179, 0.319],
					[0, 0.319],
				]),
				sides,
			),
		);
		paint([49, 27, 13], () =>
			post(out, [0, 0.314, 0], [0, 0.326, 0], [0.18, 0.18], {
				sides,
				bevel: 0.001,
			}),
		);
		for (let k = 0; k < (far ? 9 : 27); k++) {
			const a = k * 2.4;
			const r = 0.309 - 0.024 * (k % 8),
				h = 0.425 + 0.059 * (k % 8);
			const p = (r: number, h: number): V => [
				r * Math.cos(a),
				h,
				r * Math.sin(a),
			];
			paint(
				k % 3 === 0 ? [56, 88, 27] : k % 3 === 1 ? [36, 66, 25] : [68, 97, 30],
				() =>
					swept(
						out,
						line([
							p(r * 0.29, 0.308),
							p(r * 0.53, h - 0.023),
							p(r * 0.84, h + 0.04),
							p(r, h - 0.06),
						]),
						[(t) => 0.008 + 0.051 * Math.sin(t * Math.PI), 0.006],
						{ up: [-Math.sin(a), 0, Math.cos(a)], rows: far ? 4 : 8, sides: 4 },
					),
			);
		}
	} else if (name === "urn") {
		paint([127, 49, 24], () =>
			spun(
				out,
				rounds([
					[0, 0],
					[0.12, 0],
					[0.13, 0.04],
					[0.11, 0.08],
					[0.192, 0.26],
					[0.18, 0.35],
					[0.12, 0.42],
					[0.145, 0.45],
					[0.145, 0.475],
					[0.107, 0.475],
					[0.095, 0.435],
					[0.085, 0.32],
					[0, 0.31],
				]),
				sides,
			),
		);
		for (const sign of [-1, 1])
			paint([102, 37, 20], () =>
				swept(
					out,
					line([
						[sign * 0.117, 0.414, 0],
						[sign * 0.227, 0.42, 0],
						[sign * 0.24, 0.335, 0],
						[sign * 0.175, 0.28, 0],
					]),
					[0.016, 0.02],
					{ up: [0, 0, 1], rows: far ? 5 : 11, sides: 6 },
				),
			);
	} else {
		paint([52, 31, 13], () =>
			post(out, [0, 0, 0], [0, 0, 0.045], [0.068, 0.05], {
				sides,
				bevel: 0.005,
			}),
		);
		paint([103, 65, 29], () =>
			post(out, [0, 0, 0.04], [0, 0, 0.083], [0.022, 0.031], {
				sides,
				bevel: 0,
			}),
		);
		paint([65, 40, 16], () =>
			swept(
				out,
				line(
					Array.from({ length: 17 }, (_, i): V => [
						0.081 * Math.sin((i * Math.PI) / 8),
						0.099 * (Math.cos((i * Math.PI) / 8) - 1),
						0.064,
					]),
				),
				[0.013, 0.013],
				{ up: [0, 0, 1], rows: sides, sides: far ? 5 : 8 },
			),
		);
	}
	return out;
}
await ready();
for (const name of ["ringKnocker", "urn", "produce", "potted", "cask"]) {
	const bytes = packed(
		name,
		{ near: make(name, false), far: make(name, true), pieces: [] },
		0.68,
	);
	const faults = await faultsOfPropFile(name, bytes);
	if (faults.length) throw Error(name + " " + faults.join(", "));
	await Bun.write(
		new URL(
			"../../src/parts/european-town/assets/" + name + ".glb",
			import.meta.url,
		),
		bytes,
	);
}
