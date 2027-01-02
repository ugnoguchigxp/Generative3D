/** Surface details for the Han garments and the long, combed beard of a general. */
import type { P, Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import { along } from "../wear-body";
import type { TopCut } from "../wear-kind";
import type { Inks } from "../wear-lines";
import type { Pen, Spot } from "../wear-paint";

/** Small plates, each laced through two holes. Work in the torso chart so the rows bend with it. */
export function lamellar(pen: Pen, cut: TopCut, ink: Inks) {
	const low = cut.hem + 0.03;
	const step = 1 / 24;
	for (let j = 0; j < (cut.sleeveRings ? 17 : 13); j++) {
		const y = low + j * 0.054;
		for (let i = 0; i < 24; i++) {
			const x = -0.5 + i * step;
			const plate: Spot[] = [
				[x, y + 0.054],
				[x, y + 0.006],
				[x + 0.006, y],
				[x + step - 0.006, y],
				[x + step, y + 0.006],
				[x + step, y + 0.054],
			];
			pen.area(plate, (i + j) % 2 ? ink.colour : ink.fold);
			pen.line(plate, ink.line, 0.0022);
			pen.line(
				[
					[x + 0.006, y + 0.005],
					[x + step - 0.006, y + 0.005],
				],
				ink.light,
				0.002,
			);
			pen.line(
				[
					[x + 0.012, y + 0.035],
					[x + step - 0.012, y + 0.035],
				],
				ink.trim,
				0.0024,
			);
		}
	}
}

/** A red front panel with a narrow gold border and paired cloud scrolls. */
export function court(pen: Pen, cut: TopCut, ink: Inks) {
	const low = cut.hem + 0.19;
	const top = cut.waist!;
	const gold = "#cfaa6c";
	const panel: Spot[] = [
		[-0.09, top],
		[-0.074, low],
		[0.074, low],
		[0.09, top],
	];
	pen.area(panel, ink.trim);
	pen.line(panel, gold, 0.006);
	for (const side of [-1, 1]) {
		for (let i = 0; i < 4; i++) {
			const y = low + 0.075 + i * 0.154;
			const curve = Array.from({ length: 25 }, (_, k): Spot => {
				const a = (k / 24) * Math.PI * 2.5;
				const r = 0.04 - k * 0.0015;
				return [side * (0.035 + Math.sin(a) * r), y + Math.cos(a) * r];
			});
			pen.line(curve, gold, 0.0023);
		}
	}
}

/** Eight different trigrams running down the two borders of the crane cloak. */
export function trigrams(pen: Pen, cut: TopCut, ink: Inks) {
	const edge = cut.open!;
	for (const side of [-1, 1]) {
		const at = (offset: number) =>
			edge.map(([y, x]): Spot => [side * (x + offset), y]);
		pen.area([...at(-0.01), ...at(0.07).reverse()], ink.trim);
		pen.line(at(0.063), ink.light, 0.002);
		for (let j = 0; j < 4; j++) {
			const code = j + (side > 0 ? 4 : 0);
			const y = 0.34 + j * 0.211;
			for (let k = 0; k < 3; k++) {
				const row = y + k * 0.017;
				const centre = side * (along(edge, row) + 0.031);
				const stroke = (a: number, b: number) =>
					pen.line(
						[
							[centre + a, row],
							[centre + b, row],
						],
						ink.light,
						0.006,
					);
				if (code & (1 << k)) stroke(-0.023, 0.023);
				else for (const d of [-1, 1]) stroke(0.007 * d, 0.023 * d);
			}
		}
	}
}

/** Keep the combed ends over the collar and breastplate, even on a short or broad wearer. */
export function flowing(skull: Skull, all: Solids): [number, P][] {
	const { chin, c, big } = skull;
	const drop = (chin - skull.chest) * 1.32;
	const end = (x: number, t: number, off = 0): P => {
		const y = chin - drop * t;
		return skull.clear(
			[c[0] + x * big, y, c[2] + (0.106 + off) * big],
			true,
			0.02 + off,
		);
	};
	for (let i = -3; i <= 3; i++) {
		const reach = 1.04 - Math.abs(i) * 0.073 + (i % 2) * 0.025;
		const path = Array.from({ length: 15 }, (_, j) => {
			const t = j / 14;
			const x =
				i * (0.016 + 0.004 * Math.sin(t * Math.PI)) +
				0.003 * Math.sin(i + t * 6);
			return end(x, 0.08 + t * reach, 0.012);
		});
		all.lock(path, {
			wide: 0.022,
			thick: 0.012,
			full: 3.6,
			strip: i + 3,
			line: 0.25,
		});
	}
	return [
		[0, end(0, 0.97)],
		[0.14, end(0.016, 0.89)],
		[0.29, end(0.035, 0.88)],
		[0.44, end(0.055, 0.74)],
		[0.58, end(0.063, 0.46)],
		[0.68, end(0.064, 0.08)],
	];
}

/** Overlapping semicircular scales, with each row covering the previous row's lacing. */
export function scales(pen: Pen, cut: TopCut, ink: Inks) {
	const step = 1 / 20;
	for (let j = 0; j < (cut.sleeveRings ? 21 : 18); j++) {
		const y = cut.hem + 0.042 + j * 0.044;
		for (let i = -10; i <= 10; i++) {
			const x = (i + (j % 2) * 0.5) * step;
			const arc = Array.from({ length: 9 }, (_, n): Spot => [
				x - step * 0.5 * Math.cos((n * Math.PI) / 8),
				y + 0.026 * (1 - Math.sin((n * Math.PI) / 8)),
			]);
			const plate: Spot[] = [
				[x - step / 2, y + 0.08],
				...arc,
				[x + step / 2, y + 0.08],
			];
			pen.area(plate, (i + j) % 2 ? ink.colour : ink.fold);
			pen.line(plate, ink.line, 0.0024);
			pen.line(
				arc.slice(1, -1).map(([a, b]): Spot => [a, b + 0.005]),
				ink.light,
				0.003,
			);
			pen.line(
				[
					[x - 0.006, y + 0.027],
					[x + 0.006, y + 0.027],
				],
				ink.trim,
				0.003,
			);
		}
	}
}

/** Raised upper plates and a separate bracer. The cloth between the two flexes at the elbow. */
export function armGuards(pen: Pen, cut: TopCut, ink: Inks) {
	const stripe = (y: number, colour: string, width: number) =>
		pen.line(
			[
				[-0.18, -y],
				[0.18, -y],
			],
			colour,
			width,
		);
	const studs = (y: number) => {
		for (let i = -3; i <= 3; i++) {
			pen.dot(i * 0.05, -y, 0.006, ink.line);
			pen.dot(i * 0.05, -y, 0.004, ink.trim);
		}
	};
	for (const [s, height] of cut.sleeveRings!) {
		if (s >= 0.23 || height < 0.02) continue;
		stripe(s + 0.002, ink.line, 0.01);
		stripe(s - 0.006, ink.trim, 0.007);
		stripe(s - 0.012, ink.light, 0.003);
		studs(s - 0.026);
	}
	for (let i = -4; i <= 4; i++) {
		const x = i * 0.04;
		pen.line(
			[
				[x, -0.328],
				[x, -0.482],
			],
			ink.fold,
			0.016,
		);
		pen.line(
			[
				[x, -0.328],
				[x, -0.482],
			],
			ink.line,
			0.002,
		);
	}
	for (const y of [0.328, 0.47]) {
		stripe(y, ink.line, 0.035);
		stripe(y, ink.trim, 0.022);
		stripe(y, ink.fold, 0.014);
		studs(y);
	}
}

/** Bound panels over the thighs and two riveted straps crossing the shoulders. */
export function skirtPanels(pen: Pen, cut: TopCut, ink: Inks) {
	const low = cut.hem + 0.026;
	const edge = (points: Spot[]) => {
		pen.line(points, ink.line, 0.025);
		pen.line(points, ink.trim, 0.012);
		pen.line(points, ink.fold, 0.005);
	};
	for (let i = -3; i <= 3; i++) {
		const x = i / 7;
		edge([
			[x - 0.068, 1.068],
			[x - 0.068, low + 0.022],
			[x, low],
			[x + 0.068, low + 0.022],
			[x + 0.068, 1.068],
		]);
		for (const dx of [-0.044, 0.044]) {
			pen.dot(x + dx, low + 0.046, 0.008, ink.line);
			pen.dot(x + dx, low + 0.046, 0.005, ink.trim);
		}
	}
	for (const side of [-1, 1]) {
		edge([
			[side * 0.139, 1.48],
			[side * 0.134, 1.343],
			[side * 0.082, 1.245],
			[0, 1.195],
		]);
		for (let i = 0; i < 3; i++)
			pen.dot(side * 0.152, 1.366 + i * 0.035, 0.005, ink.trim);
	}
}

/** The round metal fitting on the chest has a raised edge and an eight-petalled boss. */
export function breastMirror(pen: Pen, _cut: TopCut, ink: Inks) {
	const disc = (r: number, petal = 0) =>
		Array.from({ length: 65 }, (_, j): Spot => {
			const a = (Math.PI * j) / 32;
			const radius = r + petal * Math.cos(a * 8);
			return [radius * Math.sin(a), 1.22 + radius * Math.cos(a)];
		});
	pen.area(disc(0.104), ink.trim);
	pen.line(disc(0.104), ink.line, 0.005);
	pen.area(disc(0.088), ink.fold);
	pen.line(disc(0.081), ink.trim, 0.003);
	pen.area(disc(0.05, 0.019), ink.trim);
	pen.area(disc(0.022), ink.line);
	pen.area(disc(0.015), ink.trim);
}

/** A repeated key pattern follows the hem, with diamonds woven into the field above. */
export function brocade(pen: Pen, cut: TopCut, ink: Inks) {
	const y = cut.hem + 0.016;
	for (const dy of [0, 0.079])
		pen.line(
			[
				[-0.5, y + dy],
				[0.5, y + dy],
			],
			ink.trim,
			0.005,
		);
	for (let i = -8; i < 8; i++) {
		const x = i / 16;
		pen.line(
			[
				[x, y + 0.013],
				[x, y + 0.066],
				[x + 0.048, y + 0.066],
				[x + 0.048, y + 0.03],
				[x + 0.018, y + 0.03],
				[x + 0.018, y + 0.048],
				[x + 0.031, y + 0.048],
			],
			ink.trim,
			0.005,
		);
		pen.line(
			[
				[x, y + 0.013],
				[x + 0.0625, y + 0.013],
			],
			ink.trim,
			0.005,
		);
	}
	for (let i = -5; i <= 5; i++)
		for (let j = 0; j < 8; j++) {
			const x = (i + (j % 2) * 0.5) / 10;
			const h = y + 0.17 + j * 0.164;
			pen.line(
				[
					[x, h + 0.046],
					[x - 0.028, h],
					[x, h - 0.046],
					[x + 0.028, h],
					[x, h + 0.046],
				],
				ink.light,
				0.0025,
			);
			pen.line(
				[
					[x, h - 0.009],
					[x, h + 0.009],
				],
				ink.trim,
				0.004,
			);
		}
}

/** A two-tone binding with arrowheads on the fronts of the long and short coats. */
export function wovenEdge(pen: Pen, cut: TopCut, ink: Inks) {
	for (const side of [-1, 1]) {
		const edge = cut.open!;
		const at = (d: number) => edge.map(([y, x]): Spot => [side * (x + d), y]);
		pen.area([...at(-0.01), ...at(0.042).reverse()], ink.trim);
		pen.line(at(0.048), ink.trim, 0.004);
		for (let y = cut.hem + 0.036; y < 1.45; y += 0.051) {
			const x = along(edge, y);
			pen.line(
				[
					[side * (x + 0.006), y],
					[side * (x + 0.02), y + 0.018],
					[side * (x + 0.034), y],
				],
				ink.line,
				0.004,
			);
		}
	}
}

/** Short, broad beard with the outer tufts curling up from both sides of the jaw. */
export function tiger(skull: Skull, locks: Solids): [number, P][] {
	const { chin, big, c } = skull;
	const tip = (x: number, drop: number): P => {
		const near = Math.min(0.036, x * big);
		const depth = skull.front(near, skull.jaw(near) + 0.006, 0)[2];
		return [c[0] + x * big, chin - drop * big, depth - 0.72 * (x * big - near)];
	};
	for (const s of [-1, 1])
		for (let i = 0; i < 5; i++) {
			const path = Array.from({ length: 8 }, (_, j): P => {
				const t = j / 7;
				const [x, y, z] = tip(
					0.044 + 0.009 * i + 0.029 * t,
					0.041 - 0.019 * i + 0.006 * Math.sin(t * 4) - 0.012 * t,
				);
				return [c[0] + s * (x - c[0]), y, z - 0.007 * t];
			});
			locks.lock(path, {
				wide: 0.024,
				thick: 0.018,
				root: 0.45,
				full: 1.6,
				strip: i,
				line: 0.4,
			});
		}
	return [
		[0, tip(0, 0.056)],
		[0.17, tip(0.024, 0.058)],
		[0.36, tip(0.052, 0.05)],
		[0.55, tip(0.073, 0.022)],
		[0.68, tip(0.08, -0.016)],
	];
}
