import {
	BufferAttribute,
	BufferGeometry,
	DynamicDrawUsage,
	Mesh,
	type Vector3,
} from "three";
import { mix } from "../../src/algorithms/vector";
import type { Liquid } from "./liquid";
import { liquidMaterial } from "./materials";

const g = 9.81,
	down = 0.57;
export const forward = 0.108;
const fall = (age: number) => age * (down + (g * age) / 2);
export const flight = (distance: number) =>
	(Math.sqrt(down * down + 2 * g * distance) - down) / g;

/** Measured from the pouring lip, in metres and seconds. Each ring samples
 * the rate at its own departure time. Faster liquid makes a thinner jet. */
export function stream({
	color = 0xb2d9e1,
	opacity = 0.14,
	cloudiness = 0,
}: Liquid) {
	const steps = 20,
		bend = 12,
		sides = 24,
		rows = bend + steps + 1;
	const geometry = new BufferGeometry();
	const positions = new BufferAttribute(new Float32Array(rows * sides * 3), 3);
	const normals = new BufferAttribute(new Float32Array(rows * sides * 3), 3);
	geometry.setAttribute("position", positions.setUsage(DynamicDrawUsage));
	geometry.setAttribute("normal", normals.setUsage(DynamicDrawUsage));
	geometry.setAttribute(
		"surface",
		new BufferAttribute(new Uint8Array(rows * sides), 1),
	);
	const triangles = [];
	for (let j = 0; j < rows - 1; j++)
		for (let i = 0; i < sides; i++) {
			const a = j * sides + i,
				b = j * sides + ((i + 1) % sides);
			triangles.push(a, b, a + sides, b, b + sides, a + sides);
		}
	geometry.setIndex(triangles);
	const material = liquidMaterial(true);
	const u = material.uniforms;
	u.tint!.value.set(color);
	u.strength!.value = opacity;
	u.haze!.value = cloudiness;
	u.radius!.value = 1;
	u.level!.value = -1;
	const mesh = new Mesh(geometry, material);
	mesh.visible = false;
	mesh.frustumCulled = false;
	mesh.renderOrder = 1;
	function ring(
		row: number,
		x: number,
		y: number,
		dx: number,
		dy: number,
		r: number,
	) {
		const norm = Math.hypot(dx, dy) || 1;
		for (let i = 0; i < sides; i++) {
			const a = (i * 2 * Math.PI) / sides;
			const nx = (-dy * Math.cos(a)) / norm,
				ny = (dx * Math.cos(a)) / norm,
				nz = Math.sin(a);
			const k = row * sides + i;
			positions.setXYZ(k, x + r * nx, y + r * ny, r * nz);
			normals.setXYZ(k, nx, ny, nz);
		}
	}
	function fill(
		time: number,
		crest: Vector3,
		youngest: number,
		oldest: number,
		rate: (age: number) => number,
	) {
		u.impact!.value.z = time;
		mesh.visible = oldest > youngest;
		if (!mesh.visible) return;
		for (let i = 0; i <= steps; i++) {
			const age = mix(youngest, oldest, i / steps);
			const speed = down + g * age;
			const r = Math.sqrt(
				(rate(age) * 1e-6) / (Math.PI * Math.hypot(speed, forward)),
			);
			// Allow room for a rounded turn just outside the lip. Below it
			// the trajectory and the arrival point are purely ballistic.
			const depth = fall(age);
			const turn = r * 1.45;
			const y = -Math.hypot(depth, turn);
			ring(i + bend, -age * forward, y, -forward, -speed, r);
			if (i === 0 && youngest === 0) {
				const x = crest.x + 1.8 * r;
				const top = crest.y + 0.04 * r;
				for (let j = 0; j < bend; j++) {
					const t = j / bend,
						k = 1 - t;
					const dx = -k * x - ((t * forward) / down) * (top - y);
					const dy = t * (y - top);
					ring(
						j,
						k * k * x + ((2 * k * t * forward) / down) * (top - y),
						top + t * t * (y - top),
						dx,
						dy,
						r * (1 - 0.78 * k * k),
					);
				}
			}
		}
		const start = youngest > 0 ? bend : 0;
		geometry.setDrawRange(start * sides * 6, (rows - 1 - start) * sides * 6);
		positions.needsUpdate = normals.needsUpdate = true;
	}
	return {
		mesh,
		fill,
		dispose() {
			mesh.removeFromParent();
			geometry.dispose();
			material.dispose();
		},
	};
}
