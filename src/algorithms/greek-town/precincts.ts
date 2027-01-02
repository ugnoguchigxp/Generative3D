import { mix, smooth } from "../vector";
import type { P } from "../house/pieces";

// Two cross-street lots open into the foothills, one on either side of the processional stair.
export const theatre = {
	x: 50,
	z: -38,
	gate: 63,
	inner: 8.2,
	tiers: 2,
	rows: 8,
	tread: 0.77,
	rise: 0.34,
	landing: 1.54,
	sectors: 8,
	aisle: 1.26,
	ring: 6.54,
	stage: 6.9,
	steps: 4,
	depth: 0.34,
	lift: 0.14,
};
export const assembly = {
	x: 126,
	z: -28,
	gate: 119,
	radius: 18,
	grade: 0.19,
	flat: 9.9,
	steps: 7,
	depth: 0.36,
	lift: 0.15,
	half: 2.16,
	bench: 3.85,
	marker: 3.44,
	back: 1.45,
};
const { inner, tiers, rows, tread, rise, landing, sectors, aisle } = theatre;
export const tierDepth = rows * tread + landing;
export const outer = inner + tiers * tierDepth;
export const angle = Math.PI / sectors;
export const bank = (r: number) =>
	Math.max(0, r - assembly.flat) * assembly.grade;

export function gatheringPlaces() {
	const a = assembly,
		t = theatre;
	const theatrePath: P[] = [
		[t.gate, -2.5],
		[t.gate, t.z + 3],
		[t.x, t.z + 3],
		[t.x, t.z - outer + 0.82],
	];
	const assemblyPath: P[] = [
		[a.gate, -2.5],
		[a.gate, a.z - 4.6],
		[a.x, a.z - 4.6],
		[a.x, a.z],
	];
	return {
		theatre: { ...t, path: theatrePath },
		assembly: { ...a, path: assemblyPath },
	};
}

// Preserve a margin for rock faces and tree crowns, including the two entrances.
export function inPrecinct(x: number, z: number, margin = 0) {
	for (const site of [theatre, assembly]) {
		const dx = x - site.x,
			dz = z - site.z;
		if (Math.abs(x - site.gate) < 3 + margin && z >= site.z && z <= -5 + margin)
			return true;
		if (dz > (site === theatre ? 14 : 4) + margin) continue;
		if (
			Math.hypot(dx, Math.min(dz, 0)) <
			(site === theatre ? outer : assembly.radius) + margin
		)
			return true;
	}
	return false;
}

export function gradePrecinct(x: number, z: number, y: number) {
	const t = theatre,
		a = assembly;
	const r = Math.hypot(x - t.x, Math.min(0, z - t.z));
	const slope = Math.max(
		0,
		Math.min(
			rows * tiers * rise,
			((r - inner) * rise) / tread -
				(smooth(inner + rows * tread, inner + tierDepth, r) * rise * landing) /
					tread,
		),
	);
	const cut = mix(0, slope, smooth(0, -1.5, z - t.z));
	y = mix(y, cut - 0.52, smooth(outer + 8, outer + 1, r));
	const d = Math.hypot(x - a.x, Math.min(0, z - a.z));
	return mix(
		y,
		bank(d) * smooth(0, -1.5, z - a.z) - 0.47,
		smooth(a.radius + 8, a.radius + 1, d),
	);
}

function theatreFloor(x: number, z: number) {
	const t = theatre;
	if (Math.abs(x - t.gate) <= 2.6 && z >= t.z + 1) return 0;
	const u = Math.abs(x - t.x),
		v = t.z - z,
		r = Math.hypot(u, v);
	if (r < t.ring && -v < t.stage - t.steps * t.depth) return 0.012;
	if (v < 0) {
		if (-v < 0.69 && u > inner - 0.32) return;
		if (-v < t.stage - t.steps * t.depth && u < outer - 0.4) return 0;
		if (u < 6.8 && -v < t.stage + 1.73)
			return (
				t.lift *
				Math.max(0, t.steps - Math.floor(Math.max(0, t.stage + v) / t.depth))
			);
		return;
	}
	if (r < inner - 0.32) return r >= inner - 0.45 ? 0.009 : 0;
	if (r > outer - 0.36) return;
	const sector = Math.round(Math.atan2(u, v) / angle);
	const aisleCentre = sector * angle;
	const d = u * Math.sin(aisleCentre) + v * Math.cos(aisleCentre);
	const onStair =
		sector < sectors / 2 &&
		Math.abs(u * Math.cos(aisleCentre) - v * Math.sin(aisleCentre)) <
			aisle / 2 - 0.25;
	const distance = (onStair ? d : r) - inner;
	if (distance < 0) return onStair ? 0 : undefined;
	const tier = Math.floor(distance / tierDepth);
	const along = distance - tier * tierDepth;
	if (!onStair && (along < rows * tread + 0.29 || along > tierDepth - 0.32))
		return;
	return (
		(tier * rows + Math.min(rows, Math.floor((along * 2) / tread) / 2 + 0.5)) *
		rise
	);
}

function assemblyFloor(x: number, z: number) {
	const a = assembly,
		u = Math.abs(x - a.x),
		v = a.z - z;
	if (Math.abs(u - a.bench) < 0.68 && v > 0.46 && v < 3.85) return;
	if (Math.abs(u - a.marker) < 0.86 && v < 0.37) return;
	if (Math.abs(x - a.gate) <= 2.6 && z >= a.z) return 0;
	if (Math.abs(x - a.x - 1.44) < 0.65 && Math.abs(v + 0.52) < 0.65) return;
	if (v < -a.back + 0.36 || (u < a.half + 1 && u > a.half - 0.32 && v < 0.96))
		return;
	if (u < a.half + 0.31 && v < a.steps * a.depth + 0.3) {
		if (u > a.half - 0.32) return;
		return a.lift * Math.max(0, a.steps - Math.floor(Math.max(0, v) / a.depth));
	}
	const r = Math.hypot(u, v);
	if (r > a.radius - 0.65 || v < 0 || (u >= a.flat - 0.4 && v < 0.57)) return;
	return bank(r);
}
export function civicFloor(x: number, z: number) {
	return x < theatre.x + outer + 1 ? theatreFloor(x, z) : assemblyFloor(x, z);
}
