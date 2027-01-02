/** All equipment is centred on its grip. +Z points out from a shield or towards a weapon's point. */
import * as T from "three";
import { shield } from "../../src/things/shield";
import { bowShape } from "./bow";
import { bow } from "../../src/things/bow";
import { spear } from "../../src/things/spear";
import { blade } from "../../src/things/blade";
import type { Part } from "../../src/things/kit/thing";
import type { Order } from "./drill";

const gold = 0xe1ae50,
	brass = 0xb18039,
	iron = 0x899099,
	hide = 0x573929,
	red = 0x9c271e,
	blue = 0x124466;
function add(
	parent: T.Object3D,
	geo: T.BufferGeometry,
	c: number,
	x = 0,
	y = 0,
	z = 0,
) {
	const metal = c === gold || c === brass || c === iron;
	const obj = new T.Mesh(
		geo,
		new T.MeshStandardMaterial({
			color: c,
			metalness: metal ? 0.32 : 0,
			roughness: metal ? 0.4 : 0.73,
		}),
	);
	obj.castShadow = obj.receiveShadow = true;
	obj.position.set(x, y, z);
	parent.add(obj);
	return obj;
}
function parts(items: readonly Part[], colors: Record<string, number>) {
	const group = new T.Group();
	for (const { shape, name } of items) {
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.BufferAttribute(shape.position, 3));
		g.setAttribute("normal", new T.BufferAttribute(shape.normal, 3));
		g.setIndex(new T.BufferAttribute(shape.index, 1));
		add(group, g, colors[name] ?? iron);
	}
	return group;
}
const sphere = (
	parent: T.Group,
	c: number,
	y: number,
	z: number,
	xr: number,
	yr: number,
	zr: number,
) => {
	const m = add(parent, new T.SphereGeometry(1, 24, 14), c, 0, y, z);
	m.scale.set(xr, yr, zr);
	return m;
};
export function helmet(roman: boolean, crest: boolean) {
	const group = new T.Group(),
		base = roman ? iron : brass;
	const cap = add(
		group,
		new T.SphereGeometry(1, 32, 14, 0, 2 * Math.PI, 0, 1.68),
		base,
		0,
		0.106,
		-0.008,
	);
	cap.scale.set(0.132, 0.147, 0.154);
	for (const [y, r] of [
		[0.098, 0.134],
		[0.118, 0.135],
	] as const) {
		const rim = add(
			group,
			new T.CylinderGeometry(r, r + 0.003, 0.012, 32),
			gold,
			0,
			y,
			-0.007,
		);
		rim.scale.z = 1.17;
	}
	sphere(group, base, 0.084, -0.114, 0.14, 0.022, 0.084);
	for (const sign of [-1, 1]) {
		const cheek = add(
			group,
			new T.BoxGeometry(0.021, 0.133, 0.074),
			base,
			sign * 0.11,
			0.039,
			0.046,
		);
		cheek.rotation.x = -0.32;
		cheek.rotation.z = -sign * 0.16;
		add(
			group,
			new T.SphereGeometry(0.013, 10, 8),
			gold,
			sign * 0.122,
			0.079,
			0.067,
		);
	}
	if (crest) {
		const comb = add(
			group,
			new T.TorusGeometry(0.173, 0.045, 10, 32, 2.35),
			roman ? red : blue,
			0,
			0.13,
			-0.043,
		);
		comb.rotation.set(0, Math.PI / 2, 0.19);
		comb.scale.set(1.19, 1, 0.53);
		const band = add(
			group,
			new T.TorusGeometry(0.14, 0.014, 8, 32, 2.45),
			gold,
			0,
			0.124,
			-0.04,
		);
		band.rotation.copy(comb.rotation);
		band.scale.x = 1.2;
	}
	return group;
}
function face(
	parent: T.Group,
	width: number,
	height: number,
	z: number,
	c: number,
) {
	const geo = new T.BoxGeometry(width, height, 0.026, 18, 1, 1),
		p = geo.getAttribute("position");
	for (let i = 0; i < p.count; i++)
		p.setZ(i, p.getZ(i) - 0.72 * p.getX(i) ** 2);
	geo.computeVertexNormals();
	add(parent, geo, c, 0, 0, z);
}
export function board(kind: NonNullable<Order["shield"]>) {
	const group = new T.Group();
	if (kind === "round") {
		const disk = shield({ wide: 0.8, stuff: "paint-blue", metal: "brass" });
		const m = parts(disk.parts, {
			board: blue,
			edge: gold,
			bands: brass,
			nails: gold,
			boss: brass,
			bar: hide,
			feet: brass,
		});
		m.rotation.x = -Math.PI / 2;
		m.position.z = disk.grips!.one!.palm[1];
		group.add(m);
	} else {
		face(group, 0.77, 1.09, 0.116, gold);
		face(group, 0.73, 1.05, 0.124, red);
		face(group, 0.067, 1.014, 0.134, brass);
		for (const flip of [-1, 1])
			for (const s of [-1, 1]) {
				// The inlay follows the camber of the shield.
				for (let j = 0; j < 3; j++) {
					const strip = new T.BoxGeometry(0.22 - j * 0.032, 0.033, 0.009, 10);
					const p = strip.getAttribute("position");
					for (let i = 0; i < p.count; i++) {
						const x = (0.168 + p.getX(i)) * s;
						p.setXYZ(
							i,
							x,
							(0.13 + j * 0.09 + Math.abs(x) * 0.42 + p.getY(i)) * flip,
							0.147 - 0.72 * x * x,
						);
					}
					strip.computeVertexNormals();
					add(group, strip, gold);
				}
			}
		add(group, new T.BoxGeometry(0.033, 0.28, 0.034), hide);
		for (const y of [-0.12, 0.12])
			add(group, new T.BoxGeometry(0.046, 0.04, 0.12), iron, 0, y, 0.055);
		sphere(group, brass, 0, 0.143, 0.156, 0.156, 0.06);
		sphere(group, iron, 0, 0.161, 0.113, 0.113, 0.086);
	}
	return group;
}
export function steel(weapon: "lance" | "spear" | "sword") {
	const length = weapon === "lance" ? 2.4 : weapon === "spear" ? 2.14 : 0.81;
	const point =
		weapon === "sword"
			? blade({ long: length, blade: "straight" })
			: spear({ long: length, wood: "walnut" });
	const m = parts(point.parts, {
		shaft: 0x7b4b29,
		blade: 0xc9d3da,
		hilt: brass,
		head: 0xbfc5ca,
		guard: gold,
		grip: hide,
	});
	const group = new T.Group();
	group.add(m);
	// Slide the hand back on horseback to keep the point clear of the horse's head.
	const grip = point.grips!.one!.palm;
	const reach =
		length * 0.5 +
		grip[0] +
		(weapon === "lance" ? 0.26 : weapon === "spear" ? 0.035 : 0);
	m.rotation.y = Math.PI / 2;
	m.position.set(-grip[2], -grip[1] + 0.013, reach - length / 2);
	m.scale.set(1, 1.22, 1.24);
	if (weapon !== "sword") {
		for (const z of [reach - 0.32, reach - 0.36, -0.082, 0.082]) {
			const ring = add(
				group,
				new T.CylinderGeometry(0.019, 0.019, 0.023, 12),
				gold,
				0,
				0,
				z,
			);
			ring.rotation.x = Math.PI / 2;
		}
	}
	return { group, reach };
}

export function missile() {
	const { arrow, nock, rest } = bow(bowShape).strung!;
	const m = parts(arrow, {
		shaft: 0x492814,
		head: 0x585961,
		feathers: 0xd8c496,
	});
	const axis = new T.Vector3(...rest).sub(new T.Vector3(...nock)).normalize();
	m.quaternion.setFromUnitVectors(axis, new T.Vector3(0, 0, 1));
	// Put the point at the origin, so it stays embedded as the board moves.
	const box = new T.Box3().setFromObject(m);
	m.position.copy(box.getCenter(new T.Vector3())).negate();
	m.position.z = -box.max.z;
	const group = new T.Group();
	group.add(m);
	group.scale.set(1.7, 1.7, 1);
	return group;
}
export function release(object: T.Object3D) {
	object.removeFromParent();
	object.traverse((m) => {
		if (m instanceof T.Mesh) {
			m.geometry.dispose();
			for (const material of [m.material].flat()) material.dispose();
		}
	});
}
