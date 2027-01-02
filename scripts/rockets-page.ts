import { roverGround } from "./rockets/ground";
import {
	curiosityDuration,
	curiosityPhase,
	curiosityPose,
	observation,
} from "../film/rockets/curiosity";
import {
	hubbleDuration,
	hubblePhase,
	hubblePose,
} from "../film/rockets/hubble";
import { webbDuration, webbPhase, webbPose } from "../film/rockets/webb";
import {
	closeups,
	closeNames,
	closeParts,
	closeModel,
	type CloseName,
} from "./rockets/close";
type LibraryName = RocketName | CloseName;
function isClose(name: LibraryName): name is CloseName {
	return Object.hasOwn(closeups, name);
}
/** Bundled into the offline inspection page by scripts/rockets.ts. */
import {
	ACESFilmicToneMapping,
	Box3,
	Color,
	DirectionalLight,
	HemisphereLight,
	PerspectiveCamera,
	PMREMGenerator,
	Scene,
	Vector3,
	WebGLRenderer,
	type Object3D,
	type Mesh,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
	rocket,
	rocketNames,
	partsOf,
	type RocketName,
	type Detail,
	type Part,
} from "../src/algorithms/rocket";
import {
	isSpacecraft,
	type Spacecraft,
} from "../src/algorithms/rocket/spacecraft";
import {
	rocketContacts,
	drawRocket,
	disposeRocket,
	controlRocket,
} from "../src/parts/rockets/three";

const titles: Record<RocketName, string> = {
	"fire-arrow": "火箭",
	goddard: "ゴダードの実験機",
	pencil: "ペンシル",
	"pencil-two": "ペンシル・2段",
	"pencil-cluster": "ペンシル・3本束",
	"mv-5": "M-V 5号機 ／ はやぶさ",
	"falcon-1": "Falcon 1",
	"h3-22s": "H3-22S",
	"h3-22l": "H3-22L",
	"h3-24l": "H3-24L",
	"h3-30s": "H3-30S",
	"falcon-9": "Falcon 9",
	"falcon-heavy": "Falcon Heavy",
	"starship-stack": "Starship ／ Super Heavy",
	shuttle: "スペースシャトル",
	"saturn-v": "サターン V",
	minuteman: "ミニットマン IA 展示模型",
	voyager: "ボイジャー",
	curiosity: "キュリオシティ",
	hubble: "ハッブル宇宙望遠鏡",
	jwst: "ジェイムズ・ウェッブ宇宙望遠鏡",
	iss: "国際宇宙ステーション（ISS）",
	starlink: "SpaceX Starlink V2 Mini",
};
const files = JSON.parse(
	document.getElementById("files")!.textContent!,
) as Record<LibraryName, string>;
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as T;
const stage = el("view"),
	select = el<HTMLSelectElement>("name"),
	mode = el<HTMLSelectElement>("mode"),
	isolate = el<HTMLSelectElement>("isolate"),
	raw = el<HTMLTextAreaElement>("recipe"),
	edit = el<HTMLDialogElement>("edit");
const highlights = document.createElement("optgroup");
highlights.label = "接写用 GLB";
for (const id of closeNames)
	highlights.append(new Option(closeups[id].label + "　接写", id));
select.add(highlights);
const stacks = document.createElement("optgroup");
stacks.label = "機体全体";
const craft = document.createElement("optgroup");
craft.label = "探査機・望遠鏡・宇宙ステーション・衛星";
for (const id of rocketNames)
	(isSpacecraft(id) ? craft : stacks).append(new Option(titles[id], id));
select.add(craft);
select.add(stacks);
const renderer = new WebGLRenderer({
	antialias: true,
	alpha: true,
	preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.83;
stage.append(renderer.domElement);
const scene = new Scene(),
	camera = new PerspectiveCamera(24, 1, 0.001, 5000);
const controls = new OrbitControls(camera, renderer.domElement);
const room = new RoomEnvironment(),
	pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(room, 0.04).texture;
scene.environmentIntensity = 0.67;
room.dispose();
pmrem.dispose();
const key = new DirectionalLight(0xfff1df, 2.08),
	back = new DirectionalLight(0xc8e4ff, 2.5);
key.position.set(-4, 5, 6);
back.position.set(3, 2, -4);
const glint = new DirectionalLight(0xe1ecff, 0);
glint.position.set(-0.42, -0.7, 1.12);
scene.add(key, back, glint, new HemisphereLight(0xf2f6ff, 0xb5bbc4, 0.69));
let model: Object3D,
	rig: ReturnType<typeof controlRocket>,
	token = 0;
let custom: Part[] | undefined;
// Keep the other joints, including driven offsets, when one slider takes over.
let currentPose: NonNullable<Parameters<typeof rig.pose>[0]> = {};
let roverShot = false;
let ground: ReturnType<typeof roverGround> | undefined;
function render() {
	if (ground) {
		ground.root.visible = roverShot && !isolate.value;
		if (ground.root.visible) ground.place(model);
	}
	// Keep the useful depth precision near the orbit target, also after dollying.
	const distance = Math.max(1e-6, controls.getDistance());
	camera.near = distance / 50;
	camera.far = Math.max(camera.far, distance * 4);
	camera.updateProjectionMatrix();
	renderer.render(scene, camera);
}
controls.addEventListener("change", render);
function size(width: number, height: number) {
	renderer.setSize(width, height);
	camera.aspect = width / height;
	camera.updateProjectionMatrix();
}
const viewpoints: Record<Spacecraft, [number, number]> = {
	voyager: [-0.53, 0.65],
	curiosity: [0.62, 0.29],
	hubble: [0.49, 0.47],
	jwst: [-0.61, 0.29],
	iss: [0.28, 0.85],
	starlink: [0.27, 0.83],
};
// Long antennas and open trusses leave much of the bounding box empty.
// Fit the four sides of the perspective frustum to the actual silhouette.
function fitSpacecraft(eye: Vector3, yaw: number) {
	const horizontal = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
	const vertical = new Vector3().crossVectors(eye, horizontal);
	const sy = Math.tan((camera.fov * Math.PI) / 360) * 0.87,
		sx = sy * camera.aspect;
	const p = new Vector3();
	let left = -Infinity,
		top = -Infinity,
		bottom = -Infinity,
		right = -Infinity;
	function include(p: Vector3) {
		const z = p.dot(eye),
			x = p.dot(horizontal) / sx,
			y = p.dot(vertical) / sy;
		left = Math.max(left, z - x);
		right = Math.max(right, z + x);
		top = Math.max(top, z + y);
		bottom = Math.max(bottom, z - y);
	}
	// The stowed secondary rises above the backplane when the tower extends.
	if (select.value === "jwst") {
		include(p.set(0, 12.5, 1.85).sub(controls.target));
		include(p.set(0, 2, 11.6).sub(controls.target));
		include(p.set(0, 2, -9.597).sub(controls.target));
	}
	function measure() {
		model.traverseVisible((node) => {
			if (!("isMesh" in node)) return;
			const vertices = (node as Mesh).geometry.getAttribute("position");
			for (let i = 0; i < vertices.count; i++) {
				p.fromBufferAttribute(vertices, i)
					.applyMatrix4(node.matrixWorld)
					.sub(controls.target);
				include(p);
			}
		});
	}
	if (roverShot) {
		// Keep a fixed camera for the drive and the entire reach of the arm.
		for (const t of [0, 3.6, observation]) {
			rig.pose(curiosityPose(t));
			measure();
		}
		ground!.align(model);
		rig.pose(currentPose);
	} else measure();
	controls.target
		.addScaledVector(horizontal, ((right - left) * sx) / 2)
		.addScaledVector(vertical, ((top - bottom) * sy) / 2);
	return Math.max(left + right, top + bottom) / 2;
}
function frame(yaw?: number, pitch = 0.085, zoom = 1) {
	if (!model) return;
	const name = select.value;
	const automatic =
		yaw === undefined && !custom && !isolate.value && isSpacecraft(name);
	if (automatic) [yaw, pitch] = roverShot ? [0.94, 0.295] : viewpoints[name];
	yaw ??= 0.43;
	const bounds = new Box3();
	model.updateWorldMatrix(true, true);
	model.traverseVisible((node) => {
		if ("isMesh" in node) {
			const g = (node as Mesh).geometry;
			if (!g.boundingBox) g.computeBoundingBox();
			bounds.union(g.boundingBox!.clone().applyMatrix4(node.matrixWorld));
		}
	});
	const span = bounds.getSize(new Vector3());
	const height =
		span.y * Math.abs(Math.cos(pitch)) +
		(Math.abs(span.z * Math.cos(yaw)) + Math.abs(span.x * Math.sin(yaw))) *
			Math.abs(Math.sin(pitch));
	const width =
		Math.abs(span.x * Math.cos(yaw)) + Math.abs(span.z * Math.sin(yaw));
	const eye = new Vector3(
		Math.sin(yaw) * Math.cos(pitch),
		Math.sin(pitch),
		Math.cos(yaw) * Math.cos(pitch),
	);
	bounds.getCenter(controls.target);
	const dist = automatic
		? fitSpacecraft(eye, yaw)
		: (Math.max(height, width / camera.aspect) * 2.82) / zoom +
			span.length() * 0.14 +
			0.405 * span.y * Math.abs(Math.sin(pitch));
	camera.position.copy(controls.target).addScaledVector(eye, dist);
	camera.far = dist * 100;
	controls.update();
	render();
}
function focus(only = "") {
	const chosen = model.getObjectByName(only);
	model.traverse((node) => {
		let visible = !only;
		for (let p: Object3D | null = node; p && !visible; p = p.parent)
			visible = p === chosen;
		for (
			let p: Object3D | null | undefined = chosen;
			p && !visible;
			p = p.parent
		)
			visible = node === p;
		node.visible = visible;
	});
}
function contactPanel() {
	const a = el<HTMLSelectElement>("part-a"),
		b = el<HTMLSelectElement>("part-b");
	el("test-fit").hidden = rig.names.length < 2;
	for (const list of [a, b]) {
		list.replaceChildren(...rig.names.map((name) => new Option(name, name)));
		list.onchange = () => {
			el("result").textContent = "";
		};
	}
	const pair = [
		["hubble-door", "hubble-tube"],
		["jwst-wing-left", "jwst-backplane"],
		["curiosity-shoulder", "curiosity-wheel-left-front"],
		["voyager-dish", "voyager-science-boom"],
		["iss-arm", "iss-columbus"],
		["starlink-solar-left", "starlink-laser-2"],
		["hayabusa", "fairing"],
		["orbiter-arm", "orbiter-door-left"],
		["stage-1-leg-1", "stage-1-leg-2"],
		["ship-forward-left", "ship-forward-right"],
	].find((row) => row.every((id) => rig.names.includes(id)));
	a.value = pair?.[0] ?? rig.names[0]!;
	b.value = pair?.[1] ?? rig.names.at(-1)!;
	el("result").textContent = "";
	el("contact").onclick = () => {
		const left = model.getObjectByName(a.value)!,
			right = model.getObjectByName(b.value)!;
		const nested =
			left.getObjectByName(b.value) || right.getObjectByName(a.value);
		el("result").textContent = nested
			? "別の枝の部品を選んでください。"
			: rocketContacts(model, [[a.value, b.value]]).length
				? "表面が交差しています。"
				: "この姿勢で表面の交差は見つかりません。";
	};
}
function step(name: string, t: number) {
	const phase = (from: number, to: number) =>
		Math.max(0, Math.min(1, (t - from) / (to - from)));
	if (name.includes("-door-")) return phase(0, 0.4);
	if (name.endsWith("-arm")) return phase(0.42, 1);
	if (name.includes("-solar-") || name.endsWith("-horn"))
		return phase(0.5, 0.87);
	if (name.endsWith("-capsule")) return phase(0.87, 1);
	if (name === "fairing-left" || name === "fairing-right") return phase(0, 0.4);
	if (name.includes("-leg-")) return phase(0.43, 1);
	if (name.startsWith("booster-") && !name.includes("-grid-"))
		return phase(0, 0.38);
	if (name === "stage-1" && rig.joints.some((n) => n.startsWith("booster-")))
		return phase(0.38, 1);
	return t;
}
const play = el("play"),
	all = el<HTMLInputElement>("open");
let playback: number | undefined,
	manual = false;
function pause() {
	if (playback !== undefined) cancelAnimationFrame(playback);
	playback = undefined;
	play.textContent =
		Number(all.value) > 0 && Number(all.value) < 1
			? "再開"
			: select.value === "curiosity"
				? "動作を再生"
				: "展開を再生";
}
const sequences = {
	curiosity: {
		duration: curiosityDuration,
		phase: curiosityPhase,
		pose: curiosityPose,
	},
	hubble: { duration: hubbleDuration, phase: hubblePhase, pose: hubblePose },
	jwst: { duration: webbDuration, phase: webbPhase, pose: webbPose },
};
function measureRover() {
	const travel = model.getObjectByName("curiosity")!.position.z;
	const height = new Box3().setFromObject(
		model.getObjectByName("curiosity-turret")!,
		true,
	).min.y;
	el("measure").textContent =
		"走行 " +
		travel.toFixed(2) +
		" m　先端の高さ " +
		Math.round(100 * height) +
		" cm";
}
function deployment(sliders: HTMLInputElement[]) {
	const name = select.value;
	const rover = name === "curiosity";
	const sequence =
		!custom && (rover || name === "hubble" || name === "jwst")
			? sequences[name]
			: undefined;
	const active = !!sequence;
	el("measure").hidden = !active || !rover;
	const box = el("deployment"),
		label = el("opening");
	box.hidden = !active;
	el("open-label").hidden = active;
	all.setAttribute("aria-label", active ? "動作の進み具合" : "分解・展開");
	all.step = active ? ".0001" : ".01";
	if (!sequence) {
		isolate.parentElement!.after(label);
		return;
	}
	const { duration, phase, pose } = sequence;
	function progress(t: number) {
		manual = false;
		all.value = String(t / duration);
		el("phase").textContent = phase(t);
		el("elapsed").textContent = t.toFixed(1) + " / " + duration + " 秒";
		if (rover) measureRover();
	}
	box.append(label);
	el("stow").textContent = rover ? "走行前" : "収納";
	el("deploy").textContent = rover ? "観測" : "展開完了";
	progress(rover ? 0 : duration);
	pause();
	function seek(t: number) {
		const settings = pose(t);
		currentPose = settings;
		for (const s of sliders) {
			const setting = settings[s.name];
			s.value = String(
				typeof setting === "number" ? setting : (setting?.open ?? 0),
			);
		}
		el("result").textContent = "";
		rig.pose(settings);
		progress(t);
		render();
	}
	function whole() {
		isolate.value = "";
		focus();
		roverShot = rover;
		if (rover && !ground) {
			ground = roverGround();
			scene.add(ground.root);
		}
		// Frame the full footprint once. Leave the camera free throughout playback.
		rig.pose();
		frame();
	}
	function jump(t: number) {
		whole();
		seek(t);
		pause();
	}
	el("stow").onclick = () => jump(0);
	el("deploy").onclick = () => jump(rover ? observation : duration);
	all.oninput = () => {
		if (isolate.value || manual || (rover && !roverShot)) whole();
		seek(Number(all.value) * duration);
		pause();
	};
	play.onclick = () => {
		if (playback !== undefined) {
			pause();
			return;
		}
		const time = Number(all.value);
		const from = time === 1 ? 0 : time * duration;
		if (!from || isolate.value || (rover && !roverShot)) whole();
		seek(from);
		play.textContent = "一時停止";
		const start = performance.now();
		function draw(now: number) {
			const t = Math.min(duration, from + Math.max(0, now - start) / 1000);
			seek(t);
			if (t === duration) pause();
			else playback = requestAnimationFrame(draw);
		}
		playback = requestAnimationFrame(draw);
	};
}
function manualPose() {
	if (el("deployment").hidden) all.value = "0";
	else {
		all.value = "1";
		manual = true;
		el("phase").textContent = "個別操作";
		el("elapsed").textContent = "";
		if (!el("measure").hidden) measureRover();
		pause();
	}
}
function reset() {
	currentPose = {};
	contactPanel();
	const panel = el("joints");
	panel.replaceChildren();
	const sliders: HTMLInputElement[] = [];
	const update = () => {
		el("result").textContent = "";
		rig.pose(currentPose);
		render();
	};
	for (const name of rig.joints) {
		const row = document.createElement("label"),
			input = document.createElement("input");
		input.type = "range";
		input.name = name;
		input.min = "0";
		input.max = "1";
		input.step = ".01";
		input.value = "0";
		input.oninput = () => {
			currentPose[name] = Number(input.value);
			update();
			manualPose();
		};
		row.append(name, input);
		panel.append(row);
		sliders.push(input);
	}

	all.disabled = !sliders.length;
	all.parentElement!.hidden = !sliders.length;
	panel.parentElement!.hidden = !sliders.length;
	isolate.parentElement!.hidden = rig.names.length < 2;
	el("reset").hidden = !sliders.length && rig.names.length < 2;
	all.value = "0";
	all.oninput = () => {
		for (const s of sliders) {
			s.value = String(step(s.name, Number(all.value)));
			currentPose[s.name] = Number(s.value);
		}
		update();
		frame();
	};
	isolate.replaceChildren(new Option("機体全体", ""));
	for (const name of rig.names)
		if (!/-engine-|-supports$/.test(name)) isolate.add(new Option(name, name));
	deployment(sliders);
	isolate.onchange = () => {
		pause();
		focus(isolate.value);
		frame();
	};
}
type View = {
	label: string;
	ref: string;
	source: string;
	yaw: number;
	pitch: number;
	dist: number;
	target: number;
	x?: number;
	z?: number;
	roll?: number;
	doors?: boolean;
	only?: string;
	deploy?: string[];
};
const jaxa = "https://edu.jaxa.jp/contents/other/spaceinf/hayabusa/photo/";
const legs = [1, 2, 3, 4].flatMap((i) => [
	"stage-1-leg-" + i,
	"stage-1-grid-" + i,
]);
const heavySource =
	"https://www.nasa.gov/history/5-years-ago-first-flight-of-the-falcon-heavy-rocket/";
const shots: Partial<Record<LibraryName, View[]>> = {
	voyager: [
		{
			label: "アンテナと観測機器",
			source: "NASA",
			ref: "https://science.nasa.gov/photojournal/model-of-voyager-artist-concept/",
			yaw: -0.14,
			pitch: 0.47,
			dist: 15.6,
			target: 5.55,
		},
		{
			label: "ゴールデンレコード",
			source: "NASA",
			ref: "https://science.nasa.gov/mission/voyager/golden-record/",
			yaw: 0.15,
			pitch: 0.03,
			dist: 3.2,
			target: 4.84,
			z: 0.8,
		},
	],
	curiosity: [
		{
			label: "マストのカメラ",
			source: "NASA",
			ref: "https://science.nasa.gov/photojournal/curiosity-the-next-mars-rover-artists-concept/",
			yaw: -0.32,
			pitch: 0.1,
			dist: 2.35,
			target: 1.95,
			x: -0.45,
			z: 0.66,
		},
	],
	hubble: [
		{
			label: "鏡筒と副鏡",
			source: "NASA",
			ref: "https://science.nasa.gov/image-detail/hubble-released-at-end-of-sm4/",
			yaw: 0.22,
			pitch: 1.4,
			dist: 13.8,
			target: 13.72,
		},
	],
	jwst: [
		{
			label: "18枚の主鏡",
			source: "NASA",
			ref: "https://science.nasa.gov/mission/webb/webbs-mirrors/",
			yaw: 0.28,
			pitch: 0.045,
			dist: 18.6,
			target: 7.2,
		},
	],
	iss: [
		{
			label: "きぼうと実験棟",
			source: "NASA",
			ref: "https://www.nasa.gov/image-article/international-space-station-15/",
			yaw: 0.32,
			pitch: 0.43,
			dist: 57,
			target: 9.4,
			x: 6,
			z: 8.7,
		},
	],
	starlink: [
		{
			label: "本体と光通信端末",
			source: "SpaceX",
			ref: "https://starlink.com/technology",
			yaw: 2.79,
			pitch: 0.79,
			dist: 11.5,
			target: 0.28,
		},
	],
	"mv-5": [
		{
			label: "打ち上げ",
			source: "JAXA",
			ref: jaxa + "satellite03.html",
			yaw: 0.09,
			pitch: 0.11,
			dist: 82,
			target: 14.6,
			roll: -0.103,
		},
	],
	goddard: [
		{
			label: "実験機の側面",
			source: "NASA",
			ref: "https://www.nasa.gov/history/95-years-ago-goddards-first-liquid-fueled-rocket/",
			yaw: 0.13,
			pitch: 0,
			dist: 7.85,
			target: 1.465,
		},
	],
	"falcon-9": [
		{
			label: "脚の取付部",
			source: "NASA",
			ref: "https://www.nasa.gov/blogs/commercialresupply/2014/02/25/an-unusual-first-stage-photo/",
			yaw: 0.76,
			pitch: -0.18,
			dist: 27,
			target: 7.5,
			roll: 1.39,
			only: "stage-1",
		},
	],
	"falcon-heavy": [
		{
			label: "発射台の正面",
			source: "NASA",
			ref: heavySource,
			yaw: 0,
			pitch: -0.052,
			dist: 182,
			target: 34.5,
		},
		{
			label: "補助機の着陸",
			source: "NASA",
			ref: heavySource,
			yaw: 0.12,
			pitch: -0.07,
			dist: 123,
			target: 19.5,
			only: "booster-left",
			deploy: legs.map((n) => n.replace("stage-1", "booster-left")),
		},
	],
	"hayabusa-close": [
		{
			label: "推進器側",
			source: "JAXA 写真 1",
			ref: jaxa + "satellite01.html",
			yaw: 0.63,
			pitch: 0.228,
			dist: 5.89,
			target: 0.934,
		},
		{
			label: "カプセル側",
			source: "JAXA 写真 2",
			ref: jaxa + "satellite02.html",
			yaw: -2.434,
			pitch: 0.16,
			dist: 5.52,
			target: 0.941,
		},
	],
	"orbiter-close": [
		{
			label: "貨物室を開く",
			source: "NASA 写真",
			ref: "https://www.nasa.gov/wp-content/uploads/2021/07/sts_135_4_atlantis_during_approach_from_iss_iss028e015811.jpg",
			yaw: 0.02,
			pitch: 0.092,
			dist: 129,
			target: 18.5,
			roll: 0.071,
			doors: true,
		},
	],
	"ship-close": [
		{
			label: "前方フラップ",
			source: "SpaceX",
			ref: "https://www.spacex.com/vehicles/starship/",
			yaw: 0.05,
			pitch: 1.038,
			dist: 42,
			target: 42.2,
		},
	],
};
function setPose(only: string, enabled: string[]) {
	focus(only);
	isolate.value = only;
	el("result").textContent = "";
	const settings: Record<string, number> = {};
	for (const input of document.querySelectorAll<HTMLInputElement>(
		"#joints input",
	)) {
		const value = enabled.includes(input.name) ? 1 : 0;
		input.value = String(value);
		settings[input.name] = value;
	}
	roverShot = false;
	currentPose = settings;
	rig.pose(settings);
	manualPose();
}
function photograph({
	yaw,
	pitch,
	dist,
	target,
	x = 0,
	z = 0,
	roll = 0,
	doors,
	only = "",
	deploy = [],
}: View) {
	setPose(only, doors ? rig.joints.filter((n) => n.includes("door-")) : deploy);
	const center = only
		? model.getObjectByName(only)!.getWorldPosition(new Vector3())
		: new Vector3();
	controls.target.set(center.x + x, target, center.z + z);
	camera.position
		.set(
			Math.sin(yaw) * Math.cos(pitch),
			Math.sin(pitch),
			Math.cos(yaw) * Math.cos(pitch),
		)
		.multiplyScalar(dist * Math.max(1, 1 / camera.aspect))
		.add(controls.target);
	camera.far = dist * 100;
	controls.update();
	camera.rotateZ(roll);
	render();
}
function reference(name: LibraryName, edited: boolean) {
	const area = el("reference");
	area.replaceChildren();
	const actions = el("poses");
	actions.replaceChildren();
	if (edited) return;
	const action = (
		title: string,
		only: string,
		enabled: string[],
		yaw: number,
		pitch: number,
		zoom = 1.08,
		roll = 0,
	) => {
		const button = document.createElement("button");
		button.textContent = title;
		button.onclick = () => {
			setPose(only, enabled);
			frame(yaw, pitch, zoom);
			camera.rotateZ(roll);
			render();
		};
		actions.append(button);
	};
	if (name === "hayabusa-close" || name === "mv-5") {
		const cruise = [
			...(name === "mv-5" ? ["fairing-left", "fairing-right", "hayabusa"] : []),
			"hayabusa-solar-left",
			"hayabusa-solar-right",
			"hayabusa-horn",
		];
		action("航行姿勢", "hayabusa", cruise, 0.4, 0.46, 1.12);
		action(
			"カプセル分離",
			"hayabusa",
			[...cruise, "hayabusa-capsule"],
			-2.42,
			0.29,
			1.13,
		);
	}
	if (name === "falcon-9") action("第1段の着陸", "stage-1", legs, 0.14, -0.17);
	if (name === "voyager")
		action(
			"観測台を回す",
			"voyager-science-boom",
			["voyager-scan"],
			0.78,
			0.24,
		);
	if (name === "curiosity")
		action("アームを伸ばす", "", ["curiosity-shoulder"], 1.09, 0.26, 1.24);
	if (name === "hubble")
		action("開口扉を閉じる", "", ["hubble-door"], 0.52, 0.75, 1.22);
	if (name === "iss")
		action(
			"太陽電池翼を回す",
			"",
			rig.joints.filter(
				(id) => id.startsWith("iss-port-") || id.startsWith("iss-starboard-"),
			),
			0.35,
			0.53,
			1.21,
		);
	if (name === "starlink") action("アンテナ面", "", [], 0.22, -1.12, 1.09);
	if (name === "orbiter-close" || name === "shuttle") {
		action(
			"アーム展開",
			"orbiter",
			["orbiter-door-left", "orbiter-door-right", "orbiter-arm"],
			1.02,
			0.24,
			1.13,
			1.15,
		);
		action(
			"着陸装置",
			"orbiter",
			["orbiter-gear-left", "orbiter-gear-right", "orbiter-gear-nose"],
			1.99,
			0.24,
			1.12,
			1.36,
		);
	}
	const views = shots[name];
	if (!views) return;
	const label = document.createElement("small");
	label.textContent = isSpacecraft(name)
		? "機体の見どころと資料"
		: "写真と構図を比べる";
	area.append(label);
	for (const shot of views) {
		const row = document.createElement("nav"),
			button = document.createElement("button"),
			link = document.createElement("a");
		button.textContent = shot.label;
		button.onclick = () => photograph(shot);
		link.textContent = shot.source + " ↗";
		link.href = shot.ref;
		link.target = "_blank";
		link.rel = "noopener noreferrer";
		row.append(button, link);
		area.append(row);
	}
}
async function show(preset: LibraryName, source = "1", parts?: Part[]) {
	pause();
	const request = ++token;
	if (source === "file" && parts) source = isClose(preset) ? "2" : "1";
	let next: Object3D;
	if (source === "file" && !parts) {
		const data = Uint8Array.from(atob(files[preset]), (ch) => ch.charCodeAt(0));
		next = (await new GLTFLoader().parseAsync(data.buffer, "")).scene;
	} else {
		const detail = Number(source) as Detail;
		next = drawRocket(
			parts
				? rocket({ preset: "custom", parts, detail })
				: isClose(preset)
					? closeModel(preset, detail)
					: rocket({ preset, detail }),
		);
	}
	if (request !== token) {
		disposeRocket(next);
		return;
	}
	if (model) {
		scene.remove(model);
		disposeRocket(model);
	}
	model = next;
	roverShot = false;
	scene.add(model);
	const stainless = preset === "ship-close" || preset === "starship-stack";
	glint.intensity = stainless ? 1.46 : 0;
	scene.environmentIntensity = stainless ? 0.36 : 0.67;
	rig = controlRocket(model);
	custom = parts;
	select.value = preset;
	mode.value = source;
	const {
		x: width,
		y: height,
		z: depth,
	} = new Box3().setFromObject(model, true).getSize(new Vector3());
	el("size").textContent =
		(isSpacecraft(preset) && !parts
			? "幅 × 高さ × 奥行き　" +
				[width, height, depth].map((value) => value.toFixed(2)).join(" × ") +
				" m"
			: height < 1
				? (height * 100).toFixed(1) + " cm"
				: height.toFixed(2) + " m") +
		"  /  部品 " +
		rig.names.length +
		" 点";
	el("title").textContent = parts
		? "カスタム機体"
		: isClose(preset)
			? closeups[preset].label + " ／ 接写"
			: titles[preset];

	const link = el<HTMLAnchorElement>("save");
	link.hidden = !!parts;
	link.href = "data:model/gltf-binary;base64," + files[preset];
	link.download = preset + ".glb";
	link.textContent = isClose(preset) ? "接写 GLB を保存" : "完成 GLB を保存";
	reset();
	reference(preset, !!parts);
	frame();
}
function resize() {
	size(stage.clientWidth, stage.clientHeight);
	frame();
}
new ResizeObserver(resize).observe(stage);
select.onchange = () => {
	const id = select.value as LibraryName;
	return show(id, isClose(id) ? "file" : mode.value);
};
mode.onchange = () =>
	show(
		select.value as LibraryName,
		mode.value,
		mode.value === "file" ? undefined : custom,
	);
el("reset").onclick = () =>
	show(select.value as LibraryName, mode.value, custom);
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-yaw]"))
	button.onclick = () =>
		frame(Number(button.dataset.yaw), Number(button.dataset.pitch ?? 0));
el("modify").onclick = () => {
	pause();
	const id = select.value as LibraryName;
	raw.value = JSON.stringify(
		custom ?? (isClose(id) ? closeParts(id) : partsOf(id)),
		null,
		2,
	);
	el("error").textContent = "";
	edit.showModal();
};
el("apply").onclick = async () => {
	try {
		await show(select.value as LibraryName, mode.value, JSON.parse(raw.value));
		edit.close();
	} catch (err) {
		el("error").textContent = String(err);
	}
};
el("close").onclick = () => edit.close();
resize();
window.addEventListener("hashchange", () => {
	const preset = location.hash.slice(1);
	if (isSpacecraft(preset)) void show(preset, "file");
});
const initial = location.hash.slice(1);
if (isSpacecraft(initial)) await show(initial, "file");
else {
	await show("hayabusa-close", "file");
	photograph(shots["hayabusa-close"]![0]!);
}
Object.assign(window, {
	inspection: {
		show,
		render,
		frame,
		focus,
		size,
		renderer,
		scene,
		camera,
		controls,
		background: (color: string) => {
			scene.background = new Color(color);
		},
		pose: (settings: Record<string, number>) => rig.pose(settings),
	},
});
