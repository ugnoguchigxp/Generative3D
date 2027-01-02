import { smooth, type V } from "../vector";
import { forts } from "./forts";
import { built, quad, toned, turned, type Of } from "../house/pieces";
import { HOME, type Work } from "../landmark/kit";
import { stones } from "../landmark/tenshu";
import { landscape } from "./castle-grounds";
import { randomOf } from "../random";
import { builder, iron, soot, wood, type Builder } from "./build";
import { pine } from "./garden";
import {
	castleLayout,
	crossing as length,
	type CastleSite,
	type Court,
} from "./castle-layout";
import { defences, entranceCourt, parapet, paving } from "./castle-defence";
import {
	brass as gilt,
	gallery,
	garden,
	hall,
	lantern,
	palace,
	planting,
	maple,
	shrub,
	storehouse,
} from "./palace";
const road: Of = { stuff: "earth", tint: [0.68, 0.59, 0.467] };
/** Flat deck, through beams and pairs of raked braces down to each pile. */
function bridge(b: Builder, pick: () => number, length: number, depth = 7) {
	for (let i = 0; i < length * 4; i++) {
		const z = i * 0.25;
		b.box(-3.05, 3.05, -0.19, 0.025, z, z + 0.247, {
			...wood,
			tint: toned(wood.tint, 1.03 + 0.21 * pick()),
		});
	}
	for (const s of [-1, 1]) {
		const rail = b.here([s * 2.82, 0, 0]);
		rail.box(-0.18, 0.18, -0.62, -0.18, 0, length, soot);
		for (const y of [0.235, 0.56, 1.054])
			rail.box(-0.087, 0.087, y - 0.069, y + 0.069, 0, length, wood);
		for (let z = 0; z <= length; z += 2) {
			const w = z % 4 ? 0.093 : 0.173;
			rail.box(-w, w, -0.22, 1.24, z - w, z + w, wood);
			rail.box(
				-w - 0.03,
				w + 0.03,
				1.21,
				1.34,
				z - w - 0.03,
				z + w + 0.03,
				iron,
			);
			if (z % 4) continue;
			turned(
				rail.out,
				rail.f,
				[0, 1.34, z],
				[
					[0.17, 0],
					[0.12, 0.085],
					[0.182, 0.19],
					[0.06, 0.29],
					[0.012, 0.38],
				],
				gilt,
				10,
			);
			rail.box(-0.19, 0.19, -depth, -0.55, z - 0.19, z + 0.19, soot);
			if (s === 1) b.box(-3.09, 3.09, -0.87, -0.59, z - 0.16, z + 0.16, wood);
			for (const dz of [-1.72, 1.72])
				if (z + dz > 0 && z + dz < length)
					rail.bar([0, -2.42, z], [0, -0.51, z + dz], 0.2, 0.22, wood);
			rail.bar([0, -2.8, z], [-s * 2.08, -0.69, z], 0.21, 0.23, wood);
		}
	}
}

/** Distant foothills have a continuous surface even from above. */
function hills(b: Builder) {
	const at = (x: number, z: number): V => {
		const r = Math.max(Math.abs(x), Math.abs(z));
		const fold =
			0.45 * Math.cos(x / 133 + z / 95) +
			0.27 * Math.sin(x / 79 - z / 87) +
			0.19 * Math.cos(x / 28 + z / 31);
		return [x, -1 + smooth(796, 1490, r + 79 * fold) * (106 + 97 * fold), z];
	};
	for (let i = -58; i < 58; i++)
		for (let j = -58; j < 58; j++) {
			const x = i * 48,
				z = j * 48;
			if (Math.max(Math.abs(x), Math.abs(z)) < 730) continue;
			const a = at(x, z),
				p = at(x, z + 48),
				q = at(x + 48, z + 48),
				r = at(x + 48, z);
			if (Math.max(a[1], p[1], q[1], r[1]) <= -0.18) continue;
			const shade = smooth(-1, 114, a[1]);
			quad(b.out, b.f, [a, p, q, r], {
				stuff: "earth",
				tint: [0.38 - 0.15 * shade, 0.44 - 0.11 * shade, 0.27 + 0.02 * shade],
			});
		}
}

/** The lower ward has its own residence, garden, west range and service yards. */
function lowerWard(work: Work, c: Court) {
	const { left, right, front, back, lip, stair, entrance, side, east } = c;
	const b = builder(work.out, HOME);
	const x = (left + 10 + entrance - 18) / 2,
		z = lip + 14;

	const gap = entrance - 18 - x;
	hall(work, b.here([x + 2, 0, z]), Math.min(22, 2 * gap - 5), 10, "audience");
	hall(work, b.here([x - 15, 0, z + 7], Math.PI / 2), 18, 6.7, "quarters");
	gallery(b.here([x - 10, 0, z + 2]), 4.2, 3.31, "open");
	garden(
		b.here([x + 4, 0, front - 14]),
		Math.min(10, gap - 5),
		5.69,
		work.chance,
	);
	const wx = (left - side) / 2;
	for (let j = 0; j < 3; j++)
		storehouse(b.here([wx, 0, (j - 1) * 17], Math.PI / 2), 12, 6.4);
	// A covered guard station faces the approach. The east yard has its
	// own gate in the wall, with an uninterrupted lane between the stores.
	const guard = stair + 21;
	gallery(b.here([guard, 0, lip + 11]), 25, 5.4, "white");
	for (const sign of [-1, 1]) {
		parapet(work, b.here([guard + sign * 8.7, 0, front - 10]), 12);
		lantern(b.here([guard + sign * 2.67, 0, front - 11.2]));
	}
	hall(work, b.here([guard + 12, 0, front - 23]), 17, 8, "quarters");
	const stores = (east + right) / 2;
	const waist = (front + back) / 2 - 5;
	for (const dz of [waist - 32, waist - 16, waist + 16, waist + 32])
		storehouse(b.here([stores, 0, dz], -Math.PI / 2), 12.6, 6.5);
	for (let i = left + 23; i < right - 17; i += 19)
		if (Math.abs(i + 10) > 11) storehouse(b.here([i, 0, back + 7.64]), 14, 6.6);
	// Lanes and a changing rhythm of pines on both levels.
	paving(b.here([guard, 0, front - 6]), 3.65, front - lip - 20);
	paving(b.here([east + 5.88, 0, front - 9]), 2.6, front - back - 22);
	paving(
		b.here([left + 14, 0, back + 13], -Math.PI / 2),
		3.1,
		right - left - 26,
	);
	const plant = (x: number, y: number, z: number, h: number) => {
		const at = b.here([x, y, z]);
		pine(at, Math.floor(work.chance() * 4000), h);
		for (let k = 0; k < 4; k++)
			shrub(
				at.here([1.38 * Math.cos(k * 1.64), 0, 1.38 * Math.sin(k * 1.64)]),
				0.73 + work.chance() * 0.82,
				work.chance,
			);
	};
	for (const [px, pz] of [
		[left + 9, lip + 7],
		[x - 10, front - 11],
		[entrance - 18, front - 10],
		[entrance - 17, lip + 8],
		[stair + 7, front - 8],
		[guard - 10, front - 21],
		[right - 13, front - 17],
		[stores, front - 12],
		[left + 9, -lip - 2],
		[left + 11, back + 14],
	] as const)
		plant(px, 0, pz, 6.8 + work.chance() * 5.6);
	for (const [px, pz] of [
		[-side + 6, 1],
		[side - 12, -lip + 5],
		[side - 8, lip - 5],
		[east - 8, lip - 12],
		[side + 4, 0],
	] as const)
		plant(px, c.rise, pz, 6 + work.chance() * 4.6);
	const beds = work.chance;
	const high = b.here([0, c.rise, 0]);
	planting(high.here([side + 12, 0, lip - 13]), 7.56, 3.7, beds, true);
	planting(high.here([c.hallX + 6, 0, lip - 14]), 5.05, 2.6, beds);
	planting(high.here([side + 11, 0, lip - 2.85]), 7.85, 1.76, beds);
	maple(high.here([side + 9.47, 0, lip - 13]), 4.79, beds);

	for (const s of [-1, 1]) {
		const z0 = lip + (s > 0 ? 9 : 4);
		const span = s > 0 ? 9.56 : 14.34;
		planting(
			b.here(
				[stair + s * (c.stairWidth / 2 + 4.63), 0, z0 + span / 2],
				Math.PI / 2,
			),
			span,
			2.83,
			beds,
			s > 0,
		);
	}
	planting(b.here([entrance - 8, 0, lip + 6.65]), 23.6, 2.4, beds);
	planting(
		b.here([stair + 5.9, 0, front - 16.7], Math.PI / 2),
		15,
		2.6,
		beds,
		true,
	);
	planting(b.here([guard + 12, 0, front - 15.8]), 12, 2.01, beds);
	maple(b.here([stair - 12, 0, lip + 6.8]), 6.24, beds);
	maple(b.here([left + 17, 0, front - 9.1]), 5.81, beds);
	maple(b.here([guard + 7, 0, front - 15.6]), 5.2, beds);
}

function approach(b: Builder, c: Court) {
	const { entrance, turn, front, stair, lip, run, rise, hallX, hallZ } = c;
	paving(b.here([entrance, 0, front]), 3.89, front - turn + 1.98);
	paving(
		b.here([entrance + 1.96, 0, turn], -Math.PI / 2),
		3.89,
		stair - entrance,
	);
	paving(b.here([stair, 0, turn - 1.96]), 3.89, turn - lip - run - 1.96);
	paving(b.here([stair, rise, lip]), 3.84, 8.93);
	paving(
		b.here([stair + 1.94, rise, lip - 7], -Math.PI / 2),
		3.84,
		hallX - stair,
	);
	paving(b.here([hallX, rise, lip - 8.94]), 3.84, lip - hallZ - 16.91);
}

export function bailey(size: CastleSite, seed: number, moving?: V) {
	const c = castleLayout(size);

	const out = built(),
		surroundings = built();
	const chance = randomOf(seed, 403);
	const work = { out, chance, detail: 2 };
	const b = builder(out, HOME),
		outside = builder(surroundings, HOME);
	if (c.kind === "terrain") {
		forts(
			work,
			{ out: surroundings, chance: randomOf(seed, 412), detail: 1 },
			c,
			bridge,
			moving,
		);
		hills(outside);
		return { shape: out, surroundings, ...c };
	}
	const { entrance, front, lip, side, east, rise } = c;
	// The residence stands above the surrounding wards.
	stones(
		work,
		HOME,
		[(east - side) / 2, 0],
		side + east,
		lip * 2,
		rise,
		0.26,
		true,
	);
	b.box(-side, east, rise - 0.06, rise + 0.014, -lip, lip, {
		...road,
		tint: [0.702, 0.65, 0.538],
	});
	defences(work, c);
	entranceCourt(
		work,
		c,
		moving?.[0] === entrance && moving[1] === 0 && moving[2] === front,
	);
	approach(b, c);
	palace({ ...work, chance: randomOf(seed, 407) }, b, c);
	lowerWard({ ...work, chance: randomOf(seed, 408) }, c);
	const high = b.here([0, rise, 0]);
	// The long main residence occupies the ground south of the tower.
	const south = lip - 19;
	hall(work, high.here([0, 0, south]), 27, 10, "study");
	for (const sign of [-1, 1]) {
		const x = sign * 22;
		hall(work, high.here([x, 0, south - 1], Math.PI / 2), 16, 6.7, "quarters");
		gallery(high.here([x * 0.72, 0, south]), 6.8, 3, "open");
	}
	hall(work, high.here([0, 0, south - 16]), 28, 8, "quarters");
	gallery(high.here([8, 0, south - 8], Math.PI / 2), 8, 3, "open");
	for (const dz of [-14, -32]) {
		hall(work, high.here([side + 24, 0, dz]), 24, 9, "quarters");
		gallery(high.here([side + 17, 0, dz + 9], Math.PI / 2), 10, 3, "open");
		storehouse(high.here([east - 11, 0, dz]), 11, 6);
	}
	bridge(outside.here([entrance, 0, front]), chance, length);
	landscape(
		{ out: surroundings, detail: 1, chance: randomOf(seed, 412) },
		c,
		bridge,
	);
	hills(outside);
	return { shape: out, surroundings, ...c };
}
