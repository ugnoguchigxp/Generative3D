import { shaded } from "./shade";
import { grain } from "../../src/parts/greek-town/glsl";
import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	HemisphereLight,
	Mesh,
	PCFShadowMap,
	PerspectiveCamera,
	PointLight,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
	WebGLRenderer,
} from "three";
import {
	ascent,
	profiles,
	poleis,
	districtAt,
	checkChoice,
	type StreetChoice,
	type Setting,
	baths,
	south,
	greekFloor,
	greekTown,
	type GreekOptions,
} from "../../src/algorithms/greek-town";
import { loadGreekModels } from "../../src/parts/greek-town/three";
import { streetMap } from "../../src/places/greek-town";
import {
	createGreekStage,
	greekStage,
	roadView,
} from "../../src/stages/greek-town";
let choice: StreetChoice = { number: 1, scene: "auto" };
let travel = 0;
let detour: ReturnType<typeof greekStage>["approach"] | undefined;
function direction(step: number) {
	travel = step;
	detour = undefined;
	$("approach").setAttribute("aria-pressed", "false");
	for (const [i, id] of ["west", "pause", "east"].entries())
		$(id).setAttribute("aria-pressed", String(step === i - 1));
}

const $ = (id: string) => document.getElementById(id)!;
const input = (id: string) => $(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const initial = JSON.parse($("settings").textContent!);
function reset(saved = initial) {
	for (const [key, value] of Object.entries(saved))
		if ($(key)) input(key).value = String(value);
	input("time").value = "sun";
	choice = { number: 1, scene: "auto" };
	input("scene").value = "auto";
	input("district").value = "1";
	direction(0);
}
function pickPolis() {
	const profile = profiles[input("polis").value as keyof typeof profiles];
	input("bays").value = String(profile.bays);
	input("width").value = String(profile.width);
}
reset();
const directly = poleis.find((p) => location.hash === "#" + p);
if (directly) {
	input("polis").value = directly;
	pickPolis();
}
if (location.hash === "#athena-unarmed") input("athena").value = "unarmed";
if (innerWidth < 720) document.querySelector("details")!.open = false;
function plan() {
	return greekTown(
		{
			polis: input("polis").value as GreekOptions["polis"],
			width: +input("width").value,
			roof: input("roof").value as GreekOptions["roof"],
			upper: input("upper").value as GreekOptions["upper"],
			athena: input("athena").value as GreekOptions["athena"],
			openHouse: {
				row: input("row").value as "north" | "south",
				lot: +input("lot").value,
			},
			agora: { bays: +input("bays").value, jars: +input("jars").value },
		},
		+input("seed").value,
	);
}
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new Scene(),
	camera = new PerspectiveCamera(53, 1, 0.055, 680);
camera.rotation.order = "YXZ";
const sky = new HemisphereLight(0xfff5ec, 0xe5c6ab, 1.68);
const sun = new DirectionalLight(0xffefdc, 2.3);
const lamps = [0, 1, 2, 3, 4].map(
	() => new PointLight(0xffad58, 1, 4.45, 1.51),
);
const wellLight = new PointLight(0xffddb5, 13, 9, 1.43);
wellLight.position.set(baths.x, 4.79, baths.z);
const fireLight = new PointLight(0xff8c42, 2.5, 3.22, 1.72);
fireLight.position.set(baths.x, baths.level + 0.441, baths.z + 4.046);
scene.add(...lamps, wellLight, fireLight);
sun.target.position.set(88, 9, -2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, {
	left: -142,
	right: 142,
	top: 142,
	bottom: -142,
	near: 1,
	far: 390,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.033;
sun.shadow.bias = -0.00011;
const horizon = new Color(),
	zenith = new Color();
const towardsSun = new Vector3();
const dome = new Mesh(
	new SphereGeometry(480, 32, 18),
	new ShaderMaterial({
		uniforms: {
			low: { value: horizon },
			high: { value: zenith },
			towardsSun: { value: towardsSun },
		},
		side: BackSide,
		depthWrite: false,
		vertexShader: `varying vec3 ray;void main(){ray=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
		fragmentShader: `${grain}
 uniform vec3 low, high, towardsSun; varying vec3 ray;
 void main(){
 vec3 r=normalize(ray);
 vec2 p=r.xz/(max(.01,r.y)+.06);
 float wisps=fbm2(p*.88+fbm2(p*2.6)*.53)*.56+fbm2(p*2.25)*.29+fbm2(p*6.)*.15;
 vec3 air=mix(low,high,smoothstep(-.06,.64,r.y));
 float clouds=smoothstep(.49,.67,wisps)*smoothstep(.04,.23,r.y)*.55;
 float separation=length(r-towardsSun);
 float halo=.44*exp(-separation*4.)+.58*exp(-separation*20.);
 float disc=1.-smoothstep(.011,.014,separation);
 vec3 light=vec3(1.,.786,.495)*(halo+disc*3.4);
 gl_FragColor=vec4(mix(air,mix(air,low,1.6),clouds)+light*(1.-clouds*.6),1.);
 #include <colorspace_fragment>
 }`,
	}),
);
scene.add(sky, sun, sun.target, dome);
function lighting() {
	const evening = input("time").value === "dusk";
	sun.position
		.copy(sun.target.position)
		.add(evening ? new Vector3(-62, 54, -172) : new Vector3(141, 91, 74));
	towardsSun.subVectors(sun.position, sun.target.position).normalize();
	sun.color.set(evening ? 0xffc186 : 0xffefd9);
	sun.intensity = evening ? 3.06 : 3.02;
	sky.intensity = evening ? 1.19 : 1.42;
	sky.color.set(evening ? 0xd1dfff : 0xe6eeff);
	sky.groundColor.set(evening ? 0xffb481 : 0xffd2a7);
	for (const lamp of lamps) lamp.intensity = evening ? 3.28 : 0.68;
	wellLight.intensity = evening ? 9.4 : 17;
	horizon.set(evening ? 0xfed2a5 : 0xcddde1);
	zenith.set(evening ? 0x7e90b4 : 0x326fa9);
	scene.fog = new FogExp2(horizon);
	renderer.shadowMap.needsUpdate = true;
}
lighting();
const started = performance.now();
let t = plan();
const planned = performance.now();
const models = await loadGreekModels();
const loaded = performance.now();
const { place: town } = await createGreekStage(t, choice, models);
const assembled = performance.now();
scene.add(town.group);
const drawShaded = shaded(renderer, camera);
renderer.info.autoReset = false;
let dirty = true;
function draw() {
	// Leave room for the wings or the spear and shield in portrait orientation.
	const span =
		view === "ニケ"
			? 0.74
			: view === "アテナ" && t.values.athena === "armed"
				? 0.61
				: 0;
	const zoom = span ? Math.min(1, camera.aspect / span) : 1;
	if (camera.zoom !== zoom) {
		camera.zoom = zoom;
		camera.updateProjectionMatrix();
	}
	const { x, z } = camera.position;
	const floor = orbit ? undefined : town.map.floor(x, z);
	const block = districtAt(x);
	const { changed, origin } = town.focus(x, z);
	const shadowCentre = Math.round((x - 88) / 64) * 64 + 88 - origin;
	if (shadowCentre !== sun.target.position.x) {
		sun.target.position.x = shadowCentre;
		lighting();
	}
	if (changed) renderer.shadowMap.needsUpdate = true;
	const label = block
		? (block < 0 ? "西" : "東") +
			Math.abs(block) +
			"区　" +
			town.map.at(block).name
		: "中心街";
	const here = $("district-name");
	const message = profiles[t.values.polis].name + "　·　" + label;
	if (here.textContent !== message) {
		here.textContent = message;
		$("takes").style.display = block && !orbit ? "flex" : "none";
	}
	wellLight.position.x = fireLight.position.x = baths.x - origin;
	lamps[0]!.position.x = lamps[1]!.position.x = 86.06 - origin;
	lamps[2]!.position.x = t.home.court.x + 1.79 - origin;

	const elevation = $("elevation");
	for (const side of [-1, 1]) {
		const nearest = t.commercial.shops.reduce(
			(best, s) =>
				Math.abs(s.z - z) < Math.abs(best.z - z) &&
				(s.x - south.axis) * side > 0
					? s
					: best,
			t.commercial.shops[side < 0 ? 0 : 7]!,
		);
		const wick = lamps[side < 0 ? 3 : 4]!;
		wick.position.set(
			nearest.x - origin - side * 0.32,
			2.015,
			nearest.z - side * 1.066,
		);
		wick.intensity =
			lamps[0]!.intensity *
			Math.min(1, Math.max(0, (3.671 - Math.abs(z - nearest.z)) * 0.69));
	}
	const civic =
		z < -5 && x < ascent.west
			? "野外劇場"
			: z < -5 && x > ascent.east
				? "民会場"
				: "";
	const place =
		block || travel
			? ""
			: floor !== undefined && civic
				? civic + "　広場から " + floor.toFixed(1) + " m"
				: floor !== undefined && z >= south.start
					? z >= baths.passage
						? "公衆浴場"
						: z >= baths.steps
							? "浴場前"
							: z > baths.steps - 6.5
								? "商店街　浴場前"
								: "商店街　両側14軒"
					: floor === undefined || (z >= -5 && view !== "神殿へ歩く")
						? ""
						: (z > ascent.start
								? "大通り"
								: z > ascent.end
									? "参道"
									: floor >= ascent.level + ascent.floor - 0.001
										? "神殿の列柱"
										: "丘の上") +
							"　広場から " +
							floor.toFixed(1) +
							" m";
	if (elevation.textContent !== place) elevation.textContent = place;
	if (scene.fog instanceof FogExp2)
		scene.fog.density =
			view === "鳥瞰"
				? 0.0011
				: input("time").value === "dusk"
					? 0.0056
					: 0.0051;
	camera.position.x = x - origin;
	dome.position.copy(camera.position);
	renderer.info.reset();
	drawShaded(scene, t.water, origin);
	camera.position.x = x;
	dirty = false;
}
function resize() {
	renderer.setSize(innerWidth, innerHeight, false);
	camera.aspect = innerWidth / innerHeight;
	camera.updateProjectionMatrix();
	dirty = true;
}
resize();
const views = [
	"街区",
	"鳥瞰",
	"全景",
	"中庭",
	"戸口",
	"通り",
	"店先",
	"織物店",
	"青果市",
	"商店街",
	"浴場前",
	"公衆浴場",
	"浴場へ歩く",
	"広場",
	"柱廊",
	"水場",
	"散歩",
	"野外劇場",
	"舞台",
	"客席",
	"民会場",
	"演壇",
	"市民像",
	"祭壇",
	"ゼウス",
	"アテナ",
	"アレス",
	"ポセイドン",
	"アポロン",
	"ニケ",
	"ヘラクレス",
	"神殿",
	"参道",
	"神殿へ歩く",
] as const;
type View = (typeof views)[number];
let view: View = "全景";
const target = new Vector3();
let orbit = 0;
let progress = 0;
let eye: number | undefined;
function position() {
	eye = undefined;
	const { home, columns, water, stoa } = t;
	const [gate, edge] = home.entry;
	const cx = home.court.x + home.court.wide / 2;
	const z = home.court.z;
	const facing = home.north ? -1 : 1;
	const mid = columns[0]!.x + (stoa.wide - 2.4) / 2;
	const look = (
		x: number,
		y: number,
		z: number,
		a: number,
		b: number,
		c: number,
	) => {
		camera.position.set(x, y, z);
		target.set(a, b, c);
		camera.lookAt(target);
	};
	function monument(
		name: keyof typeof t.monuments,
		dx: number,
		dz: number,
		aim: number,
	) {
		const [x, y, z] = t.monuments[name].place.at;
		const ground = greekFloor(t, x + dx, z + dz) ?? y;
		look(x + dx, ground + 1.6, z + dz, x, y + aim, z);
	}
	switch (view) {
		case "街区": {
			const shot = greekStage(t, choice);
			look(...shot.entry, ...shot.target);
			break;
		}
		case "鳥瞰":
			look(80, Math.max(279, 192 / camera.aspect), 28, 80, 0, -6);
			break;
		case "全景":
			look(125, 12.6, 43, 98, 5.9, 8);
			break;
		case "中庭":
			look(cx - 1.27, 1.6, z + 5.27, cx + 0.46, 1.58, z - 1.14);
			break;
		case "戸口":
			look(gate + 0.14, 1.6, edge + 4 * facing, gate, 1.47, edge);
			break;
		case "通り":
			look(ascent.axis, 1.6, 27, ascent.axis, 4.32, 2);
			break;
		case "店先":
			look(90.51, 1.6, 14.61, 85.46, 1.35, 12.34);
			break;
		case "織物店":
			look(90.05, 1.58, 29.34, 85.46, 1.35, 30.54);
			break;
		case "青果市":
			look(
				t.stall.x + 1.016,
				1.66,
				t.stall.z - 4.004,
				t.stall.x + 2.86,
				1.306,
				t.stall.z + 0.36,
			);
			break;
		case "商店街":
			look(
				south.axis + 0.126,
				1.565,
				t.commercial.shops[0]!.z,
				south.axis,
				2.742,
				64,
			);
			break;
		case "浴場前":
			look(
				baths.x + 0.43,
				1.6,
				baths.steps - 5.72,
				baths.x,
				2.176,
				baths.steps + 2.731,
			);
			break;
		case "公衆浴場":
			look(
				baths.x - 0.752,
				baths.level + 1.6,
				baths.z - 1.772,
				baths.x + 2.615,
				1.356,
				baths.z + 2.452,
			);
			break;
		case "広場":
			look(t.square.x + 11.5, 1.6, 26, mid, 2.98, 6.5);
			break;
		case "柱廊":
			look(columns[0]!.x + 1.1, 2.05, 6.62, mid, 1.95, 8.6);
			break;
		case "水場":
			look(water.x + 3, 1.6, 35.65, water.x + 4.6, 1.21, 30.55);
			break;
		case "野外劇場":
			look(66, 14.75, -58, 50, 1.48, -38);
			break;
		case "舞台":
			look(
				t.theatre.x,
				2.16,
				t.theatre.z + 7.68,
				t.theatre.x,
				3.4,
				t.theatre.z - 10,
			);
			break;
		case "客席": {
			const { x, z, path } = t.theatre;
			const [a, b] = path.at(-1)!;
			look(a, greekFloor(t, a, b)! + 1.6, b, x, 1.23, z + 1.3);
			break;
		}
		case "民会場": {
			const { x, z } = t.assembly;
			look(
				x + 3.35,
				1.6 + greekFloor(t, x + 3.35, z - 12.2)!,
				z - 12.2,
				x + 1.7,
				1.7,
				z - 0.5,
			);
			break;
		}
		case "演壇":
			look(
				t.assembly.x,
				2.65,
				t.assembly.z + 0.63,
				t.assembly.x - 3.9,
				2.6,
				t.assembly.z - 11,
			);
			break;
		case "市民像": {
			const [x, , z] = t.monuments.orator.place.at;
			look(x - 2.33, 1.6, z + 4.45, x, 2.08, z);
			break;
		}
		case "祭壇":
			look(
				86.95,
				ascent.level + 3.61,
				-75.47,
				82.04,
				ascent.level + 1.741,
				-80.13,
			);
			break;
		case "アテナ":
			monument("athena", 4.54, 2.76, t.values.athena === "armed" ? 3.56 : 3.04);
			break;
		case "ゼウス":
			monument("zeus", -5.8, -4.7, 2.6);
			break;
		case "アレス":
			monument("ares", -4.57, 3.66, 2.42);
			break;
		case "ポセイドン":
			monument("poseidon", -1.93, -5.88, 2.44);
			break;
		case "アポロン":
			monument("apollo", 5.14, 0.66, 2.1);
			break;
		case "ニケ":
			monument("nike", -5.93, 2.43, 2.59);
			break;
		case "ヘラクレス":
			monument("heracles", -1.93, -4.19, 1.6);
			break;
		case "神殿":
			look(109, ascent.level + 5.9, -64, 94, ascent.level + 7.55, -99);
			break;
		case "参道":
			look(ascent.axis, 1.6, -14.5, ascent.axis, 6.8, -34);
			break;
		case "浴場へ歩く":
		case "散歩":
		case "神殿へ歩く":
			progress = 0;
			walk(0);
			break;
	}
	orbit =
		view === "鳥瞰" ||
		view === "全景" ||
		view === "神殿" ||
		view === "祭壇" ||
		view === "野外劇場"
			? camera.position.distanceTo(target)
			: 0;
	dirty = true;
}
function select(name: View, keepPosition = false) {
	direction(0);
	view = name;
	document
		.querySelectorAll("nav button")
		.forEach((b, k) =>
			b.setAttribute("aria-pressed", String(name === views[k])),
		);
	if (!keepPosition) position();
}
views.forEach((name) => {
	const b = document.createElement("button");
	b.textContent = name;
	b.onclick = () => select(name);
	document.querySelector("nav")!.append(b);
});
function show() {
	const shops = t.houses.filter((h) => h.shop);
	shops.forEach((h, i) =>
		lamps[i]!.position.set(86.06, 1.746, h.shop!.z + 4.12),
	);
	lamps[2]!.position.set(t.home.court.x + 1.79, 0.754, t.home.plot.z + 6.23);
	$("road").textContent = t.values.width + " m";
	$("length").textContent =
		t.columns.length + "本  ／  " + (t.stoa.wide - 2.4).toFixed(2) + " m";
	$("vases").textContent = t.vessels.length + " 個";
	$("status").textContent =
		"10戸　·　" +
		(t.home.north ? "北" : "南") +
		"列 " +
		t.home.lot +
		"戸目　·　種 " +
		t.seed;
}
function change() {
	if (detour) direction(0);
	if (!input("seed").value || !Number.isSafeInteger(+input("seed").value)) {
		$("status").textContent = "種には整数を指定してください";
		return;
	}
	const next = plan();
	town.update(next, choice);
	t = next;
	renderer.shadowMap.needsUpdate = true;
	show();
	position();
}
$("next").onclick = () => {
	input("seed").value = String(t.seed + 1);
	change();
};
$("reset").onclick = () => {
	reset();
	lighting();
	change();
	select("全景");
};
$("save").onclick = () => {
	const a = document.createElement("a");
	const { x, z } = camera.position;
	const road = view === "街区" || (districtAt(x) !== 0 && !orbit);
	const tour =
		road || choice.scene !== "auto" || choice.number !== 1
			? {
					version: 2,
					choice,
					time: input("time").value,
					pose:
						road && !orbit && town.map.floor(x, z) !== undefined
							? {
									x,
									z,
									yaw: camera.rotation.y,
									pitch: camera.rotation.x,
									height: Number(
										(camera.position.y - town.map.floor(x, z)!).toFixed(5),
									),
								}
							: undefined,
				}
			: undefined;
	const data = new Blob([JSON.stringify({ ...t, tour }, null, 2)], {
		type: "application/json",
	});
	a.download = "greek-town-" + t.seed + ".json";
	a.href = URL.createObjectURL(data);
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 500);
};
$("load").onclick = () => input("file").click();
input("file").onchange = async () => {
	const file = input("file").files?.[0];
	if (!file) return;
	input("file").value = "";
	try {
		const { seed, options, tour } = JSON.parse(await file.text());
		if (
			!Number.isSafeInteger(seed) ||
			!options ||
			options.upperLots ||
			options.agora?.fit !== undefined
		)
			throw new Error();
		const saved = greekTown(options, seed);
		if (tour !== undefined) {
			if (
				![1, 2].includes(tour.version) ||
				!["sun", "dusk"].includes(tour.time)
			)
				throw new Error();
			checkChoice(tour.choice);
			if (tour.pose !== undefined) {
				const { x, z, yaw, pitch, height = 1.6 } = tour.pose;
				if (
					![x, z, yaw, pitch, height].every(Number.isFinite) ||
					height < 0.5 ||
					height > 2.7 ||
					Math.abs(pitch) > 1.56 ||
					Math.abs(districtAt(x)) >= 2147483640
				)
					throw new Error();
				const map = streetMap(saved, tour.choice);
				if (map.floor(x, z) === undefined) {
					// Old streets sometimes ran through what is now a building.
					if (
						tour.version !== 1 ||
						!districtAt(x) ||
						Math.abs(z - map.axis(x).z) > 30
					)
						throw new Error();
					tour.pose.z = map.axis(x).z;
				}
			}
		}
		reset({
			seed,
			...saved.values,
			...saved.options.agora,
			...saved.options.openHouse,
		});
		if (tour) {
			choice = tour.choice;
			input("scene").value = choice.scene;
			input("district").value = String(choice.number);
			input("time").value = tour.time;
		}
		lighting();
		change();
		if (tour?.pose) {
			const { x, z, yaw, pitch } = tour.pose;
			select("街区", true);
			orbit = 0;
			eye = town.map.floor(x, z)! + Number(tour.pose.height ?? 1.6);
			camera.position.set(x, eye, z);
			camera.rotation.set(pitch, yaw, 0);
			dirty = true;
		}
	} catch {
		$("status").textContent = "この画面で保存した配置を選んでください";
	}
};
function visit() {
	const number = +input("district").value;
	if (!Number.isInteger(number) || !number || Math.abs(number) > 2147483600) {
		$("status").textContent = "街区は東が正、西が負の整数です（例 1、−1）";
		return;
	}
	choice = { number, scene: input("scene").value as Setting };
	select("街区", true);
	change();
}
$("visit").onclick = visit;
input("district").onkeydown = (e) => {
	if (e.key === "Enter") visit();
};
// Frame the block underfoot, including one reached by walking from another address.
function currentStage() {
	const number = districtAt(camera.position.x);
	return greekStage(
		t,
		number && number !== choice.number ? { number, scene: "auto" } : choice,
	);
}
for (const [i, id] of ["first", "second"].entries())
	$(id).onclick = () => {
		const shot = currentStage().shots[i]!;
		select("街区", true);
		orbit = 0;
		eye = undefined;
		camera.position.set(...shot.eye);
		camera.lookAt(...shot.to);
		dirty = true;
	};
function approach(dt: number) {
	const [from, to] = detour!;
	const dx = to[0] - from[0],
		dz = to[2] - from[2],
		length = Math.hypot(dx, dz);
	progress = Math.min(length, progress + dt * 2.1);
	const x = from[0] + (dx * progress) / length,
		z = from[2] + (dz * progress) / length;
	eye = town.map.floor(x, z)! + 1.6;
	camera.position.set(x, dt ? camera.position.y : eye, z);
	const grade = (to[1] - from[1]) / length;
	// Once both feet reach the landing, take in the street below the parapet.
	const turn = grade > 0 ? Math.max(0, 1 - (length - progress) / 3.92) : 0;
	const ease = turn * turn * (3 - 2 * turn);
	const heading = Math.atan2(dx, dz) + ease * 2.59;
	camera.lookAt(
		x + 4 * Math.sin(heading),
		eye + (grade * 4 + 0.08) * (1 - ease) - ease * 0.76,
		z + 4 * Math.cos(heading),
	);
	dirty = true;
	if (progress === length) direction(0);
}
$("approach").onclick = () => {
	const path = currentStage().approach;
	select("街区", true);
	orbit = 0;
	detour = path;
	$("approach").setAttribute("aria-pressed", "true");
	$("pause").setAttribute("aria-pressed", "false");
	progress = 0;
	approach(0);
};
function depart(step: number) {
	const x = orbit ? 91 : camera.position.x;
	select("街区", true);
	orbit = 0;
	const a = town.map.axis(x);
	eye = a.y + 1.6;
	camera.position.set(x, eye, a.z);
	direction(step);
	follow(0);
}
function follow(dt: number) {
	const shot = roadView(
		town.map,
		camera.position.x + travel * dt * 3.35,
		travel > 0 ? 1 : -1,
	);
	eye = shot.eye[1];
	camera.position.set(...shot.eye);
	camera.lookAt(...shot.to);
	dirty = true;
}
$("west").onclick = () => depart(-1);
$("east").onclick = () => depart(1);
$("pause").onclick = () => direction(0);
document.querySelector("fieldset")!.oninput = (e) => {
	if (e.target === input("district")) return;
	if (e.target === input("polis") || e.target === input("scene")) {
		if (e.target === input("polis")) {
			if (input("scene").value === "auto") input("district").value = "1";
			pickPolis();
		}
		visit();
		return;
	}
	if (e.target === input("time")) {
		lighting();
		dirty = true;
	} else {
		if (e.target === input("athena")) select("アテナ", true);
		change();
	}
};
function toggle() {
	$("toggle").textContent = document.body.classList.toggle("quiet")
		? "操作を表示"
		: "画面のみ";
}
$("toggle").onclick = toggle;
let drag = false;
const keys = new Set<string>();
function orbitAt() {
	if (orbit)
		camera.position
			.copy(target)
			.addScaledVector(camera.getWorldDirection(new Vector3()), -orbit);
	dirty = true;
}
canvas.onpointerdown = (e) => {
	if (travel || detour) direction(0);
	if (view === "神殿へ歩く") select("参道", true);
	if (view === "浴場へ歩く")
		select(camera.position.z >= baths.passage ? "公衆浴場" : "商店街", true);
	canvas.setPointerCapture(e.pointerId);
	drag = true;
	if (document.activeElement instanceof HTMLElement)
		document.activeElement.blur();
};
canvas.onlostpointercapture = () => {
	drag = false;
};
canvas.onpointermove = (e) => {
	if (!drag || view === "散歩") return;
	camera.rotation.y -= e.movementX * 0.0045;
	camera.rotation.x = Math.max(
		-1.55,
		Math.min(
			view === "神殿" ? 0.11 : orbit ? -0.1 : 1.4,
			camera.rotation.x - e.movementY * 0.0045,
		),
	);
	orbitAt();
};
canvas.onwheel = (e) => {
	e.preventDefault();
	if (!orbit) {
		move(Math.sign(-e.deltaY) * 0.32, 0);
		return;
	}
	orbit = Math.max(
		view === "神殿" ? 29 : view === "祭壇" ? 3.7 : 13,
		Math.min(
			Math.max(310, 213 / camera.aspect),
			orbit * Math.exp(e.deltaY * 0.001),
		),
	);
	orbitAt();
};
function move(forward: number, side: number) {
	if (view === "散歩") return;
	if (travel || detour) direction(0);
	const c = Math.cos(camera.rotation.y),
		s = Math.sin(camera.rotation.y);
	const p = camera.position;
	const dx = -forward * s + side * c,
		dz = -forward * c - side * s;
	if (orbit) {
		target.x += dx;
		target.z += dz;
		orbitAt();
		return;
	}
	if (view === "神殿へ歩く") select("参道", true);
	if (view === "浴場へ歩く")
		select(camera.position.z >= baths.passage ? "公衆浴場" : "商店街", true);
	const n = Math.ceil(Math.hypot(dx, dz) / 0.1);
	for (let j = 0; j < n; j++) {
		const y = town.map.floor(p.x + dx / n, p.z + dz / n);
		if (y === undefined) break;
		p.x += dx / n;
		p.z += dz / n;
		eye = y + 1.6;
	}
	dirty = true;
}
function walk(dt: number) {
	const climbing = view === "神殿へ歩く";
	const bathing = view === "浴場へ歩く";
	const route = climbing ? t.approach : bathing ? t.commercial.path : t.route;
	progress += dt * 2.1;
	const along = (distance: number) => {
		for (let i = 1; i < route.length; i++) {
			const [x, z] = route[i - 1]!,
				[u, v] = route[i]!;
			const length = Math.hypot(u - x, v - z);
			if (distance <= length)
				return [
					x + ((u - x) * distance) / length,
					z + ((v - z) * distance) / length,
				] as const;
			distance -= length;
		}
		return route.at(-1)!;
	};
	const [x, z] = along(progress),
		[u, v] = along(progress + 2.35);
	const y = greekFloor(t, x, z)!;
	eye = 1.6 + y;
	camera.position.set(x, dt ? camera.position.y : eye, z);
	// Start facing the pastas and turn down the aisle after the last step.
	const ease = (v: number) => {
		const t = Math.min(1, Math.max(0, v));
		return t * t * (3 - 2 * t);
	};
	const [endX, endZ] = route.at(-1)!;
	const remaining = Math.hypot(endX - x, endZ - z);
	const angle = Math.atan2(x - u, z - v);
	if (bathing) {
		const inside = ease(1 - remaining / 4.76);
		const stroll =
			Math.sin(progress * 0.287) *
			0.196 *
			ease(progress / 6) *
			ease((remaining - 9) / 9);
		camera.rotation.set(
			0.051 - 0.242 * inside,
			Math.PI + stroll + 0.684 * inside,
			0,
		);
		if (remaining < 0.001) select("公衆浴場", true);
		dirty = true;
		return;
	}
	if (climbing) {
		const top = ease((ascent.end + 6 - z) / 9);
		// On arrival look along the front colonnade, with the hillside visible between the shafts.
		const aisle = ease(1 - remaining / 4.4);
		const tilt = 0.135 + 0.24 * ease((7 - z) / 27) - 0.12 * top - 0.155 * aisle;
		const turn = ease((ascent.end - z) / 6);
		camera.rotation.set(
			tilt,
			angle * (1 - turn) +
				Math.atan2(ascent.centre.z[0], ascent.centre.z[2]) * turn -
				1.57 * aisle,
			0,
		);
		if (x === u && z === v) select("参道", true);
		dirty = true;
		return;
	}
	camera.rotation.set(
		0,
		angle * ease(progress / 2.8) - 1.77 * ease(1 - remaining / 2.24),
		0,
	);
	if (x === u && z === v) select("柱廊", true);
	dirty = true;
}
const controls = [
	"arrowup",
	"arrowdown",
	"arrowright",
	"arrowleft",
	"w",
	"a",
	"s",
	"d",
];
window.onkeydown = (e) => {
	if (
		e.target instanceof HTMLInputElement ||
		e.target instanceof HTMLSelectElement
	)
		return;
	const code = e.key.toLowerCase();
	if (code === "h") toggle();
	if (code === "escape" && document.body.classList.contains("quiet")) toggle();
	if (controls.includes(code)) {
		e.preventDefault();
		keys.add(code);
	}
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
window.onblur = () => keys.clear();
for (const [name, key] of [
	["back", "s"],
	["go", "w"],
] as const) {
	const b = $(name);
	b.onpointerdown = (e) => {
		b.setPointerCapture(e.pointerId);
		keys.add(key);
	};
	b.onlostpointercapture = () => keys.delete(key);
}
window.onresize = () => {
	resize();
	if (view === "鳥瞰") position();
};
let last = 0;
function frame(ms: number) {
	const dt = Math.min(0.08, (ms - last) / 1000);
	last = ms;
	if (travel) follow(dt);
	if (detour) approach(dt);
	if (view === "散歩" || view === "神殿へ歩く" || view === "浴場へ歩く")
		walk(dt);
	if (keys.size) {
		const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
		const pace = dt * (orbit ? 14 : 3.2);
		move(
			pace * (held("w", "arrowup") - held("s", "arrowdown")),
			pace * (held("d", "arrowright") - held("a", "arrowleft")),
		);
	}
	// Ease over each tread without changing the walkable surface.
	if (eye !== undefined && Math.abs(camera.position.y - eye) > 0.0001) {
		camera.position.y += (eye - camera.position.y) * (1 - Math.exp(-13 * dt));
		dirty = true;
	}
	if (dirty) draw();
	requestAnimationFrame(frame);
}
const startAt: Record<string, View> = {
	"#district": "街区",
	"#theatre": "野外劇場",
	"#stage": "舞台",
	"#seats": "客席",
	"#assembly": "民会場",
	"#bema": "演壇",
	"#altar": "祭壇",
	"#zeus": "ゼウス",
	"#athena": "アテナ",
	"#athena-unarmed": "アテナ",
	"#ares": "アレス",
	"#poseidon": "ポセイドン",
	"#apollo": "アポロン",
	"#nike": "ニケ",
	"#heracles": "ヘラクレス",
	"#orator": "市民像",
	"#ascent": "神殿へ歩く",
	"#pottery": "店先",
	"#weaver": "織物店",
	"#fruit": "青果市",
	"#spring": "水場",
	"#street": "商店街",
	"#bath": "公衆浴場",
	"#bathing": "浴場へ歩く",
	"#portico": "浴場前",
};
show();
select(
	startAt[location.hash] ??
		(!directly && t.values.polis === "athens" ? "全景" : "街区"),
);
draw();
document.querySelector("fieldset")!.disabled = false;
requestAnimationFrame(frame);
if (location.hash === "#measure") {
	const gl = renderer.getContext();
	const pixel = new Uint8Array(4);
	const finish = () =>
		gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
	finish();
	const initial = [
		planned - started,
		loaded - planned,
		assembled - loaded,
		performance.now() - assembled,
	];
	const durations = [];
	for (let seed = 0; seed < 100; seed++) {
		const at = performance.now();
		input("seed").value = String(seed);
		change();
		draw();
		finish();
		durations.push(performance.now() - at);
		await new Promise(requestAnimationFrame);
	}
	durations.sort((a, b) => a - b);
	select("通り");
	const start = performance.now();
	for (let i = 0; i < 120; i++) {
		await new Promise(requestAnimationFrame);
		camera.position.z = 27 - 0.14 * i;
		draw();
	}
	finish();
	document.body.dataset.measure = JSON.stringify({
		initial,
		p50: durations[49],
		p95: durations[94],
		fps: 120000 / (performance.now() - start),
		...renderer.info.render,
	});
}
