import type { P } from "../../house/pieces";
import { seeded } from "../../limits";
import { understood, type Asked } from "../../values";

export const cities = [
	"changan",
	"kaifeng",
	"shangdu",
	"dadu",
	"nanjing",
] as const;
export type City = (typeof cities)[number];
const fields = {
	city: { means: "Capital", of: cities, usual: "changan" },
	street: {
		means: "Width of the central way in metres",
		least: 9,
		most: 13,
		usual: 11,
		whole: true,
	},
} as const;
export type Options = Partial<Asked<typeof fields>>;
export type View = readonly [
	x: number,
	y: number,
	z: number,
	tx: number,
	ty: number,
	tz: number,
	fov: number,
];
export type Road = readonly [
	west: number,
	north: number,
	east: number,
	south: number,
];
export const river = 10,
	span = 12,
	east = 98,
	south = 82;
export function capital(options: Options = {}, seed = 41) {
	seeded(seed);
	if (!options || typeof options !== "object" || Array.isArray(options))
		throw new RangeError("Expected capital options");
	const values = understood(fields, options);
	const { city, street } = values;
	const h = street / 2;
	const water = city === "kaifeng" || city === "dadu";
	const gates =
		city === "nanjing"
			? [south, 66, 50, 34]
			: city === "shangdu"
				? [south, -12, -42]
				: [south];
	const routes: Road[] = [
		[-1.55, -51.27, 1.55, 128],
		[-21, 88, 21, 128],
	];
	const views: Record<string, View> = {};
	const tour: P[] = [
		[0, 115],
		[0, 78],
	];
	switch (city) {
		case "changan": {
			const side = h + 12;
			routes.push(
				[3 - side, -46, side - 3, 74],
				[-59, 10.4, 62, 13.6],
				[-59.7, -39.6, 54, -36.4],
				[side + 4, 8.1, 62, 15.9],
				[-59, 9, -side - 4, 17],
				[-59.7, -38, -56.3, 12],
				[-47.55, -5.68, -44.45, 12],
			);
			for (const i of [-2, -1, 1, 2])
				routes.push([i * 6 - 1.55, 73, i * 6 + 1.55, 91]);
			views.朱雀大街 = [-h, 1.65, 44, -1, 12, -30, 56];
			views.坊門 = [-0.6, 1.65, 12, side, 3, 12, 50];
			views.東市 = [side + 5, 1.65, 13.9, side + 18, 2.1, 10, 55];
			views.仏塔 = [-24, 1.65, 16, -29, 18, -19, 59];
			views.伽藍 = [-46, 1.65, 11, -46, 5.4, -13, 49];
			views.大殿 = [1, 1.65, -31, 0, 6, -62, 54];
			tour.push(
				[-h, 41],
				[-h, 12],
				[-27, 12],
				[-58, 12],
				[-58, -38],
				[0, -38],
				[0, -50],
			);
			break;
		}
		case "kaifeng":
		case "dadu": {
			const port = city === "dadu";
			const banks = port ? -26 : -74;
			for (const i of [-1, 1]) {
				const z = i * 14;
				routes.push(
					[banks, z - 1.85, 74, z + 1.85],
					[2 - h, i < 0 ? -29 : 12, h - 2, i < 0 ? -12 : 74],
				);
			}
			routes.push(
				[-2.55, -span, 2.55, span],
				[2 - h, -55, h - 2, -33],
				[-2.45, -33, 2.45, -29],
			);
			if (port)
				routes.push(
					[-79, -34, -22, -30],
					[-79, 30, -22, 34],
					[-26, -41, -22, -12.2],
					[-26, 12.2, -22, 32],
					[-69, -43, 69, -39],
				);
			if (port) {
				views.積水潭 = [-24, 1.65, 15, -49, 2.25, -10, 50];
				views.万寧橋 = [-23, 1.65, -13, 0, 1, 0, 50];
				views.水門 = [47, 1.65, 13, 65, 2.4, 0, 48];
				views.荷揚げ場 = [-29.5, 1.65, 31.45, -45, 3.18, 26, 53];
				views.胡同 = [24, 1.65, -41, 58, 2, -41, 49];
				views.白塔 = [-24, 1.65, -14, -50, 8, -54, 44];
				tour.push([0, 14], [0, -14], [-24, -14], [-24, -41], [46, -41]);
			} else {
				views.虹橋 = [-20, 1.65, 13.5, 1, 2.6, 0, 52];
				views.汴河 = [1.6, 3.93, 0, -29, 1.4, -4, 54];
				views.舟運 = [23.9, 1.65, 14.4, 32, 3.55, 4, 55];
				views.河岸の市 = [43, 1.65, 13, 16, 2.65, 18, 50];
				views.酒楼 = [0.5, 1.65, -17, 0, 3.9, -36, 54];
				tour.push(
					[0, 27],
					[0, 14],
					[0, -14],
					[31, -14],
					[31, -15],
					[0, -15],
					[0, -50],
				);
			}
			views.商店街 = [2.24 - h, 1.65, 45, 1, 2.2, 25, 55];
			break;
		}
		case "shangdu": {
			routes.push(
				[1 - h, -7, h - 1, 75],
				[-42, 21, 42, 26],
				[-32, 45, 32, 50],
				[-15, -36, 15, -18],
			);
			views.草原の都 = [h - 1, 1.65, 50, -4.6, 3.82, 20, 53];
			views.幕舎 = [-h + 1, 1.65, 24, -h - 6.23, 1.7, 15, 42];
			views.馬具 = [h - 2.44, 1.65, 33.21, h + 0.67, 0.94, 32.38, 43];
			views.交易所 = [-27, 1.65, 24, -39, 2.2, 30, 54];
			views.皇城 = [0, 1.65, 13, 0, 5, -13, 51];
			views.宮殿 = [0, 1.65, -44.6, 0, 5.31, -64, 65];
			tour.push(
				[0, 48],
				[-2, 34],
				[-2, 24],
				[-23, 24],
				[-23, 22],
				[0, 22],
				[0, -49],
			);
			break;
		}
		case "nanjing":
			for (const z of [42, 58, 74]) routes.push([-10, z - 3.5, 10, z + 2.74]);
			routes.push(
				[2 - h, -51.25, h - 2, -13.4],
				[2 - h, -10.6, h - 2, 28],
				[-68, -10.77, 66, -9.6],
				[-68, -14.4, 66, -13.23],
				[-68, -14.4, -7.4, -9.6],
				[7.4, -14.4, 66, -9.6],
			);
			views.聚宝門 = [17.5, 1.65, 125, 0, 10.8, 82, 47];
			views.甕城 = [-7, 1.65, 76.41, 1, 5, 66, 66];
			views.門道 = [0, 1.65, 70, 0, 2.5, 33, 56];
			views.商いの街 = [1 - h + 1.1, 1.65, 23, 1.5, 3, 1, 53];
			views.牌楼 = [0, 1.65, 3, 0, 4, -12, 53];
			views.横丁 = [-34, 1.65, -11, -61, 2.6, -13, 55];
			views.城楼俯瞰 = [28, 44, 105, 0, 4, 58, 56];
			tour.push([0, 27], [h - 2, 7], [0, -10], [-45, -10]);
			break;
	}
	views.南城門 =
		city === "nanjing"
			? [-1, 1.65, 118, 0, 11.1, 82, 55]
			: [8, 1.65, 113, 0, 7.4, 82, 48];
	views.全景 = [51, 175, 133, 0, 0, 9, 53];
	return {
		version: 1 as const,
		values,
		seed,
		h,
		gates,
		water,
		routes,
		tour,
		views,
	};
}
export type Capital = ReturnType<typeof capital>;
export function restoreCapital(data: unknown) {
	if (
		!data ||
		typeof data !== "object" ||
		!("version" in data) ||
		data.version !== 1 ||
		!("values" in data) ||
		!data.values ||
		typeof data.values !== "object" ||
		!("city" in data.values) ||
		!("street" in data.values) ||
		!("seed" in data) ||
		typeof data.seed !== "number"
	)
		throw new RangeError("都の設定と版を確認してください");
	return capital(data.values as Options, data.seed);
}
// The curved deck is cut into straight boards. Interpolate in that same section.
export function deck(yuan: boolean, z: number) {
	const t = Math.abs(z) * 4,
		n = Math.floor(t);
	const at = (i: number) =>
		(yuan ? 1.47 : 2.28) * Math.max(0, 1 - (i / (4 * span)) ** 2);
	return at(n) + (t - n) * (at(n + 1) - at(n));
}
export function floor(
	p: Pick<Capital, "values" | "water" | "routes">,
	x: number,
	z: number,
) {
	if (!p.routes.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d))
		return;
	if (p.water && Math.abs(z) < span && Math.abs(x) <= 2.55)
		return deck(p.values.city === "dadu", z);
	return 0;
}
export function advance(p: Capital, from: P, dx: number, dz: number): P {
	return walkOn((x, z) => floor(p, x, z), from, dx, dz);
}
export function walkOn(
	height: (x: number, z: number) => number | undefined,
	from: P,
	dx: number,
	dz: number,
): P {
	let [x, z] = from;
	const steps = Math.ceil(Math.hypot(dx, dz) / 0.09);
	for (let i = 0; i < steps; i++) {
		if (height(x + dx / steps, z) !== undefined) x += dx / steps;
		if (height(x, z + dz / steps) !== undefined) z += dz / steps;
	}
	return [x, z];
}
