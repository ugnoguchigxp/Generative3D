import { hash, randomOf } from "../random";
import { checkVisit, regions, type DatePlace } from "./regions";

const kinds = [
	"lane",
	"row",
	"garden",
	"square",
	"edge",
	"court",
	"avenue",
	"fork",
] as const;
export type District = (typeof kinds)[number] | "bend";
const quarters = ["homes", "shops", "civic"] as const;
type Side = -1 | 1;
export type Site = DatePlace & {
	id: string;
	key: number;
	from: number;
	to: number;
	x: number;
	/** x = axis + localX. Subtract the camera base from the integer part before drawing. */
	axis: number;
	localX: number;
	z: number;
	heading: number;
	bend: number;
	y: number;
	rise: number;
	district: District;
	quarter: (typeof quarters)[number];
	open: Side;
	left: number;
	right: number;
	reference: boolean;
	frontage: number;
	colour: number;
};
const sinc = (x: number) => (x === 0 ? 1 : Math.sin(x) / x);
export function onSite(site: Site, s: number) {
	const t = s - site.from,
		half = (t * site.bend) / 2,
		angle = site.heading + half;
	const u = t / (site.to - site.from);
	return {
		s,
		x: site.axis + (site.localX + t * sinc(half) * Math.cos(angle)),
		z: site.z + t * sinc(half) * Math.sin(angle),
		y: site.y + (site.rise * (1 - Math.cos(Math.PI * u))) / 2,
		grade:
			(site.rise * Math.PI * Math.sin(Math.PI * u)) /
			(2 * (site.to - site.from)),
		heading: angle + half,
		bend: site.bend,
		district: site.district,
		open: site.open,
	};
}
export function gates(site: Site) {
	const { region, district, to, from, seen, reference } = site;
	if (district === "square" && region === "madrid") {
		const length = reference ? 129 : to - from - 16;
		const at = (to + from - length) / 2;
		return [at - 4, at + length + 4].map((s, i) => ({
			s,
			roof: seen >= 1860 || i === 1,
		}));
	}
	if (district === "court" && (region === "vienna" || region === "budapest")) {
		return [
			from + 7,
			...(region === "vienna" ? [(from + to) * 0.5] : []),
			to - 7,
		].map((s) => ({ s, roof: true }));
	}
	return [];
}
export function portico(site: Pick<Site, "region" | "district">) {
	return site.region === "madrid" && site.district === "lane";
}
/** Pair the straights about an arc. Each pair rejoins the axis, so the
 * next pair can take an independent side, radius and length. */
function plan(
	visit: DatePlace,
	seed: number,
	i: number,
	from: number,
	to: number,
	scale: number,
	frontage: number,
	colour: number,
) {
	const key = hash(seed, i, Math.floor(i / 2 ** 32));
	const r = randomOf(key, 71);
	// Snap lengths to a binary fraction before adding a multi-trillion-metre
	// address. The last frontage absorbs only the subdivision rounding.
	const snap = (n: number) => Math.round(n * 256) / 256;
	const span = to - from;
	// One or two frontages between bends. Planned avenues can keep a longer
	// sight line. Reserve space around both ends of the 129 m plaza.
	const plaza = i === 0 && visit.region === "madrid";
	const formal = visit.region === "london" || visit.region === "amsterdam";
	const pairs: number[] = [];
	let remaining = i !== 0 && span >= 800 && r() < 0.34 ? 5 : 4;
	while (remaining) {
		const count = plaza
			? 2
			: remaining > 1 && r() < (formal ? 0.58 : 0.26)
				? 2
				: 1;
		pairs.push(count);
		remaining -= count;
	}
	const weights = pairs.map((n) => n * (0.9 + 0.2 * r()));

	const total = weights.reduce((a, b) => a + b);
	const reserved = plaza ? 456 : 0;
	const sites: Site[] = [];
	const bag = [...kinds];
	for (let j = bag.length - 1; j > 0; j--) {
		const k = Math.floor(r() * (j + 1));
		[bag[j], bag[k]] = [bag[k]!, bag[j]!];
	}
	const { region, seen } = visit;
	const hill = region === "budapest" && seen === 1750;
	// Keep the wide reference plaza well clear of the turns.
	if (plaza) {
		const j = bag.indexOf("square");
		[bag[1], bag[j]] = [bag[j]!, bag[1]!];
	}
	// Two to four neighbouring streets share a character, even across a bend.
	const first = hash(key, 27) % quarters.length;
	let quarter = quarters[first]!;
	// .94 is 47/50. Carry its integral part exactly, accumulate the local
	// projections with no loss of precision, then translate just once.
	const origin = Math.trunc(from / 50) * 47;
	let x = ((from % 50) * 47) / 50,
		z = 0,
		y = 0,
		s = from,
		heading = 0,
		number = 0;
	function add(
		district: District,
		length: number,
		turn = 0,
		rise = 0,
		reference = false,
	) {
		const n = sites.length;
		const k = hash(key, n, 2);
		const rand = randomOf(k);
		const open = rand() < 0.5 && !portico({ region, district }) ? -1 : 1;
		const wide =
			region === "vienna" && seen === 1890
				? 28.5
				: region === "budapest" && seen === 1890
					? rand() < 0.5
						? 17
						: 22.75
					: 8 + 4 * rand();
		const width =
			district === "lane"
				? 2.05 + rand() * 0.55
				: district === "bend"
					? 5
					: district === "court"
						? 4.7 + rand() * 2
						: district === "square"
							? reference
								? 47
								: 12 + rand() * 6
							: district === "avenue"
								? wide
								: (3.1 + rand() * 1.1) * scale;
		const side = (sign: number) =>
			portico({ region, district })
				? sign === -1
					? 1.85
					: 6.5
				: sign === open && (district === "garden" || district === "edge")
					? district === "garden"
						? 12
						: 19
					: width;
		const site: Site = {
			...visit,
			id: i + "/" + n,
			key: k,
			from: s,
			to: s + length,
			x,
			axis: 0,
			localX: x,
			y,
			z,
			rise,
			heading,
			bend: turn / length,
			district,
			quarter,
			open,
			left: side(-1),
			right: side(1),
			reference,
			frontage:
				frontage *
				(quarter === "shops" ? 0.91 : quarter === "civic" ? 1.14 : 1),
			colour: (colour + quarters.indexOf(quarter) * 2) % 7,
		};
		sites.push(site);
		({ x, y, z, heading, s } = onSite(site, site.to));
	}
	for (const [part, count] of pairs.entries()) {
		quarter = quarters[(first + part) % quarters.length]!;
		const length =
			part === pairs.length - 1
				? to - s
				: plaza
					? reserved
					: 2 * snap((span * weights[part]!) / total / 2);
		const arc = snap(Math.min(19 + r() * 5, length * 0.122)),
			straight = length / 2 - 2 * arc;
		let lo = 0,
			hi = 1;
		for (let j = 0; j < 43; j++) {
			const a = (lo + hi) / 2;
			if (2 * straight * Math.cos(a) + 4 * arc * sinc(a) > 0.94 * length)
				lo = a;
			else hi = a;
		}
		const angle = ((lo + hi) / 2) * (r() < 0.5 ? -1 : 1);
		const height =
			region === "amsterdam"
				? 0
				: (hill ? Math.min(2.7, straight * 0.041) : 0.48) * (r() * 2 - 1);
		add("bend", arc, angle);
		for (const sign of [1, -1]) {
			if (sign < 0) add("bend", 2 * arc, -2 * angle);
			const fixed = plaza && part === 0 && sign === 1;
			const lengths = Array.from({ length: count }, () => 0.85 + r() * 0.3);
			const rest = straight - (fixed ? 145 : 0);
			if (fixed) lengths[1] = 0;
			const sum = lengths.reduce((a, b) => a + b);
			let assigned = 0;
			for (const [j, v] of lengths.entries()) {
				const n = number++;
				const district =
					bag[n] ?? (n === 8 ? (bag[7] === "fork" ? "garden" : "fork") : "row");
				const long = !v
					? 145
					: j === count - 1
						? straight - assigned
						: snap((rest * v) / sum);
				assigned += long;
				add(
					district,
					long,
					0,
					height === 0 ? 0 : (sign * height * long) / straight,
					!v,
				);
			}
		}
		add("bend", arc, angle);
	}
	for (const site of sites) {
		site.axis = origin;
		site.x = origin + site.localX;
	}
	return sites;
}
export function europeanTown(visit: DatePlace, seed: number) {
	checkVisit(visit);
	if (!Number.isSafeInteger(seed)) throw new RangeError("seed: safe integer");
	const key = hash(
		seed,
		Math.floor(seed / 2 ** 32),
		Object.keys(regions).indexOf(visit.region),
	);
	const city = randomOf(key, 13);
	const scale = 0.88 + city() * 0.38;
	const frontage = 0.83 + city() * 0.34;
	const colour = Math.floor(city() * 7);
	const boundary = (i: number) =>
		768 * i +
		(i === 0 ? 0 : 24 * ((hash(key, i, Math.floor(i / 2 ** 32), 19) % 7) - 3));
	const cache = new Map<number, Site[]>();
	function index(s: number) {
		if (!Number.isFinite(s) || Math.abs(s) > 2 ** 44)
			throw new RangeError("s: finite distance within ±2^44 m");
		const i = Math.floor(s / 768);
		return s < boundary(i) ? i - 1 : s >= boundary(i + 1) ? i + 1 : i;
	}
	function get(i: number) {
		const old = cache.get(i);
		if (old) return old;
		const sites = plan(
			visit,
			key,
			i,
			boundary(i),
			boundary(i + 1),
			scale,
			frontage,
			colour,
		);
		if (cache.size === 6) cache.delete(cache.keys().next().value!);
		cache.set(i, sites);
		return sites;
	}
	const siteAt = (s: number) => {
		const strip = get(index(s));
		return strip.find((a) => a.to > s) ?? strip[strip.length - 1]!;
	};
	return {
		seed,
		visit,
		boundary,
		siteAt,
		at: (s: number) => onSite(siteAt(s), s),
		range(from: number, to: number) {
			const end = index(to);
			const result: Site[] = [];
			for (let i = index(from); i <= end; i++)
				for (const site of get(i))
					if (site.to > from && site.from <= to) result.push(site);
			return result;
		},
		forget(s: number) {
			const a = index(s - 500) - 1,
				b = index(s + 960) + 1;
			for (const i of cache.keys()) if (i < a || i > b) cache.delete(i);
		},
		get held() {
			return cache.size;
		},
	};
}
export type EuropeanTown = ReturnType<typeof europeanTown>;
