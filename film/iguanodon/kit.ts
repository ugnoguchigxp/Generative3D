import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type P = [number, number, number];
export const tau = Math.PI * 2;
export const ease = (x: number, a = 0, b = 1) =>
	T.MathUtils.smoothstep(x, a, b);
export const rand = (i: number) => {
	const x = Math.sin(i * 678.212 + 2.17) * 45312;
	return x - Math.floor(x);
};
export const bone = 0xe3ca9c,
	gold = 0xe7ab50,
	wood = 0x80523e;
export function add<O extends T.Object3D>(
	p: T.Object3D,
	o: O,
	x = 0,
	y = 0,
	z = 0,
) {
	p.add(o);
	o.position.set(x, y, z);
	return o;
}
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
	return add(p, new T.Group(), x, y, z);
}
const colours = new Map<number, T.MeshStandardMaterial>();
const sphere = new T.SphereGeometry(1, 16, 12),
	cube = new T.BoxGeometry(),
	stone = new T.DodecahedronGeometry(1, 0);
const axis = new T.Vector3(0, 1, 0);
export function mesh(
	g: T.Object3D,
	geo: T.BufferGeometry,
	c: number,
	x = 0,
	y = 0,
	z = 0,
) {
	if (!colours.has(c))
		colours.set(
			c,
			new T.MeshStandardMaterial({
				color: c,
				roughness: 0.81,
				side: T.DoubleSide,
			}),
		);
	return add(g, new T.Mesh(geo, colours.get(c)!), x, y, z);
}
export function box(
	g: T.Object3D,
	c: number,
	x: number,
	y: number,
	z: number,
	a: number,
	b: number,
	d: number,
) {
	const m = mesh(g, cube, c, x, y, z);
	m.scale.set(a, b, d);
	return m;
}
export function ball(
	g: T.Object3D,
	c: number,
	x: number,
	y: number,
	z: number,
	a: number,
	b = a,
	d = a,
	rock = false,
) {
	const m = mesh(g, rock ? stone : sphere, c, x, y, z);
	m.scale.set(a, b, d);
	return m;
}
export function align(o: T.Object3D, a: P, b: P) {
	const start = new T.Vector3(...a),
		span = new T.Vector3(...b).sub(start);
	o.position.copy(start).addScaledVector(span, 0.5);
	o.scale.y = span.length();
	o.quaternion.setFromUnitVectors(axis, span.normalize());
	return o;
}
export function rod(
	g: T.Object3D,
	c: number,
	a: P,
	b: P,
	r: number,
	end = r,
	n = 10,
) {
	return align(mesh(g, new T.CylinderGeometry(end, r, 1, n), c), a, b);
}
export function arc(g: T.Object3D, c: number, r: number, ...pts: P[]) {
	return mesh(
		g,
		new T.TubeGeometry(
			new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
			pts.length * 3,
			r,
			7,
			false,
		),
		c,
	);
}
// Bake fixed details into one mesh, keeping independent joints outside.
export function bake(g: T.Group) {
	const parts: T.BufferGeometry[] = [];
	g.updateMatrixWorld(true);
	const inv = g.matrixWorld.clone().invert();
	g.traverse((m) => {
		if (!(m instanceof T.Mesh)) return;
		const geo: T.BufferGeometry = m.geometry.index
			? m.geometry.toNonIndexed()
			: m.geometry.clone();
		geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
		geo.deleteAttribute("uv");
		if (!geo.getAttribute("color")) {
			const count = geo.getAttribute("position").count,
				data = new Float32Array(count * 3);
			for (let i = 0; i < count; i++) m.material.color.toArray(data, i * 3);
			geo.setAttribute("color", new T.BufferAttribute(data, 3));
		}
		parts.push(geo);
	});
	const geo = mergeGeometries(parts)!;
	g.clear();
	g.add(
		new T.Mesh(
			geo,
			new T.MeshStandardMaterial({
				vertexColors: true,
				side: T.DoubleSide,
				roughness: 0.8,
			}),
		),
	);
	return g;
}
export function disc(
	g: T.Object3D,
	c: number,
	x: number,
	y: number,
	z: number,
	r: number,
	h: number,
) {
	return rod(g, c, [x, y - h / 2, z], [x, y + h / 2, z], r, r, 48);
}
export function texture(
	g: T.Object3D,
	w: number,
	h: number,
	paint: (ctx: CanvasRenderingContext2D) => void,
) {
	const el = document.createElement("canvas");
	el.width = 1200;
	el.height = Math.round((1200 * h) / w);
	paint(el.getContext("2d")!);
	const map = new T.CanvasTexture(el);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 4;
	return add(
		g,
		new T.Mesh(
			new T.PlaneGeometry(w, h),
			new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide }),
		),
	);
}
export function shade(
	g: T.Object3D,
	x: number,
	z: number,
	w: number,
	d: number,
	y = 0.009,
) {
	const m = texture(g, 2, 2, (c) => {
		const gradient = c.createRadialGradient(600, 600, 0, 600, 600, 600);
		gradient.addColorStop(0, "#100f19ab");
		gradient.addColorStop(1, "#100f1900");
		c.fillStyle = gradient;
		c.fillRect(0, 0, 1200, 1200);
	});
	m.material.depthWrite = false;
	m.rotation.x = -Math.PI / 2;
	m.position.set(x, y, z);
	m.scale.set(w, d, 1);
	return m;
}
