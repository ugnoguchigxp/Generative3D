import type { Bush } from "./planting";
import { seeded } from "../limits";
import { understood, type Asked } from "../values";
import type { Item } from "../edo";
import type { V } from "../vector";

// In bays. The entrance strip is in addition to the floored rooms.
export const houses = {
	ashigaru: ["足軽の組屋敷", "武家", 2, 1, 1, 1, 0],
	retainer: ["家臣の屋敷", "武家", 2, 2, 2, 1.5, 0],
	mansion: ["大身の屋敷", "武家", 3, 2, 2, 2, 2],
	shop: ["江戸の小店", "商家", 2, 2, 1, 1, 0],
	wholesale: ["江戸の問屋", "商家", 3, 3, 2, 1.5, 0],
	nagasaki: ["長崎の南蛮貿易商", "商家", 3, 3, 3, 2, 0],
	farm: ["農家", "農家", 2, 2, 1, 2, 0],
	headman: ["讃岐の大庄屋", "農家", 5, 3, 3, 2, 2],
	tea: ["利休好みの茶室", "茶室", 1, 1, 0.5, 0, 0.625],
	temple: ["寺の本堂と境内", "寺院", 5, 2, 2, 0, 0],
	bugyo: ["江戸の町奉行所", "奉行所", 8, 1.5, 1.5, 3, 0],
	shirasu: ["裁きの場・お白洲", "奉行所", 8, 1.5, 1.5, 3, 0],
	hiroma: ["大名の広間", "御殿", 3.5, 3.5, 2.5, 0, 0],
} as const;
export type Kind = keyof typeof houses;
export const homeValues = {
	kind: {
		means: "家と家業",
		usual: "retainer",
		of: Object.keys(houses) as Kind[],
	},
	bay: { means: "柱間", usual: 1.82, least: 1.7, most: 1.98 },
	extra: { means: "奥に足す間数", usual: 0, least: 0, most: 2, whole: true },
	rise: { means: "床高", usual: 0.44, least: 0.36, most: 0.5 },
} as const;
export type HomeValues = Asked<typeof homeValues>;
export function layout(asked: Partial<HomeValues>, seed: number) {
	seeded(seed);
	const values = understood(homeValues, asked);
	const { kind, bay: u, extra, rise: y } = values;
	const [name, family, bays, front, back, strip, wing] = houses[kind];
	const merchant = family === "商家",
		farm = family === "農家",
		warrior = family === "武家";
	const port = kind === "nagasaki",
		grand = kind === "mansion",
		formal = grand || kind === "retainer";
	const temple = kind === "temple",
		office = family === "奉行所",
		court = kind === "shirasu";
	const tea = kind === "tea",
		audience = kind === "hiroma";
	const headman = kind === "headman";
	const store = port || kind === "wholesale" || headman;
	const w = (bays * u) / 2,
		l = -w - wing * u,
		r = w + strip * u,
		f = (front + (audience ? extra : 0)) * u,
		d = (front + back + extra) * u,
		door =
			temple || court
				? 0
				: office
					? 5.5 * u
					: tea
						? w - 0.477
						: audience
							? 0
							: (w + r) / 2;
	const walk = grand ? 1.55 : kind === "ashigaru" ? 0.75 : 1.06;
	const top =
		y +
		(temple
			? 4.08
			: office
				? 3.07
				: tea
					? 1.92
					: audience
						? 3.59
						: farm
							? 2.98
							: grand
								? 2.94
								: 2.64);
	const zStep = -Math.min(f / 2, 1.56);
	return {
		values,
		seed,
		kind,
		name,
		family,
		bays,
		front: front + (audience ? extra : 0),
		back: back + (audience ? 0 : extra),
		temple,
		office,
		court,
		tea,
		audience,
		wing,
		u,
		y,
		merchant,
		farm,
		warrior,
		port,
		headman,
		guest: (l - w) / 2,
		deskX: headman ? -1.5 * u : (l - w) / 2,
		exit: headman ? u : 0,
		fireX: tea ? -w + 0.31 : headman ? u : 0,
		grand,
		formal,
		store,
		w,
		l,
		r,
		f,
		d,
		door,
		walk,
		top,
		zStep,
	};
}
export type Plan = ReturnType<typeof layout>;
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
export const householdParts = [
	"edo-paper",
	"edo-silk",
	"edo-pail",
	"edo-bucket",
	"edo-lantern",
] as const satisfies readonly Item["name"][];
export const gardenParts = [
	"lantern-tall",
	"lantern-snow",
	"lantern-planted",
	"lantern-hanging",
	"stone-tall-b",
	"stone-low-a",
	"stone-low-c",
	"stone-flat-b",
	"sandals",
	"basin-rough",
] as const;
export type GardenPart = (typeof gardenParts)[number];
export type Site = {
	ornaments: { name: GardenPart; at: V; turn?: number; scale?: number }[];
	bushes: Bush[];
	path?: { x: number; start: number; end: number; half: number };
	statue?: V;
	p: Plan;
	items: Item[];
	blocks: Rect[];
	floors: { area: Rect; height: number }[];
};
// Coordinates shared with the cut through the elevated street and the quay.
export const stair = {
	start: 5.6,
	run: 0.42,
	count: 14,
	drop: 0.16,
	half: 1.93,
};
export const quay = stair.start + stair.run * stair.count;
export const quayY = -stair.count * stair.drop;
export function groundAt(site: Site, x: number, z: number) {
	let ground = site.p.port && z > stair.start ? quayY : 0;
	for (const {
		area: [a, b, c, d],
		height,
	} of site.floors)
		if (x >= a && x <= b && z >= c && z <= d) ground = Math.max(ground, height);
	return ground;
}
export const guestWidth = 0.71,
	dais = 0.18;
export function doorLine(p: Plan) {
	return p.court
		? -p.f
		: p.tea || p.temple || p.office
			? 0
			: p.audience
				? -p.f
				: -p.d;
}
export function walkingEye(site: Site, x: number, z: number) {
	const { p } = site;
	const h = groundAt(site, x, z);
	if (!p.tea) return h + 1.54;
	if (z < 0)
		return h + 0.466 + 0.37 * Math.min(1, Math.max(0, (-z - 0.125) / 0.54));
	return (
		p.y +
		0.466 +
		(1.54 - p.y - 0.466) * Math.min(1, Math.max(0, (z - 0.17) / 0.99))
	);
}
export function passable(
	{ p, blocks }: Site,
	x: number,
	z: number,
	open: number,
	radius = 0.19,
) {
	if (p.temple || p.office) {
		if (
			x < p.l - 1.32 ||
			x > p.r + 1.32 ||
			z > (p.temple ? 17.8 : 6.5 * p.u + 4.2) ||
			z < -p.d + 0.1
		)
			return false;
		if (
			Math.abs(z - doorLine(p)) < radius + 0.1 &&
			Math.abs(x - p.door) < p.u &&
			Math.abs(x - p.door) + radius > p.u * 0.5 * open
		)
			return false;
	} else if (p.tea) {
		if (x < p.l - 1.1 || x > p.r + 2.19 || z > 6.71 || z < -p.d + 0.08)
			return false;
		if (
			Math.abs(z) < radius + 0.088 &&
			x > p.door - guestWidth / 2 - radius &&
			x < p.door + guestWidth / 2 - guestWidth * open + radius
		)
			return false;
	} else if (p.audience) {
		if (x < p.l - 1.27 || x > p.w + 1.24 || z > 5.9 || z < -p.d + 0.09)
			return false;
		if (
			Math.abs(x) < p.w &&
			Math.abs(z + p.f) < radius + 0.075 &&
			Math.abs(x) + radius > p.w * 0.5 * open
		)
			return false;
	} else if (
		x < p.l - 0.85 ||
		x > p.r + 0.85 ||
		z > (p.port ? quay + 2.58 : p.headman ? 23 : p.merchant ? 6.05 : 8.4) ||
		(p.port &&
			z > stair.start - radius &&
			z < quay + radius &&
			Math.abs(x - p.door) > stair.half - radius) ||
		(z < -p.d - p.walk - 1.08 &&
			!(
				p.port &&
				z >= -p.d - p.walk - 6.25 &&
				x >= p.l + 0.2 &&
				x <= p.r - 0.15
			) &&
			!(
				p.store &&
				x > p.w + 0.15 &&
				x < p.w + 0.85 &&
				z >= -p.d - p.walk - 2.86
			))
	)
		return false;
	if (
		!p.temple &&
		!p.office &&
		!p.tea &&
		!p.audience &&
		Math.abs(z + p.d) < radius + 0.07 &&
		x < p.w &&
		x > p.l &&
		Math.abs(x - p.exit) + radius > opening(p) * open
	)
		return false;
	return !blocks.some(
		([a, b, c, d]) =>
			x > a - radius && x < b + radius && z > c - radius && z < d + radius,
	);
}
export const opening = (p: Plan) => (p.w - p.exit - 0.07) / 2 - 0.025;
export type View = { name: string; eye: V; aim: V; fov: number };
export function views(p: Plan): View[] {
	const { r, l, w, d, f, y, door, merchant, port, farm, grand, top, zStep } = p;
	const inside = y + 1.24;
	const entry: View = {
		name: "表構え",
		eye: [r * 0.78, 1.65, merchant ? 5.95 : 5.3],
		aim: [(r + l) / 2, 1.57, -0.6],
		fov: 57,
	};
	const room: View = {
		name: merchant ? "奥座敷" : farm ? "囲炉裏端" : "座敷",
		eye: [w - 0.44, inside, merchant ? -f - 0.29 : -0.55],
		aim: [
			grand ? -1.03 : -0.57,
			y + (farm ? 0.58 : grand ? 0.61 : 0.93),
			-d + 0.32,
		],
		fov: 65,
	};
	const hall: View = {
		name: merchant ? "店内" : farm ? "土間" : "玄関",
		eye: [
			merchant && p.store ? r - 1.31 : r - 0.44,
			1.56,
			merchant ? -f + 0.52 : 0.54,
		],
		aim: [merchant ? -0.59 : 0, 1.04, merchant ? -0.28 : zStep - 0.5],
		fov: 63,
	};
	const reverse: View = {
		name: merchant ? "店先から通りへ" : "庭から室内へ",
		eye: merchant
			? [door - 0.25, 1.45, -2.33]
			: [0.56, 1.46, -d - p.walk - 0.81],
		aim: merchant ? [door, 1.35, 4] : [-0.38, 1.36, -d + 1.24],
		fov: 60,
	};
	const garden: View = {
		name: "縁側",
		eye: [l + 0.27, inside, -d - p.walk * 0.59],
		aim: [w - 0.12, y + 1.02, -d - p.walk * 0.89],
		fov: 65,
	};
	const close: View = port
		? {
				name: "荷解きと秤",
				eye: [r - 1.41, 1.31, -0.83],
				aim: [r - 0.53, 0.86, -1.6],
				fov: 48,
			}
		: merchant
			? {
					name: "店台の反物",
					eye: [0.46, 1.05, 0.48],
					aim: [0, 0.81, -0.42],
					fov: 44,
				}
			: farm
				? {
						name: "自在鉤と鉄鍋",
						eye: [p.fireX + 0.65, y + 0.9, -f / 2 + 0.86],
						aim: [p.fireX, y + 0.46, -f / 2],
						fov: 51,
					}
				: {
						name: "障子の引手",
						eye: [opening(p) - 0.19, y + 1.12, -d + 0.47],
						aim: [opening(p) + 0.087, y + 0.95, -d],
						fov: 41,
					};
	const out: View = {
		name: "俯瞰",
		eye: [r + 5, top + 8, 8],
		aim: [(r + l) / 2, 1, -d / 2],
		fov: 51,
	};
	if (p.headman) {
		const c = p.guest;
		return [
			{
				name: "式台から奥座敷",
				eye: [c + 0.57, inside, -1.09],
				aim: [c - 0.18, y + 1.03, -d + 0.4],
				fov: 52,
			},
			{
				name: "主屋と式台",
				eye: [c + 2.16, 1.74, 10.73],
				aim: [-0.81, 3.07, -1.4],
				fov: 67,
			},
			{
				...hall,
				eye: [r - 1.18, 1.57, -0.69],
				aim: [p.fireX, 1.45, -f * 0.79],
			},
			{
				name: "長屋門",
				eye: [c + 0.26, 1.61, 22.84],
				aim: [c, 2.49, 14.54],
				fov: 61,
			},
			{
				...garden,
				name: "縁側と庭",
				eye: [p.exit + 0.23, y + 0.96, -d - 0.59],
				aim: [c - 0.06, 1.05, -d - 4.53],
				fov: 62,
			},
			close,
			{
				name: "床の間と違い棚",
				eye: [c + 0.94, y + 1.03, -f - 0.73],
				aim: [c - 0.14, y + 1.08, -d + 0.32],
				fov: 48,
			},
			...workViews(p),
			{ name: "俯瞰", eye: [16, 23, 22], aim: [-1, 1, -1], fov: 54 },
		];
	}
	if (port)
		return [
			{
				name: "白糸の検分",
				eye: [w - 0.54, y + 1.18, -0.558],
				aim: [-0.98, y + 0.58, -2.352],
				fov: 57,
			},
			{
				...entry,
				eye: [door - 1.29, 1.61, 5.52],
				aim: [1.53, 1.93, -0.85],
				fov: 67,
			},
			room,
			{
				name: "港を見る",
				eye: [door, 1.55, 3.74],
				aim: [door, 2.79, 18],
				fov: 63,
			},
			{
				...garden,
				name: "奥庭と井戸",
				eye: [w + 0.33, 1.56, -d - p.walk - 5.81],
				aim: [w - 0.47, 1.32, -d - 0.63],
			},
			close,
			...workViews(p),
			{
				name: "荷揚げ場",
				eye: [door + 1.21, quayY + 1.57, quay + 0.52],
				aim: [door - 2.64, 3.37, 24],
				fov: 69,
			},
			{
				name: "輸出用の洋櫃",
				eye: [-0.35, y + 0.805, -f + 1.52],
				aim: [-1.085, y + 0.428, -f + 0.64],
				fov: 43,
			},
			{ name: "俯瞰", eye: [12, 26, -19], aim: [1.7, 0, -3], fov: 56 },
		];
	return [
		merchant ? hall : room,
		entry,
		merchant ? room : hall,
		reverse,
		garden,
		close,
		...(p.wing
			? [
					{
						name: "続き間",
						eye: [l + 0.51, inside, -f * 0.28] as V,
						aim: [0, y + 0.81, -f / 2] as V,
						fov: 64,
					},
				]
			: []),
		...workViews(p),
		out,
	];
}

function workViews(p: Plan): View[] {
	const { d, f, l, w, r, y, wing } = p;
	const z = -(d + f) / 2;
	const where: View[] = [];
	if (p.warrior)
		where.push({
			name: "刀掛け",
			eye: [l + 1.46, y + 0.79, z + 0.42],
			aim: [l + 0.39, y + 0.461, z],
			fov: 48,
		});
	if (p.kind === "wholesale")
		where.push({
			name: "帳場",
			eye: [-0.216, y + 1.071, -f / 2 + 0.439],
			aim: [-1.04, y + 0.495, -f / 2],
			fov: 44,
		});
	if (p.port)
		where.push({
			name: "白糸と染付",
			eye: [-0.38, y + 1.08, -0.5],
			aim: [-1.25, y + 0.431, -1.65],
			fov: 49,
		});
	if (p.farm)
		where.push({
			name: "竈",
			eye: [w + 0.845, 1.3, -d + 1.343],
			aim: [r - 0.41, 0.62, -d + 0.77],
			fov: 42,
		});
	if (wing)
		where.push({
			name: p.headman ? "村務の帳面" : "文机",
			eye: p.headman
				? [p.deskX + 1.24, y + 0.981, -f / 2 + 0.969]
				: [p.deskX + 0.877, y + 0.873, -f / 2 + 0.33],
			aim: [p.deskX, y + (p.headman ? 0.617 : 0.339), -f / 2],
			fov: p.headman ? 50 : 45,
		});
	return where;
}
