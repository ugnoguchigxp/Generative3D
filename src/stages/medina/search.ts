import {
	adjacent,
	directions,
	size,
	district,
	keyOf,
	landmarkOf,
	offset,
	opposite,
	origin,
	world,
	type Address,
	type Block,
	type World,
} from "../../algorithms/medina/district";
import { type At } from "../../algorithms/medina/ground";
import { lengthOf, pathIn } from "../../algorithms/medina/walk";
import { landmarks, sites, type Kind, type Site, type Spot } from "./ground";
import { medinaSetting } from "./plan";

export type Request = {
	kind: Kind;
	people?: number;
	entrances?: 1 | 2;
	handoff?: boolean;
	water?: boolean;
	distance?: number;
	shots?: string[];
	seats?: boolean;
	prefer?: "basin" | "through";
};
type Scope =
	| { mode: "city" | "worlds" }
	| { mode: "fixed"; site: Site }
	| { mode: "near"; metres: number; point: At };
type Candidate = { world: World; site: Site; score: number; metres?: number };
type Node = { at: Address; entry: At; cost: number; id: string };
type Nearby = {
	open: Map<string, Node>;
	seen: Set<string>;
	pending: Map<string, { spot: Spot; metres: number }>;
	returned: Set<string>;
};
function localSearch(start: Address, point: At): Nearby {
	return {
		open: new Map([
			["start", { at: start, entry: point, id: "start", cost: 0 }],
		]),
		seen: new Set(),
		pending: new Map(),
		returned: new Set(),
	};
}
/** A site may be reached more quickly from a different gate. Commit its distance only
 * after the cheapest unvisited gate is farther away. */
function* nearby(w: World, state: Nearby, radius: number, kind: Kind) {
	const { open, seen, pending, returned } = state;
	while (open.size) {
		let next: Node | undefined;
		for (const n of open.values()) if (!next || n.cost < next.cost) next = n;
		const { at, cost, entry, id } = next!;
		seen.add(id);
		open.delete(id);
		const b = district(w, at);
		const distance = (p: At) => {
			const path = pathIn(b, entry, p);
			return path ? cost + lengthOf(path) : Infinity;
		};
		for (const spot of sites(b)) {
			if (spot.site.part !== kind) continue;
			const key = keyOf(at) + "/" + spot.site.plot;
			if (returned.has(key)) continue;
			const metres = distance(spot.centre);
			if (metres <= radius && metres < (pending.get(key)?.metres ?? Infinity))
				pending.set(key, { spot, metres });
		}
		for (const d of Object.keys(directions) as (keyof typeof directions)[]) {
			const cell = adjacent(at, d),
				side = opposite[d],
				name = keyOf(cell) + side;
			if (seen.has(name)) continue;
			const price = distance(b.ports[d]);
			if (price <= radius && price < (open.get(name)?.cost ?? Infinity)) {
				const [dx, dz] = directions[d],
					[x, z] = b.ports[d];
				open.set(name, {
					at: cell,
					entry: [x - dx * size, z - dz * size],
					cost: price,
					id: name,
				});
			}
		}
		let lowest = Infinity;
		for (const n of open.values()) lowest = Math.min(lowest, n.cost);
		const places = [];
		for (const [key, spot] of pending)
			if (spot.metres <= lowest) {
				returned.add(key);
				pending.delete(key);
				places.push(spot);
			}
		yield { w, places };
	}
}
type Cursor = {
	ring: bigint;
	step: bigint;
	side: number;
	serial: bigint;
	near?: Nearby;
};
/** Advance the cursor before yielding, so saving it never repeats a block. */
function nextBlock(start: Address, c: Cursor) {
	const { ring: r, step: k } = c;
	if (!r) {
		c.ring = 1n;
		c.step = -1n;
		return start;
	}
	const [x, z] = [
		[r, k],
		[-k, r],
		[-r, -k],
		[k, -r],
	][c.side]! as [bigint, bigint];
	if (++c.side === 4) {
		c.side = 0;
		if (++c.step === r) {
			c.ring++;
			c.step = -c.ring;
		}
	}
	return { ix: start.ix + x, iz: start.iz + z };
}
const all = (w: World, b: Block) => ({
	w,
	places: sites(b).map((spot) => ({ spot, metres: undefined })),
});
function* blocks(
	w: World,
	start: Address,
	scope: Scope,
	request: Request,
	cursor: Cursor,
) {
	if (scope.mode === "near") {
		yield* nearby(
			w,
			(cursor.near ??= localSearch(start, scope.point)),
			scope.metres,
			request.kind,
		);
		return;
	}
	if (scope.mode === "fixed") {
		if (cursor.serial === 0n) {
			cursor.serial = 1n;
			yield all(w, district(w, scope.site.at));
		}
		return;
	}
	const single = landmarks.find((k) => request.kind === k);
	const at =
		single === "observatory" && w.profile === "samarkand"
			? offset(origin, 1, 0)
			: origin;
	if (single && landmarkOf(w.profile, at) !== single) return;
	if (scope.mode === "worlds") {
		for (;;) {
			const next = world(w.profile, w.seed + ++cursor.serial, w.values);
			yield all(next, district(next, at));
		}
	}
	if (single) {
		if (cursor.serial === 0n) {
			cursor.serial = 1n;
			yield all(w, district(w, at));
		}
		return;
	}
	for (;;) yield all(w, district(w, nextBlock(start, cursor)));
}
/** Each next() visits at most 32 blocks. Only pending candidates and the traversal cursor survive it. */
export function findSets(
	w: World,
	start: Address,
	request: Request,
	scope: Scope = { mode: "city" },
) {
	return resumeSearch({
		w,
		start,
		request,
		scope,
		cursor: { ring: 0n, step: 0n, side: 0, serial: 0n },
		waiting: [],
		finished: false,
	});
}
/** Structured-cloneable, including the BigInts. Only a finite neighbourhood needs a frontier. */
type Checkpoint = {
	w: World;
	start: Address;
	request: Request;
	scope: Scope;
	cursor: Cursor;
	waiting: Candidate[];
	finished: boolean;
};
export function resumeSearch(checkpoint: Checkpoint) {
	const { w, start, request, scope, cursor, waiting, finished } =
		structuredClone(checkpoint);
	const iterator = blocks(w, start, scope, request, cursor);
	let done = false;
	const possible = (result: boolean) => {
		if (!result) done = true;
	};
	possible(
		Number.isInteger(request.people ?? 2) &&
			(request.people ?? 2) >= 1 &&
			(request.people ?? 2) <= 4,
	);
	possible(
		!request.distance ||
			(request.distance > 0 &&
				request.distance <= 24 &&
				["lane", "market", "gallery"].includes(request.kind)),
	);
	const interior = ["study", "darkroom"].includes(request.kind);
	const courtyard = [
		"court",
		"academy",
		"hospital",
		"workshop",
		"observatory",
	].includes(request.kind);
	possible(!request.seats || interior);
	possible(
		(request.people ?? 2) <= 2 ||
			!["gate", "lane", "gallery"].includes(request.kind),
	);
	possible(!request.handoff || request.people !== 1);
	possible(!request.entrances || request.entrances === 1 || courtyard);
	possible(
		!request.shots?.some((s) => s === "entrance" || s === "roofs") || courtyard,
	);
	possible(!request.shots?.includes("door") || interior);
	possible(
		!request.shots?.includes("detail") ||
			["workshop", "observatory"].includes(request.kind),
	);
	possible(
		!request.water || ["court", "hospital", "academy"].includes(request.kind),
	);
	possible(
		!request.shots?.some(
			(s) =>
				![
					"wide",
					"medium",
					"above",
					"hands",
					"shoulder",
					"reverse",
					"entrance",
					"roofs",
					"detail",
					"door",
				].includes(s),
		),
	);
	if (scope.mode === "near")
		possible(Number.isFinite(scope.metres) && scope.metres >= 0);
	const impossible = done;
	done ||= finished;
	return {
		checkpoint: () =>
			structuredClone({
				w,
				start,
				request,
				scope,
				cursor,
				waiting,
				finished: done,
			}),
		next() {
			for (let i = 0; i < 32 && !done && waiting.length < 3; i++) {
				const entry = iterator.next();
				if (entry.done) {
					done = true;
					break;
				}
				const { w: own, places } = entry.value;
				for (const {
					spot: { site, court },
					metres,
				} of places) {
					if (
						site.part !== request.kind ||
						(scope.mode === "fixed" &&
							(scope.site.part !== site.part || scope.site.plot !== site.plot))
					)
						continue;
					if (
						(request.entrances === 2 && !court?.back) ||
						(request.water && !court?.basin)
					)
						continue;
					let stage;
					try {
						stage = medinaSetting(own, site).plan;
					} catch (e) {
						if (e instanceof RangeError) continue;
						throw e;
					}
					const places = ["left", "right", "west", "east"].filter(
						(name) => stage.marks[name],
					);
					if (
						places.length < (request.people ?? 2) ||
						(request.handoff && !stage.reach?.length) ||
						request.shots?.some((s) => !stage.shots[s])
					)
						continue;
					const score = Number(
						(request.prefer === "basin" && !!court?.basin) ||
							(request.prefer === "through" && !!court?.back),
					);
					waiting.push({ world: own, site, score, metres });
				}
			}
			waiting.sort(
				(a, b) => (a.metres ?? 0) - (b.metres ?? 0) || b.score - a.score,
			);
			const candidates = waiting.splice(0, 3);
			return {
				candidates,
				done: done && !waiting.length,
				reason: candidates.length
					? undefined
					: impossible
						? "条件が両立しません"
						: done
							? "指定範囲・年代に該当する場所がありません"
							: "次の街区へ続きます",
			};
		},
	};
}
