/** A shot and a 24 m walk on the same terrace as the street. The eye and marks use world metres. */
import {
	centre,
	startOf,
	districtAt,
	landing,
	riser,
	district,
	type GreekTown,
	type StreetChoice,
} from "../../algorithms/greek-town";
import {
	createGreekStreets,
	type Stock,
	type streetMap,
} from "../../places/greek-town";
type Point = readonly [number, number, number];
/** Set x from distance or time. Looking several metres ahead softens the turns and the approaches to a slope. */
export function roadView(
	map: ReturnType<typeof streetMap>,
	x: number,
	direction: 1 | -1 = 1,
) {
	const a = map.axis(x);
	const b = map.axis(x + direction * 6.5);
	const n = districtAt(x);
	// Turn towards an opening while approaching it, and face the road again by the exit.
	if (n) {
		const d = map.at(n);
		const offset = (x - startOf(n) - (d.branch?.x ?? 32)) * direction;
		const glance = Math.max(0, 1 - Math.abs((offset + 5) / 15));
		const gaze = glance * glance * (3 - 2 * glance);
		const side =
			d.branch?.side ?? (d.quay && !d.grove && d.scene !== "square" ? 1 : -1);
		b.z +=
			side *
			gaze *
			(d.branch || d.grove
				? 3.8
				: d.scene === "landmark" && d.polis !== "thebes"
					? 2.8
					: d.scene === "square"
						? 1.9
						: 0.42);
		b.y += gaze * (d.branch?.steps ? 0.88 : 0.06);
	}
	return {
		eye: [x, a.y + 1.6, a.z] as Point,
		to: [b.x, b.y + 1.93, b.z] as Point,
	};
}
export function greekStage(t: GreekTown, choice: StreetChoice) {
	const d = district(t, choice.number, choice.scene);
	const z = d.middle.z + centre.z,
		y = d.middle.y,
		start = startOf(d.number);
	const at = (x: number, dz: number, h = 0): Point => [
		start + x,
		y + h,
		z + dz,
	];
	const { half } = d.middle,
		b = d.branch;
	const landmark = d.scene === "landmark";
	const gate = landmark && d.polis === "thebes";
	const pier = d.quay && (landmark || d.scene === "local");
	const side = b?.side ?? (pier ? 1 : -1);
	const reverse = d.number < 0 ? -1 : 1;
	const shops = d.lots.filter((l) => l.x > 16 && l.x < 48 && l.side < 0);
	const shop = shops[Math.floor((shops.length - (reverse < 0 ? 1 : 0)) / 2)];
	const stall = d.scene === "market" || d.scene === "homes";
	const cx = b?.x ?? (gate ? 29 : stall && shop ? shop.x : 32);
	const height = b ? b.steps * riser : 0;
	// Position the pair on the destination floor, or in front of a specific frontage.
	const depth = pier
		? 15.1 - d.middle.z
		: b?.steps
			? half + landing(b) + 3.97
			: b?.kind === "court"
				? half + 13.14
				: b?.kind === "workshop"
					? half + 5.58
					: b
						? half + (d.polis === "athens" ? 3.3 : 5.1)
						: d.scene === "square"
							? half + 1.37
							: d.scene === "garden"
								? half + (d.grove ? 10.13 : 1.15)
								: landmark && !gate
									? half + 0.72
									: stall
										? half * 0.29
										: 0;
	const dz = side * depth;
	const spot = (dx: number, v: number, h = 0) =>
		at(cx + dx, dz + side * v, height + h);
	const marks = pier
		? [spot(0, -1.24), spot(0, 1.24)]
		: [spot(-1.18, 0), spot(1.18, 0)];
	const shots = [-1, 1].map((sign) => {
		if (pier)
			return {
				eye: spot(1.05, sign * 3.36, 1.54),
				to: spot(0, -sign * 0.76, 1.42),
			};
		const distance = b?.steps
			? 4.33
			: b
				? 3.56
				: gate
					? 4.28
					: stall
						? 2.89
						: 3.27;
		const offset =
			b?.kind === "court"
				? -1.98
				: b?.steps && b.kind === "terrace"
					? 2.36
					: b
						? -2.26
						: stall
							? -half * 0.84
							: -2.12;
		return {
			eye: spot(sign * distance, offset, b?.steps ? 1.7 : 1.56),
			to: spot(-sign * 0.68, 0, 1.37),
		};
	});
	let entry = at(32 - 14 * reverse, -side * 1.7, 1.6);
	let target = at(cx, -half - 3.3, 2.29);
	if (gate) {
		entry = at(16.1, 0, 1.6);
		target = at(39, 0, 4.83);
	} else if (pier) {
		entry = at(cx - 12 * reverse, -1.58, 1.6);
		target = at(cx + 1, 15 - d.middle.z, 2.16);
	} else if (b?.kind === "court") {
		entry = at(cx + 0.97, side * (half + 7.54), 1.6);
		target = spot(-0.6, 3.72, 1.83);
	} else if (b) {
		entry = at(cx - reverse * (b.steps ? 7.6 : 4.8), -side * (half - 0.6), 1.6);
		target = spot(0, 0, height ? 1.32 : 1.72);
	} else if (stall && shop) {
		entry = at(
			cx - reverse * (d.scene === "market" ? 10.24 : 7.35),
			half - 0.73,
			1.6,
		);
		target = at(cx, shop.z - d.middle.z, d.scene === "market" ? 1.43 : 2.41);
	} else if (d.scene === "square") {
		entry = at(32 - 8 * reverse, half - 0.64, 1.6);
		target = at(32, -half - 5.29, 1.53);
	} else if (d.grove) {
		entry = at(32 + reverse * 1.7, half - 0.65, 1.6);
		target = spot(-reverse * 0.9, 1.6, 1.52);
	} else if (d.scene === "garden") {
		entry = at(32 - 12 * reverse, -half + 0.47, 1.6);
		target = at(34, -half - 4.5, 1.42);
	} else if (landmark) {
		target = at(
			34,
			d.polis === "sparta" ? -half - 6.9 : -half - 3.84,
			d.polis === "sparta" ? 1.43 : 2.25,
		);
	}
	return {
		name: d.name,
		entry,
		target,
		marks,
		shots,
		walk: [at(20, 0), at(44, 0)],
		// Interpolate x,z only. Sample map.floor on the path to follow every tread.
		approach: gate
			? ([at(20, 0), at(44, 0)] as const)
			: ([at(cx, 0), spot(0, 0)] as const),
	};
}
/** In a film, call focus before each shot, then subtract its origin from the x of the camera and actors. */
export async function createGreekStage(
	t: GreekTown,
	choice: StreetChoice,
	stock?: Stock,
) {
	const plan = greekStage(t, choice);
	const place = await createGreekStreets(t, stock, choice);
	const first = place.focus(plan.entry[0], plan.entry[2]);
	return { plan, place, origin: first.origin };
}
