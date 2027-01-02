import { fits } from "./precincts";
import { odawaraWards } from "./odawara";
/** Survey-inspired, condensed plans. Metres, +z towards the visitor. All
 * widths and levels are site data, independent of the dimensions of a keep. */
import type { P } from "../house/pieces";
import { length, sub, type V } from "../vector";
import type { CastleSite } from "./castle-layout";

export type Ward = {
	name: string;
	rim: P[];
	level: number;
	depth: number;
	finish: "stone" | "earth" | "garden";
};
export type Path = {
	points: V[];
	names: string[];
};
type SiteStyle = Exclude<NonNullable<CastleSite["style"]>, "edo" | "late-edo">;
export type Building = {
	kind:
		| "gate"
		| "portal"
		| "tower"
		| "watch"
		| "hall"
		| "study"
		| "house"
		| "stores"
		| "gallery"
		| "pond"
		| "pine";
	at: V;
	width: number;
	depth: number;
	turn: number;
};
export function distanceOf(points: readonly V[]) {
	return points
		.slice(1)
		.reduce((sum, b, i) => sum + length(sub(b, points[i]!)), 0);
}

type Branch = Path & { destination: string; choices: [string, string] };
/** What there is one of on a site. */
type Plan = {
	branch: Branch | undefined;
	perimeter: P[];
	shore: P[];
	moat: P[];
	marketEnd: number;
	outerGate: number;
	rise: number;
	keepZ: number;
	water: number;
	extent: number;
	centre: number;
	destination: string;
};
const q = Math.PI / 2;

/** An empty sheet for one site, and the hands that draw on it. */
function drafting(style: SiteStyle, size: CastleSite) {
	const street = size.streetLength ?? 60;
	const factor = size.relief ?? 1;
	if (!(factor >= 0.9 && factor <= 1.1))
		throw new RangeError("relief must be between 0.9 and 1.1");
	const scale = style === "odawara" ? factor : 1;
	const high = (y: number) => (style === "odawara" ? y : y * factor);
	const wards: Ward[] = [];
	const buildings: Building[] = [];
	const pins: [string, number, number, number][] = [];
	const bridges: [number, number, number][] = [];
	const primary: Path = { points: [], names: [] };
	const links: Path[] = [];
	const plan: Plan = {
		branch: undefined,
		perimeter: [],
		shore: [],
		moat: [],
		marketEnd: 0,
		outerGate: 0,
		rise: 0,
		keepZ: 0,
		water: -5,
		extent: 520,
		centre: 80,
		destination: "本丸",
	};
	function ward(
		name: string,
		y: number,
		depth: number,
		rim: P[],
		finish: Ward["finish"] = "stone",
	) {
		wards.push({ name, rim, level: high(y), depth: high(depth), finish });
	}
	function plot(
		name: string,
		y: number,
		depth: number,
		x: number,
		z: number,
		w: number,
		d: number,
		finish: Ward["finish"] = "stone",
	) {
		const l = x - w / 2,
			r = x + w / 2,
			f = z + d / 2,
			b = z - d / 2,
			cut = Math.min(w, d) * 0.17;
		ward(
			name,
			y,
			depth,
			[
				[l, b + cut],
				[l + cut, b],
				[r - cut * 1.5, b],
				[r, b + cut * 0.7],
				[r, f - cut],
				[r - cut, f],
				[l + cut * 1.4, f],
				[l, f - cut * 0.6],
			],
			finish,
		);
	}
	function put(
		kind: Building["kind"],
		x: number,
		y: number,
		z: number,
		width = 0,
		depth = 0,
		turn = 0,
	) {
		buildings.push({ kind, at: [x, high(y), z], width, depth, turn });
	}
	function pin(name: string, x: number, y: number, z: number) {
		pins.push([name, x, z, high(y) + 3]);
	}
	function go(path: Path, name: string, ...points: V[]) {
		for (const [x, y, z] of points) {
			const last = path.points.at(-1);
			if (last && (name === "尾根道" || name === "谷道")) {
				// Reserve a flat landing on both sides of each turn.
				const run = Math.hypot(x - last[0], z - last[2]);
				const flat = Math.min(3.8, (run - (high(y) - last[1]) / 0.55) / 2);
				const dx = (flat * (x - last[0])) / run,
					dz = (flat * (z - last[2])) / run;
				path.points.push(
					[last[0] + dx, last[1], last[2] + dz],
					[x - dx, high(y), z - dz],
				);
				path.names.push(name, name);
			}
			path.points.push([x, high(y), z]);
			path.names.push(name);
		}
	}
	// A name applies to the section ending at the given point.
	const via = (name: string, ...points: V[]) => go(primary, name, ...points);
	function streetAt(x: number, z: number) {
		plan.outerGate = x;
		plan.marketEnd = z;
		pin("表通り", x, 0, z + street / 2);
		if (primary.points.length) via("城下町", [x, 0, z + street]);
		else via("表通り", [x, 0, z + street - 5]);
		via("表通り", [x, 0, z]);
	}
	function gate(x: number, y: number, z: number, upper = false, turn = 0) {
		put(upper ? "portal" : "gate", x, y, z, 0, 0, turn);
	}
	function summit(y: number, z: number) {
		plan.rise = high(y);
		plan.keepZ = z;
		pin("本丸", 0, y, z);
	}
	function bridge(x: number, z: number, span: number) {
		bridges.push([x, z, span]);
		via("木橋", [x, 0, z]);
	}
	function estate(x: number, y: number, z: number) {
		put("hall", x, y, z, 23, 10);
		put("study", x - 4, y, z - 18, 19, 9);
		put("gallery", x - 4, y, z - 9, 9, 3, q);
		put("house", x + 19, y, z - 6, 22, 7, q);
		put("gallery", x + 13, y, z, 6, 3);
		put("pond", x - 20, y, z + 4, 6, 9);
		put("pine", x + 14, y, z + 7, 9);
	}
	return {
		street,
		factor,
		scale,
		high,
		wards,
		buildings,
		pins,
		bridges,
		primary,
		links,
		plan,
		ward,
		plot,
		put,
		pin,
		go,
		via,
		streetAt,
		gate,
		summit,
		bridge,
		estate,
	};
}
type Draft = ReturnType<typeof drafting>;

function gifu(draft: Draft) {
	const {
		primary,
		plan,
		plot,
		put,
		pin,
		go,
		via,
		streetAt,
		gate,
		summit,
		estate,
	} = draft;
	plan.water = -4;
	plan.extent = 775;
	plan.centre = 129;
	plan.destination = "山上の天守前";
	streetAt(0, 394);
	plot("山麓居館", 0, 3, 0, 343, 146, 76, "earth");
	gate(0, 0, 381);
	estate(-35, 0, 347);
	put("study", 33, 0, 325, 27, 10);
	put("pond", 35, 0, 351, 19, 11);
	put("house", -32, 0, 319, 33, 7);
	put("watch", 60, 0, 364);
	pin("山麓居館", -33, 0, 337);
	via("山麓居館", [0, 0, 381], [0, 0, 305]);
	gate(0, 0, 305, false, Math.PI);
	via("登城口", [0, 0, 288]);
	const branch: Branch = {
		points: [...primary.points],
		names: [...primary.names],
		destination: plan.destination,
		choices: ["尾根道", "谷道"],
	};
	plan.branch = branch;
	// The ridge road and the switchbacks share both endpoints.
	via(
		"尾根道",
		[-24, 3, 273],
		[-57, 15, 258],
		[-84, 29, 232],
		[-103, 45, 193],
		[-103, 49, 180],
	);
	plot("尾根の砦", 49, 5, -115, 162, 56, 36, "earth");
	gate(-103, 49, 180);
	put("watch", -132, 49, 169);
	put("house", -123, 49, 155, 20, 6);
	via("尾根の砦", [-103, 49, 144]);
	via(
		"尾根道",
		[-118, 60, 115],
		[-106, 73, 81],
		[-81, 84, 62],
		[-48, 94, 101],
		[0, 108, 130],
	);
	go(
		branch,
		"谷道",
		[44, 10, 286],
		[90, 26, 258],
		[42, 42, 229],
		[105, 60, 199],
		[57, 77, 172],
		[85, 90, 133],
		[0, 108, 130],
	);
	via("一ノ門", [0, 108, 96], [0, 108, 85], [0, 108, 72]);
	plot("一ノ門", 108, 6, 1, 79, 44, 34);
	gate(0, 108, 85);
	put("watch", -12, 108, 74);
	via(
		"山上の曲輪",
		[0, 108, 62],
		[0, 116, 44],
		[0, 116, 28],
		[-6, 116, 28],
		[-6, 116, 18],
	);
	plot("二の曲輪", 116, 8, 9, 31, 52, 26);
	gate(0, 116, 44);
	put("house", 25, 116, 31, 14, 6, q);
	via("主郭・天守前", [-6, 125, -4], [-6, 125, -21]);
	plot("本丸", 125, 9, 0, -38, 53, 68);
	gate(-6, 125, -4);
	put("house", 16, 125, -16, 12, 6, q);
	put("pine", -17, 125, -16, 7);
	plot("北の砦", 109, 7, 26, -106, 38, 45, "earth");
	put("watch", 32, 109, -114);
	put("house", 19, 109, -101, 14, 6, q);
	summit(125, -43);
	pin("北の砦", 26, 109, -106);
	pin("一ノ門", 0, 108, 82);
	pin("尾根の砦", -119, 49, 165);
	pin("谷道", 95, 58, 204);
	pin("長良川", -293, 0, 381);
	const join = primary.points.length - primary.names.indexOf("一ノ門");
	branch.points.pop();
	branch.points.push(...primary.points.slice(-join - 1));
	branch.names.push(...primary.names.slice(-join));
}

function odawara(draft: Draft) {
	const {
		scale,
		wards,
		links,
		plan,
		put,
		pin,
		go,
		via,
		streetAt,
		gate,
		estate,
		primary,
	} = draft;
	plan.extent = 1410 * scale;
	plan.centre = 35 * scale;
	plan.water = -16;
	plan.destination = "主郭";
	plan.perimeter = (
		[
			[-597, -69],
			[-512, -174],
			[-505, -304],
			[-365, -410],
			[-243, -392],
			[-166, -553],
			[-58, -496],
			[67, -533],
			[128, -412],
			[307, -456],
			[345, -335],
			[467, -283],
			[434, -169],
			[535, -105],
			[513, 31],
			[584, 147],
			[511, 224],
			[539, 350],
			[397, 412],
			[312, 489],
			[233, 472],
			[181, 520],
			[-77, 520],
			[-186, 451],
			[-324, 458],
			[-352, 373],
			[-483, 341],
			[-460, 208],
			[-562, 128],
		] as P[]
	).map(([x, z]) => [x * scale, z * scale]);
	via("城外", [92, 0, 585 * scale], [92, 0, 540 * scale]);
	via("総構の虎口", [92, 0, 520 * scale], [92, 0, 520 * scale - 16]);
	gate(92, 0, 520 * scale);

	streetAt(92, 297);
	wards.push(...odawaraWards());
	via("町人地", [92, 0, 231], [124, 0, 231], [124, 0, 215]);
	gate(124, 0, 215);
	via("馬出", [124, 0, 193], [83, 0, 193], [83, 0, 172]);
	put("watch", 65, 0, 188);
	put("stores", 134, 0, 181, 12, 6);
	via("三の丸", [83, 4, 156], [83, 4, 135], [12, 4, 135]);
	gate(83, 4, 156, true);
	put("study", 60, 4, 108, 34, 11);
	put("house", 105, 4, 125, 24, 8, q);
	put("watch", -52, 4, 116);
	put("stores", -33, 4, 146, 26, 7);
	put("pond", 12, 4, 151, 12, 6);
	const branch: Branch = {
		points: [...primary.points],
		names: [...primary.names],
		destination: "八幡山本曲輪",
		choices: ["主郭へ", "八幡山へ"],
	};
	plan.branch = branch;
	via("三の丸の虎口", [12, 4, 115], [-16, 4, 115], [-16, 4, 94]);
	via(
		"二の丸",
		[-16, 9, 76],
		[-16, 9, 56],
		[25, 9, 56],
		[25, 9, 26],
		[-5, 9, 26],
		[-5, 9, 18],
	);
	gate(-16, 9, 76);
	gate(25, 9, 43);
	estate(58, 9, 48);
	put("watch", -32, 9, 37);
	via("主郭", [-5, 18, -6], [-5, 18, -22]);
	gate(-5, 18, -6);
	estate(-5, 18, -43);
	put("watch", -72, 18, -55);
	put("house", -57, 18, -29, 26, 8);
	put("study", -55, 18, -79, 31, 11);
	put("stores", -49, 11, -145, 38, 9);
	put("stores", 10, 11, -133, 24, 8);
	estate(86, 9, -50);
	put("watch", 65, 9, -19);
	put("watch", 178, 5, 41);
	put("house", 140, 5, 43, 36, 8, q);
	estate(189, 2, -93);
	put("study", -146, 17, -168, 38, 10);
	put("watch", -79, 14, 51);

	go(
		branch,
		"南の出丸",
		[-71, 4, 135],
		[-96, 12, 135],
		[-133, 12, 135],
		[-133, 12, 98],
	);
	gate(-96, 12, 135, false, q);
	put("watch", -166, 12, 128);
	put("house", -147, 12, 158, 31, 8);
	go(
		branch,
		"南曲輪",
		[-133, 22, 68],
		[-133, 22, 39],
		[-167, 22, 39],
		[-167, 22, 14],
	);
	gate(-133, 22, 68);
	put("study", -173, 22, 59, 25, 9);
	go(branch, "八幡山東曲輪", [-167, 32, -12], [-167, 32, -55], [-197, 32, -55]);
	gate(-167, 32, -12);
	put("watch", -137, 32, -32);
	put("stores", -141, 32, -70, 28, 9, q);
	put("house", -170, 32, -93, 29, 7);
	go(branch, "障子堀の土橋", [-227, 43, -55]);
	gate(-227, 43, -55, false, q);
	go(branch, "八幡山西曲輪", [-259, 43, -55], [-259, 43, -77]);
	put("house", -286, 43, -41, 25, 8, q);
	put("watch", -243, 43, -25);
	go(branch, "八幡山本曲輪", [-259, 51, -101], [-259, 51, -121]);
	gate(-259, 51, -101);
	estate(-268, 51, -138);
	put("watch", -296, 51, -126);
	put("stores", -252, 30, 69, 27, 9, q);
	put("watch", -282, 46, -223);
	put("house", -250, 46, -226, 25, 7);
	// Separate service gates for the outworks. Start each stair at
	// the lower lip, with a flat landing inside each palisade.
	const link = (...points: V[]) =>
		links.push({ points, names: points.map(() => "脇道") });
	link([-16, 9, 56], [-47, 9, 56], [-61, 14, 56], [-71, 14, 56]);
	gate(-61, 14, 56, false, q);
	link([-58, 11, -133], [-58, 11, -120], [-58, 18, -103], [-58, 18, -93]);
	gate(-58, 18, -103, false, Math.PI);
	link([62, 9, 19], [62, 9, -11]);
	gate(62, 9, 10, false, Math.PI);
	link([126, 5, 46], [105, 5, 46], [89, 9, 46], [84, 9, 46]);
	gate(105, 5, 46, false, -q);
	link([170, 2, -54], [155, 2, -54], [129, 9, -54], [117, 9, -54]);
	gate(155, 2, -54, false, -q);
	link([-74, 11, -153], [-83, 11, -153], [-108, 17, -153], [-125, 17, -153]);
	link([-265, 46, -210], [-265, 46, -192], [-265, 51, -173], [-265, 51, -166]);
	link([-264, 30, 55], [-264, 30, 41], [-264, 43, 6], [-264, 43, -11]);
	gate(-264, 43, 6);
	put("house", 28, 4, 107, 16, 7, q);
	put("house", -5, 4, 156, 22, 7);
	put("house", 173, 5, 67, 22, 7);
	put("stores", -137, 17, -194, 28, 8);
	put("stores", -113, 12, 117, 16, 6);
	put("house", -183, 22, 37, 24, 6, q);
	put("stores", -239, 30, 62, 18, 6, q);
	put("house", -282, 46, -241, 19, 8);
	plan.rise = 18;
	pin("総構の虎口", 92, 0, 520 * scale);
	pin("空堀・土塁", -460 * scale, 0, 208 * scale);
	pin("城下町", 304, 0, 190);
	pin("三の丸", -37, 4, 143);
	pin("主郭", -27, 18, -41);
	pin("八幡山古郭", -237, 51, -129);
	pin("大堀切", -394, 48, -53);
	pin("三の丸新堀", 234, 0, 60);
}

function azuchi(draft: Draft) {
	const {
		plan,
		ward,
		plot,
		put,
		pin,
		via,
		streetAt,
		gate,
		summit,
		bridge,
		estate,
	} = draft;
	plan.centre = 74;
	plan.extent = 829;
	plan.water = -1.8;
	// Land on either side of the southern moat. The last edge closes
	// the hill along the water facing the Ote entrance.
	plan.shore = [
		[-58, 282],
		[-92, 255],
		[-124, 251],
		[-132, 206],
		[-182, 198],
		[-198, 155],
		[-235, 143],
		[-247, 85],
		[-217, 52],
		[-225, 0],
		[-192, -40],
		[-204, -82],
		[-174, -117],
		[-163, -165],
		[-101, -183],
		[-77, -235],
		[-46, -249],
		[-14, -221],
		[30, -210],
		[51, -165],
		[118, -148],
		[161, -95],
		[151, -56],
		[181, -17],
		[154, 51],
		[171, 102],
		[134, 134],
		[127, 181],
		[81, 196],
		[80, 243],
		[51, 282],
	];
	streetAt(0, 326);
	via("橋詰", [0, 0, 311]);
	bridge(0, 281, 30);
	gate(0, 0, 275);
	via("大手門", [0, 0, 275], [0, 0, 268]);
	for (let i = 0; i < 5; i++) {
		const z = 268 - i * 36,
			y = 11 * (i + 1);
		via("大手道", [0, y, z - 27], [0, y, z - 36]);
		for (const s of [-1, 1]) {
			const w = 49 + ((i * 11 + s * 5) % 13),
				x = s * (w / 2 + 7);
			plot("屋敷曲輪", y, 11, x, z - 20, w, 30);
			gate(s * 7, y, z - 29, false, -s * q);
			put(i % 2 === 0 ? "study" : "house", x, y, z - 24, 24, 8);
			put("pine", x + s * 13, y, z - 12, 8);
			put("stores", x - s * 12, y, z - 13, 9, 5);
		}
	}
	via(
		"屈曲部",
		[-39, 55, 88],
		[-39, 55, 84],
		[-39, 65, 61],
		[-39, 65, 47],
		[19, 65, 47],
		[19, 65, 40],
	);
	plot("伝二の丸", 65, 10, -28, 42, 129, 38);
	gate(-39, 65, 61);
	put("tower", -77, 65, 46);
	put("study", -19, 65, 33, 23, 8);
	via("本丸", [19, 75, 14], [19, 75, 0], [49, 75, 0], [49, 75, -9]);
	ward("本丸", 75, 10, [
		[-49, -51],
		[-33, -75],
		[20, -75],
		[42, -60],
		[79, -60],
		[86, -8],
		[64, 14],
		[-25, 14],
		[-51, -9],
	]);
	gate(19, 75, 14);
	estate(49, 75, -25);
	put("tower", -34, 75, -27);
	plot("西の曲輪", 39, 7, -127, 98, 64, 67);
	put("study", -124, 39, 86, 28, 10);
	put("pond", -134, 39, 111, 14, 8);
	summit(75, -35);
	pin("二の丸", -49, 65, 46);
	pin("大手道", 0, 34, 175);
	pin("屋敷曲輪", 49, 11, 248);
	pin("西の曲輪", -127, 39, 105);
	pin("琵琶湖の内湖", -268, 0, -100);
	pin("南の堀", 89, 0, 287);
}

function himeji(draft: Draft) {
	const {
		plan,
		ward,
		plot,
		put,
		pin,
		via,
		streetAt,
		gate,
		summit,
		bridge,
		estate,
	} = draft;
	streetAt(68, 254);
	plan.centre = 66;
	plan.extent = 545;
	via("大手口", [68, 0, 228]);
	bridge(68, 193, 35);
	plan.moat = [
		[-262, -34],
		[-170, -156],
		[48, -156],
		[170, -67],
		[190, 79],
		[150, 228],
		[-107, 228],
		[-245, 130],
	];
	ward("三の丸", 0, 7, [
		[-221, -24],
		[-135, -119],
		[28, -119],
		[138, -51],
		[154, 82],
		[126, 193],
		[-83, 193],
		[-207, 109],
	]);
	gate(68, 0, 193, true);
	via("三の丸", [68, 0, 144], [-33, 0, 144], [-33, 0, 116]);
	estate(17, 0, 174);
	put("tower", 110, 0, 175);
	put("gallery", 101, 0, 95, 99, 5, q);
	put("tower", 101, 0, 38);
	put("study", -76, 0, 147, 35, 11);
	plot("西の丸", 13, 13, -145, 23, 78, 153);
	put("gallery", -176, 13, 20, 96, 5, q);
	put("gallery", -145, 13, 89, 42, 5);
	put("tower", -175, 13, -37);
	put("tower", -166, 13, 78);
	put("study", -139, 13, -18, 32, 11);
	put("pond", -137, 13, 36, 17, 23);
	put("pine", -124, 13, 9, 12);
	ward("二の丸", 9, 9, [
		[-94, -67],
		[-72, -98],
		[12, -98],
		[69, -68],
		[83, -28],
		[83, 63],
		[46, 92],
		[-68, 92],
		[-94, 74],
	]);
	gate(-33, 9, 92, true);
	via(
		"二の丸",
		[-33, 9, 92],
		[-33, 9, 72],
		[-74, 9, 72],
		[-74, 9, 4],
		[-71, 9, 4],
	);
	gate(-60, 9, 72, false, q);
	gate(-74, 9, 40);
	put("tower", -78, 9, -27);
	put("study", 32, 9, 72, 33, 9);
	put("gallery", 67, 9, 28, 58, 5, q);
	ward("上山里", 17, 8, [
		[-54, -77],
		[-41, -86],
		[30, -86],
		[55, -65],
		[55, 34],
		[39, 50],
		[-28, 50],
		[-54, 42],
	]);
	via(
		"上山里",
		[-54, 17, 4],
		[-50, 17, 4],
		[-50, 17, 36],
		[28, 17, 36],
		[28, 17, 30],
	);
	gate(-25, 17, 36, false, -q);
	put("tower", 46, 17, 27);
	plot("本丸", 25, 8, 0, -34, 86, 88);
	via("本丸", [28, 25, 10], [28, 25, -6]);
	gate(28, 25, 10);
	put("house", -11, 25, 0, 29, 7);
	put("gallery", -37, 25, -33, 49, 4, q);
	summit(25, -40);
	pin("西の丸", -147, 13, 38);
	pin("二の丸", -69, 9, 82);
	pin("三の丸", 26, 0, 155);
}

function kumamoto(draft: Draft) {
	const { plan, ward, plot, put, pin, via, streetAt, gate, summit, estate } =
		draft;
	streetAt(-54, 284);
	plan.centre = 76;
	plan.extent = 576;
	via("城下町", [-54, 0, 236]);
	plot("下段", 0, 4, -25, 202, 150, 68, "garden");
	gate(-54, 0, 236, true);
	put("house", 19, 0, 201, 30, 9);
	put("pine", 7, 0, 222, 10);
	via(
		"坂道",
		[-54, 0, 209],
		[-23, 0, 209],
		[-23, 0, 168],
		[-23, 11, 133],
		[-23, 11, 109],
		[32, 11, 109],
		[32, 11, 99],
	);
	plot("西出丸", 19, 20, -102, 102, 114, 123);
	put("gallery", -52, 19, 108, 80, 6, q);
	put("tower", -61, 19, 57);
	put("tower", -70, 19, 149);
	put("study", -111, 19, 98, 42, 11);
	put("pond", -120, 19, 126, 18, 14);
	plot("東の曲輪", 22, 23, 63, 161, 140, 70);
	put("gallery", 48, 22, 135, 80, 6);
	put("tower", 111, 22, 142);
	put("tower", 11, 22, 179);
	put("house", 71, 22, 168, 55, 9);
	plot("頬当御門", 11, 11, 3, 109, 78, 48, "garden");
	gate(-23, 11, 133, true);
	ward("二の丸", 21, 19, [
		[-171, -97],
		[-114, -146],
		[47, -139],
		[127, -93],
		[137, 59],
		[97, 74],
		[-48, 74],
		[-64, 26],
		[-153, 14],
	]);
	via("二の丸", [32, 21, 74], [32, 21, 58], [-48, 21, 58], [-48, 21, 30]);
	gate(32, 21, 74, true);
	put("tower", 102, 21, 58);
	put("gallery", 118, 21, -11, 97, 6, q);
	put("house", 5, 21, -109, 81, 9);
	estate(-121, 21, -48);
	put("tower", -145, 21, -104);
	put("gallery", -78, 21, -60, 73, 6, q);
	put("pond", -113, 21, -87, 19, 10);
	ward("本丸", 34, 13, [
		[-65, -76],
		[29, -89],
		[90, -77],
		[92, -10],
		[66, 15],
		[15, 15],
		[-2, -4],
		[-65, -4],
	]);
	via("本丸", [-48, 34, -4], [-48, 34, -21], [-36, 34, -21], [-36, 34, -27]);
	gate(-48, 34, -4, true);
	put("study", -46, 34, -43, 14, 13);
	estate(57, 34, -25);
	put("gallery", 41, 34, 8, 37, 5);
	put("tower", 67, 34, 4);
	summit(34, -48);
	pin("西出丸", -108, 19, 107);
	pin("東の曲輪", 69, 22, 162);
	pin("二の丸", -119, 21, -47);
	pin("高石垣", -22, 11, 144);
}

function osaka(draft: Draft) {
	const {
		plan,
		ward,
		plot,
		put,
		pin,
		via,
		streetAt,
		gate,
		summit,
		bridge,
		estate,
	} = draft;
	plan.extent = 826;
	plan.centre = 30;
	plan.water = -13;
	streetAt(-158, 304);
	plan.moat = [
		[-334, -133],
		[-249, -262],
		[91, -278],
		[175, -229],
		[296, -225],
		[330, -57],
		[301, 157],
		[273, 171],
		[273, 269],
		[-228, 269],
		[-231, 207],
		[-334, 207],
	];
	ward("二の丸", 0, 15, [
		[-263, -108],
		[-216, -196],
		[76, -208],
		[169, -162],
		[231, -162],
		[251, -37],
		[232, 105],
		[202, 141],
		[202, 202],
		[-192, 202],
		[-192, 147],
		[-263, 147],
	]);
	plan.perimeter = [
		[-181, -76],
		[-91, -152],
		[97, -142],
		[171, -65],
		[171, 69],
		[115, 122],
		[-95, 122],
		[-181, 61],
	];
	ward("本丸外縁", 0, 15, [
		[-122, -48],
		[-69, -105],
		[78, -95],
		[115, -51],
		[115, 40],
		[82, 73],
		[-69, 73],
		[-122, 38],
	]);
	via("大手口", [-158, 0, 269]);
	bridge(-158, 202, 67);
	gate(-158, 0, 202);
	gate(-142, 0, 181, true, -q);
	via("枡形", [-158, 0, 181], [-124, 0, 181], [-124, 0, 148]);
	put("gallery", -157, 0, 164, 39, 6);
	put("gallery", -178, 0, 177, 28, 6, q);
	put("tower", -177, 0, 190);
	for (const x of [-69, 37, 144]) {
		put("gallery", x, 0, 194, 71, 6);
		put("house", x, 0, 169, 40, 8);
	}
	for (const x of [-214, 205]) {
		put("tower", x, 0, 79);
		put("gallery", x, 0, 0, 128, 6, q);
		put("tower", x, 0, -82);
	}
	put("tower", 181, 0, 177);
	via("二の丸", [15, 0, 148], [15, 0, 122]);
	bridge(15, 73, 49);
	gate(15, 0, 73, true);
	via("内枡形", [15, 0, 52], [53, 0, 52], [53, 0, 44]);
	plot("本丸", 8, 8, 0, -28, 160, 102);
	via("本丸", [53, 8, 23], [53, 8, 8], [47, 8, 8], [47, 8, 4]);
	gate(53, 8, 23);
	put("gallery", 5, 0, 38, 53, 6);
	put("tower", -84, 0, 40);
	put("tower", 88, 0, 35);
	put("gallery", -100, 0, -15, 63, 6, q);
	estate(47, 8, -11);
	estate(-48, 8, -23);
	put("gallery", -14, 8, 17, 88, 5);
	put("tower", -64, 8, -60);
	summit(8, -43);
	pin("内堀", -148, 0, 0);
	pin("外堀", 150, 0, 239);
	pin("二の丸", 140, 0, 156);
	pin("大手枡形", -161, 0, 177);
}

function hirajiro(draft: Draft) {
	const {
		plan,
		ward,
		plot,
		put,
		pin,
		via,
		streetAt,
		gate,
		summit,
		bridge,
		estate,
	} = draft;
	streetAt(39, 173);
	plan.extent = 416;
	plan.centre = 38;
	plan.moat = [
		[-186, -116],
		[-104, -157],
		[147, -142],
		[171, -91],
		[171, 105],
		[118, 150],
		[-112, 150],
		[-186, 88],
	];
	ward("二の丸", 0, 7, [
		[-135, -81],
		[-84, -112],
		[102, -102],
		[128, -69],
		[128, 71],
		[91, 104],
		[-98, 104],
		[-135, 67],
	]);
	via("橋詰", [39, 0, 150]);
	bridge(39, 104, 46);
	gate(39, 0, 104, true);
	via("二の丸", [39, 0, 74], [-14, 0, 74], [-14, 0, 56]);
	plot("本丸", 4, 4, 1, -21, 133, 119);
	via("本丸", [-14, 4, 38.5], [-14, 4, 21], [31, 4, 21], [31, 4, 8]);
	gate(-14, 4, 38.5);
	estate(31, 4, -7);
	put("pond", -36, 4, -12, 16, 12);
	put("study", -45, 4, -41, 17, 8);
	put("tower", -50, 4, 24);
	put("gallery", -59, 4, -14, 50, 4, q);
	put("gallery", 94, 0, -4, 82, 5, q);
	put("tower", 94, 0, 53);
	put("tower", 94, 0, -62);
	put("tower", -109, 0, -69);
	put("gallery", -106, 0, -9, 82, 6, q);
	put("pond", -78, 0, 65, 22, 14);
	put("study", -86, 0, 39, 19, 9);
	put("house", 74, 0, 82, 31, 8);
	summit(4, -49);
	pin("二の丸", 77, 0, 74);
	pin("池庭", -78, 0, 67);
	pin("水堀", -153, 0, -39);
}

const sites: Record<SiteStyle, (draft: Draft) => void> = {
	gifu,
	odawara,
	azuchi,
	himeji,
	kumamoto,
	osaka,
	hirajiro,
};

export function terrainPlan(style: SiteStyle, size: CastleSite) {
	const draft = drafting(style, size);
	sites[style](draft);
	const { plan, factor, wards, buildings, pins, bridges, primary, links } =
		draft;
	// Keep the largest plinth clear of walls and gates when callers supply
	// their own building. The Hojo site has no keep.
	if (style !== "odawara") {
		const platform = wards.find((w) => w.name === "本丸")!;
		for (const x of [-size.width / 2, size.width / 2])
			for (const z of [
				plan.keepZ - size.depth / 2,
				plan.keepZ + size.depth / 2,
			])
				if (!fits(platform.rim, x, z, 1.5, true))
					throw new RangeError("The keep exceeds the summit");
	}
	const split = primary.points.findIndex((p) => p[2] === plan.marketEnd);
	const fromTown = primary.points.slice(0, split + 1),
		route = primary.points.slice(split);
	return {
		kind: "terrain" as const,
		style,
		wards,
		buildings,
		pins,
		bridges,
		perimeter: plan.perimeter,
		shore: plan.shore,
		moat: plan.moat,
		primary,
		links,
		branch: plan.branch,
		extent: plan.extent,
		centre: plan.centre,
		water: plan.water,
		rise: plan.rise,
		keepZ: plan.keepZ,
		route,
		destination: plan.destination,
		factor: style === "odawara" ? 1 : factor,
		district: {
			fromTown,
			toBridge: distanceOf(fromTown),
			marketEnd: plan.marketEnd,
			outerGate: plan.outerGate,
		},
		distance: distanceOf(route),
	};
}
export type Terrain = ReturnType<typeof terrainPlan>;
