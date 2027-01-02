/** The castle page: values, seed, a look from the air, and the walk up to the keep. */
import { PerspectiveCamera, Vector3, WebGLRenderer } from "three";
import {
	type Castle,
	castle,
	type CastleValues,
	castleValues,
	known,
	type KnownName,
	knownSeeds,
} from "../../src/algorithms/castle";
import {
	areaOf,
	gap,
	isInside,
	middleOf,
	offRim,
	type P,
} from "../../src/algorithms/castle/ground";
import { cornersOf, roomTo } from "../../src/algorithms/castle/houses";
import { clutterOf } from "../../src/algorithms/castle/clutter";
import { sortsOf } from "../../src/algorithms/castle/woods";
import { growTrees, loadFittings } from "../../src/parts/castle/three";
import {
	castlePlace,
	type Hour,
	hourNames,
} from "../../src/places/castle/scene";
import { type At, wayUp } from "../../src/places/castle/walk";

const names = {
	land: [
		"地形",
		{
			flat: "平地と堀",
			hill: "丘",
			spur: "川にはさまれた台地",
			crag: "川の曲がりの岩山",
			lake: "湖の島",
			ridge: "山の尾根",
		},
	],
	age: [
		"時代",
		{
			timber: "木の砦（11世紀）",
			keep: "主塔の城（12世紀）",
			concentric: "二重の城壁（13世紀）",
			palace: "宮殿（16世紀）",
			romantic: "眺める城（19世紀）",
		},
	],
	added: [
		"増築",
		{
			none: "なし",
			walls: "城壁を足す",
			house: "館を足す",
			both: "両方を足す",
		},
	],
	region: [
		"地方",
		{
			wales: "ウェールズ",
			loire: "ロワール",
			castile: "カスティーリャ",
			bavaria: "バイエルン",
			baltic: "バルト",
			levant: "十字軍の東方",
		},
	],
	rank: ["城主", { small: "小領主", great: "大領主", royal: "王" }],
	state: ["いまの姿", { used: "現役", old: "古びている", ruin: "廃墟" }],
	relief: ["起伏"],
	free: ["組み合わせ", { no: "史実の範囲", yes: "自由" }],
} as const;
const knownNames: Record<KnownName, string> = {
	motte: "土盛りの砦",
	gaillard: "ガイヤール",
	krak: "クラック",
	beaumaris: "ビューマリス",
	segovia: "セゴビア",
	chambord: "シャンボール",
	neuschwanstein: "ノイシュヴァンシュタイン",
	chillon: "シヨン",
};
const hourLabels: Record<Hour, string> = {
	morning: "朝",
	day: "昼",
	evening: "夕",
	night: "夜",
};
const viewLabels = { air: "全景", road: "麓", gate: "門", yard: "中庭" };
type View = keyof typeof viewLabels;

/** What the maker tells of its changes, for the reader of this page. */
const tellings: [RegExp, string][] = [
	[
		/^its outline follows the land.*/,
		"地形に合わせて、輪郭を斜面に沿わせました",
	],
	[
		/^no second wall goes round it.*/,
		"すぐ外が急に落ちるので、二重目の壁はありません",
	],
	[
		/^no house stands in the innermost.*/,
		"奥の曲輪は狭く、壁ぎわに建物はありません",
	],
	[/^it has no keep: the innermost.*/, "奥の曲輪が狭く、主塔はありません"],
	[/^it has no keep: it would.*/, "道をふさぐので、主塔を置いていません"],
	[/^only wings stand.*/, "狭いので、壁ぞいの館だけを置いています"],
	[/^no barns stand.*/, "道をふさぐので、外の曲輪に納屋はありません"],
	[/^no barbican stands.*/, "橋の手前が平らでないので、出丸はありません"],
	[
		/^a ward is built up by (\d+) m.*/,
		"階段が急にならないように、曲輪を$1 m 盛りました",
	],
	[
		/^it has (\d+) wards, not (\d+): there is no room.*/,
		"場所が足りず、曲輪は$2でなく$1です",
	],
	[
		/^it has (\d+) wards, not (\d+).*/,
		"奥まで道が通るように、曲輪は$2でなく$1です",
	],
	[/^state is.*/, "木の砦は廃墟として残らないので、「古びている」にしました"],
	[
		/^added is.*last to have been built$/,
		"最後に建った城なので、増築はありません",
	],
	[/^added is.*/, "十字軍の城に宮殿は建たなかったので、館を外しました"],
	[/^region is.*/, "十字軍が去った後の時代なので、地方を変えました"],
];
const inJapanese = (what: string) => {
	const own = tellings.find(([sign]) => sign.test(what));
	return own ? what.replace(...own) : what;
};

const el = <T extends HTMLElement>(id: string) =>
	document.getElementById(id) as T;
const field = el<HTMLInputElement>;
const start = JSON.parse(el("settings").textContent!) as {
	values: Partial<CastleValues>;
	seed: number;
};
const canvas = document.querySelector("canvas")!;
const renderer = new WebGLRenderer({
	canvas,
	// (The scene smooths its edges itself.)
	antialias: false,
	alpha: false,
});
const camera = new PerspectiveCamera(42, 1, 0.12, 2600);
camera.rotation.order = "YXZ";

let [values, seed, hour]: [Partial<CastleValues>, number, Hour] = [
	start.values,
	start.seed,
	"day",
];
const place = castlePlace(renderer, {
	fittings: await loadFittings(),
	// (One kind of tree is enough to open the page: the others grow meanwhile.)
	trees: await growTrees(
		sortsOf(castle(start.values, start.seed).values.region).slice(0, 1),
	),
});
let plan: Castle;
let way: ReturnType<typeof wayUp>;
/** From the air one goes round `middle`; on foot one is so many metres up the way, and looks about. */
let mode: "air" | "foot" = "air";
const middle = new Vector3();
const round = { turn: 0.5, lean: 0.34, far: 260 };
const look = { turn: 0, lean: 0 };
let [metres, going, second, faces] = [0, false, 0, 0];
let broad = 100;
/** Where one stands in the yard and what one faces, while one has not moved on from there. */
let aside: { at: number; eye: At; ahead: At } | undefined;

function put() {
	if (mode === "air") {
		camera.fov = 34;
		camera.position.set(
			Math.sin(round.turn) * Math.cos(round.lean),
			Math.sin(round.lean),
			Math.cos(round.turn) * Math.cos(round.lean),
		);
		camera.position.multiplyScalar(round.far).add(middle);
		const low =
			Math.max(plan.water, plan.ground(camera.position.x, camera.position.z)) +
			2.5;
		camera.position.y = Math.max(camera.position.y, low);
		camera.lookAt(middle);
	} else {
		camera.fov = 62;
		const { eye, ahead } = aside?.at === metres ? aside : way.at(metres);
		camera.position.set(...eye);
		camera.lookAt(...ahead);
		camera.rotation.y += look.turn;
		camera.rotation.x = Math.min(
			1.2,
			Math.max(-1.1, camera.rotation.x + look.lean),
		);
	}
	camera.updateProjectionMatrix();
	field("way").value = String(metres / way.length);
	el("so-far").textContent =
		`${Math.round(metres)} / ${Math.round(way.length)} m`;
	el("go").setAttribute("aria-pressed", String(going));
	el("go").textContent = going ? "止まる" : "歩く";
}
function draw() {
	put();
	return place.render(camera, { middle, clock: second });
}
let asked = 0;
/** Draws once before the next frame, however often it is asked for. */
function again() {
	asked ||= requestAnimationFrame(tick);
}
let before = 0;
function tick(now: number) {
	asked = 0;
	const gone = Math.min(0.1, (now - before) / 1000);
	before = now;
	second += gone;
	if (going) {
		metres = Math.min(way.length, metres + gone * 3.2);
		if (metres === way.length) going = false;
	}
	const all = draw();
	// (More kinds of trees are still growing; and water and flames never stand still.)
	if (!all || going || plan.water > -50 || hour === "night") again();
}
/** The place in a yard from which one sees most of it, and where one looks from there. */
function widest({ rim, level }: Castle["wards"][number]) {
	const bodies = plan.houses.map((h) => cornersOf(h));
	/** How much room there is round a place. */
	const room = (p: P) =>
		Math.min(
			isInside(rim, p) ? offRim(rim, p) - 1.5 : -1,
			...bodies.map((own) => roomTo(own, p, 0)),
			...plan.towers.map((t) => gap(t.at, p) - t.r * 1.2),
		);
	const clutter = clutterOf(plan).map(({ at }): P => [at[0], at[2]]);
	const free = (p: P) =>
		clutter.every((it) => gap(it, p) > 3.4) &&
		Math.min(
			room(p) - 1,
			...plan.gates.map((g) => gap(g.at, p) - 8),
			...[plan.well, plan.engine].map((it) => (it ? gap(it.at, p) - 6 : 9)),
		) > 0;
	const seen = ([x, z]: P, turn: number) => {
		let d = 1;
		while (d < 60) {
			const next = room([x + Math.sin(turn) * d, z + Math.cos(turn) * d]);
			if (next <= 0.2) break;
			d += next;
		}
		return Math.min(60, d);
	};
	const xs = rim.map(([x]) => x);
	const zs = rim.map(([, z]) => z);
	let [best, eye, ahead] = [0, middleOf(rim), rim[0]!];
	for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.5)
		for (let z = Math.min(...zs); z < Math.max(...zs); z += 2.5) {
			if (!free([x, z])) continue;
			const far = Array.from({ length: 32 }, (_, i) =>
				seen([x, z], (i * Math.PI) / 16),
			);
			for (let i = 0; i < 32; i++) {
				const own = [-3, -2, -1, 0, 1, 2, 3].map(
					(k) => far[(i + k + 32) % 32]!,
				);
				const wide = Math.min(...own) + own.reduce((a, b) => a + b) / 7;
				if (wide <= best) continue;
				const turn = (i * Math.PI) / 16;
				best = wide;
				eye = [x, z];
				ahead = [x + Math.sin(turn) * 20, z + Math.cos(turn) * 20];
			}
		}
	const at = ([x, z]: P, high: number): At => [x, level + high, z];
	return { eye: at(eye, 1.62), ahead: at(ahead, 3.4) };
}
function view(name: View) {
	going = false;
	look.turn = look.lean = 0;
	mode = name === "air" ? "air" : "foot";
	const main = plan.gates.find((g) => g.ward === 0) ?? plan.gates[0]!;
	const near = (p: readonly [number, number]) => {
		let [best, at] = [Infinity, 0];
		for (let d = 0; d < way.length; d += 1) {
			const { eye } = way.at(d);
			const far = Math.hypot(eye[0] - p[0], eye[2] - p[1]);
			if (far < best) [best, at] = [far, d];
		}
		return at;
	};
	if (name === "road") metres = way.length * 0.12;
	if (name === "gate")
		metres = Math.max(
			0,
			near((plan.gates.find((g) => g.role === "world") ?? main).at) - 26,
		);
	if (name === "yard") {
		metres = Math.min(way.length, near(main.at) + 7);
		// (There is no room to look about on a mound: the yard lies under it.)
		const own = plan.wards[main.ward]!;
		const yard = (own.role === "motte" && plan.wards[1]) || own;
		aside = { at: metres, ...widest(yard) };
	}
	if (name === "air") {
		// Three quarters from the side one comes from.
		const from = plan.town.at;
		round.turn = Math.atan2(from[0] - middle.x, from[1] - middle.z) + 0.5;
		round.lean = 0.3;
		round.far = broad * 2.75 + 40;
	}
	again();
}
function build() {
	plan = castle(values, seed);
	aside = undefined;
	way = wayUp(plan);
	values = plan.values;
	faces = place.show(plan);
	const rims = plan.wards.flatMap(({ rim, level }) =>
		rim.map(([x, z]) => [x, level, z] as const),
	);
	const of = (k: 0 | 1 | 2) => rims.map((p) => p[k]);
	const mid = (k: 0 | 2) => (Math.min(...of(k)) + Math.max(...of(k))) / 2;
	middle.set(mid(0), (Math.min(...of(1)) + Math.max(...of(1))) / 2 + 7, mid(2));
	broad =
		Math.max(
			48,
			...rims.map(([x, , z]) => Math.hypot(x - middle.x, z - middle.z)),
		) * 1.12;
	tell();
	view("air");
}
function tell() {
	for (const key of Object.keys(names) as (keyof typeof names)[])
		field(key).value = String(plan.values[key]);
	field("seed").value = String(seed);
	const size: [string, string | number][] = [
		["曲輪", plan.wards.length],
		["塔", plan.towers.length],
		["門", plan.gates.length],
		["建物", plan.houses.length],
		[
			"広さ",
			`${Math.round(plan.wards.reduce((s, w) => s + areaOf(w.rim), 0)).toLocaleString()} m²`,
		],
		["麓からの道のり", `${Math.round(way.length)} m`],
		["三角形", faces.toLocaleString()],
	];
	el("size").replaceChildren(
		...size.flatMap(([name, value]) => {
			const [dt, dd] = [
				document.createElement("dt"),
				document.createElement("dd"),
			];
			dt.textContent = name;
			dd.textContent = String(value);
			return [dt, dd];
		}),
	);
	el("told").replaceChildren(
		...plan.told.map((what) => {
			const li = document.createElement("li");
			li.textContent = inJapanese(what);
			return li;
		}),
	);
	const own = new URLSearchParams({
		...Object.fromEntries(
			Object.entries(plan.values).map(([k, v]) => [k, String(v)]),
		),
		seed: String(seed),
	});
	history.replaceState(null, "", `#${own}`);
}
/** The page has to show that it is at work before it is too busy for that. */
function refused(e: unknown) {
	el("wait").textContent =
		`この値では建てられません: ${e instanceof Error ? e.message : String(e)}`;
}
function rebuild() {
	el("wait").hidden = false;
	el("wait").textContent = "城を建てています";
	setTimeout(() => {
		try {
			build();
			el("wait").hidden = true;
		} catch (e) {
			refused(e);
		}
	}, 30);
}
function button(label: string, pressed: () => void) {
	const b = document.createElement("button");
	b.type = "button";
	b.textContent = label;
	b.addEventListener("click", pressed);
	return b;
}

for (const [key, [label, options]] of Object.entries(names) as [
	keyof typeof names,
	readonly [string, Record<string, string>?],
][]) {
	const line = document.createElement("label");
	line.append(label);
	const own = options
		? document.createElement("select")
		: document.createElement("input");
	own.id = key;
	if (own instanceof HTMLSelectElement)
		for (const [value, name] of Object.entries(options!))
			own.add(new Option(name, value));
	else {
		const { least, most } = castleValues.relief;
		Object.assign(own, { type: "range", min: least, max: most, step: 0.05 });
	}
	own.addEventListener("change", () => {
		values = { ...values, [key]: options ? own.value : Number(own.value) };
		rebuild();
	});
	line.append(own);
	el("values").append(line);
}
el("known").append(
	...(Object.keys(known) as KnownName[]).map((name) =>
		button(knownNames[name], () => {
			[values, seed] = [{ ...known[name] }, knownSeeds[name]];
			rebuild();
		}),
	),
);
el("views").append(
	...(Object.keys(viewLabels) as View[]).map((name) =>
		button(viewLabels[name], () => view(name)),
	),
);
const atHour = (name: Hour) => {
	hour = name;
	place.atHour(name);
	for (const [i, b] of [...el("hours").children].entries())
		b.setAttribute("aria-pressed", String(hourNames[i] === name));
	again();
};
el("hours").append(
	...hourNames.map((name) => button(hourLabels[name], () => atHour(name))),
);
field("seed").addEventListener("change", () => {
	const wanted = Math.round(Number(field("seed").value));
	if (Number.isSafeInteger(wanted) && wanted >= 0) seed = wanted;
	rebuild();
});
el("next").addEventListener("click", () => {
	seed++;
	rebuild();
});
el("go").addEventListener("click", () => {
	going = !going;
	if (going && (mode === "air" || metres >= way.length)) metres = 0;
	if (going) [mode, look.turn, look.lean] = ["foot", 0, 0];
	again();
});
field("way").addEventListener("input", () => {
	[going, mode, metres] = [
		false,
		"foot",
		Number(field("way").value) * way.length,
	];
	again();
});
el("wide").addEventListener("click", () => {
	el("wide").textContent = document.body.classList.toggle("wide")
		? "操作を出す"
		: "操作を隠す";
});
let held: { x: number; y: number } | undefined;
canvas.addEventListener("pointerdown", (e) => {
	held = { x: e.clientX, y: e.clientY };
	canvas.setPointerCapture(e.pointerId);
});
for (const end of ["pointerup", "pointercancel"])
	canvas.addEventListener(end, () => (held = undefined));
canvas.addEventListener("pointermove", (e) => {
	if (!held) return;
	const [x, y] = [
		(e.clientX - held.x) / canvas.clientHeight,
		(e.clientY - held.y) / canvas.clientHeight,
	];
	held = { x: e.clientX, y: e.clientY };
	if (mode === "air") {
		round.turn -= x * 2.6;
		round.lean = Math.min(1.45, Math.max(0.03, round.lean + y * 1.8));
	} else {
		look.turn += x * 1.5;
		look.lean += y * 1.2;
	}
	again();
});
canvas.addEventListener(
	"wheel",
	(e) => {
		e.preventDefault();
		if (mode === "air")
			round.far = Math.min(
				900,
				Math.max(35, round.far * Math.exp(e.deltaY * 0.001)),
			);
		else metres = Math.min(way.length, Math.max(0, metres - e.deltaY * 0.02));
		again();
	},
	{ passive: false },
);
new ResizeObserver(() => {
	const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
	place.resize(w, h, Math.min(1.5, devicePixelRatio));
	camera.aspect = w / h;
	again();
}).observe(canvas.parentElement!);

// (What was last looked at is in the address: the page opens on it again, and it can be handed on.)
if (location.hash.length > 1) {
	const given = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
	const { seed: own, relief, ...rest } = given;
	if (own !== undefined && Number.isSafeInteger(Number(own)))
		seed = Number(own);
	values = {
		...rest,
		...(relief !== undefined && { relief: Number(relief) }),
	} as Partial<CastleValues>;
}
try {
	build();
	el("wait").hidden = true;
} catch (e) {
	// (Such an address was not written by this page: it opens on its own castle, and says so.)
	[values, seed] = [start.values, start.seed];
	build();
	refused(e);
}
atHour("day");

/** For ./pictures.ts and the browser tests: a castle and an eye, and how long its frames take. */
const handle = {
	show(own: Partial<CastleValues>, s: number) {
		[values, seed] = [own, s];
		build();
	},
	view,
	hour: atHour,
	/** On foot after so large a share of the way; `turn`: looking so far aside. */
	stand(share: number, turn = 0, lean = 0) {
		[mode, going, metres] = ["foot", false, share * way.length];
		Object.assign(look, { turn, lean });
	},
	fly(turn: number, lean: number, far: number) {
		mode = "air";
		going = false;
		Object.assign(round, { turn, lean, far: broad * far });
	},
	/** The town's side, as a turn. */
	front: () =>
		Math.atan2(plan.town.at[0] - middle.x, plan.town.at[1] - middle.z),
	draw,
	size(w: number, h: number) {
		place.resize(w, h);
		camera.aspect = w / h;
	},
	/** Draws until every kind of tree that stands there has been grown. */
	async grown() {
		while (!draw()) await new Promise((done) => setTimeout(done, 30));
	},
	at: () => ({
		metres,
		long: way.length,
		mode,
		going,
		values: plan.values,
		seed,
		faces,
		eye: camera.position.toArray(),
	}),
	/** Milliseconds a frame takes on the walk, each waited for until it is really drawn. */
	speed(frames = 60) {
		const gl = renderer.getContext();
		const pixel = new Uint8Array(4);
		const all: number[] = [];
		for (let i = 0; i < frames; i++) {
			this.stand((i + 0.5) / frames);
			const from = performance.now();
			draw();
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
			all.push(performance.now() - from);
		}
		return all;
	},
};
export type Handle = typeof handle;
Object.assign(globalThis, { castles: handle });
