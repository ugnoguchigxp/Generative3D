import * as T from "three";
import {
	cropPlant,
	type Blade,
	type Planting,
} from "../../src/algorithms/farmland";
import { joined, tinted } from "../strata/kit";

function leaves(blades: readonly Blade[]) {
	const positions: number[] = [];
	const colours: number[] = [];
	for (const { point, base, tip, sections, folded } of blades) {
		const dark = new T.Color(base);
		const light = new T.Color(tip);
		const profile = folded ? [-1, 0, 1] : [-1, 1];
		for (let j = 0; j < sections; j++) {
			const lo = j / sections;
			const hi = (j + 1) / sections;
			for (let panel = 1; panel < profile.length; panel++) {
				const left = profile[panel - 1]!;
				const right = profile[panel]!;
				for (const [u, s] of [
					[lo, left],
					[lo, right],
					[hi, right],
					[hi, right],
					[hi, left],
					[lo, left],
				] as const) {
					positions.push(...point(u, s));
					colours.push(...dark.clone().lerp(light, u).toArray());
				}
			}
		}
	}
	const geometry = new T.BufferGeometry();
	geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	geometry.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
	geometry.computeVertexNormals();
	return geometry;
}

/** Keep the default rice blades used by the water-level shot at Tsujun Bridge. */
export function riceGeometry(close: boolean) {
	return cropGeometry({ kind: "rice" }, close);
}

export function cropGeometry(plant: Planting, close: boolean) {
	const { blades, stems } = cropPlant(plant, close);
	const foliage = leaves(blades);
	if (!stems.length) return foliage;
	const wood = stems.map(({ at, high, bottom, top, colour, sides }) =>
		tinted(
			new T.CylinderGeometry(top, bottom, high, sides).translate(...at),
			colour,
		),
	);
	return joined([...wood, foliage]);
}
