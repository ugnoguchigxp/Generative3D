/** The fixed-size fittings. Rebuild with bun scripts/greek-town/models.ts. */
import {
	block,
	line,
	post,
	rounds,
	solid,
	spun,
	swept,
	type Solid,
} from "../../src/algorithms/solid";
import { corner, face } from "../../src/algorithms/solid/pieces";
import { packed, ready, type Plain } from "../megacity/glb";
import { exportBronze } from "./export";
import { sculpt } from "./bronzes";
import { faultsOfPropFile } from "../models/check";

function painted() {
	const item: Plain = { ...solid(), look: [], color: [] };
	function add(rgb: number, make: (s: Solid) => void) {
		const start = item.position.length;
		make(item);
		const bytes = [16, 8, 0].map((n) => {
			const v = ((rgb >> n) & 255) / 255;
			return Math.round(
				255 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
			);
		});
		for (let i = start; i < item.position.length; i += 3) {
			item.color.push(...bytes, 255);
			item.look.push(11 * 16, 255, 0, 0);
		}
	}
	return { item, add };
}

function doric(far: boolean) {
	const { item, add } = painted();
	add(0xe4d5b9, (s) => {
		if (far)
			post(s, [0, 0, 0], [0, 2.62, 0], [0.54, 0.43], { bevel: 0, sides: 12 });
		else {
			// Separate normals at each arris. The hollows shallow as the shaft narrows.
			const flutes = 20,
				divisions = 4,
				angle = (2 * Math.PI) / flutes;
			for (let k = 0; k < flutes; k++) {
				const first = s.position.length / 3;
				for (const [y, r] of [
					[0, 0.27],
					[1.15, 0.256],
					[2.62, 0.215],
				] as const)
					for (let j = 0; j <= divisions; j++) {
						const t = j / divisions,
							a = (k + t) * angle;
						const radius = r * (1 - 0.052 * 4 * t * (1 - t));
						const normal = a + (0.5 - t) * 1.16;
						const v = corner(
							s,
							[radius * Math.cos(a), y, radius * Math.sin(a)],
							[Math.cos(normal), 0.02, Math.sin(normal)],
						);
						if (j && v > first + divisions) {
							const u = v - divisions - 1;
							face(s, u - 1, v - 1, v);
							face(s, u - 1, v, u);
						}
					}
			}
		}
	});
	add(0xd8c6a6, (s) =>
		spun(
			s,
			rounds([
				[0, 2.61],
				[0.216, 2.61],
				[0.225, 2.67],
				[0.295, 2.76],
				[0.31, 2.82],
				[0, 2.82],
			]),
			far ? 12 : 32,
		),
	);
	add(0xefe1c6, (s) =>
		block(s, [-0.33, 2.81, -0.33], [0.33, 2.95, 0.33], far ? 0 : 0.009),
	);
	if (!far)
		add(0xba9570, (s) => {
			for (const h of [2.612, 2.642, 2.672])
				spun(
					s,
					rounds([
						[0.211, h],
						[0.23, h],
						[0.23, h + 0.012],
						[0.211, h + 0.012],
					]),
					32,
				);
		});
	return item;
}
function hydria(far: boolean) {
	const { item, add } = painted();
	add(0xb76441, (s) => {
		spun(
			s,
			rounds([
				[0, 0],
				[0.077, 0],
				[0.078, 0.014],
				[0.058, 0.028],
				[0.081, 0.068],
				[0.123, 0.173],
				[0.142, 0.255],
				[0.138, 0.304],
				[0.114, 0.341],
				[0.064, 0.371],
				[0.057, 0.423],
				[0.079, 0.436],
				[0.081, 0.457],
				[0.063, 0.457],
				[0.047, 0.43],
				[0.049, 0.37],
				[0.104, 0.327],
				[0.121, 0.27],
				[0, 0.049],
			]),
			far ? 10 : 32,
		);
	});
	add(0x4b3330, (s) => {
		for (const sign of [-1, 1])
			swept(
				s,
				line([
					[0.114 * sign, 0.25, -0.07],
					[0.169 * sign, 0.27, -0.058],
					[0.175 * sign, 0.274, 0],
					[0.169 * sign, 0.27, 0.058],
					[0.114 * sign, 0.25, 0.07],
				]),
				[0.024, 0.024],
				{ sides: far ? 4 : 8, rows: far ? 4 : 12 },
			);
		swept(
			s,
			line([
				[0, 0.335, -0.107],
				[0, 0.38, -0.145],
				[0, 0.431, -0.126],
				[0, 0.44, -0.068],
			]),
			[0.029, 0.024],
			{ up: [1, 0, 0], sides: far ? 4 : 8, rows: far ? 4 : 10 },
		);
		for (const [h, r, top, r2] of [
			[0.002, 0.079, 0.015, 0.079],
			[0.197, 0.13, 0.218, 0.135],
			[0.249, 0.143, 0.26, 0.144],
			[0.27, 0.143, 0.308, 0.14],
			[0.436, 0.081, 0.456, 0.083],
		] as const)
			spun(
				s,
				rounds([
					[r, h],
					[r2, top],
				]),
				far ? 10 : 32,
			);
	});
	return item;
}
function spout(far: boolean) {
	const { item, add } = painted();
	add(0x60837b, (s) => {
		post(s, [0, 0, 0], [0, 0, 0.065], [0.49, 0.47], { sides: far ? 10 : 32 });
		post(s, [0, 0, 0.04], [0, 0, 0.15], [0.25, 0.17]);
		swept(
			s,
			line([
				[0, 0, 0.12],
				[0, 0, 0.28],
				[0, -0.06, 0.36],
				[0, -0.14, 0.36],
			]),
			[0.103, 0.103],
			{ up: [1, 0, 0], rows: far ? 5 : 12, open: { wall: 0.013, deep: 0.048 } },
		);
	});
	add(0xa07d4e, (s) => {
		swept(
			s,
			line([
				[0, -0.105, 0.36],
				[0, -0.14, 0.36],
			]),
			[0.122, 0.122],
			{ up: [1, 0, 0], rows: 2, open: { wall: 0.02, deep: 0.023 } },
		);
		if (!far)
			for (let i = 0; i < 12; i++) {
				const a = (i * Math.PI) / 6,
					x = Math.cos(a),
					y = Math.sin(a);
				post(
					s,
					[0.095 * x, 0.095 * y, 0.078],
					[0.206 * x, 0.206 * y, 0.078],
					[0.058, 0.022],
					{ sides: 7 },
				);
			}
	});
	return item;
}
function basket(far: boolean) {
	const { item, add } = painted();
	add(0xba824c, (s) => {
		spun(
			s,
			rounds([
				[0, 0],
				[0.142, 0],
				[0.212, 0.175],
				[0.212, 0.19],
				[0, 0.176],
			]),
			far ? 10 : 24,
		);
	});
	add(0xd6ab70, (s) => {
		for (let h = far ? 0.173 : 0.013; h < 0.18; h += 0.032) {
			const r = 0.144 + 0.39 * h;
			spun(
				s,
				rounds([
					[r - 0.012, h - 0.009],
					[r + 0.009, h - 0.01],
					[r + 0.012, h + 0.008],
					[r - 0.004, h + 0.013],
				]),
				far ? 10 : 24,
			);
		}
		if (!far)
			for (let k = 0; k < 23; k++) {
				const a = (k * 2 * Math.PI) / 23;
				post(
					s,
					[0.142 * Math.cos(a), 0.008, 0.142 * Math.sin(a)],
					[0.212 * Math.cos(a), 0.186, 0.212 * Math.sin(a)],
					[0.014, 0.014],
					{ sides: 4, bevel: 0 },
				);
			}
	});
	for (let i = 0; i < 10; i++) {
		const r = i < 7 ? 0.133 : 0.056,
			a = i < 7 ? (i * 2 * Math.PI) / 7 : (i * 2 * Math.PI) / 3;
		const x = r * Math.cos(a),
			z = r * Math.sin(a),
			y = i < 7 ? 0.154 : 0.227;
		add([0xb95332, 0xb77836, 0x98462a][i % 3]!, (s) =>
			post(s, [x, y, z], [x, y + 0.103, z], [0.11, 0.11], {
				bevel: 0.039,
				sides: far ? 5 : 10,
			}),
		);
	}
	return item;
}
await ready();
const figure = await sculpt(painted);
const fixed = (make: typeof doric) => () => ({
	sculpture: false,
	near: make(false),
	far: make(true),
	pieces: [],
});
for (const [name, make] of Object.entries({
	doric: fixed(doric),
	hydria: fixed(hydria),
	spout: fixed(spout),
	basket: fixed(basket),
	athena: () => figure("athena"),
	athenaUnarmed: () => figure("athenaUnarmed"),
	zeus: () => figure("zeus"),
	ares: () => figure("ares"),
	poseidon: () => figure("poseidon"),
	apollo: () => figure("apollo"),
	nike: () => figure("nike"),
	heracles: () => figure("heracles"),
	orator: () => figure("orator"),
})) {
	const model = make();
	const bytes = packed(name, model, 0.59);
	if (model.sculpture && process.argv.includes("--export"))
		await exportBronze(name, model.near);
	const faults = await faultsOfPropFile(name, bytes);
	if (faults.length) throw new Error(name + " " + faults.join(", "));
	await Bun.write(
		new URL(
			"../../src/parts/greek-town/assets/" + name + ".glb",
			import.meta.url,
		),
		bytes,
	);
}
