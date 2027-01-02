/**
 * Trains for a three.js scene, all of them made by ../../algorithms/train and none from a file: one car,
 * or a whole formation. Metres, its front at +z,
 * y = 0 at the rail, as the algorithm has it three.js has it too (y up), so nothing is turned.
 */
import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Group,
	Mesh,
	MeshStandardMaterial,
} from "three";
import {
	train,
	trainKinds,
	trainParts,
	type TrainKind,
	type TrainName,
} from "../../algorithms/train";
import type { Mesh as Shape } from "../../algorithms/mesh";
import { partColours, trainLooks } from "./kinds";

export type TrainMaterials = Record<
	(typeof trainParts)[number],
	MeshStandardMaterial
>;
/** The materials of one kind, shared by every car made from them: give them back with `dispose`. */
export function trainMaterials(name: TrainName): TrainMaterials {
	const look = trainLooks[name];
	const own = (color: number, roughness: number, metalness: number) =>
		new MeshStandardMaterial({ color, roughness, metalness });
	const glass = own(partColours.glass, 0.16, 0.35);
	if (name === "tram") {
		glass.color.setHex(0x425564);
		glass.transparent = true;
		glass.opacity = 0.46;
		glass.side = DoubleSide;
		glass.depthWrite = false;
	}
	return {
		body: own(look.body, 0.48, 0.22),
		glass,
		frame: own(partColours.frame, 0.62, 0.45),
		accent: own(look.accent, 0.5, 0.2),
		gear:
			name === "tram"
				? own(0x664330, 0.46, 0.09)
				: own(partColours.gear, 0.58, 0.5),
		brass: own(partColours.brass, 0.32, 0.48),
		lamp: new MeshStandardMaterial({
			color: partColours.lamp,
			emissive: partColours.lamp,
		}),
	};
}
/** Share positions and normals across the parts, giving each material its own index. */
function geometries(shape: Shape) {
	const partOf = shape.extra.part!.data;
	const byPart = new Map<number, number[]>();
	for (let t = 0; t < shape.index.length; t += 3) {
		const part = partOf[shape.index[t]!]!;
		const list = byPart.get(part) ?? [];
		list.push(shape.index[t]!, shape.index[t + 1]!, shape.index[t + 2]!);
		byPart.set(part, list);
	}
	const position = new BufferAttribute(shape.position, 3);
	const normal = new BufferAttribute(shape.normal, 3);
	return [...byPart].map(([part, index]) => {
		const geometry = new BufferGeometry();
		geometry.setAttribute("position", position);
		geometry.setAttribute("normal", normal);
		geometry.setIndex(index);
		geometry.computeBoundingSphere();
		return { part: trainParts[part]!, geometry };
	});
}
/** Gives back the geometries under an object; its materials are shared and stay. */
export function disposeTrain(object: Group) {
	object.traverse((child) => {
		if (child instanceof Mesh) child.geometry.dispose();
	});
}

/**
 * Trains as three.js objects. The caller adds `build` and `formation` to a scene and gives the
 * geometries back with `disposeTrain`, and the materials with `dispose` when the kind goes away.
 */
export function createSceneTrains(name: TrainName) {
	const materials = trainMaterials(name);
	const kind = trainKinds[name];
	const car = (own: TrainKind, seed: number, turned = false) => {
		const group = new Group();
		for (const { part, geometry } of geometries(train(own, seed))) {
			const mesh = new Mesh(geometry, materials[part]);
			mesh.castShadow = !mesh.material.transparent;
			mesh.receiveShadow = true;
			group.add(mesh);
		}
		if (turned) group.rotation.y = Math.PI;
		group.userData.long = own.long;
		return group;
	};
	/** A coach, an unpowered streetcar or an intermediate car without a nose. */
	const trailer = (seed: number) =>
		car(
			kind.power === "steam"
				? {
						...kind,
						power: "electric",
						long: kind.trailer,
						high: 3.75,
						nose: 0.4,
						tipWide: 0.95,
						tipHigh: 0.97,
						doors: 2,
						pantographs: 0,
					}
				: "tram" in kind
					? { ...kind, long: kind.trailer, pantographs: 0 }
					: { ...kind, long: kind.trailer, nose: 0, tipWide: 1, tipHigh: 1 },
			seed,
		);
	return {
		materials,
		/** One car as the kind is: a leading car, or for steam the locomotive and its tender. */
		build: (seed = 0) => car(kind, seed),
		/** What a car between the ends measures. */
		trailer,
		/**
		 * A formation centred at the origin, front at +z. Mainline and metro sets have a cab at
		 * each end. Steam and tram formations have a single powered car at the front.
		 */
		formation(cars: number, seed = 0) {
			if (!Number.isInteger(cars) || cars < 1)
				throw new RangeError(`cars is a whole number from 1, not ${cars}`);
			const gap = 0.35;
			// The streetcar hauls unpowered trailers. Only the leading car carries a pole.
			const made =
				kind.power === "steam" || "tram" in kind
					? [
							car(kind, seed),
							...Array.from({ length: cars - 1 }, (_, k) =>
								trailer(seed + k + 1),
							),
						]
					: [
							car(kind, seed),
							...Array.from({ length: Math.max(0, cars - 2) }, (_, k) =>
								trailer(seed + k + 1),
							),
							...(cars > 1 ? [car(kind, seed + cars, true)] : []),
						];
			const whole =
				made.reduce((sum, own) => sum + (own.userData.long as number), 0) +
				gap * (made.length - 1);
			const group = new Group();
			let z = whole / 2;
			for (const [i, own] of made.entries()) {
				z -= (own.userData.long as number) / 2;
				own.position.z = z;
				z -= (own.userData.long as number) / 2 + gap;
				group.add(own);
				// Couple streetcars below the floor, leaving both windscreens clear.
				if (i < made.length - 1) {
					const tram = "tram" in kind;
					const link = new Mesh(
						tram
							? new BoxGeometry(0.15, 0.1, gap + 0.06)
							: new BoxGeometry(
									kind.wide * 0.8,
									kind.high - kind.floor - 0.15,
									gap + 0.16,
								),
						materials.frame,
					);
					link.position.set(
						0,
						tram ? kind.floor - 0.17 : (kind.floor + kind.high) / 2,
						z + gap / 2,
					);
					group.add(link);
				}
			}
			group.userData.long = whole;
			return group;
		},
		dispose() {
			for (const material of Object.values(materials)) material.dispose();
		},
	};
}
