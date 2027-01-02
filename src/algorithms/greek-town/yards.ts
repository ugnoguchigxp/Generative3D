/** A side street and its destination. v measures depth from the kerb, on either side. */
import { frame, quad, toned, type Of } from "../house/pieces";
import { randomOf } from "../random";
import {
	base,
	blue,
	clay,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	type Yard,
} from "./build";
import {
	fabric,
	flax,
	hanging,
	indigo,
	madder,
	myrtle,
	saffron,
} from "./craft";
import {
	landing,
	riser,
	stairStart,
	tread,
	type Branch,
	type District,
} from "./districts";
import { frieze } from "./ornament";
import { fitting } from "./plan";

function site(d: District, b: Branch, yard: Yard) {
	const { x, side } = b;
	const { z, y, half } = d.middle;
	const at = (v: number) => z + side * (half + v);
	const turn = side < 0 ? 0 : Math.PI;
	const low = (v: number, depth: number) => at(side < 0 ? v + depth : v);
	const block = (
		m: Of,
		u: number,
		h: number,
		v: number,
		w: number,
		height: number,
		depth: number,
	) => yard.box(m, x + u - w / 2, y + h, low(v, depth), w, height, depth);
	function floor(
		kind: "portico" | "agora" | "clay" | "mosaic",
		v: number,
		w: number,
		depth: number,
		h = 0,
	) {
		yard.pave(kind, x - w / 2, y + h, low(v, depth), w, depth);
	}
	const r = randomOf(d.seed, d.number, 783);
	return { x, y, at, turn, block, floor, r, b, yard };
}
type Site = ReturnType<typeof site>;

// The alley opens out behind the two houses into a paved court under a colonnade.
function court({ x, y, at, turn, block, floor, yard, r }: Site) {
	const { props, details, shape, slope } = yard;
	floor("clay", 0.32, 5.25, 10.05);
	floor("mosaic", 10.37, 5.6, 5.6);
	for (const s of [-1, 1])
		yard.pave(
			"portico",
			x + s * 5.5 - 2.7,
			y,
			Math.min(at(10.37), at(15.97)),
			5.4,
			5.6,
		);
	floor("portico", 15.97, 16.4, 3.96);
	const trim = r() < 0.5 ? red : blue;
	const columns = r() < 0.5 ? 5 : 6;
	block(cream, 0, 0, 19.3, 16.5, 4.32, 0.5);
	block(trim, 0, 0.64, 19.24, 16.5, 0.85, 0.07);
	for (const s of [-1, 1]) {
		block(base, s * 8, 0, 9.7, 0.38, 2.17, 9.6);
		block(stone, s * 8, 2.17, 9.7, 0.5, 0.18, 9.6);
		for (const v of [11.4, 14.1])
			props.push(fitting("hydria", x + 7.4 * s, y, at(v), turn));
	}
	for (let j = 0; j <= columns; j++)
		props.push(fitting("doric", x - 7.5 + (j * 15) / columns, y, at(16.7)));
	for (const u of [-5, 0, 5]) {
		block(wood, u, 0, 19.18, 2, 2.39, 0.15);
		details.push({
			piece: "door",
			x: x + u,
			y,
			z: at(19.17),
			turn,
			colour: trim === red ? "red" : "blue",
		});
	}
	frieze(shape, frame([x, y, at(16.3)], turn), columns, 15 / columns, 2.95, 1);
	block(cream, 0, 4.31, 19.3, 16.5, 0.68, 0.5);
	for (const dir of [-1, 1]) {
		block(wood, dir * 7.16, 0, 12.22, 0.65, 0.46, 2.72);
		block(stone, dir * 7.16, 0.46, 12.13, 0.76, 0.1, 2.91);
		hanging(
			shape,
			frame([x + dir * 7.67, y + 0.86, at(13.52)], (-dir * Math.PI) / 2),
			trim === blue ? indigo : madder,
			1.71,
			1.26,
			4,
		);
	}
	for (let j = -11; j <= 11; j++)
		block(wood, j * 0.71, 4.28, 16.04, 0.14, 0.16, 3.87);
	const front = at(15.9),
		rear = at(20.15);
	slope(
		clay,
		x - 8.42,
		Math.min(front, rear),
		16.84,
		4.25,
		y + (front < rear ? 4.45 : 5.25),
		y + (front < rear ? 5.25 : 4.45),
	);
	for (const j of [-1, 1]) {
		block(wood, 0, 2.94, 5 + j * 1.63, 5.93, 0.17, 0.18);
	}
	fabric(shape, frame([x, y, at(5)]), r() < 0.5 ? flax : madder, 3, (u, v) => [
		5.6 * (u - 0.5),
		3.11 - 0.41 * Math.sin(v * Math.PI),
		3.26 * (v - 0.5),
	]);
}

function outlook({ x, y, b, at, block, floor, turn, yard }: Site) {
	const v = landing(b),
		h = b.steps * riser;
	floor("agora", 0.32, 5, stairStart - 0.32);
	for (let j = 0; j < b.steps; j++) {
		const start = stairStart + j * tread,
			top = (j + 1) * riser;
		block(j % 2 ? stone : cream, 0, -0.06, start, 4.9, top + 0.06, tread);
		for (const s of [-1, 1])
			block(base, s * 2.62, -0.06, start, 0.39, top + 0.5, tread);
	}
	block(base, 0, -0.08, v, 17.8, h + 0.065, 8.6);
	floor("portico", v, 17.8, 8.6, h);
	for (const s of [-1, 1]) {
		for (const [u, start, w, depth] of [
			[8.61, v, 0.56, 8.6],
			[5.68, v, 6.25, 0.57],
		] as const) {
			block(base, s * u, h, start, w, 0.83, depth);
			block(stone, s * u, h + 0.83, start - 0.04, w + 0.08, 0.16, depth + 0.08);
		}
	}
	if (b.kind === "local") {
		// A walk along the parapet, below a single watchtower. No second gate across the road.
		block(base, 0, h, v + 8, 23.8, 1.32, 1.46);
		block(base, 0, -0.1, v + 8, 23.8, h + 0.1, 1.46);
		for (let j = -6; j <= 6; j++)
			block(stone, j * 1.8, h + 1.32, v + 8, 1, 0.84, 1.46);
		const tower = b.x % 2 ? 6 : -6;
		block(base, tower, 0, v + 9.46, 5.2, h + 6, 4.5);
		block(stone, tower, h + 5.85, v + 9.22, 5.58, 0.36, 4.98);
		for (const u of [-2, 0, 2])
			for (const depth of [9.64, 13.7])
				block(wood, tower + u, h + 6.2, v + depth, 0.2, 2.12, 0.2);
		for (const v0 of [9.55, 13.69]) {
			block(wood, tower, h + 7.94, v + v0, 5.8, 0.32, 0.31);
			block(dark, tower, h + 6.73, v + v0, 4.8, 0.11, 0.11);
			for (let k = -5; k <= 5; k++)
				block(wood, tower + k * 0.43, h + 6.2, v + v0, 0.075, 0.54, 0.11);
		}
		for (const s of [-1, 1])
			block(dark, tower + s * 1.87, h + 4.42, v + 9.44, 0.16, 1.13, 0.06);
		const front = at(v + 8.83),
			rear = at(v + 14.55),
			low = Math.min(front, rear);
		yard.slope(
			clay,
			x + tower - 3.13,
			low,
			6.26,
			2.86,
			y + h + 7.99,
			y + h + 9.26,
		);
		yard.slope(
			clay,
			x + tower - 3.13,
			low + 2.86,
			6.26,
			2.86,
			y + h + 9.26,
			y + h + 7.99,
		);
		for (const u of [-1.64, 1.64])
			hanging(
				yard.shape,
				frame([x + tower + u, y + h + 3.25, at(v + 9.1)], turn),
				madder,
				1.24,
				2.83,
				5,
			);
	} else {
		block(base, 0, h, v + 8, 17.8, 0.84, 0.56);
		block(stone, 0, h + 0.84, v + 7.96, 17.84, 0.16, 0.64);
		for (const s of [-1, 1]) {
			block(stone, s * 8, h, v + 2.47, 0.63, 0.43, 3.52);
			block(cream, s * 8, h + 0.43, v + 2.32, 0.77, 0.118, 3.82);
		}
	}
}

function weaving({ x, y, at, turn, block, floor, r, yard }: Site) {
	floor("clay", 0.32, 18.8, 11.48);
	const dyes = [saffron, indigo, madder, myrtle, flax];
	const start = Math.floor(r() * 5);
	block(cream, 0, 0, 11.25, 19, 3.52, 0.49);
	for (const s of [-1, 1]) {
		const u = 7 * s;
		for (const i of [-1, 1])
			for (const v of [1.4, 10.8])
				block(wood, u + 2.07 * i, 0, v, 0.16, 3.31, 0.17);
		for (const i of [-1, 1])
			block(wood, u + 2.07 * i, 3.12, 1.25, 0.19, 0.19, 9.9);
		fabric(
			yard.shape,
			frame([x + u, y, at(6.21)]),
			dyes[(start + s + 5) % 5]!,
			3,
			(a, b) => [
				4.38 * (a - 0.5),
				3.32 - 0.34 * Math.sin(a * Math.PI),
				9.92 * (b - 0.5),
			],
			14,
			8,
		);
		for (const v of [2.8, 5.7, 8.6]) {
			yard.pole(
				wood,
				[x + u, y, at(v)],
				[
					[0.68, 0],
					[0.84, 0.91],
					[0.75, 0.91],
					[0.75, 0.72],
				],
				16,
			);
			yard.pole(
				dyes[(start + Math.floor(v)) % 5]!,
				[x + u, y, at(v)],
				[
					[0.75, 0.77],
					[0, 0.77],
				],
				16,
			);
			yard.props.push(fitting("basket", x + u - s * 1.4, y, at(v), turn));
		}
	}
	block(wood, 0, 3.06, 10.57, 18.42, 0.16, 0.16);
	for (const u of [-8.8, -4.7, 0, 4.7, 8.8])
		block(wood, u, 3.06, 10.59, 0.14, 0.18, 0.78);
	block(red, 0, 3.36, 11.21, 19.06, 0.14, 0.58);
	block(stone, 0, 3.5, 11.1, 19.27, 0.13, 0.8);
	for (let j = -5; j <= 5; j++) {
		const height = 1.56 + r() * 1.12;
		hanging(
			yard.shape,
			frame([x + j * 1.59, y + 3.18 - height, at(10.51)], turn),
			dyes[(start + j + 5) % 5]!,
			1.41,
			height,
			1 + Math.floor(r() * 5),
			0.08,
		);
	}
}

function debate({ x, y, at, block, floor, r, yard }: Site) {
	floor("agora", 0.32, 19.4, 12);
	const rows = 4 + Math.floor(r() * 4);
	for (let j = 0; j < rows; j++) {
		const width = 9.3 + j * 1.67;
		block(base, 0, 0, 6.94 + j * 0.78, width, j * 0.37 + 0.33, 0.78);
		block(stone, 0, j * 0.37 + 0.33, 6.9 + j * 0.78, width + 0.05, 0.08, 0.82);
	}
	const end = 6.94 + rows * 0.78,
		h = 0.37 * rows + 0.04;
	block(base, 0, 0, end, 19, h, 4.24);
	for (let j = -3; j <= 3; j++)
		yard.props.push(fitting("doric", x + j * 2.9, y + h, at(end + 0.9)));
	frieze(yard.shape, frame([x, y + h, at(end + 0.49)]), 6, 2.9, 2.95, 1);
	for (let j = -6; j <= 6; j++)
		block(wood, j * 1.44, h + 4.21, end + 0.43, 0.18, 0.18, 3.88);
	block(cream, 0, h, end + 3.82, 18.6, 4.95, 0.42);
	for (const u of [-6, -3, 0, 3, 6]) {
		block(blue, u, h + 0.72, end + 3.8, 2.65, 2.48, 0.05);
		block(red, u, h + 0.83, end + 3.78, 2.45, 2.26, 0.04);
	}
	yard.slope(
		clay,
		x - 9.52,
		at(end + 4.61),
		19.04,
		4.53,
		y + h + 5.34,
		y + h + 4.39,
	);
	for (const s of [-1, 1]) {
		block(stone, s * 6.45, 0, 3.48, 1.9, 0.21, 1.9);
		block(cream, s * 6.45, 0.21, 3.63, 1.6, 0.91, 1.6);
		block(blue, s * 6.45, 1.12, 3.57, 1.72, 0.1, 1.72);
		block(stone, s * 6.45, 1.22, 3.5, 1.86, 0.19, 1.86);
		yard.props.push(
			fitting(
				s > 0 ? "orator" : rows % 2 ? "apollo" : "nike",
				x + s * 6.45,
				y + 1.41,
				at(4.43),
				-s * 0.47,
			),
		);
	}
}

// Clumps of overlapping leaves on the trellis and in the herb beds.
export function foliage(
	yard: Yard,
	x: number,
	y: number,
	z: number,
	scale: number,
	r: () => number,
) {
	const f = frame([x, y, z]);
	for (let i = 0; i < 14; i++) {
		const angle = r() * Math.PI * 2,
			c = Math.cos(angle),
			s = Math.sin(angle);
		const a = scale * (0.46 + r() * 0.58),
			w = a * 0.36;
		const h = (r() - 0.35) * scale;
		const leaves = surface(
			"leaves",
			toned([0.35, 0.466, 0.204], 0.64 + r() * 0.52),
		);
		const u = c * a * 0.52,
			v = s * a * 0.52;
		const q = [
			[0, 0, 0],
			[u - s * w, h * 0.58 + a * 0.12, v + c * w],
			[a * c, h, a * s],
			[u + s * w, h * 0.58 + a * 0.12, v - c * w],
		] as const;
		quad(yard.shape, f, q, leaves);
		quad(yard.shape, f, [q[3], q[2], q[1], q[0]], leaves);
	}
}
function vines({ x, y, at, block, floor, yard, r }: Site) {
	floor("agora", 0.32, 6.4, 11.4);
	const grape = surface("leaves", [0.295, 0.226, 0.216]);
	for (const s of [-1, 1]) {
		const u = s * 7.3;
		for (const i of [-1, 1]) {
			for (const v of [1.46, 4.53, 7.6, 10.67]) {
				block(wood, u + i * 2.16, 0, v, 0.17, 2.54, 0.17);
				const a = x + u + i * 2.16;
				yard.beam(
					dark,
					[a + i * 0.37, y, at(v)],
					[a + i * 0.1, y + 1.37, at(v + 0.07)],
					0.12,
					0.12,
				);
				yard.beam(
					dark,
					[a + i * 0.1, y + 1.37, at(v + 0.07)],
					[a - i * 0.52, y + 2.68, at(v + 0.36)],
					0.087,
					0.08,
				);
				foliage(yard, a - i * 0.12, y + 2.15, at(v + 0.14), 0.55, r);
			}
			block(dark, u + i * 2.16, 2.41, 1.08, 0.19, 0.16, 10.5);
		}
		for (let j = 0; j < 10; j++) {
			const v = 1.48 + j;
			block(wood, u, 2.54, v, 5, 0.13, 0.16);
			for (let i = -2; i <= 2; i++) {
				const a = x + u + i + (r() - 0.5) * 0.44;
				foliage(yard, a, y + 2.7, at(v), 0.85, r);
				if (r() < 0.39)
					for (let k = 0; k < 7; k++) {
						const theta = k * 2.4,
							wide = 0.014 * k;
						yard.pole(
							grape,
							[
								a + Math.sin(theta) * wide,
								y + 2.21 + 0.048 * k,
								at(v + Math.cos(theta) * wide),
							],
							[
								[0, 0],
								[0.067, 0.073],
								[0, 0.147],
							],
							6,
						);
					}
			}
		}
		yard.props.push(fitting("basket", x + u, y, at(2.43)));
	}
	block(base, 0, 0, 11.59, 27, 0.27, 2.26);
	for (const v of [11.59, 13.58]) block(stone, 0, 0.27, v, 27, 0.23, 0.27);
	block(
		surface("water", [0.196, 0.461, 0.464]),
		0,
		0.27,
		11.86,
		27,
		0.14,
		1.72,
	);
}

function packing({ x, y, at, block, floor, r, yard }: Site) {
	floor("clay", 0.32, 19.8, 12.3);
	for (const s of [-1, 1]) {
		const u = s * 7.17;
		const rows = 2 + Math.floor(r() * 3);
		for (const i of [-1, 1])
			for (const v of [2.04, 9.83])
				block(wood, u + 2 * i, 0, v, 0.21, v < 5 ? 3.58 : 4.06, 0.21);
		for (const i of [-1, 1]) {
			const a = x + u + 2 * i;
			yard.beam(
				dark,
				[a, y + 3.49, at(1.45)],
				[a, y + 4.12, at(10.74)],
				0.24,
				0.2,
			);
		}
		for (const v of [1.97, 9.86])
			block(wood, u, v < 5 ? 3.36 : 3.92, v, 5.13, 0.24, 0.23);
		for (const i of [-1, 1])
			hanging(
				yard.shape,
				frame([x + u + i * 1.52, y + 2.26, at(1.86)]),
				i < 0 ? indigo : madder,
				0.84,
				1.25,
				5,
			);
		yard.slope(clay, x + u - 2.65, at(10.79), 5.3, 9.37, y + 4.23, y + 3.59);
		for (let j = 0; j < rows; j++) {
			const v = 2.64 + j * 2.06;
			block(wood, u, 0, v, 4.53, 0.61, 1.34);
			for (const h of [0.12, 0.5])
				block(dark, u, h, v - 0.04, 4.65, 0.068, 1.42);
			for (let i = -3; i <= 3; i++)
				yard.props.push(
					fitting(
						"hydria",
						x + u + 0.59 * i,
						y + 0.61,
						at(v + 0.63),
						r() * 6.28,
					),
				);
		}
	}
	for (let j = -2; j <= 2; j++) {
		const u = 3.63 * j;
		block(base, u, 0, 11.7, 3.33, 0.37, 2.81);
		for (let k = -2; k <= 2; k++)
			yard.props.push(fitting("basket", x + u + k * 0.6, y + 0.37, at(12.6)));
	}
}

export function sideStreet(d: District, yard: Yard) {
	const b = d.branch;
	if (!b) return;
	const place = site(d, b, yard);
	if (b.steps) outlook(place);
	else if (b.kind === "court") court(place);
	else if (b.kind === "workshop") weaving(place);
	else if (d.polis === "athens") debate(place);
	else if (d.polis === "sparta") vines(place);
	else if (d.polis === "corinth") packing(place);
}
