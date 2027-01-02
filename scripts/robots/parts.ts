import {
	Group,
	Mesh,
	MeshStandardMaterial,
	SphereGeometry,
	LatheGeometry,
	Vector2,
	Vector3,
	type BufferGeometry,
	type Object3D,
	type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const paint = (color: number, metalness = 0.16, roughness = 0.42) =>
	new MeshStandardMaterial({ color, metalness, roughness });

export function joint(parent: Object3D, name: string, x = 0, y = 0, z = 0) {
	const part = new Group();
	part.name = name;
	part.position.set(x, y, z);
	parent.add(part);
	return part;
}

function put(
	parent: Object3D,
	geometry: BufferGeometry,
	material: Material,
	x: number,
	y: number,
	z: number,
) {
	const part = new Mesh(geometry, material);
	part.castShadow = part.receiveShadow = true;
	part.position.set(x, y, z);
	parent.add(part);
	return part;
}

// Rounding in proportion to each dimension lets the same shell range from a box to an ellipsoid.
export function shell(
	parent: Object3D,
	material: Material,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
	round = 0.34,
	taper = 0,
) {
	const g = new RoundedBoxGeometry(1, 1, 1, round > 0.65 ? 5 : 3, 0.5 * round);
	if (taper) {
		const a = g.getAttribute("position"),
			n = g.getAttribute("normal");
		const normal = new Vector3();
		for (let i = 0; i < a.count; ++i) {
			const k = 1 + taper * a.getY(i);
			const dx = n.getX(i) / k;
			normal.set(dx, n.getY(i) - dx * a.getX(i) * taper, n.getZ(i)).normalize();
			n.setXYZ(i, normal.x, normal.y, normal.z);
			a.setX(i, a.getX(i) * k);
		}
	}
	return put(parent, g.scale(w, h, d), material, x, y, z);
}

export function ball(
	parent: Object3D,
	material: Material,
	x: number,
	y: number,
	z: number,
	r: number,
) {
	return put(parent, new SphereGeometry(r, 24, 16), material, x, y, z);
}

// A turned piece with a rolled edge. Axis y for the waist, x for the axle, z for a lens.
export function disc(
	parent: Object3D,
	material: Material,
	x: number,
	y: number,
	z: number,
	r: number,
	depth: number,
	axis: "x" | "y" | "z" = "y",
) {
	const a = depth / 2,
		b = Math.min(0.13 * r, 0.42 * a);
	const points = [
		[0, -a],
		[r - b, -a],
		[r - 0.28 * b, -a + 0.28 * b],
		[r, -a + b],
		[r, a - b],
		[r - 0.28 * b, a - 0.28 * b],
		[r - b, a],
		[0, a],
	].map(([u, v]) => new Vector2(u, v));
	const g = new LatheGeometry(points, 32);
	if (axis === "x") g.rotateZ(Math.PI / 2);
	if (axis === "z") g.rotateX(Math.PI / 2);
	return put(parent, g, material, x, y, z);
}

export function release(root: Group) {
	root.removeFromParent();
	const used = new Set<Material>();
	root.traverse((part) => {
		if (part instanceof Mesh) {
			part.geometry.dispose();
			used.add(part.material);
		}
	});
	for (const m of used) m.dispose();
}

/** Shell, joint covers, metal edges and indicator lights in sRGB. */
const finishes = {
	象牙: [0xe5d9c4, 0xf6e8d5, 0xc29862, 0xffe2a2],
	黒鉛: [0x515355, 0x43464a, 0xaca9a2, 0x84ffdf],
	青灰: [0x576981, 0x46566d, 0xd87e43, 0xffbc53],
	若草: [0x909c81, 0xefe2c7, 0xcbb38e, 0xffc264],
	濃紺: [0x353f53, 0xede4d1, 0x9c927d, 0xffd485],
	苔: [0x79845d, 0x606849, 0x9e997e, 0x8ce4eb],
	赤土: [0xc6734e, 0xb45c34, 0xd0976d, 0xffc363],
	白磁: [0xebe6de, 0xe5ded3, 0xa79b8c, 0xb1f0ff],
	真珠: [0xd5d1d2, 0x506884, 0x446995, 0x75dfff],
	青銅: [0xaa8662, 0x776454, 0xc4a17e, 0xffb449],
};
export function paints(name: keyof typeof finishes) {
	const [base, second, trim, light] = finishes[name];
	const glow = paint(light!, 0);
	glow.emissive.setHex(light!);
	glow.emissiveIntensity = 1.35;
	return {
		base: paint(base!),
		second: paint(second!),
		trim: paint(trim!, 0.52),
		steel: paint(0x989592, 0.62, 0.3),
		rubber: paint(0x29292d, 0.08, 0.62),
		dark: paint(0x434247, 0.45, 0.36),
		glass: paint(0x14161d, 0.28, 0.19),
		glow,
	};
}
export type Paints = ReturnType<typeof paints>;

// The two exposed ends of a hinge turn on the same axle.
export function hinge(
	parent: Object3D,
	m: Paints,
	r: number,
	cap: Material = m.steel,
) {
	disc(parent, m.rubber, 0, 0, 0, r, 1.78 * r, "x");
	for (const s of [-1, 1]) {
		disc(parent, cap, s * r * 0.88, 0, 0, r * 0.74, 0.2 * r, "x");
		disc(parent, m.dark, s * r * 0.99, 0, 0, r * 0.43, 0.1 * r, "x");
	}
}

/** Put a joint at the start of a link and aim its local -y axis along the link. */
export function link(
	parent: Object3D,
	name: string,
	from: Vector3,
	to: Vector3,
) {
	const part = joint(parent, name, ...from.toArray());
	const v = to.clone().sub(from);
	part.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), v.normalize());
	return part;
}
