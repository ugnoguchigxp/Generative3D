import {
	BufferGeometry,
	Float32BufferAttribute,
	Group,
	Mesh,
	ShapeUtils,
	Vector2,
	MeshStandardMaterial,
	DoubleSide,
} from "three";
import { boats } from "../../src/algorithms/boat";
import { roomAt } from "../../src/algorithms/boat/hull";
import type { Surface } from "../../src/algorithms/boat/paint";
import { clipped } from "../../src/algorithms/boat/shaped";
import { grain } from "./grain";
import { boat } from "../../src/things/boat";

// The three thwarts stay whole. The last, wider cut leaves room for the eye on the bow.
const cuts = [-1.81, -1.49, -1.026, -0.605, -0.092, 0.337, 0.845, 1.207, 1.81];
const parts = ["hull", "inside", "rim", "fitted-oak"] as const;
type Part = (typeof parts)[number];

function geometry(s: Surface, center: number) {
	const g = new BufferGeometry();
	g.setIndex(s.index);
	g.setAttribute("position", new Float32BufferAttribute(s.position, 3));
	g.setAttribute("normal", new Float32BufferAttribute(s.normal, 3));
	// Side elevation of the intact hull. The grain and the mark stay on the piece as it moves.
	const uv: number[] = [];
	for (let i = 0; i < s.position.length; i += 3)
		uv.push(0.5 + s.position[i + 2]! / boats.rowing.long, s.position[i + 1]!);
	g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
	return g.translate(0, 0, -center);
}

// Join the two skins at a cut. Keep the open well of the rowing boat, including its floor.
function edge(s: Surface, at: number) {
	const points = new Map<string, Vector2>();
	for (let i = 0; i < s.position.length; i += 3) {
		if (Math.abs(s.position[i + 2]! - at) > 1e-6) continue;
		const v = new Vector2(s.position[i]!, s.position[i + 1]!);
		points.set(v.x.toFixed(6) + "/" + v.y.toFixed(6), v);
	}
	return [...points.values()].sort((a, b) => a.x - b.x);
}

function end(
	outer: Surface,
	inner: Surface,
	at: number,
	center: number,
	aft: boolean,
) {
	const loop = edge(outer, at).concat(edge(inner, at).reverse());
	const tris = ShapeUtils.triangulateShape(loop, []).flat();
	const g = new BufferGeometry();
	g.setAttribute(
		"position",
		new Float32BufferAttribute(
			loop.flatMap((p) => [p.x, p.y, at - center]),
			3,
		),
	);
	g.setIndex(aft ? tris.reverse() : tris);
	g.computeVertexNormals();
	return g;
}

/** Eight removable slices of the shared rowing boat, bow first. Metres, +Z forward, keel at 0.
 * The two sets use the same cuts. Lift a slice by its own origin, without moving its neighbours. */
export function cutBoat(set: "original" | "replacement") {
	const old = set === "original";
	const finish = (color: number) =>
		new MeshStandardMaterial({ color, roughness: 0.59, side: DoubleSide });
	const wood = {
		hull: new MeshStandardMaterial({
			map: grain(old, cuts),
			roughness: 0.58,
			side: DoubleSide,
		}),
		inside: finish(old ? 0x965635 : 0xe0b67f),
		rim: finish(old ? 0xcd9252 : 0xf4d49b),
		"fitted-oak": finish(old ? 0xe1ac6c : 0xb57649),
		end: finish(old ? 0x6b402c : 0xb18450),
	};
	const source = boat({ kind: "rowing", paint: "bare" }, 7);
	const skins = parts.map((name) => {
		const { position, normal, index } = source.parts.find(
			(p) => p.name === name,
		)!.shape;
		return {
			name,
			surface: {
				position: Array.from(position),
				normal: Array.from(normal),
				index: Array.from(index),
				tint: Array.from(position, () => 1),
			},
		};
	});
	return cuts
		.slice(1)
		.map((to, i) => {
			const from = cuts[i]!;
			const center = (from + to) / 2;
			const piece = new Group();
			piece.position.z = center;
			piece.name = "section-" + (cuts.length - 1 - i);
			const put = (name: Part | "end", shape: BufferGeometry) => {
				// The straight seat ends of the full-size prop poke through the curved skin at this scale.
				if (name === "fitted-oak") {
					const a = shape.getAttribute("position");
					for (let j = 0; j < a.count; j++) {
						const t = 0.5 + (a.getZ(j) + center) / boats.rowing.long;
						const half = roomAt(boats.rowing, t, a.getY(j));
						a.setX(j, Math.sign(a.getX(j)) * (half + 0.012));
					}
					shape.computeVertexNormals();
				}
				const mesh = new Mesh(shape, wood[name]);
				mesh.name = name;
				mesh.castShadow = mesh.receiveShadow = true;
				piece.add(mesh);
			};
			const surfaces = skins.map(({ name, surface }) => {
				const s = clipped(clipped(surface, from, 1), to, -1);
				if (s.index.length) put(name, geometry(s, center));
				return s;
			});
			if (i > 0)
				put("end", end(surfaces[0]!, surfaces[1]!, from, center, true));
			if (i < cuts.length - 2)
				put("end", end(surfaces[0]!, surfaces[1]!, to, center, false));
			return piece;
		})
		.reverse();
}
