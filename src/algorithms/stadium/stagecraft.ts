/** What a great stage has that one sees from the first rows: lamps on the floor, wedges, scaffolds at its sides, cables. */
import type { V } from "../vector";
import { type Of, toned, type Writer } from "../venue/writer";
import type { Concert } from "./event";
import { chalk, coal, iron } from "./looks";
import type { StadiumAsked } from "./values";

const dark: Of = ["plaster", [0.13, 0.13, 0.14]];
/** A lamp that turns: a foot, a fork, a head that looks up and out. */
function head(out: Writer, [x, y, z]: V, lean: number, of: Of) {
	out.box([x - 0.2, y, z - 0.16], [x + 0.2, y + 0.16, z + 0.16], coal, "d");
	for (const s of [-1, 1])
		out.box(
			[x + s * 0.19 - 0.03, y + 0.16, z - 0.05],
			[x + s * 0.19 + 0.03, y + 0.5, z + 0.05],
			coal,
			"d",
		);
	const to: V = [x + lean * 0.14, y + 0.66, z + 0.12];
	out.rod([x - lean * 0.1, y + 0.3, z - 0.08], to, [0.12, 0.17], coal, 8);
	out.rod(
		to,
		[to[0] + lean * 0.004, to[1] + 0.014, to[2] + 0.004],
		0.14,
		of,
		8,
	);
}
/** Frames of pipe with boards in them, one over the other, as they stand at each side of a stage. */
function scaffold(
	out: Writer,
	[x0, z0]: readonly [number, number],
	[x1, z1]: readonly [number, number],
	high: number,
) {
	const grey: Of = ["metal", [0.58, 0.59, 0.61]];
	const nx = Math.max(1, Math.round((x1 - x0) / 2.5));
	const nz = Math.max(1, Math.round((z1 - z0) / 2.5));
	const floors = Math.max(1, Math.floor(high / 2));
	const px = (i: number) => x0 + ((x1 - x0) * i) / nx;
	const pz = (j: number) => z0 + ((z1 - z0) * j) / nz;
	for (let i = 0; i <= nx; i++)
		for (let j = 0; j <= nz; j++)
			out.rod(
				[px(i), 0, pz(j)],
				[px(i), floors * 2, pz(j)],
				0.04,
				grey,
				5,
				false,
			);
	for (let k = 1; k <= floors; k++) {
		for (let j = 0; j <= nz; j++)
			out.rod([x0, k * 2, pz(j)], [x1, k * 2, pz(j)], 0.03, grey, 4, false);
		for (let i = 0; i <= nx; i++)
			out.rod([px(i), k * 2, z0], [px(i), k * 2, z1], 0.03, grey, 4, false);
		for (let i = 0; i < nx; i++)
			if ((i + k) % 2)
				out.rod(
					[px(i), k * 2 - 2, z1],
					[px(i + 1), k * 2, z1],
					0.025,
					grey,
					4,
					false,
				);
		if (k % 2)
			out.box(
				[x0, k * 2 + 0.03, z0],
				[x1, k * 2 + 0.07, z1],
				["wood", [0.45, 0.4, 0.33]],
			);
	}
}
export function stagecraft(
	out: Writer,
	asked: StadiumAsked,
	{ stage, runway, desk, delays, barriers, round }: Concert,
) {
	const y = asked.stageHigh;
	const wide = stage.x1 - stage.x0;
	const big = wide > 20;
	// A row of lamps at the back and one along the front edge, wedges that the band hears itself by.
	const many = Math.round(wide / (big ? 2.2 : 1.8));
	const tints: readonly Of[] = [
		["glow", [0.66, 0.76, 0.95]],
		["glow", [1, 0.84, 0.6]],
	];
	for (let i = 0; i < many; i++) {
		const x = stage.x0 + ((i + 0.5) * wide) / many;
		if (!round) head(out, [x, y, stage.z0 + 0.9], x / wide, tints[i % 2]!);
		if (big && Math.abs(x) > 4)
			head(out, [x, y, stage.z1 - 0.5], x / wide, tints[(i + 1) % 2]!);
	}
	for (const x of [-7, -4.2, -1.3, 1.3, 4.2, 7]) {
		if (Math.abs(x) > wide / 2 - 1) continue;
		out.face(
			[
				[x - 0.33, y, stage.z1 - 0.8],
				[x + 0.33, y, stage.z1 - 0.8],
				[x + 0.33, y + 0.4, stage.z1 - 0.55],
				[x - 0.33, y + 0.4, stage.z1 - 0.55],
			],
			[0, 0.4, -1],
			toned(dark, 1.3),
		);
		for (const s of [-1, 1])
			out.face(
				[
					[x + s * 0.33, y, stage.z1 - 0.8],
					[x + s * 0.33, y, stage.z1 - 0.3],
					[x + s * 0.33, y + 0.4, stage.z1 - 0.55],
				],
				[s, 0, 0],
				dark,
			);
		out.face(
			[
				[x - 0.33, y, stage.z1 - 0.3],
				[x + 0.33, y, stage.z1 - 0.3],
				[x + 0.33, y + 0.4, stage.z1 - 0.55],
				[x - 0.33, y + 0.4, stage.z1 - 0.55],
			],
			[0, 0.4, 1],
			dark,
		);
	}
	// The edge is lit, and the cloth before it hangs in folds.
	out.box(
		[stage.x0, y - 0.1, stage.z1],
		[stage.x1, y - 0.05, stage.z1 + 0.03],
		["glow", [0.5, 0.6, 0.78]],
		"b",
	);
	for (let x = stage.x0 + 0.4; x < stage.x1; x += 0.8)
		if (!runway || x < runway.x0 - 0.3 || x > runway.x1 + 0.3)
			out.face(
				[
					[x - 0.16, 0, stage.z1 + 0.01],
					[x, 0, stage.z1 + 0.09],
					[x, y - 0.14, stage.z1 + 0.05],
					[x - 0.16, y - 0.14, stage.z1 + 0.01],
				],
				[-0.5, 0, 1],
				["cloth", [0.17, 0.17, 0.19]],
			);
	if (big && !round && asked.stageRoof > y + 3)
		for (const s of [1, -1]) {
			const x = s > 0 ? stage.x1 + 1.4 : stage.x0 - 1.4 - 5;
			scaffold(
				out,
				[x, stage.z0],
				[x + 5, stage.z1 - 3.6],
				asked.stageRoof * 0.7,
			);
			// Steps up to the stage behind it.
			const many2 = Math.ceil(y / 0.19);
			for (let i = 0; i < many2; i++) {
				const at = stage.z0 - 0.3 - (many2 - i) * 0.28;
				const mid = s * (wide / 2 - 1.5);
				out.box(
					[mid - 0.6, ((i + 1) * y) / many2 - 0.05, at],
					[mid + 0.6, ((i + 1) * y) / many2, at + 0.28],
					iron,
				);
			}
		}
	// The desk: screens, rows of faders, spots on a rail; on each tower for the sound a screen too.
	const middle = (desk.x0 + desk.x1) / 2;
	for (const dx of [-1.6, -0.55, 0.55, 1.6]) {
		if (Math.abs(dx) > (desk.x1 - desk.x0) / 2 - 1) continue;
		out.box(
			[middle + dx - 0.3, 1.5, desk.z0 + 1],
			[middle + dx + 0.3, 1.9, desk.z0 + 1.04],
			coal,
		);
		out.box(
			[middle + dx - 0.27, 1.53, desk.z0 + 1.04],
			[middle + dx + 0.27, 1.87, desk.z0 + 1.05],
			["glow", [0.45, 0.56, 0.66]],
			"b",
		);
		for (let k = 0; k < 6; k++)
			out.box(
				[middle + dx - 0.24 + k * 0.09, 1.45, desk.z0 + 1.3],
				[middle + dx - 0.2 + k * 0.09, 1.49, desk.z0 + 1.36],
				chalk,
				"d",
			);
	}
	for (const s of [-1, 1]) {
		const x = s * ((desk.x1 - desk.x0) / 2 - 0.5) + middle;
		out.rod(
			[x, 3.6, desk.z0 + 0.5],
			[x, 4.5, desk.z0 + 0.5],
			0.04,
			iron,
			5,
			false,
		);
		out.rod(
			[x, 4.5, desk.z0 + 0.9],
			[x, 4.6, desk.z0 + 0.1],
			[0.16, 0.22],
			coal,
			8,
		);
	}
	for (const [x, z] of delays) {
		out.box([x - 2.6, 5, z - 1.3], [x + 2.6, 7.9, z - 1.25], coal);
		out.box(
			[x - 2.5, 5.1, z - 1.25],
			[x + 2.5, 7.8, z - 1.2],
			["glow", [0.34, 0.33, 0.46]],
			"b",
		);
		out.box(
			[x - 1.5, 0.1, z - 1.5],
			[x + 1.5, 0.6, z + 1.5],
			toned(coal, 1.2),
			"d",
		);
	}
	// Each length of the barrier has a foot to stand on, for those who keep watch behind it.
	for (const [a, b] of barriers) {
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const n = Math.floor(long / 1.2);
		const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const;
		const where = (t: number) => ({
			at: [a[0] + d[0] * t, 0, a[1] + d[1] * t] as V,
			turn: Math.atan2(-d[1], d[0]),
		});
		for (let i = 0; i <= n; i++) {
			const w = where((i * long) / Math.max(1, n));
			out.block(w, [-0.03, 0.1, -0.07], [0.03, 1.12, 0.07], iron, "d");
			out.block(w, [-0.03, 0.1, -0.95], [0.03, 0.2, 0], iron, "d");
		}
		out.block(
			where(long / 2),
			[-long / 2, 1.1, -0.06],
			[long / 2, 1.15, 0.06],
			iron,
		);
	}
}
