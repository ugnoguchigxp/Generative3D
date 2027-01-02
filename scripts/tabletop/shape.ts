/** Work in millimetres. +Y is up, +Z points to the reader, writing tips point right. */
import { Document, Logger, NodeIO, type Material } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, quantize, weld } from "@gltf-transform/functions";
import sharp from "sharp";
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";
import { faultsOfFile, faultsOfShape } from "../models/check";

export type V = [number, number, number];
type Point = [number, number];
export const list = <T>(n: number, at: (i: number) => T) =>
	Array.from({ length: n }, (_, i) => at(i));
export const turn = (i: number, n: number) => (i * Math.PI * 2) / n;
export const brass = ["brass", 0xdfb56a, 0.63, 0.32] as const;
export const steel = ["steel", 0xc3cdd4, 0.68, 0.26] as const;
export const ink = ["ink", 0x262836, 0.1, 0.31] as const;
type Finish = readonly [string, number, number?, number?, string?];

export function print(
	name: string,
	w: number,
	h: number,
	background: string,
	art: string,
): Finish {
	return [
		name,
		0xffffff,
		0,
		0.78,
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${background}"/>${art}</svg>`,
	];
}

/** A patch has its own corners, so the end grain of a cut shaft has a sharp edge.
 * Side rows run around the shaft. On paper they run left to right, with the first row farthest away. */
class Surface {
	readonly xyz: number[] = [];
	readonly indices: number[] = [];
	readonly uv: number[] = [];
	constructor(readonly finish: Finish) {}
	private vertex(p: V, u = 0, v = 0) {
		this.xyz.push(...p);
		this.uv.push(u, v);
	}
	grid(
		rows: V[][],
		closed = false,
		reverse = false,
		us?: number[],
		vs?: number[],
	) {
		const n = rows[0]!.length;
		for (const [j, row] of rows.entries()) {
			const start = this.xyz.length / 3;
			for (const [i, p] of row.entries()) {
				this.vertex(
					p,
					us?.[i] ?? i / (n - 1),
					vs?.[j] ?? j / (rows.length - 1),
				);
				if (!j || (!closed && i === n - 1)) continue;
				const a = start + i,
					b = start + ((i + 1) % n);
				if (reverse) this.indices.push(a - n, b - n, a, b - n, b, a);
				else this.indices.push(a - n, a, b - n, b - n, a, b);
			}
		}
	}
	private end(row: V[], reverse: boolean) {
		const start = this.xyz.length / 3;
		for (const p of row) this.vertex(p);
		for (let i = 1; i < row.length - 1; i++)
			this.indices.push(
				start,
				start + i + Number(reverse),
				start + i + Number(!reverse),
			);
	}
	solid(rows: V[][]) {
		this.grid(rows, true);
		this.end(rows[0]!, false);
		this.end(rows.at(-1)!, true);
	}
	/** Sections along X are [position, half width in Z, centre height, half thickness, lateral offset]. */
	shaft(profile: [number, number, number, number, number?][], n = 12) {
		this.solid(
			profile.map(([x, w, y, h, z = 0]) =>
				list<V>(n, (i) => [
					x,
					y + h * Math.sin(turn(i, n)),
					z + w * Math.cos(turn(i, n)),
				]),
			),
		);
	}
	round(y: number, z: number, profile: Point[], n = 12) {
		this.shaft(
			profile.map(([x, r]) => [x, r, y, r, z]),
			n,
		);
	}
	lathe(x: number, z: number, profile: Point[], n = 12) {
		this.solid(
			profile.map(([y, r]) =>
				list<V>(n, (i) => [
					x + r * Math.cos(turn(i, n)),
					y,
					z + r * Math.sin(turn(i, n)),
				]),
			),
		);
	}
	/** Chamfered edges on a board or sheet. */
	board(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		r: number,
		bevel = 0,
	) {
		const row = (level: number, inset: number) => {
			const a = w / 2 - inset,
				b = d / 2 - inset,
				c = Math.max(0.01, r - inset * 0.5);
			return (
				[
					[a, b - c],
					[a - c, b],
					[-a + c, b],
					[-a, b - c],
					[-a, -b + c],
					[-a + c, -b],
					[a - c, -b],
					[a, -b + c],
				] as Point[]
			).map<V>(([u, v]) => [x + u, y + level, z + v]);
		};
		const l = h / 2;
		this.solid(
			bevel
				? [row(-l, bevel), row(-l + bevel, 0), row(l - bevel, 0), row(l, bevel)]
				: [row(-l, 0), row(l, 0)],
		);
	}
	/** A wire in any plane, transporting the section along bends. */
	wire(points: V[], radius: number, n = 6) {
		let side = new Vector3(0, 1, 0);
		const rows = points.map((p, j) => {
			const axis = new Vector3(...points[Math.min(j + 1, points.length - 1)]!)
				.sub(new Vector3(...points[Math.max(0, j - 1)]!))
				.normalize();
			if (Math.abs(side.dot(axis)) > 0.999) side.set(0, 0, 1);
			const up = side.clone().cross(axis).normalize();
			side = axis.clone().cross(up);
			return list<V>(n, (i) =>
				new Vector3(...p)
					.addScaledVector(side, radius * Math.cos(turn(i, n)))
					.addScaledVector(up, radius * Math.sin(turn(i, n)))
					.toArray(),
			);
		});
		this.solid(rows);
	}
}

class Part {
	readonly surfaces = new Map<string, Surface>();
	constructor(
		readonly name: string,
		readonly pivot: V,
	) {}
	use(finish: Finish) {
		let surface = this.surfaces.get(finish[0]);
		if (!surface) {
			surface = new Surface(finish);
			this.surfaces.set(finish[0], surface);
		}
		return surface;
	}
}

const metres = (v: V): V => [v[0] / 1000, v[1] / 1000, v[2] / 1000];
export class Model {
	readonly parts: Part[] = [];
	readonly marks: Record<string, V> = {};
	part(name: string, at: V = [0, 0, 0]) {
		const p = new Part(name, at);
		this.parts.push(p);
		return p;
	}
	mark(name: string, p: V) {
		this.marks[name] = metres(p);
	}
}

export async function build(name: string, model: Model) {
	const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN));
	const buffer = doc.createBuffer();
	const scene = doc.createScene(name + "-scene").setExtras(model.marks);
	const materials = new Map<string, Material>();
	const faults: string[] = [];
	for (const { name: part, pivot, surfaces } of model.parts) {
		const mesh = doc.createMesh();
		const joint = doc.createNode(part).setTranslation(metres(pivot));
		scene.addChild(joint.addChild(doc.createNode().setMesh(mesh)));
		for (const { finish, xyz, indices, uv } of surfaces.values()) {
			const [label, colour, metal = 0, rough = 0.58, art] = finish;
			let mat = materials.get(label);
			if (!mat) {
				const { r, g, b } = new Color(colour);
				mat = doc
					.createMaterial(label)
					.setBaseColorFactor([r, g, b, 1])
					.setMetallicFactor(metal)
					.setRoughnessFactor(rough);
				if (art) {
					doc.createExtension(EXTTextureWebP).setRequired(true);
					const bytes = await sharp(Buffer.from(art))
						.webp({ quality: 82, effort: 6 })
						.toBuffer();
					mat.setBaseColorTexture(
						doc
							.createTexture(label)
							.setImage(new Uint8Array(bytes))
							.setMimeType("image/webp"),
					);
				}
				materials.set(label, mat);
			}
			const geometry = new BufferGeometry();
			const position = Float32Array.from(
				xyz,
				(x, i) => (x - pivot[i % 3]!) / 1000,
			);
			geometry.setAttribute(
				"position",
				new Float32BufferAttribute(position, 3),
			);
			geometry.setIndex(indices);
			geometry.computeVertexNormals();
			const normal = Float32Array.from(geometry.getAttribute("normal").array);
			const texcoords = art ? Float32Array.from(uv) : undefined;
			const shape = {
				position,
				normal,
				index: Uint32Array.from(indices),
				uv: texcoords,
				extra: {},
			};
			for (const issue of faultsOfShape(shape))
				faults.push(`${part}/${label}: ${issue}`);
			const attribute = (
				type: "VEC2" | "VEC3" | "SCALAR",
				data: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
			) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data);
			const prim = doc
				.createPrimitive()
				.setMaterial(mat)
				.setIndices(attribute("SCALAR", Uint16Array.from(indices)))
				.setAttribute("POSITION", attribute("VEC3", position))
				.setAttribute("NORMAL", attribute("VEC3", normal));
			if (texcoords)
				prim.setAttribute("TEXCOORD_0", attribute("VEC2", texcoords));
			mesh.addPrimitive(prim);
		}
	}
	await doc.transform(
		weld(),
		dedup(),
		quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 14 }),
	);
	const bytes = await new NodeIO()
		.registerExtensions(ALL_EXTENSIONS)
		.writeBinary(doc);
	faults.push(...(await faultsOfFile(bytes)));
	if (bytes.length > 50_000) faults.push(`${bytes.length} bytes exceeds 50 KB`);
	return { bytes, faults };
}
