import * as T from "three";
import {
	block,
	post,
	solid,
	plate,
	meshOf,
	type V,
	type Flat,
} from "../../../src/algorithms/solid";

export const iron = 0x293c47,
	brass = 0xa28355,
	ivory = 0xede6cf,
	oak = 0xa5653d;
export const sides = [-1, 1] as const;

/** One indexed mesh per rigid assembly. Coordinates and member sizes are in metres. */
export class Assembly {
	private readonly data = solid();
	private readonly tint: number[] = [];
	private color(hex: number) {
		const { r, g, b } = new T.Color(hex);
		while (this.tint.length < this.data.position.length)
			this.tint.push(r, g, b);
	}
	box(
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		edge = 0,
	) {
		block(
			this.data,
			[x - w / 2, y - h / 2, z - d / 2],
			[x + w / 2, y + h / 2, z + d / 2],
			edge,
		);
		this.color(color);
	}
	rod(
		color: number,
		a: V,
		b: V,
		diameter: number,
		segments = 10,
		tip = diameter,
	) {
		post(this.data, a, b, [diameter, tip], { sides: segments, bevel: 0 });
		this.color(color);
	}
	/** Flat strap or beam in an elevation, cut perpendicular to its centre line. */
	strut(color: number, a: Flat, b: Flat, z: number, w: number, depth: number) {
		const [x, y] = a,
			[u, v] = b;
		const k = w / (2 * Math.hypot(u - x, v - y)),
			dx = (v - y) * k,
			dy = (x - u) * k;
		this.web(color, z, depth, [
			[x + dx, y + dy],
			[u + dx, v + dy],
			[u - dx, v - dy],
			[x - dx, y - dy],
		]);
	}
	web(color: number, z: number, depth: number, outline: Flat[]) {
		plate(this.data, outline, "z", [z - depth / 2, z + depth / 2], 0);
		this.color(color);
	}
	finish(name: string) {
		const shape = meshOf(this.data),
			g = new T.BufferGeometry();
		g.setAttribute("position", new T.BufferAttribute(shape.position, 3));
		g.setAttribute("normal", new T.BufferAttribute(shape.normal, 3));
		g.setAttribute("color", new T.Float32BufferAttribute(this.tint, 3));
		g.setIndex(new T.BufferAttribute(shape.index, 1));
		const part = new T.Mesh(
			g,
			new T.MeshLambertMaterial({ vertexColors: true }),
		);
		part.name = name;
		part.receiveShadow = part.castShadow = true;
		return part;
	}
}
