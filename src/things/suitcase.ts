import {
	block,
	boxed,
	cornered,
	line,
	meshOf,
	plate,
	post,
	rounds,
	type Solid,
	solid,
	swept,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { thing } from "./kit/thing";

const GRIP = 0.026;
export const suitcase = thing({
	means:
		"A hard suitcase for a journey, with two wheels at the foot of its back and a handle that draws out: tilted toward whoever holds the handle, it rolls behind them or before them",
	values: {
		wide: { means: "how wide it is", usual: 0.42, least: 0.34, most: 0.55 },
		body: {
			means: "how high its case is, without wheels and handle",
			usual: 0.58,
			least: 0.45,
			most: 0.75,
		},
		deep: { means: "how thick it is", usual: 0.25, least: 0.18, most: 0.34 },
		wheel: {
			means: "how high its wheels are",
			usual: 0.09,
			least: 0.05,
			most: 0.12,
		},
		out: {
			means: "how far its handle is drawn out, over its top",
			usual: 0.42,
			least: 0.03,
			most: 0.5,
		},
		stuff: {
			means: "what its shell is of",
			usual: "blue-plastic",
			of: ["blue-plastic", "green-plastic", "grey-body", "dark-plastic"],
		},
	},
	make({ wide, body, deep, wheel, out, stuff }) {
		const [shell, trim, metal] = [solid(), solid(), solid()];
		const [tyres, hubs, handle] = [solid(), solid(), solid()];
		const foot = wheel * 0.62;
		const top = foot + body;
		const back = -deep / 2;
		boxed(
			shell,
			cornered(wide, deep, 0.045, 6),
			rounds([
				[-0.035, foot],
				[-0.012, foot + 0.008, 0.01],
				[0, foot + 0.035, 0.014],
				[0, top - 0.035, 0.014],
				[-0.012, top - 0.008, 0.01],
				[-0.035, top],
			]),
		);
		// Ridges down its front keep the shell stiff.
		const ridges = Math.round(wide / 0.075);
		for (let i = 0; i < ridges; i++) {
			const x = (i - (ridges - 1) / 2) * 0.072;
			block(
				shell,
				[x - 0.017, foot + 0.07, deep / 2 - 0.006],
				[x + 0.017, top - 0.07, deep / 2 + 0.007],
				0.005,
			);
		}
		// Round it runs the seam that it opens at.
		for (const s of [-1, 1]) {
			const x = s * (wide / 2);
			block(
				trim,
				[Math.min(x, x + s * 0.0025) - 0.004, foot + 0.04, -0.008],
				[Math.max(x, x + s * 0.0025) + 0.0005, top - 0.04, 0.008],
				0.001,
			);
		}
		block(
			trim,
			[-wide / 2 + 0.04, top - 0.006, -0.008],
			[wide / 2 - 0.04, top + 0.0025, 0.008],
			0.001,
		);
		const reach = wide / 2 - 0.045;
		const axle: V = [0, wheel / 2, back + wheel * 0.42];
		for (const s of [-1, 1]) {
			const x = s * reach;
			for (const [from, to] of [
				[-0.024, -0.017],
				[0.017, 0.024],
			] as const)
				plate(
					trim,
					[
						[axle[2] - wheel * 0.24, axle[1] - wheel * 0.14],
						[axle[2] + wheel * 0.24, axle[1] - wheel * 0.14],
						[axle[2] + wheel * 0.62, foot + 0.045],
						[back + 0.012, foot + 0.045],
					],
					"x",
					[x + from, x + to],
				);
			const disc = (out: Solid, r: number, w: number, sides: number) =>
				post(
					out,
					[x - w, axle[1], axle[2]],
					[x + w, axle[1], axle[2]],
					[2 * r, 2 * r],
					{ sides, bevel: 0.002 },
				);
			disc(tyres, wheel / 2, 0.0145, 28);
			disc(hubs, wheel * 0.27, 0.0155, 20);
			// (So that it is seen to turn.)
			for (let i = 0; i < 3; i++) {
				const a = (i * 2 * Math.PI) / 3;
				const [y, z] = [
					axle[1] + Math.cos(a) * wheel * 0.15,
					axle[2] + Math.sin(a) * wheel * 0.15,
				];
				post(
					metal,
					[x - 0.0175, y, z],
					[x + 0.0175, y, z],
					[wheel * 0.09, wheel * 0.09],
					{ sides: 10, bevel: 0 },
				);
			}
			const rail = wide * 0.24 * s;
			post(
				handle,
				[rail, top - 0.05, back + 0.022],
				[rail, top + out, back + 0.022],
				[0.013, 0.013],
				{ sides: 10, bevel: 0 },
			);
			block(
				trim,
				[rail - 0.016, top - 0.012, back + 0.006],
				[rail + 0.016, top + 0.006, back + 0.04],
				0.004,
			);
		}
		// Two feet in front hold it level when it stands.
		for (const s of [-1, 1])
			block(
				trim,
				[s * reach - 0.02, 0, deep / 2 - 0.075],
				[s * reach + 0.02, foot + 0.02, deep / 2 - 0.045],
				0.004,
			);
		const bar = wide * 0.24 + 0.012;
		const grip = solid();
		swept(
			grip,
			line([
				[-bar, top + out, back + 0.022],
				[0, top + out, back + 0.022],
				[bar, top + out, back + 0.022],
			]),
			[GRIP, GRIP],
			{ up: [0, 1, 0], rows: 4, sides: 12 },
		);
		return {
			parts: [
				{ name: "shell", stuff, shape: meshOf(shell) },
				{ name: "trim", stuff: "dark-plastic", shape: meshOf(trim) },
				{ name: "rails", stuff: "alu", shape: meshOf(handle) },
				{ name: "grip", stuff: "rubber-dark", shape: meshOf(grip) },
				{
					name: "tyres",
					stuff: "rubber-dark",
					shape: meshOf(tyres),
					on: "wheels",
				},
				{ name: "hubs", stuff: "grey-body", shape: meshOf(hubs), on: "wheels" },
				{ name: "bolts", stuff: "alu", shape: meshOf(metal), on: "wheels" },
			],
			joints: [
				{
					name: "wheels",
					at: axle,
					turns: { about: [1, 0, 0], most: 2 * Math.PI },
				},
			],
			grips: {
				one: {
					palm: [0, top + out, back + 0.022 + GRIP / 2],
					into: [0, 0, -1],
					along: [0, -1, 0],
					about: GRIP,
					hangs: true,
				},
			},
		};
	},
});
