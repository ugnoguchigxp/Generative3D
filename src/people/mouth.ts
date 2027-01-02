/** A dental arch and the rounded top of the tongue, behind the actual lips.
 * One draw for both surfaces. Coordinates are local to the head bone. */
import * as THREE from "three";
import type { partLips } from "./lips";

export function mouthInterior() {
	const points: number[] = [],
		colours: number[] = [],
		faces: number[] = [];
	const steps = 32;
	const rows = 4;
	function surface(tooth: boolean) {
		const start = points.length / 3;
		for (let j = 0; j <= rows; j++) {
			for (let i = 0; i <= steps; i++) {
				const u = (2 * i) / steps - 1,
					t = j / rows;
				// Short incisal scallops, without drawing lines between teeth.
				if (tooth) {
					const join = Math.cos(4 * Math.PI * u) ** 10;
					points.push(
						0.38 * u,
						0.15 * t + 0.003 * join + 0.057 * u * u,
						-0.075 - 0.18 * u * u - 0.017 * t,
					);
					const light =
						(1 - 0.84 * u * u) * (1 - 0.62 * t * t) * (0.98 - 0.045 * join);
					colours.push(0.84 * light, 0.77 * light, 0.67 * light);
				} else {
					const roll = 1 - u * u;
					points.push(
						0.33 * u,
						0.085 * roll * Math.sin(Math.PI * t * 0.78),
						-0.14 - 0.38 * t - 0.1 * u * u,
					);
					const light = 0.36 + 0.64 * roll * Math.sin(Math.PI * t);
					colours.push(0.24 * light, 0.058 * light, 0.055 * light);
				}
				if (i && j) {
					const v = start + j * (steps + 1) + i;
					faces.push(v - steps - 2, v - steps - 1, v, v - steps - 2, v, v - 1);
				}
			}
		}
	}
	surface(true);
	const firstTongue = points.length / 3;
	surface(false);
	const geometry = new THREE.BufferGeometry();
	const position = new THREE.Float32BufferAttribute(points, 3);
	geometry.setAttribute("position", position);
	geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
	geometry.setIndex(faces);
	const material = new THREE.MeshBasicMaterial({
		vertexColors: true,
		side: THREE.DoubleSide,
	});
	material.userData.onHead = true;
	const mesh = new THREE.Mesh(geometry, material);
	mesh.name = "mouth";
	mesh.frustumCulled = false;
	const root = new THREE.Vector3();
	return {
		mesh,
		set(joints: Float32Array, head: number) {
			root.fromArray(joints, 3 * head);
		},
		place(
			{ x, y, z, gap, width }: ReturnType<typeof partLips>,
			speaks: number,
			rounded: number,
		) {
			mesh.visible = gap > 0.001;
			if (!mesh.visible) return;
			const span = THREE.MathUtils.clamp(width, 0.041, 0.069);
			mesh.position.set(x, y, z).sub(root);
			mesh.scale.setScalar(span);
			// The teeth stay high under the lip in speech and clear it on a grin.
			const edge =
				(0.0004 * speaks + 0.0019 * rounded - 0.0014 * (1 - speaks)) / span;
			const tongue = -(0.004 + 0.27 * gap) / span - 0.058;
			for (let v = 0; v < position.count; v++)
				position.setY(
					v,
					points[3 * v + 1]! + (v < firstTongue ? edge : tongue),
				);
			position.needsUpdate = true;
			// A narrow slit lets in little light. Avoid a white flash at one
			// corner just as the teeth come into view.
			const light = THREE.MathUtils.smoothstep(gap, 0.001, 0.005);
			material.color.setScalar(light * (1 - 0.37 * speaks));
		},
	};
}
