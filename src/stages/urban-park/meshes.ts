import {
	BufferAttribute,
	BufferGeometry,
	Float32BufferAttribute,
	InstancedMesh,
	Matrix4,
	Mesh,
	ShaderMaterial,
	Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
	bar,
	built,
	frame,
	point,
	way,
	type Built,
	type Of,
	type Frame,
} from "../../algorithms/house/pieces";
import { stuffs } from "../../algorithms/house/stuffs";
import { rock, rockForms } from "../../algorithms/rock";
import { CROSS } from "../../algorithms/american-city/street";
import type { Park } from "../../algorithms/urban-park";
import {
	masonry,
	neighbourhood,
} from "../../algorithms/urban-park/architecture";
import { level, street, walk } from "../../algorithms/urban-park/land";
import { greens, crown } from "../../algorithms/urban-park/green";
import type { V } from "../../algorithms/vector";
import { bench } from "../../things/bench";
import { lamppost } from "../../things/lamppost";
import { builtGeometry } from "../../parts/grounds/shape";
import {
	blockVertex,
	blockFragment,
	furnitureVertex,
	furnitureFragment,
} from "../../parts/american-city/glsl";
import type { PropShape } from "../../parts/models/read";
import { lighting, type Shared } from "../open-light";
import { groveVertex, treetops } from "./surfaces";

export const placed = (shape: Built, x = 0, y = 0, z = 0, turn = 0) => ({
	shape,
	x,
	y,
	z,
	turn,
});
export function field(p: Park) {
	const { nx, nz, count, stride, sx, sz, heights, dist, trail, margin } =
		p.grid;
	const coords = new Float32Array(count * 3),
		land = new Float32Array(count * 4);
	const faces = new Uint32Array(nx * nz * 6);
	const depth = new Float32Array(count * 4),
		wet: number[] = [];
	let f = 0;
	for (let j = 0; j <= nz; j++)
		for (let k = 0; k <= nx; k++) {
			const i = j * stride + k;
			coords.set([k * sx - p.w, heights[i]!, j * sz - p.h], 3 * i);
			land.set([dist[i]!, trail[i]!, margin[i]!, 6], 4 * i);
			depth[i * 4] = level - heights[i]!;
			if (j === nz || k === nx) continue;
			const row = [i, i + stride, i + 1, i + 1, i + stride, i + stride + 1];
			faces.set(row, f);
			f += 6;
			if (row.some((q) => heights[q]! < level)) wet.push(...row);
		}
	for (const { x, z } of p.trees) {
		const a = Math.round((x + p.w) / sx),
			b = Math.round((z + p.h) / sz);
		for (let j = Math.max(b - 3, 0); j <= Math.min(b + 3, nz); j++)
			for (let i = Math.max(a - 3, 0); i <= Math.min(a + 3, nx); i++) {
				const off = 4 * (j * stride + i) + 3;
				land[off] = Math.min(
					land[off]!,
					Math.hypot(i * sx - p.w - x, j * sz - p.h - z),
				);
			}
	}
	const ground = new BufferGeometry();
	ground.setAttribute("position", new BufferAttribute(coords, 3));
	ground.setAttribute("aLand", new BufferAttribute(land, 4));
	ground.setIndex(new BufferAttribute(faces, 1));
	ground.computeVertexNormals();
	const lake = new BufferGeometry();
	const surface = coords.slice();
	for (let i = 0; i < count; i++) surface[i * 3 + 1] = level;
	lake.setAttribute("position", new BufferAttribute(surface, 3));
	lake.setAttribute("aWater", new BufferAttribute(depth, 4));
	lake.setIndex(wet);
	lake.computeBoundingSphere();
	// Reuse only the cells below water to find the bounds for reflection culling.
	const outline = new Float32BufferAttribute(
		wet.flatMap((i) => [coords[i * 3]!, level, coords[i * 3 + 2]!]),
		3,
	);
	return { ground, lake, outline };
}
type Shape = {
	position: ArrayLike<number>;
	normal: ArrayLike<number>;
	index: ArrayLike<number>;
};
function piece(out: Built, f: Frame, mesh: Shape, of: Of) {
	const start = out.position.length / 3;
	for (let i = 0; i < mesh.position.length; i += 3) {
		const local: V = [
			mesh.position[i]!,
			mesh.position[i + 1]!,
			mesh.position[i + 2]!,
		];
		const n = way(f, [
			mesh.normal[i]!,
			mesh.normal[i + 1]!,
			mesh.normal[i + 2]!,
		]);
		out.position.push(...point(f, local));
		out.normal.push(...n);
		out.grain.push(
			Math.abs(n[0]) > 0.72 ? local[2] : local[0],
			Math.abs(n[1]) > 0.72 ? local[2] : local[1],
		);
		out.tint.push(...of.tint);
		out.look.push(stuffs.indexOf(of.stuff), of.seed ?? 0, 255);
	}
	for (let i = 0; i < mesh.index.length; i++)
		out.index.push(start + mesh.index[i]!);
}
const metal: Of = { stuff: "iron", tint: [0.131, 0.187, 0.169] };
function colour(name: string): Of {
	switch (name) {
		case "iron":
			return metal;
		case "granite":
			return { stuff: "ashlar", tint: [0.703, 0.578, 0.429] };
		case "glow":
			return { stuff: "lamp", tint: [0.944, 0.839, 0.619] };
		default:
			return { stuff: "timber", tint: [0.482, 0.313, 0.171] };
	}
}
function loose(p: Park) {
	const out = built();
	// Make each design once, then repeat its parts without rerunning the maker.
	const seat = bench({ wide: 1.94, seat: 0.465, back: 0.476 }, p.seed);
	const post = lamppost({ kind: "gas", high: 3.82 }, p.seed);
	for (const { x, z, turn, kind } of p.fittings) {
		if (kind !== "bench" && kind !== "lamp") continue;
		const f = frame([x, p.bedAt(x, z), z], turn);
		for (const { shape, stuff } of (kind === "bench" ? seat : post).parts)
			piece(out, f, shape, colour(stuff));
		if (kind === "bench")
			for (const side of [-1, 1]) {
				const u = side * 0.919;
				bar(
					out,
					f,
					[u, 0.46, 0.145],
					[u, 0.724, 0.145],
					0.043,
					0.051,
					metal,
					[0, 0, 1],
				);
				bar(out, f, [u, 0.724, 0.179], [u, 0.724, -0.246], 0.055, 0.045, metal);
			}
	}
	p.rocks.forEach(({ x, z, turn, size }, i) => {
		const mesh = rock(
			{ ...rockForms.granite, metres: size, worn: 0.11, high: [0.37, 0.58] },
			p.seed + i,
		);
		piece(out, frame([x, p.bedAt(x, z) - size * 0.074, z], turn), mesh, {
			stuff: "rubble",
			tint: [0.395, 0.394, 0.365],
			seed: i % 256,
		});
	});
	return out;
}
export function structures(p: Park, shared: Shared) {
	const park = masonry(p),
		city = neighbourhood(p);
	const { bushes, blades, leaves } = greens(p);
	const [x, , z] = city.home.at;
	const grounds = builtGeometry([
		placed(park.out),
		placed(loose(p)),
		placed(p.crossingBridge.shape, p.bx, 0, p.bz, Math.PI / 2),
	]);
	const streetShape = builtGeometry([placed(city.lots, x, 0, z, Math.PI)]);
	const glass = builtGeometry([placed(city.panes, x, 0, z, Math.PI)]);
	const net = builtGeometry([placed(city.net, x, 0, z, Math.PI)]);
	const cover = builtGeometry([placed(bushes), placed(blades), placed(leaves)]);
	const facade = new ShaderMaterial({
		uniforms: shared,
		vertexShader: blockVertex,
		fragmentShader: blockFragment(lighting),
	});
	function skyline(near: boolean) {
		const shapes = city.groups
			.filter((g) => g.near === near)
			.map(({ mesh, x, z, quarter }) => {
				const b = new BufferGeometry();
				b.setAttribute("position", new BufferAttribute(mesh.position, 3));
				b.setAttribute("normal", new BufferAttribute(mesh.normal, 3));
				b.setAttribute("uv", new BufferAttribute(mesh.uv!, 2));
				b.setAttribute("aWall", new BufferAttribute(mesh.extra.look!.data, 4));
				b.setAttribute(
					"aWindow",
					new BufferAttribute(mesh.extra.window!.data, 4),
				);
				b.setIndex(new BufferAttribute(mesh.index, 1));
				return b.rotateY((quarter * Math.PI) / 2).translate(x, 0, z);
			});
		const geometry = mergeGeometries(shapes);
		for (const g of shapes) g.dispose();
		return new Mesh(geometry, facade);
	}
	const tops = new InstancedMesh(
		builtGeometry([placed(crown())]),
		new ShaderMaterial({
			uniforms: shared,
			vertexShader: groveVertex,
			fragmentShader: treetops,
		}),
		p.trees.length,
	);
	p.trees.forEach(({ x, z, turn, tall }, i) =>
		tops.setMatrixAt(
			i,
			new Matrix4()
				.makeRotationY(turn)
				.scale(new Vector3(tall, tall, tall))
				.setPosition(x, p.bedAt(x, z), z),
		),
	);
	return {
		grounds,
		streetShape,
		glass,
		net,
		displays: city.displays,
		cover,
		tops,
		near: skyline(true),
		far: skyline(false),
		lines: [...city.lines, ...park.lines],
	};
}
export function furnished(
	p: Park,
	displays: ReturnType<typeof neighbourhood>["displays"],
	name: string,
	model: PropShape,
	uniforms: Shared,
) {
	const transforms: Matrix4[] = [];
	const put = (x: number, y: number, z: number, turn: number) =>
		transforms.push(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
	for (const item of displays)
		if (item.name === name) {
			const [x, y, z] = item.at;
			put(CROSS - x, y, p.h + street - z, item.turn + Math.PI);
		}
	if (name === "bin")
		for (const it of p.fittings)
			if (it.kind === "bin") put(it.x, p.bedAt(it.x, it.z), it.z, it.turn);
	for (const side of [1, -1]) {
		const x = 3.74 * side,
			z = p.h + (side === 1 ? 0 : street) + side * (walk - 0.61),
			turn = side < 0 ? Math.PI : 0;
		if (name === "signal") put(x, 4.62, z + side * 4.24, turn + Math.PI / 2);
		if (name === "walk") put(x, 2.42, z + side * 0.132, turn);
		if (name === "fireplug")
			put(side === 1 ? x + 4.56 : 5.6, 0, z - side * 0.16, turn);
	}
	const mesh = new InstancedMesh(
		model.near,
		new ShaderMaterial({
			vertexShader: furnitureVertex,
			fragmentShader: furnitureFragment(lighting),
			uniforms,
			defines: name === "signal" ? { TRAFFIC: 1 } : {},
		}),
		transforms.length,
	);
	transforms.forEach((m, i) => mesh.setMatrixAt(i, m));
	return mesh;
}
