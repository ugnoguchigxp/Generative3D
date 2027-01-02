import {
	BufferAttribute,
	BufferGeometry,
	Color,
	InstancedMesh,
	MeshLambertMaterial,
} from "three";
import { basket } from "../../things/basket";
import { crate } from "../../things/crate";
import { barrel } from "../../things/barrel";
import { bench } from "../../things/bench";
import { planter } from "../../things/planter";
import { laundry } from "../../things/laundry";
import type { Build } from "../../places/india/builder";

const makes = {
	fruit: () =>
		basket({ wide: 0.59, side: 0.22, handle: "none", holds: "fruit" }),
	wicker: () => basket({ wide: 0.56, side: 0.215, handle: "none" }),
	flowers: () => planter({ plant: "flowers", pot: 0.37, wide: 0.48 }),
	box: () => crate({ kind: "slats" }),
	seat: () => bench(),
	cask: () => barrel({ wide: 0.51, high: 0.68, hoops: "iron" }),
	folded: () => laundry({ wide: 0.42 }),
};
const colours: Record<string, number> = {
	wicker: 0xc7965c,
	"wicker-dark": 0x85552d,
	beech: 0xb48453,
	"beech-in": 0x8a583a,
	"beech-up": 0x9f7146,
	iron: 0x3e413c,
	oak: 0x78492b,
	terracotta: 0xa85133,
	leaf: 0x557637,
	"leaf-young": 0x809a56,
	stem: 0x718444,
	soil: 0x523f31,
	brass: 0xa68852,
	cedar: 0xb77a49,
	"cedar-in": 0x99603a,
	petal: 0xd77831,
	apple: 0xb44728,
	lemon: 0xd8a440,
	sheet: 0xf7e7cd,
};
/** One instanced draw per sort of goods. A place only records where each is needed. */
export function goods(b: Build) {
	for (const [kind, list] of b.goods) {
		const thing = makes[kind]();
		const g = new BufferGeometry();
		const points: number[] = [],
			normals: number[] = [],
			paints: number[] = [],
			indices: number[] = [];
		for (const { shape, stuff } of thing.parts) {
			const base = points.length / 3;
			const c = new Color(colours[stuff] ?? 0x694433);
			for (const index of shape.index) indices.push(base + index);
			for (const x of shape.position) points.push(x);
			for (const n of shape.normal) normals.push(n);
			for (let i = 0; i < shape.position.length; i += 3)
				paints.push(c.r, c.g, c.b);
		}
		g.setIndex(indices);
		for (const [name, data] of Object.entries({
			position: points,
			normal: normals,
			color: paints,
		}))
			g.setAttribute(name, new BufferAttribute(new Float32Array(data), 3));
		const mesh = new InstancedMesh(
			g,
			new MeshLambertMaterial({ vertexColors: true }),
			list.length,
		);
		mesh.name = kind;
		for (const [i, { matrix, tint }] of list.entries()) {
			mesh.setMatrixAt(i, matrix);
			mesh.setColorAt(i, tint);
		}
		mesh.castShadow = mesh.receiveShadow = true;
		b.group.add(mesh);
	}
}
