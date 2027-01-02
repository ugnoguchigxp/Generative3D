import * as T from "three";
import { chipStep, fittings } from "./frame";
import { lining, span, clayWall } from "./rock";
import { finishes } from "./surface";
import { section, type Section } from "./section";
import { ease } from "../ease";

function release(group: T.Group) {
	group.traverse((o) => {
		if (o instanceof T.Mesh) o.geometry.dispose();
	});
	group.removeFromParent();
}

/**
 * The centre line runs along +z. With a working face it starts at 0, with
 * through=true it continues in both directions. at(s) returns the new origin
 * in metres. Subtract this from the absolute positions of visitors and camera.
 */
export function gallery(
	options: Partial<Section>,
	seed: number,
	excavation?: (
		x: number,
		y: number,
		rough: number,
	) => { z: number; light: number },
) {
	if (!Number.isSafeInteger(seed)) throw RangeError("坑道の種");
	const p = Object.freeze(section(options));
	const g = new T.Group(),
		materials = finishes();
	let end: T.Mesh | undefined;
	const chunks = new Map<number, T.Group>();
	const radius = Math.ceil(p.reach / span);
	let centre = NaN;
	function build(index: number) {
		const start = index * span;
		const piece = new T.Group();
		piece.name = "gallery " + index;
		piece.add(new T.Mesh(lining(p, seed, start), materials.rock));
		fittings(piece, p, seed, start, materials);
		if (!index && !p.through) {
			const w = p.base + 2 * p.timber + 1,
				h = p.height + p.timber + 1;
			const rock = clayWall(
				w,
				h,
				Math.ceil(76 * w),
				Math.ceil(76 * h),
				seed,
				(x, y, rough) => {
					const level = y + p.height / 2;
					const outer = Math.max(
						Math.abs(x) - p.base * 0.5,
						Math.abs(y) - p.height * 0.5,
					);
					const rim = ease(outer, -0.2, 0.02);
					const { z, light } = excavation?.(x, level, rough) ?? {
						z: 0.13 + rough,
						light: 1,
					};
					return {
						z,
						light: light * (1 - rim * 0.52),
					};
				},
			);
			rock.translate(0, p.height / 2, 0);
			const face = new T.Mesh(rock, materials.rock);
			end = face;
			piece.add(face);
		}
		return piece;
	}
	function at(distance: number) {
		if (
			!Number.isFinite(distance) ||
			(Math.abs(distance) + (radius + 2) * span) / chipStep >=
				Number.MAX_SAFE_INTEGER ||
			(!p.through && distance < 0)
		)
			throw RangeError("坑道の距離");
		const next = Math.floor(distance / span);
		if (next === centre) return centre * span;
		const lo = Math.max(p.through ? -Infinity : 0, next - radius),
			hi = next + radius;
		for (const [index, piece] of chunks)
			if (index < lo || index > hi) {
				release(piece);
				if (index === 0) end = undefined;
				chunks.delete(index);
			}
		for (let index = lo; index <= hi; index++) {
			let piece = chunks.get(index);
			if (!piece) {
				piece = build(index);
				chunks.set(index, piece);
				g.add(piece);
			}
			piece.position.z = (index - next) * span;
		}
		centre = next;
		g.children.sort((a, b) => a.position.z - b.position.z);
		return centre * span;
	}
	function dispose() {
		for (const piece of chunks.values()) release(piece);
		chunks.clear();
		end = undefined;
		for (const m of Object.values(materials)) {
			m.map?.dispose();
			m.dispose();
		}
		centre = NaN;
	}
	return {
		g,
		at,
		dispose,
		values: p,
		materials,
		get face() {
			return end;
		},
	};
}
