import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Color,
	CylinderGeometry,
	DoubleSide,
	Group,
	LatheGeometry,
	Mesh,
	MeshStandardMaterial,
	Quaternion,
	SphereGeometry,
	TorusGeometry,
	Vector2,
	Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V } from "../../algorithms/vector";

const up = new Vector3(0, 1, 0);

/** Build each rigid piece as one indexed, vertex-coloured mesh with no textures. */
export function shape() {
	const pieces: BufferGeometry[] = [];
	const add = (geometry: BufferGeometry, hex: number) => {
		geometry.deleteAttribute("uv");
		geometry.clearGroups();
		const rgb = new Color(hex);
		const data = new Uint8Array(geometry.getAttribute("position").count * 3);
		for (let i = 0; i < data.length; i += 3) {
			data[i] = Math.round(rgb.r * 255);
			data[i + 1] = Math.round(rgb.g * 255);
			data[i + 2] = Math.round(rgb.b * 255);
		}
		geometry.setAttribute("color", new BufferAttribute(data, 3, true));
		pieces.push(geometry);
	};
	return {
		box(size: V, at: V, hex: number, angle = 0) {
			const g = new BoxGeometry(...size);
			if (angle) g.rotateY(angle);
			add(g.translate(...at), hex);
		},
		oval(size: V, at: V, hex: number, sides = 12, rings = 8, tilt = 0) {
			const g = new SphereGeometry(1, sides, rings).scale(...size);
			if (tilt) g.rotateX(tilt);
			add(g.translate(...at), hex);
		},
		rod(a: V, b: V, radius: number, hex: number, sides = 8, tip = radius) {
			const start = new Vector3(...a);
			const delta = new Vector3(...b).sub(start);
			const g = new CylinderGeometry(tip, radius, delta.length(), sides);
			g.applyQuaternion(
				new Quaternion().setFromUnitVectors(up, delta.clone().normalize()),
			);
			add(g.translate(...start.addScaledVector(delta, 0.5).toArray()), hex);
		},
		ring(
			radius: number,
			wire: number,
			at: V,
			hex: number,
			axis: "x" | "y" | "z",
			sides = 24,
		) {
			const g = new TorusGeometry(radius, wire, 6, sides);
			if (axis === "x") g.rotateY(Math.PI / 2);
			if (axis === "y") g.rotateX(-Math.PI / 2);
			add(g.translate(...at), hex);
		},
		lathe(
			profile: readonly (readonly [number, number])[],
			at: V,
			hex: number,
			sides = 24,
			angle = Math.PI * 2,
			start = 0,
		) {
			add(
				new LatheGeometry(
					profile.map(([r, h]) => new Vector2(r, h)),
					sides,
					start,
					angle,
				).translate(...at),
				hex,
			);
		},
		faces(points: readonly V[], indices: readonly number[], hex: number) {
			const g = new BufferGeometry();
			g.setAttribute(
				"position",
				new BufferAttribute(new Float32Array(points.flat()), 3),
			);
			g.setIndex([...indices]);
			g.computeVertexNormals();
			add(g, hex);
		},
		attach(group: Group, twoSided = false) {
			const g = mergeGeometries(pieces);
			for (const p of pieces) p.dispose();
			pieces.length = 0;
			if (!g) throw new Error("No geometry to attach");
			const material = new MeshStandardMaterial({
				vertexColors: true,
				roughness: 0.75,
				...(twoSided && { side: DoubleSide }),
			});
			const mesh = new Mesh(g, material);
			mesh.castShadow = mesh.receiveShadow = true;
			group.add(mesh);
			return mesh;
		},
	};
}

export function disposeShape(root: Group) {
	root.traverse((node) => {
		if (node instanceof Mesh) {
			node.geometry.dispose();
			if (Array.isArray(node.material)) {
				for (const material of node.material) material.dispose();
			} else node.material.dispose();
		}
	});
}

export type Shape = ReturnType<typeof shape>;
