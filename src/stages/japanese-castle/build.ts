import {
	type Material,
	Mesh,
	Box3,
	BufferAttribute,
	BufferGeometry,
	Sphere,
	Vector3,
} from "three";
import { bailey } from "../../algorithms/edo/bailey";
import { edoStreet } from "../../algorithms/edo";
import { ground, shapeOfLot } from "../../algorithms/edo/shape";
import { gateLeaf } from "../../algorithms/edo/castle-defence";
import { builder, iron, soot, wood } from "../../algorithms/edo/build";
import { shrub } from "../../algorithms/edo/palace";
import { built, turned, type Built } from "../../algorithms/house/pieces";
import { landmark } from "../../algorithms/landmark";
import { HOME } from "../../algorithms/landmark/kit";
import { randomOf } from "../../algorithms/random";
import { builtGeometry, type Placed } from "../../parts/grounds/shape";
import type { castleSite } from "./plan";
import { castleFloor } from "./floor";
type Site = ReturnType<typeof castleSite>;

/** The hinge is the origin, so posing never depends on the previous frame. */
function gatePanel(side: number) {
	const out = built();
	const b = builder(out, HOME).here([-side * 1.18, 0, 0]);
	gateLeaf({ out, detail: 2, chance: randomOf(0, 1) }, b, side);
	for (const h of [0.52, 1.93, 2.83]) {
		b.box(-1.15, 1.15, h - 0.078, h + 0.078, -0.19, -0.076, soot);
		for (let k = -3; k <= 3; k++)
			b.box(
				0.32 * k - 0.019,
				0.32 * k + 0.019,
				h - 0.019,
				h + 0.019,
				-0.207,
				-0.19,
				iron,
			);
	}
	for (let k = -4; k <= 4; k++) {
		const x = k * 0.255;
		b.box(x - 0.002, x + 0.002, 0.06, 3.33, 0.129, 0.131, soot);
	}
	return builtGeometry([{ shape: out, x: 0, y: 0, z: 0, turn: 0 }]);
}

/** Both the theatre and the walk put the same two leaves on the same hinges. */
export function castleDoors(material: Material, gateZ: number) {
	const moving = [-1, 1].map((s) => {
		const mesh = new Mesh(gatePanel(s), material);
		mesh.position.set(s * 2.36, 0.021, gateZ - 0.39);
		return mesh;
	});
	return {
		moving,
		open(fraction: number) {
			for (const mesh of moving)
				mesh.rotation.y =
					(-Math.sign(mesh.position.x) * fraction * Math.PI) / 2;
		},
	};
}

/** Keep the runners and the bridge deck clear. On land the lanterns have low stone footings. */
export function foreground(
	site: Site,
	floor: (x: number, z: number) => number,
	seed: number,
) {
	const out = built(),
		b = builder(out, HOME),
		pick = randomOf(seed, 287);
	const lights: Vector3[] = [];
	for (const s of [-1, 1]) {
		const x = s * (site.gate ? 2.09 : site.bridge ? 2.47 : 1.99);
		const z = site.gate ? -2.66 : site.bridge ? -2.1 : s === 1 ? -2.54 : 1.87;
		const y = floor(x, z);
		const stand = b.here([x, y, z]);
		stand.box(
			-0.21,
			0.21,
			-0.023,
			0.095,
			-0.21,
			0.21,
			site.bridge || site.gate
				? wood
				: { stuff: "ashlar", tint: [0.44, 0.431, 0.406] },
		);
		stand.box(-0.075, 0.075, 0.09, 1.09, -0.075, 0.075, soot);
		for (const h of [0.145, 0.78, 0.99, 1.61])
			stand.box(-0.102, 0.102, h, h + 0.052, -0.102, 0.102, iron);
		stand.box(-0.184, 0.184, 1.1, 1.56, -0.184, 0.184, {
			stuff: "lamp",
			tint: [0.9, 0.795, 0.58],
		});
		for (const dx of [-0.19, 0.19])
			for (const dz of [-0.19, 0.19])
				stand.box(
					dx - 0.022,
					dx + 0.022,
					1.08,
					1.59,
					dz - 0.022,
					dz + 0.022,
					soot,
				);
		for (const h of [1.06, 1.23, 1.43, 1.56])
			stand.box(
				-0.218,
				0.218,
				h,
				h + (h === 1.06 ? 0.052 : 0.023),
				-0.218,
				0.218,
				wood,
			);
		turned(
			out,
			stand.f,
			[0, 1.58, 0],
			[
				[0.428, 0],
				[0.426, 0.045],
				[0.127, 0.153],
				[0.028, 0.21],
			],
			iron,
			8,
		);
		lights.push(new Vector3(x, y + 1.34, z));
		if (site.bridge || site.gate) continue;
		for (let i = 0; i < 4; i++) {
			const px = x + s * (0.43 + 0.38 * pick()),
				pz = z + (pick() - 0.5) * 1.6;
			shrub(
				b.here([px, floor(px, pz), pz]),
				0.32 + pick() * 0.38,
				pick,
				i === 3,
			);
		}
		for (let i = 0; i < 38; i++) {
			const px = x + s * (pick() * 0.85 - 0.18),
				pz = z + pick() * 3.2 - 1.6;
			const r = 0.012 + pick() ** 3 * 0.084;
			turned(
				out,
				b.f,
				[px, floor(px, pz) - 0.007, pz],
				[
					[r, 0],
					[0.82 * r, 0.38 * r],
					[0.22 * r, 0.57 * r],
				],
				{ stuff: "concrete", tint: [0.46, 0.42, 0.34] },
				5,
			);
		}
	}
	return { lights, shape: out };
}

/** Share vertex buffers, but cull in blocks. Only the blocks by the actors enter the shadow pass. */
function blocks(
	{ shape, ...put }: Placed,
	drawn: BufferGeometry[],
	casts: BufferGeometry[],
) {
	const geo = builtGeometry([{ shape, ...put }]);
	const pos = geo.getAttribute("position").array;
	const cells = new Map<number, { indices: number[]; box: Box3 }>();
	const point = new Vector3();
	for (let k = 0; k < shape.index.length; k += 3) {
		const a = shape.index[k]!,
			b = shape.index[k + 1]!,
			c = shape.index[k + 2]!;
		const x = pos[3 * a]!,
			z = pos[3 * a + 2]!,
			far = Math.max(Math.abs(x), Math.abs(z));
		const span = far > 620 ? 920 : far > 210 ? 210 : 60;
		const key =
			span * 100000 + Math.round(x / span) * 100 + Math.round(z / span);
		let cell = cells.get(key);
		if (!cell) {
			cell = { indices: [], box: new Box3() };
			cells.set(key, cell);
		}
		cell.indices.push(a, b, c);
		cell.box.expandByPoint(point.fromArray(pos, 3 * a));
		cell.box.expandByPoint(point.fromArray(pos, 3 * b));
		cell.box.expandByPoint(point.fromArray(pos, 3 * c));
	}
	for (const { indices, box } of cells.values()) {
		const g = new BufferGeometry();
		for (const [name, attr] of Object.entries(geo.attributes))
			g.setAttribute(name, attr);
		g.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
		g.boundingBox = box;
		g.boundingSphere = box.getBoundingSphere(new Sphere());
		drawn.push(g);
		if (box.min.x < 24 && box.max.x > -24 && box.min.z < 24 && box.max.z > -64)
			casts.push(g);
	}
}

export function makeCastle(site: Site, seed: number) {
	const { style, put } = site;
	const keep =
		style === "odawara"
			? undefined
			: landmark("japanese-castle", { ...site.tower, style }, seed, 1);
	const width = Math.ceil(keep?.size[0] ?? 0),
		depth = Math.ceil(keep?.size[2] ?? 0);
	const c = bailey(
		{ style, relief: site.relief, width, depth },
		seed,
		site.gate,
	);
	const groundAt = castleFloor(site, [c.shape, c.surroundings]);
	const detail = foreground(site, groundAt, seed);
	const drawn: BufferGeometry[] = [],
		casts: BufferGeometry[] = [];
	for (const shape of [c.shape, c.surroundings])
		blocks({ shape, ...put }, drawn, casts);
	const place = (shape: Built, x: number, y: number, z: number, turn = 0) => {
		const co = Math.cos(put.turn),
			si = Math.sin(put.turn);
		return {
			shape,
			x: put.x + co * x + si * z,
			y: put.y + y,
			z: put.z - si * x + co * z,
			turn: turn + put.turn,
		};
	};
	if (keep) blocks(place(keep.shape, 0, c.rise, c.keepZ), drawn, casts);
	const { outerGate, marketEnd } = c.district;
	const street = edoStreet({}, seed);
	const { long, road, deep, opposite } = street.values;
	const town = (shape: Built) =>
		place(shape, outerGate, 0, marketEnd + long / 2, Math.PI / 2);
	blocks(town(ground(long, road, deep, opposite)), drawn, casts);
	for (const lot of street.lots)
		blocks(town(shapeOfLot(lot, false)), drawn, casts);
	const near = builtGeometry([
		{ shape: detail.shape, x: 0, y: 0, z: 0, turn: 0 },
	]);
	drawn.push(near);
	casts.push(near);
	return {
		groundAt,
		drawn,
		casts,
		lights: detail.lights,
		level: c.water + put.y,
	};
}
