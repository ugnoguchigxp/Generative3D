/** The bronze gods and the vessels of the Greek town (../greek-town), where they stand in the city of the gods, and as finely as one sees them. */
import {
	type BufferGeometry,
	Float32BufferAttribute,
	Group,
	InstancedMesh,
	Matrix4,
	type ShaderMaterial,
	Vector3,
} from "three";
import { stuffs } from "../../algorithms/house/stuffs";
import type { V } from "../../algorithms/vector";
import { loadGreekModels } from "../greek-town/three";

type Stock = Awaited<ReturnType<typeof loadGreekModels>>;
export type Figure = { name: keyof Stock; at: V; turn: number; size: number };
const clay = new Set<Figure["name"]>(["hydria", "basket"]);
/** Metres, for one as large as it was made, up to which it is drawn as `near` and as `mid`. */
const UNTIL = [11, 34] as const;

/** `made`: a material for what is of so many a stuff; `casts` is filled once they are there, with what throws their shadows. */
export function figures(
	all: readonly Figure[],
	made: (stuff: number) => ShaderMaterial,
	casts: BufferGeometry,
) {
	const group = new Group();
	const [bronze, earth] = [
		made(stuffs.indexOf("iron")),
		made(stuffs.indexOf("clay")),
	];
	const places = all.map(({ at, turn, size }) =>
		new Matrix4()
			.makeRotationY(turn)
			.scale(new Vector3(size, size, size))
			.setPosition(...at),
	);
	let stock: Stock | undefined;
	let meshes: { it: Figure; mesh: InstancedMesh }[] = [];
	return {
		group,
		async load() {
			stock ??= await loadGreekModels();
			if (meshes.length) return;
			meshes = all.map((it, i) => {
				const mesh = new InstancedMesh(
					stock![it.name].far,
					clay.has(it.name) ? earth : bronze,
					1,
				);
				mesh.setMatrixAt(0, places[i]!);
				group.add(mesh);
				return { it, mesh };
			});
			const [position, index]: [number[], number[]] = [[], []];
			const p = new Vector3();
			all.forEach((it, i) => {
				const from = stock![it.name].far;
				const own = from.getAttribute("position");
				const first = position.length / 3;
				for (let k = 0; k < own.count; k++)
					position.push(
						...p.fromBufferAttribute(own, k).applyMatrix4(places[i]!).toArray(),
					);
				const list = from.getIndex();
				for (let k = 0; k < (list?.count ?? own.count); k++)
					index.push(first + (list?.getX(k) ?? k));
			});
			casts.setAttribute("position", new Float32BufferAttribute(position, 3));
			casts.setIndex(index);
		},
		/** Before each picture from `x`, `z`. */
		keep(x: number, z: number) {
			for (const { it, mesh } of meshes) {
				const far = Math.hypot(it.at[0] - x, it.at[2] - z) / it.size;
				const own = stock![it.name];
				mesh.geometry =
					far < UNTIL[0] ? own.near : far < UNTIL[1] ? own.mid : own.far;
				mesh.visible = !clay.has(it.name) || far < 60;
			}
		},
		dispose() {
			for (const { mesh } of meshes) mesh.dispose();
			for (const shapes of Object.values(stock ?? {}))
				for (const own of Object.values(shapes)) own.dispose();
			for (const it of [bronze, earth]) it.dispose();
		},
	};
}
