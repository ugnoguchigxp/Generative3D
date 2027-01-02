/** A run of open-ended Edo blocks, addressed without generating the road up to them. */
import {
	edoStreet,
	lanePoint,
	walkable,
	wares,
	type Holding,
	type Street,
} from "../edo";
import { counted } from "../limits";
import { hash, randomOf } from "../random";

export const span = 60;
export const half = span / 2;

/** Avoid losing the upper words of a signed address to the 32-bit random keys. */
export function address(n: bigint) {
	const words: number[] = [];
	let value = n < 0n ? -n : n;
	do {
		words.push(Number(value & 0xffffffffn));
		value >>= 32n;
	} while (value);
	return [Number(n < 0n), words.length, ...words];
}

export type Edition = "edo-walk-1" | "edo-walk-2";
export const current: Edition = "edo-walk-2";

function streetAt(index: bigint, seed: number) {
	counted("land", seed, 0, 0xffffffff);
	if (index === 0n) return edoStreet({ long: span }, seed);
	const key = hash(seed, ...address(index), 1);
	const pick = randomOf(key, 2);
	// Neighbouring blocks often share trades, but have their own parcel boundaries.
	const group = (index - (index & 3n)) / 4n;
	const market = randomOf(seed, ...address(group), 3)() < 0.55;
	const district = pick() < 0.81 === market ? "market" : "craft";
	return edoStreet(
		{
			long: span,
			district,
			frontage: 8 + Math.floor(pick() * 5),
			deep: 26 + Math.floor(pick() * 17),
			opposite: 26 + Math.floor(pick() * 17),
			focus:
				pick() < (district === "market" ? 0.16 : 0.58)
					? "closed"
					: pick() < 0.5
						? "paper"
						: "silk",
		},
		key,
	);
}

/** Keep the entry district recognisable. Away from it, leave intervals without a
 * landmark, and never put the same landmark in two adjoining blocks. */
function feature(index: bigint, seed: number): Holding["landmark"] {
	const kind = (i: bigint) => {
		if (i === 0n) return "watch";
		if (i === -1n) return "shrine";
		if (i === 1n) return "kura";
		return (["watch", "kura", "shrine", "kura", undefined] as const)[
			hash(seed, ...address(i), 13) % 5
		];
	};
	const here = kind(index);
	return here === kind(index + (index < 0n ? 1n : -1n)) ? undefined : here;
}

export function edoBlock(
	index: bigint,
	seed: number,
	edition: Edition = current,
) {
	const street = streetAt(index, seed);
	if (edition === "edo-walk-1") return street;
	const pick = randomOf(seed, ...address(index), 14);
	const kind = feature(index, seed);
	if (kind) {
		const side = index === 0n ? 1 : pick() < 0.5 ? 1 : -1;
		const target = index === 0n ? 10 : (pick() - 0.5) * 34;
		const lot = street.lots
			.filter((l) => l.face === side && l.centre !== 0)
			.sort(
				(a, b) => Math.abs(a.centre - target) - Math.abs(b.centre - target),
			)[0]!;
		lot.landmark = kind;
		lot.shops = [];
	}
	// Offer all eight trades at the starting point. Elsewhere, neighbouring
	// streets share a speciality, with an occasional shop from outside it.
	type Trade = keyof typeof wares;
	const mixes: Trade[][] = [
		["produce", "rice", "soba", "sake"],
		["pottery", "umbrella", "soba"],
		["rice", "sake", "pottery"],
		["umbrella", "produce", "pottery", "sake"],
	];
	const group = (index - (index & 1n)) / 2n;
	const all = Object.keys(wares) as Trade[];
	const bag =
		index === 0n
			? all
			: mixes[hash(seed, ...address(group), 15) % mixes.length]!;
	for (let i = bag.length - 1; i > 0; i--) {
		const j = Math.floor(pick() * (i + 1));
		[bag[i], bag[j]] = [bag[j]!, bag[i]!];
	}
	const stores = street.lots
		.flatMap((lot) => lot.shops.map((shop) => ({ lot, shop })))
		.filter(({ lot }) => index !== 0n || lot !== street.focus)
		.sort((a, b) => Math.abs(a.lot.centre) - Math.abs(b.lot.centre));
	let used = 0;
	const fill = street.values.district === "market" ? 0.75 : 0.5;
	for (const { shop } of stores) {
		if (used >= bag.length && pick() > (shop.trade === "closed" ? 0.27 : fill))
			continue;
		shop.trade =
			used === bag.length && index !== 0n && pick() < 0.45
				? all[Math.floor(pick() * all.length)]!
				: bag[used % bag.length]!;
		used++;
		if (shop.trade === "produce" || shop.trade === "soba")
			shop.eaves = 3.3 + pick() * 0.3;
		if (shop.trade === "sake") shop.eaves = 5.2 + pick() * 0.35;
	}
	for (const lot of street.lots) {
		lot.props = lot.props.filter(
			(p) =>
				p.name === "edo-bucket" ||
				p.name === "edo-pail" ||
				lot.shops.some(
					(s) =>
						(s.trade === "paper" || s.trade === "silk") &&
						Math.abs(p.at[0] - s.x) < s.wide / 2,
				),
		);
	}
	return street;
}

/** The old shoulder clearance at a dead end only opens on the continuous road. */
export function onFoot(plan: Street, x: number, z: number) {
	if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > half)
		return false;
	return Math.abs(z) <= plan.values.road / 2 - 1.46 || walkable(plan, x, z);
}

export type Course = "mixed" | "shops" | "wells";
export type Step = { x: number; z: number };

/** Choose a gate in the middle of a block. Return to the street before its end. */
export function stroll(
	plan: Street,
	index: bigint,
	course: Course,
	seed: number,
	dir: 1 | -1,
) {
	const pick = randomOf(seed, ...address(index), 4);
	const lots = plan.lots.filter((lot) => Math.abs(lot.centre) < half - 10);
	const lot = lots[Math.floor(pick() * lots.length)]!;
	const [x, , z] = lanePoint(lot, -11.24);
	const steps: Step[] = [{ x: -dir * half, z: 0 }];
	const visit = course === "wells" || (course === "mixed" && pick() < 0.38);
	if (visit) {
		steps.push({ x, z: 0 }, { x, z }, { x, z: 0 });
	} else {
		const side = pick() < 0.5 ? 1 : -1;
		steps.push(
			{ x: -dir * 14, z: side * (0.6 + pick() * 1.4) },
			{ x: dir * 12, z: -side * (0.6 + pick() * 1.4) },
		);
	}
	steps.push({ x: dir * half, z: 0 });
	return steps;
}
