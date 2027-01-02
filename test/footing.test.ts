/** The shade under a thing goes by what is seen of it: it leaves the ground only with the thing. */
import { expect, test } from "bun:test";
import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
} from "three";
import { footed } from "../src/player/footing";

const flat = new MeshBasicMaterial();
/** Six metres by five, and one high, its middle being its own; its bulk goes down into the ground, as it is as thick as wide. */
const wide = () => new Group().add(new Mesh(new BoxGeometry(6, 1, 5), flat));
const bulk = {
	from: [-0.5, 0, 0],
	to: [0.5, 0, 0],
	round: 2.5,
} as const;

test("what is low and wide has its shade on the ground that it stands on, and takes it along as it rises", () => {
	const it = wide();
	expect(footed(it, [bulk], 0.5)[0]!.from[1]).toBeCloseTo(0);
	it.children[0]!.position.y = 2;
	expect(footed(it, [bulk], 0.5)[0]!.from[1]).toBeCloseTo(1.9);
});

test("of what is drawn anew for each picture, only what is drawn counts", () => {
	const near = [0, 0, 0, 1, 0, 0, 0, 1, 0];
	const geometry = new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array([...near, ...near.map((much) => much + 40)]),
			3,
		),
	);
	const it = new Group().add(new Mesh(geometry, flat));
	const own = { from: [0.5, 0.5, 0], to: [0.5, 0.5, 0], round: 0.5 } as const;
	const at = () => footed(it, [own], 0)[0]!.from;
	expect(at()[0]).toBeCloseTo(0.5);
	geometry.setDrawRange(3, 3);
	expect(at()[0]).toBeGreaterThan(30);
	geometry.setDrawRange(0, 3);
	expect(at()[0]).toBeCloseTo(0.5);
});
