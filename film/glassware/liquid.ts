import {
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	Mesh,
	type ColorRepresentation,
} from "three";
import { within } from "../../src/algorithms/limits";
import type { V } from "../../src/algorithms/vector";
import { glassSides, type GlassShape } from "../../src/things/kit/glassware";
import { liquidMaterial } from "./materials";
import { cavity } from "./tilt";
import { cut } from "./cut";

export type Impact = readonly [
	x: number,
	z: number,
	time: number,
	strength: number,
];
export type Liquid = {
	color?: ColorRepresentation;
	opacity?: number;
	cloudiness?: number;
	/** Rise at a wet edge, relative to the usual meniscus. Zero gives a flat surface. */
	meniscus?: number;
};
const circle = Array.from({ length: glassSides }, (_, i) => {
	const angle = (2 * Math.PI * i) / glassSides;
	return [Math.cos(angle), Math.sin(angle)] as const;
});

/** The rings below the cut, the last partial band and the curved surface all use one buffer. */
export function contents(shape: GlassShape) {
	const { inner, mm, measure, capacityMl, radius } = shape;
	let tilted: ReturnType<typeof cut> | undefined;
	let wall: ReturnType<typeof cavity> | undefined;
	let plugged = false;
	function project(up: V, sealed: boolean) {
		if (!wall || plugged !== sealed) {
			tilted?.geometry.dispose();
			tilted = undefined;
			plugged = sealed;
			wall = cavity(shape, sealed);
		}
		return { wall, ...wall.project(up) };
	}
	const steps = 6;
	const rings = inner.length + steps + 4;
	const count = circle.length;
	const geometry = new BufferGeometry();
	const attribute = (name: string, size: number) => {
		const attr = new BufferAttribute(
			new Float32Array(rings * count * size),
			size,
		);
		attr.setUsage(DynamicDrawUsage);
		geometry.setAttribute(name, attr);
		return attr;
	};
	const p = attribute("position", 3),
		n = attribute("normal", 3),
		face = attribute("surface", 1);
	const triangles = [];
	for (let i = 0; i < rings - 1; i++)
		for (let k = 0; k < count; k++) {
			const a = i * count + k,
				b = i * count + ((k + 1) % count);
			triangles.push(a, a + count, b, b, a + count, b + count);
		}
	geometry.setIndex(triangles);
	const material = liquidMaterial();
	const u = material.uniforms;
	u.radius!.value = radius;
	const mesh = new Mesh(geometry, material);
	mesh.visible = false;
	let last = -1,
		lastRise = -1;
	let row = 0;
	function ring(r: number, y: number, x: number, up: number, surface = 0) {
		const length = Math.hypot(x, up);
		for (let i = 0; i < count; i++) {
			const [c, s] = circle[i]!;
			const index = row * count + i;
			p.setXYZ(index, r * c, y, r * s);
			n.setXYZ(index, (x * c) / length, up / length, (x * s) / length);
			face.setX(index, surface);
		}
		row++;
	}
	function fill(level: number, rise: number) {
		row = 0;
		ring(0, measure.bottom, 0, -1);
		const high = level + rise;
		let i = 0;
		for (const [r, y, x, up] of inner) {
			if (y >= high) break;
			ring(r, y, x, up);
			i++;
		}
		const a = inner[i - 1]!,
			b = inner[i]!;
		const wall = measure.section(high).radius;
		ring(wall, high, b[1] - a[1], a[0] - b[0]);
		// At the free surface the normal turns sharply. Let its edge meet the
		// taper at the raised height, and keep the curve inside the wall.
		const width = Math.min(wall * 0.35, Math.max(2.6 * mm, 3 * rise));
		for (let j = steps; j >= 0; j--) {
			const t = j / steps;
			const y = level + rise * t ** 3;
			const r = Math.min(wall - width * (1 - t), measure.section(y).radius);
			ring(r, y, -3 * rise * t * t, width, 1);
		}
		ring(0, level, 0, 1, 1);
		geometry.setDrawRange(0, (row - 1) * count * 6);
		p.needsUpdate = n.needsUpdate = face.needsUpdate = true;
	}
	let amount = 0,
		riseFactor = 1,
		closed = false;
	function orient(up: V, sealed: boolean) {
		const ml = amount,
			meniscus = riseFactor;
		closed = sealed;
		u.up!.value.set(...up);
		if (up[0] || up[2] || up[1] < 0) {
			const { wall, first, retained } = project(up, sealed);
			const level = wall.level(ml);
			mesh.visible = ml > 0 && retained > 0;
			if (mesh.visible) {
				tilted ??= cut(wall);
				tilted.geometry.boundingSphere = geometry.boundingSphere;
				tilted.fill(first, level, up);
				mesh.geometry = tilted.geometry;
			}
			u.level!.value = level;
			return level;
		}
		mesh.geometry = geometry;
		const y = measure.heightAt(ml);
		mesh.visible = y > measure.bottom;
		if (!mesh.visible) return y;
		u.level!.value = y;
		const rise = Math.min(
			mm * meniscus,
			(y - measure.bottom) * 0.2,
			measure.top - y,
		);
		if (last !== ml || lastRise !== rise) fill(y, rise);
		last = ml;
		lastRise = rise;
		return y;
	}
	return {
		mesh,
		refresh(up: V, sealed: boolean) {
			const previous = u.up!.value;
			if (
				amount &&
				(sealed !== closed ||
					up[0] !== previous.x ||
					up[1] !== previous.y ||
					up[2] !== previous.z)
			)
				orient(up, sealed);
		},
		limit(up: V, sealed: boolean) {
			return (!up[0] && !up[2] && up[1] > 0) || sealed
				? capacityMl
				: project(up, sealed).retained;
		},
		set(
			ml: number,
			{
				color = 0xb2d9e1,
				opacity = 0.14,
				cloudiness = 0,
				meniscus = 1,
			}: Liquid = {},
			up: V = [0, 1, 0],
			sealed = false,
			impact?: Impact,
		) {
			within("liquid in mL", ml, 0, capacityMl);
			within("opacity", opacity, 0, 1);
			within("cloudiness", cloudiness, 0, 1);
			within("meniscus", meniscus, 0, 2);
			u.impact!.value.set(...(impact ?? [0, 0, 0, 0]));
			u.tint!.value.set(color);
			u.strength!.value = opacity;
			u.haze!.value = cloudiness;
			amount = ml;
			riseFactor = meniscus;
			return orient(up, sealed);
		},
		dispose() {
			tilted?.geometry.dispose();
			geometry.dispose();
			material.dispose();
		},
	};
}
