import {
	along,
	indiaFloor,
	inscription,
	type Site,
	type Point,
} from "../../algorithms/india";
import type { indiaPlace } from "../../places/india";
type XYZ = readonly [number, number, number];
function shot(name: string, eye: XYZ, to: XYZ, fov = 53) {
	return { name, eye, to, fov };
}
const slab = inscription;
/** Centres of the numerals in the 968 x 1060 plate after page 160. */
function line(name: string, x: number, y: number) {
	const h = slab.y + slab.height * (0.5 - y / 1060);
	const z = slab.z + slab.width * (0.5 - x / 968);
	return {
		...shot(name, [slab.x + 0.59, h, z], [slab.x, h, z], 16),
		print: true,
	};
}
export const views = {
	calcutta: [
		shot("旧研究所", [-4.62, 1.63, 4.12], [0.1, 3.84, -10], 47),
		shot("ボウバザール通り", [-20.75, 1.58, 2.44], [-3, 2.6, -1.98], 58),
		shot("店先", [1.35, 1.56, 1.63], [4.15, 1.69, 5.18]),
		shot("横丁", [24, 1.55, 3.76], [23.4, 2.46, 18]),
		shot("裏通り", [18, 1.57, 20.78], [-2, 2.44, 20.02]),
		shot("柱廊", [-0.31, 2.61, -11.27], [3.66, 3.4, -8.61], 64),
		shot("街区の俯瞰", [21, 48, 35], [0, 0, 4], 64),
		shot("茶店", [-12.13, 1.57, -1.82], [-14.4, 1.55, -5.52], 48),
		shot("反物", [-5.09, 1.49, 3.07], [-3.39, 1.56, 5.66], 45),
		shot("香辛料", [9.12, 1.59, 3.22], [10.65, 1.28, 5.643], 39),
	],
	laboratory: [
		shot("実験台", [-1.86, 1.57, 1.95], [0.02, 1.16, 0]),
		shot("試料と接眼部", [0.56, 1.49, 0.97], [-0.13, 1.18, 0.072], 38),
	],
	gwalior: [
		shot("岩壁の道", [-10.84, 1.55, 4.89], [0, 2.5, -0.91], 59),
		shot("石窟寺院", [0.05, 1.52, 5.23], [0, 3.79, -1.47], 73),
		shot("銘文", [0.15, 1.51, -3.45], [slab.x, slab.y, slab.z], 49),
		line("270　庭の長さ", 855, 139),
		line("50　花輪の数", 298, 751),
	],
	kerala: [
		shot("中庭と軒", [-0.08, 1.52, 3.49], [0.08, 1.24, -0.73], 65),
		shot("縁の柱列", [3.47, 1.62, 3.71], [3.13, 1.39, -3.22], 61),
		shot("輪を真上から", [0, 2.55, 0.001], [0, 0, 0], 33),
		shot("ひもの両端", [0.14, 0.24, 1.14], [0, 0.058, 0.49], 28),
	],
};
type SetPlan = { marks: Point[]; walk: Point[] };
export const sets: Record<Site, SetPlan> = {
	calcutta: {
		marks: [
			[-0.61, -10.68],
			[0.61, -10.68],
		],
		walk: [
			[-12, 2],
			[12, 2],
		],
	},
	laboratory: {
		marks: [
			[-0.72, 0.97],
			[0.29, 0.97],
		],
		walk: [
			[-1.8, 1.65],
			[1.86, 1.65],
		],
	},
	gwalior: {
		marks: [
			[-0.08, -3.01],
			[0.13, -4.13],
		],
		walk: [
			[-12, 2],
			[0, 2],
		],
	},
	kerala: {
		marks: [
			[-0.59, 1.3],
			[0.63, 1.3],
		],
		walk: [
			[-2, 1.33],
			[2, 1.33],
		],
	},
};
export function walkingView(distance: number) {
	const [x, z] = along(distance),
		[ahead, across] = along(distance + 3.8);
	return shot("散歩", [x, 1.57, z], [ahead, 1.69, across], 61);
}
/** The same ground, skyline and landmarks in a cut and in the interactive walk. */
export async function ready(site: Site, place: ReturnType<typeof indiaPlace>) {
	try {
		await place.load?.();
	} catch (e) {
		place.dispose();
		throw e;
	}
	const at = ([x, z]: Point): XYZ => [x, indiaFloor(site, x, z)!, z];
	return {
		...place,
		views: views[site],
		marks: sets[site].marks.map(at),
		walk: sets[site].walk.map(at),
	};
}
