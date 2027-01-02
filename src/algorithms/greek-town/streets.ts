import { frame, quad, toned, sheet, corner } from "../house/pieces";
import { randomOf } from "../random";
import { unit, smooth, type V } from "../vector";
import {
	base,
	stone,
	clay,
	cream,
	dark,
	red,
	wood,
	blue,
	surface,
	workshop,
	type Yard,
} from "./build";
import {
	breaks,
	roadAt,
	profiles,
	span,
	type District,
	type Polis,
} from "./districts";
import { hanging, indigo, madder } from "./craft";
import { face } from "./ornament";
import { landmarks } from "./sites";
import { pavement } from "./floors";
import { fitting } from "./plan";

const origin = frame([0, 0, 0]);
const turf = surface("leaves", [0.509, 0.536, 0.295]);
const soil = surface("earth", [0.733, 0.621, 0.439]);

function ground(d: District, yard: Yard, near: boolean) {
	const { shape } = yard;
	// A straight-edged paving sheet between successive cross sections. Both sides meet the soil at the same grade.
	for (let k = 1; k < breaks.length; k++) {
		const x = breaks[k - 1]!,
			end = breaks[k]!;
		const a = roadAt(d, x),
			b = roadAt(d, end);
		const at = (u: number, v: number, s: number): V => [
			u,
			roadAt(d, u).y + v,
			s,
		];
		const left = a.z - a.half,
			right = a.z + a.half,
			leftEnd = b.z - b.half,
			rightEnd = b.z + b.half;
		if (near) {
			const floor = pavement("street", x, 0, -3, end - x, 6);
			const { position: p, normal } = floor.mesh;
			for (let j = 0; j < p.length; j += 3) {
				const h = roadAt(d, x + (end - x) / 2 + p[j]!);
				p[j + 1]! += h.y;
				p[j + 2] = h.z + (h.half * p[j + 2]!) / 3;
				if (normal[j + 1]) {
					const n = unit([
						(normal[j + 1]! * (a.y - b.y)) / (end - x),
						normal[j + 1]!,
						0,
					]);
					normal[j] = n[0];
					normal[j + 1] = n[1];
				}
			}
			yard.result.floors.push(floor);
		} else
			quad(
				shape,
				origin,
				[
					at(x, 0, left),
					at(x, 0, right),
					at(end, 0, rightEnd),
					at(end, 0, leftEnd),
				],
				stone,
			);
		const edge = d.quay ? 9.82 : 46;
		const ground = d.polis === "sparta" ? turf : soil;
		quad(
			shape,
			origin,
			[
				at(x, -0.015, -46),
				at(x, -0.015, edge),
				at(end, -0.015, edge),
				at(end, -0.015, -46),
			],
			ground,
		);
		for (const s of [-1, 1]) {
			const z = a.z + s * a.half,
				last = b.z + s * b.half;
			const u = s < 0 ? -0.32 : 0;
			quad(
				shape,
				origin,
				[
					at(x, 0.009, z + u),
					at(x, 0.009, z + u + 0.32),
					at(end, 0.009, last + u + 0.32),
					at(end, 0.009, last + u),
				],
				base,
			);
		}
	}
	if (d.quay) {
		yard.box(
			surface("water", [0.161, 0.439, 0.526]),
			0,
			-2,
			9.8,
			span,
			1.3,
			392,
		);
	}
	// Sample a common relief across the joins. Fade into the level ends of the original grid.
	const i = d.number > 0 ? d.number - 1 : d.number;
	const rise = profiles[d.polis].rock;
	const terrain = surface("earth", [0.51, 0.53, 0.341]);
	for (const side of [-1, 1]) {
		if (side === 1 && d.quay) continue;
		const altitude = (x: number, b: number) => {
			const k = span * i + x,
				ramp = smooth(0, 27, Math.abs(k));
			const h = roadAt(d, x).y;
			const u = k * 0.043 + side * 12,
				v = b * 0.037 + Math.sin(u * 0.6) * 0.92;
			const erosion =
				0.19 * Math.sin(u + v) +
				0.165 * Math.cos(0.73 * u - 2.86 * v) +
				0.062 * Math.sin(2.19 * u + 5.4 * v) +
				0.034 * Math.sin(7.14 * u - 3.11 * v);
			return (
				h -
				0.015 +
				ramp *
					smooth(43, 122, b) *
					(1 - smooth(161, 258, b)) *
					(0.59 + erosion) *
					rise
			);
		};
		const columns = 17;
		for (let k = 0; k <= 40; k++) {
			const b = 46 + k * 6;
			for (let j = 0; j < columns; j++) {
				const x = j * 4,
					h = altitude(x, b);
				const n = unit([
					altitude(x - 1, b) - altitude(x + 1, b),
					2,
					side * (altitude(x, b - 1) - altitude(x, b + 1)),
				]);
				const a = corner(shape, origin, [x, h, b * side], n, terrain, [x, b]);
				if (!k || !j) continue;
				const prev = a - columns;
				if (side > 0) shape.index.push(prev - 1, a - 1, a, prev - 1, a, prev);
				else shape.index.push(prev - 1, a, a - 1, prev - 1, prev, a);
			}
		}
	}
}

const facing = (side: number) => (side > 0 ? Math.PI : 0);
export function streetHouse(d: District, index: number) {
	const yard = workshop();
	frontages(d, yard, true, index);
	const { x, y, z, side } = d.lots[index]!;
	return { ...yard.result, front: { x, y, z, turn: facing(side) } };
}
function frontages(d: District, yard: Yard, near: boolean, only?: number) {
	const { shape, details, box, slope, props } = yard;
	// The original lot number seeds the upper storey and the things by the door.
	for (const index of only === undefined ? d.lots.keys() : [only]) {
		const lot = d.lots[index]!;
		const { x, z, y, width, height, side, trade, tile } = lot;
		const r = randomOf(d.seed, d.number, index, 865);
		const turn = facing(side);
		const f = frame([x, y, z], turn);
		const { block } = face(shape, f),
			half = width / 2;
		const rough = d.polis === "sparta" || d.polis === "thebes";
		const lime = d.quay || d.polis === "athens";
		const wash = surface(
			"plaster",
			toned(
				lime ? cream.tint : rough ? [0.8, 0.712, 0.57] : [0.872, 0.764, 0.634],
				0.77 + 0.23 * r(),
			),
		);
		const trim = r() < (lime ? 0.79 : 0.23) ? blue : red;
		const roof = surface("clay", toned(clay.tint, 0.85 + r() * 0.27));
		const depth = 6.5 + r() * 2;
		const bottom = side < 0 ? z - depth : z;
		const h = height;
		const pad = x < 16 || x > 48 ? 1.37 : 0.25;
		block(base, -half, -pad, -depth, width, pad + 0.48, depth);
		if (trade && near) {
			block(wash, -half, 0.48, -depth, width, h - 0.48, depth - 2.82);
			block(dark, -half, 0.48, -2.83, width, 2.49, 0.07);
			for (const s of [-1, 1]) {
				block(wash, s < 0 ? -half : 3.02, 0.48, -2.8, half - 3.02, 2.59, 2.8);
				block(wood, s * 2.97 - 0.09, 0, -0.11, 0.18, 3.15, 0.23);
			}
			block(wash, -half, 3, -2.83, width, h - 3, 2.83);
			block(wood, -1.09, 0, -0.45, 3.78, 0.82, 0.76);
			block(dark, -1.14, 0.82, -0.51, 3.87, 0.057, 0.87);
			for (const h of [0.788, 1.662])
				block(wood, -2.685, h, -2.766, 5.37, 0.08, 0.59);
			details.push({ piece: trade, x, y, z, colour: "wood", turn });
		} else block(wash, -half, 0.48, -depth, width, h - 0.48, depth);
		block(trim, -half, h - 0.31, -depth - 0.04, width, 0.105, depth + 0.092);
		block(
			wood,
			-half - 0.04,
			h - 0.15,
			-depth - 0.11,
			width + 0.08,
			0.16,
			depth + 0.23,
		);
		if (tile) {
			const w = width + 0.16;
			slope(
				roof,
				x - w / 2,
				bottom - 0.28,
				w,
				depth / 2 + 0.28,
				y + h + 0.08,
				y + h + 1.29,
				near,
			);
			slope(
				roof,
				x - w / 2,
				bottom + depth / 2,
				w,
				depth / 2 + 0.28,
				y + h + 1.29,
				y + h + 0.08,
				near,
			);
			for (const s of [-1, 1]) {
				const g = frame(
					[x + s * (half - 0.02), y + h, bottom + depth / 2],
					(s * Math.PI) / 2,
				);
				sheet(
					shape,
					g,
					[
						[-depth / 2, 0],
						[depth / 2, 0],
						[0, 1.25],
					],
					[],
					0,
					wash,
				);
			}
		} else {
			box(
				soil,
				x - half - 0.1,
				y + h,
				bottom - 0.15,
				width + 0.2,
				0.18,
				depth + 0.3,
			);
			for (const s of [-1, 1])
				box(
					wash,
					x - half,
					y + h + 0.17,
					bottom + (s > 0 ? depth - 0.15 : 0),
					width,
					0.34,
					0.15,
				);
		}
		if (lot.porch) {
			const front = z - side * 2.19;
			const w = width - 0.36;
			yard.pave("portico", x - w / 2, y, side < 0 ? z : z - 2.73, w, 2.73);
			for (let k = -1; k <= 1; k++)
				props.push(fitting("doric", x + k * (w / 2 - 0.48), y, front));
			block(stone, -w / 2, 2.95, 1.79, w, 0.31, 0.8);
			block(blue, -w / 2, 3.15, 1.77, w, 0.09, 0.86);
			for (let j = 0; j < 8; j++)
				block(wood, -w / 2 + ((j + 0.41) * w) / 8, 3.24, 0, 0.12, 0.16, 2.73);
			slope(
				roof,
				x - w / 2,
				side < 0 ? z : z - 2.84,
				w,
				2.84,
				y + (side < 0 ? 3.76 : 3.42),
				y + (side < 0 ? 3.42 : 3.76),
				near,
			);
		}
		if (!near) continue;
		// Bonded stone plinths, painted courses and projecting upper storeys.
		if (!trade && rough) {
			const plinth = 0.78 + r() * 0.72;
			block(
				base,
				-half,
				0.472,
				-depth - 0.021,
				width,
				plinth - 0.472,
				depth + 0.049,
			);
			block(stone, -half, plinth, -depth - 0.037, width, 0.105, depth + 0.09);
		}
		if (h > 5) {
			block(trim, -half, 3.13, 0, width, 0.12, 0.048);
			if (d.polis === "corinth" || r() < 0.29) {
				const w = Math.min(width - 0.68, 6.6);
				block(wood, -w / 2, 3.16, 0, w, 0.16, 1.04);
				for (let j = -3; j <= 3; j++)
					block(dark, (j * w) / 6.6 - 0.053, 2.98, 0, 0.106, 0.18, 1.1);
				for (let j = 0; j <= 12; j++)
					block(
						wood,
						-w / 2 + 0.08 + (j * (w - 0.16)) / 12,
						3.3,
						0.87,
						0.072,
						0.78,
						0.073,
					);
				block(wood, -w / 2, 4.04, 0.81, w, 0.104, 0.17);
				for (const s of [-1, 1])
					block(wood, s * (w / 2 - 0.08), 4.04, 0, 0.101, 0.104, 0.96);
				const cloth = r() < 0.47 ? indigo : madder;
				hanging(
					shape,
					frame([x, y + 3.41, z - side * 1.05], turn),
					cloth,
					1.69,
					0.72,
					2 + Math.floor(r() * 4),
				);
			}
		}
		const detail = (
			piece: "door" | "shutter" | "drying" | "herbs" | "shelf",
			dx: number,
			up: number,
			dz: number,
		) =>
			details.push({
				piece,
				x: x + dx,
				y: y + up,
				z: z - side * dz,
				turn,
				colour:
					piece === "shutter" || piece === "herbs" || piece === "shelf"
						? "wood"
						: trim === blue
							? "blue"
							: "red",
			});
		if (!trade) {
			const doorX = (r() - 0.5) * (width - 4.5);
			block(dark, -side * doorX - 1, 0, 0.001, 2, 2.44, 0.061);
			detail("door", doorX, 0, 0.069);
			const edge = doorX > 0 ? -1 : 1;
			detail("shutter", edge * (half - 1.35), 1.43, 0.014);
			if (x >= 16 && x <= 48) {
				detail(index % 2 ? "herbs" : "shelf", edge * (half - 1.49), 0.01, 0.21);
				props.push(
					fitting("hydria", x - edge * (half - 0.56), y, z - side * 0.46, turn),
				);
			}
		}
		if (h > 5) {
			for (let j = -1; j <= 1; j++)
				detail("shutter", j * width * 0.309, 3.68, 0.018);
			if (index % 2 && d.polis !== "corinth") detail("drying", 0, 3.31, 0.16);
		}
		for (let j = 0; j < Math.floor(width / 0.67); j++)
			block(wood, -half + 0.24 + j * 0.67, h - 0.223, -0.17, 0.11, 0.13, 0.49);
	}
}

export function neighbourhood(d: District, near = true) {
	const yard = workshop();
	ground(d, yard, near);
	frontages(d, yard, near);
	landmarks(d, yard);
	const { box, slope } = yard;
	const random = randomOf(d.seed, d.number, 812);
	for (const s of [-1, 1]) {
		if ((d.quay && s > 0) || (d.grove && s < 0)) continue;
		for (let j = 0; j < 7; j++) {
			const x = 4.6 + j * 9.1,
				a = roadAt(d, x);
			if (
				d.scene === "landmark" &&
				d.polis === "thebes" &&
				Math.abs(x - 39) < 6
			)
				continue;
			if (
				(d.polis === "sparta" && random() < 0.72) ||
				(d.scene === "garden" && j % 2)
			)
				continue;
			if (
				d.branch?.side === s &&
				(d.branch.steps ||
					(d.branch.kind === "court" && Math.abs(x - d.branch.x) < 13))
			)
				continue;
			const z = a.z + s * (26 + random() * 3) - (s < 0 ? 9 : 0);
			const h =
				a.y +
				3.82 +
				random() *
					(d.polis === "sparta" ? 1.23 : d.polis === "corinth" ? 4.47 : 3.34);
			const foot = d.polis === "thebes" ? 1.68 : 0.67;
			const trim = d.quay || d.polis === "athens" ? blue : red;
			const tone = surface(
				"plaster",
				toned(cream.tint, 0.73 + random() * 0.27),
			);
			box(base, x - 4.34, a.y - 1.89, z, 8.68, 1.89 + foot, 9);
			box(tone, x - 4.34, a.y + foot, z, 8.68, h - a.y - foot, 9);
			box(trim, x - 4.36, h - 0.31, z - 0.02, 8.72, 0.14, 9.04);
			const front = z + (s > 0 ? 0 : 9);
			const { block } = face(
				yard.shape,
				frame([x, a.y, front], s > 0 ? Math.PI : 0),
			);
			const shift = h - a.y < 4.4 ? -1.45 : 0;
			block(wood, shift - 0.79, 0, 0, 1.58, 2.27, 0.05);
			block(stone, shift - 0.97, 2.27, 0, 1.94, 0.16, 0.21);
			for (const u of [-0.76, 0.64])
				block(stone, shift + u, 0, 0, 0.12, 2.27, 0.13);
			slope(clay, x - 4.44, z - 0.3, 8.88, 4.8, h + 0.07, h + 1.46, false);
			slope(clay, x - 4.44, z + 4.5, 8.88, 4.8, h + 1.46, h + 0.07, false);
			for (const dx of [-2.9, 0, 2.9]) {
				block(wood, dx - 0.63, h - a.y - 1.84, 0, 1.26, 0.12, 0.15);
				box(
					dark,
					x + dx - 0.52,
					h - 1.72,
					z + (s > 0 ? -0.06 : 8.99),
					1.04,
					1.09,
					0.07,
				);
			}
			if (near && d.polis === "thebes" && j % 3 === 0) {
				const stonework = surface("ashlar", [0.643, 0.591, 0.5]);
				box(stonework, x - 4.4, a.y - 0.72, front - s * 4.73, 8.8, 2.63, 1.22);
				for (let k = -3; k <= 3; k++)
					box(
						stonework,
						x + k * 1.26 - 0.39,
						a.y + 1.91,
						front - s * 4.73,
						0.78,
						0.79,
						1.22,
					);
			}
		}
	}
	return yard.result;
}

/** The skyline follows the observer, beyond the belt of full-sized hills. */
export function skyline(polis: Polis) {
	const { shape, result } = workshop();
	const rock = profiles[polis].rock;
	// A distant apron beyond the cut terrain remains below both town and harbour.
	quad(
		shape,
		origin,
		[
			[-420, -2.4, -420],
			[-420, -2.4, 420],
			[420, -2.4, 420],
			[420, -2.4, -420],
		],
		turf,
	);
	for (let i = 0; i < 320; i++) {
		const p = (j: number, k: number): V => {
			const a = (j * Math.PI) / 160,
				u = Math.cos(a),
				v = Math.sin(a);
			const sea = polis === "syracuse" && v > 0.1;
			const h = sea ? 0.07 + 0.36 * Math.max(0, Math.cos(9 * a)) : 1;
			const peak =
				rock *
				(1.04 +
					0.26 * Math.cos(a * 7) +
					0.17 * Math.sin(a * 16) +
					0.07 * Math.cos(a * 46) +
					0.04 * Math.sin(a * 87)) *
				h;
			const radius = [230, 308, 377][k]!;
			return [
				radius * u,
				k === 0 ? -4 : k === 1 ? peak : peak * 1.05 + 7 * Math.cos(18 * a),
				radius * v,
			];
		};
		for (const j of [0, 1])
			quad(
				shape,
				origin,
				[p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)],
				surface("leaves", [0.341, 0.419, 0.345]),
			);
	}
	return result;
}
