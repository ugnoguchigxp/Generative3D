import {
	Color,
	DirectionalLight,
	Fog,
	Group,
	HemisphereLight,
	Mesh,
	ShaderMaterial,
	PCFShadowMap,
	PerspectiveCamera,
	PlaneGeometry,
	Scene,
	Vector3,
	WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { edoStreet } from "../../src/algorithms/edo";
import {
	castleLayout,
	onApproach,
	type Site,
	siteValues,
} from "../../src/algorithms/edo/castle-layout";
import { distanceOf } from "../../src/algorithms/edo/castle-terrain";
import { staging } from "./staging";
import { castleSite } from "../../src/stages/japanese-castle/plan";
import { terrainViews } from "./terrain-views";
import { bailey } from "../../src/algorithms/edo/bailey";
import { builtGeometry } from "../../src/parts/grounds/shape";
import { keepPlan } from "../../src/algorithms/landmark/japanese-castle";
import { valuesOf } from "../../src/algorithms/landmark";
import { understood } from "../../src/algorithms/values";
import {
	landmarkMaterial,
	sceneLandmark,
} from "../../src/parts/landmarks/three";
import { edoSky, makeEdoScene } from "../../src/places/edo/scene";
import { daylight } from "../../src/places/edo/light";
import { initial, loadModels } from "./input";

const values = valuesOf("japanese-castle");
let selected = understood(siteValues, { style: initial.style }).style;
const options = { ...understood(values, {}) };
let factor = 1;
let alternate = false;
const types = {
	edo: [
		"江戸城",
		"寛永度の天守を本丸北端に置いた創作。内堀に囲まれた西の丸、北の丸、吹上の外に、武家地と外堀が広がります。",
	],
	hirajiro: [
		"五重天守の平城",
		"創作の平城。廻縁を持つ五重天守に付櫓を添え、低い本丸の脇に池を望む小亭を置きました。",
		"五重の平城",
	],
	odawara: [
		"小田原城",
		"後北条氏の総構の内側に十七の曲輪を配置。馬出から三の丸を抜け、主郭へ折れ進む道と、障子堀を渡って八幡山へ登る道に分かれます。",
	],
	gifu: [
		"岐阜城",
		"信長期の岐阜城。山麓の居館から尾根道か谷道を登ります。山上の二段の石垣に載せた三重の天守は想像図です。",
	],
	"late-edo": [
		"江戸後期風の三重櫓",
		"天守を失った後の江戸を想定した創作案。空の天守台と三重櫓の隣に、御殿の屋根が重なります。",
		"後期の三重櫓",
	],
	himeji: [
		"姫路城",
		"西の丸と三の丸を見渡す連立天守。門を抜け、一度西へ遠回りして、段々に折り返す道をたどります。",
	],
	osaka: [
		"大阪城",
		"広い水面にそびえる石垣。外堀から大手の枡形へ入り、内堀沿いに東へ進んで本丸の橋を渡ります。",
	],
	azuchi: [
		"安土城",
		"琵琶湖の内湖が三方を囲む安土山。城下町から南の堀を渡り、屋敷曲輪の間を通って朱の八角堂を戴く天主へ登ります。",
	],
	kumamoto: [
		"熊本城",
		"西出丸と東の曲輪から高石垣が迫ります。櫓門の先を左に曲がり、黒い下見板の大小天守へ続く石段を上ります。",
	],
} as const;
const element = (id: string) => document.getElementById(id)!;
const canvas = document.querySelector("canvas")!;
const renderer = new WebGLRenderer({ canvas });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const light = daylight(renderer);
const camera = new PerspectiveCamera(35, 1, 0.15, 5400);
camera.rotation.order = "YXZ";
const orbit = new OrbitControls(camera, canvas);
orbit.enablePan = false;
orbit.maxPolarAngle = Math.PI * 0.74;
const material = landmarkMaterial("castle");
const scene = new Scene();
const stage = staging(scene, material, () => look(stage.enabled() ? -1 : 0));
const sun = new DirectionalLight(0xffedce, 4.34);
sun.castShadow = true;
sun.position.set(300, 495, 415);
sun.target.position.set(19, 4, 10);
scene.add(sun.target);
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.032;
Object.assign(sun.shadow.camera, {
	left: -136,
	right: 136,
	bottom: -136,
	top: 136,
	near: 0.1,
	far: 1480,
});
sun.shadow.camera.updateProjectionMatrix();
const water = new Mesh(
	new PlaneGeometry(1140, 3200).rotateX(-Math.PI / 2),
	new ShaderMaterial({
		uniforms: { mirror: light.reflection },
		vertexShader: `varying vec4 clip;
		varying vec3 place;
		void main(){
			place=(modelMatrix*vec4(position,1.)).xyz;
			gl_Position=clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
		}`,
		fragmentShader: `varying vec4 clip;
		varying vec3 place;
		uniform sampler2D mirror;
		float rand(vec2 p){
			vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
			p3+=dot(p3,p3.yzx+33.33);
			return fract((p3.x+p3.y)*p3.z);
		}
		float waves(vec2 p) {
			vec2 f=fract(p),q=floor(p);
			f=f*f*(3.-2.*f);
			return mix(mix(rand(q),rand(q+vec2(1,0)),f.x),mix(rand(q+vec2(0,1)),rand(q+1.),f.x),f.y);
		}
		void main(){
			vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
			vec3 eye=normalize(cameraPosition-place);
			vec2 p=place.xz;
			float wave=.69*waves(p*vec2(.94,6.3))+.27*waves(p*vec2(3.4,14.1))+.04*waves(p*35.);
			float ripple=wave-.5;
			float side=waves(p*vec2(6.,2.))-.5;
			vec2 offset=vec2(side*.012,ripple*.076);
			vec3 reflection=texture2D(mirror,uv+offset).rgb;
			float fresnel=.24+.58*pow(1.-abs(eye.y),2.);
			vec3 deep=mix(vec3(.022,.078,.076),vec3(.066,.164,.166),wave);
			gl_FragColor=vec4(mix(deep,reflection,fresnel)+.024*ripple+.09*smoothstep(.79,.94,wave),1.);
		}`,
	}),
);
const site = new Group();
scene.add(site);
const labels = element("map");
const localEye = new Vector3();
let grounds: Mesh, bank: Mesh;
let court: Site;
let enclosure = "";
function enclose(width: number, depth: number) {
	const size = {
		width: Math.ceil(width),
		depth: Math.ceil(depth),
		style: selected,
		relief: factor,
		streetLength: street.values.long,
	};
	const key = selected + factor;
	if (enclosure === key) {
		court = castleLayout(size);
		return;
	}
	const gate = castleSite({
		style: selected,
		relief: factor,
		place: "gate",
	}).gate!;
	stage.gate(gate);
	const { shape, surroundings, ...plan } = bailey(size, initial.seed, gate);
	enclosure = key;
	if (grounds) {
		grounds.removeFromParent();
		grounds.geometry.dispose();
		bank.removeFromParent();
		bank.geometry.dispose();
	}
	grounds = new Mesh(
		builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
		material,
	);
	grounds.castShadow = grounds.receiveShadow = true;
	bank = new Mesh(
		builtGeometry([{ shape: surroundings, x: 0, y: 0, z: 0, turn: 0 }]),
		material,
	);
	bank.castShadow = bank.receiveShadow = true;
	court = plan;
	water.position.set(0, plan.water, 0);
	water.scale.x = selected === "azuchi" ? 3 : 1;
	const { outerGate, marketEnd } = plan.district;
	town.buildings.rotation.y = Math.PI / 2;
	town.buildings.position.set(outerGate, 0, marketEnd + street.values.long / 2);
	town.buildings.updateMatrixWorld();
	site.add(grounds);
	scene.add(bank);
}
const sky = edoSky(3800);
const haze = new Fog(new Color(0xc7c5bd), 155, 330);
scene.fog = haze;
scene.add(sun, new HemisphereLight(0xc4d7ec, 0xf3d9ba, 1.55), water, sky);
const street = edoStreet(initial.values, initial.seed);
let town: ReturnType<typeof makeEdoScene>;
let castle: ReturnType<typeof sceneLandmark> | undefined;
let spot = 0;
let pending = false;
function draw() {
	if (pending) return;
	pending = true;
	requestAnimationFrame(() => {
		pending = false;
		const eye = camera.position;
		const { marketEnd, outerGate } = court.district;
		town.update(
			town.buildings.worldToLocal(localEye.copy(eye)),
			eye.y < 42 && eye.z > marketEnd - 70,
		);
		sky.position.copy(eye);
		sky.position.y -= spot === 0 ? 608 : 330;
		const distance = eye.distanceTo(orbit.target);
		haze.near = spot === 7 || spot === 2 ? 72 : Math.max(50, distance - 46);
		haze.far =
			haze.near +
			(spot === 1
				? 1100
				: spot === 0 && selected === "odawara"
					? 1540
					: spot === 0 || spot === 11
						? 765
						: 530);
		if (spot === 7 || spot === 2) {
			const z = Math.round(eye.z / 85) * 85 - 32;
			if (court.kind === "terrain") {
				const x = Math.round(eye.x / 75) * 75;
				if (sun.target.position.x !== x || sun.target.position.z !== z)
					shadows(155, x, z);
			} else if (sun.target.position.z !== z) shadows(135, outerGate, z);
		}
		light.render(scene, camera, water);
		if (spot === 1) mapLabels();
		element("wait").hidden = true;
	});
}
function shadows(radius: number, x: number, z: number) {
	const y =
		court.kind === "terrain"
			? spot === 7
				? camera.position.y
				: orbit.target.y
			: 0;
	sun.target.position.set(x, y, z);
	sun.position.set(x + 300, 495 + y, z + 415);
	Object.assign(sun.shadow.camera, {
		left: -radius,
		right: radius,
		top: radius,
		bottom: -radius,
	});
	sun.shadow.camera.updateProjectionMatrix();
	renderer.shadowMap.needsUpdate = true;
}
function mapLabels() {
	const { keepZ, style } = court;
	const e = court.kind === "edo" ? court.entrance : 0,
		s = court.kind === "edo" ? court.shore : 0;
	const edo = style === "edo" || style === "late-edo";
	const places: [string, number, number, number?][] =
		court.kind === "terrain"
			? court.pins
			: [
					[
						style === "late-edo"
							? "天守台"
							: style === "azuchi"
								? "天主"
								: "天守",
						0,
						keepZ - 16,
					],
					["本丸", 32, 29],
					["二の丸", 97, 74],
					["三の丸", e + 45, s + 39],
					[edo ? "北の丸" : "北曲輪", -36, -157],
					[edo ? "吹上" : "池庭", -189, -9],
					[edo ? "西の丸" : "西曲輪", -111, 151],
					["内堀", -150, -193],
					["外堀", -308, 254],
					["武家地", 263, 107],
					["見附", e + 34, s + 252],
					["表通り", e + 34, s + 336],
				];
	const w = canvas.clientWidth,
		h = canvas.clientHeight;
	const compact = w < 650;
	const trail = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	trail.setAttribute("width", "100%");
	trail.setAttribute("height", "100%");
	function drawTrail(route: Site["route"], active: boolean) {
		const path = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"polyline",
		);
		const points = route.map(([x, y, z]) => {
			const p = new Vector3(x, y + 0.15, z).project(camera);
			return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2].join(",");
		});
		path.setAttribute("points", points.join(" "));
		path.setAttribute("fill", "none");
		path.setAttribute("stroke", "#fff1ca");
		path.setAttribute("stroke-width", "5");
		const line = path.cloneNode() as SVGPolylineElement;
		line.setAttribute("stroke", active ? "#a02e16" : "#14646a");
		if (!active) line.setAttribute("stroke-dasharray", "6 5");
		line.setAttribute("stroke-width", "3");
		trail.append(path, line);
	}
	if (court.kind === "terrain" && court.branch)
		drawTrail(alternate ? court.primary.points : court.branch.points, false);
	drawTrail(currentRoute(), true);
	const pins: (HTMLSpanElement | SVGSVGElement)[] = [trail];
	for (const [name, x, z, y = 4] of places) {
		if (compact && (name === "表通り" || name === "二の丸" || name === "本丸"))
			continue;
		const p = new Vector3(x, y, z).project(camera);
		if (Math.abs(p.x) > 0.96 || Math.abs(p.y) > 0.94 || p.z > 1) continue;
		const pin = document.createElement("span");
		pin.textContent = name;
		pin.style.left = ((1 + p.x) * w) / 2 + "px";
		pin.style.top = ((1 - p.y) * h) / 2 + "px";
		pins.push(pin);
	}
	labels.replaceChildren(...pins);
}
const views = [...document.querySelectorAll<HTMLButtonElement>("nav button")];
const defaults = views.map((b) => b.textContent!);
const walk = element("walk") as HTMLInputElement;
const showKeep = element("keep") as HTMLInputElement;
const fixed = element("fixed") as HTMLInputElement;
function currentRoute() {
	if (court.kind === "terrain")
		return alternate && court.branch
			? court.branch.points
			: court.primary.points;
	return [...court.district.fromTown, ...court.route.slice(1)];
}
function section() {
	const path = currentRoute(),
		length = distanceOf(path);
	const branch = court.kind === "terrain" ? court.branch : undefined;
	if (branch) {
		element("primary").textContent = branch.choices[0];
		element("alternate").textContent = branch.choices[1];
	}
	const end =
		alternate && branch
			? branch.destination
			: court.kind === "terrain"
				? court.destination
				: "御殿";
	const start = selected === "odawara" ? "城外" : "表通り";
	element("area").textContent =
		start + "から" + end + "まで 約" + Math.round(length) + " m";
	element("begin").textContent = start;
	element("end").textContent = end;
	walk.setAttribute("aria-label", start + "から" + end + "までの距離");
	walk.max = length.toFixed(1);
	const line = element("grade");
	const highest = Math.max(...path.map((p) => p[1]));
	let d = 0;
	const pts = path.map(([, y], i) => {
		if (i) d += distanceOf([path[i - 1]!, path[i]!]);
		return (d / length) * 286 + 2 + "," + (54 - (y * 46) / highest);
	});
	line.setAttribute("points", pts.join(" "));
	element("fill").setAttribute("points", "2,56 " + pts.join(" ") + " 288,56");
	element("rise").textContent = "高低差 " + highest.toFixed(1) + " m";
	element("profile").hidden = court.kind === "edo";
	element("branch").hidden = !branch;
	element("primary").setAttribute("aria-pressed", String(!alternate));
	element("alternate").setAttribute("aria-pressed", String(alternate));
}
function walkIn() {
	const { toBridge, marketEnd, outerGate } = court.district;
	const m = walk.valueAsNumber - toBridge;
	const route = currentRoute();
	const at = (offset: number) => onApproach(route, walk.valueAsNumber + offset);
	const [x, y, z] = at(0);
	const back = at(-1.8),
		ahead = at(4.1);
	camera.position.set(x, 1.66 + y, z);
	const dx = ahead[0] - back[0],
		dz = ahead[2] - back[2];
	// At the last turn tilt up to frame the lookout above the summit gate.
	const approach =
		selected === "gifu" && castle && showKeep.checked
			? Math.max(0, Math.min(1, (-z - 1) / 18))
			: 0;
	camera.lookAt(
		x + dx + approach * Math.hypot(dx, dz) * 0.25,
		1.66 +
			y +
			(ahead[1] - back[1]) * 0.75 +
			Math.hypot(dx, dz) * (0.141 + approach * 0.43),
		z + dz,
	);
	const place = () => {
		if (court.kind === "terrain") {
			const path = alternate && court.branch ? court.branch : court.primary;
			let at = 0;
			for (let i = 1; i < route.length; i++) {
				at += distanceOf([route[i - 1]!, route[i]!]);
				if (at > walk.valueAsNumber) return path.names[i];
			}
			return path.names.at(-1);
		}
		const main = court.district.main;
		const south = z - court.shore;
		if (z >= marketEnd) return "表通り";
		if (south > 284) return "橋詰";
		if (south > 248) return "外堀";
		if (south >= 232 && x < main - 2 && x >= outerGate) return "見附";
		if (south > 99) return "武家地";
		if (south > 69) return "内堀";
		if (m < 0) return "三の丸";
		if (m < 28) return "木橋";
		if (m < 48) return "枡形";
		if (m < 55) return "櫓門";
		if (y >= court.rise) return "本丸";
		return y > 0 ? "石段" : "二の丸";
	};
	element("progress").textContent =
		place() + "　" + Math.round(walk.valueAsNumber) + " m";
	draw();
}
walk.oninput = walkIn;
function look(index: number, reset = true) {
	spot = index;
	document.body.toggleAttribute("data-stage", index === -1);
	labels.hidden = index !== 1;
	const inTown = spot === 2;
	const walking = spot === 7;
	document.body.toggleAttribute("data-town", inTown || walking);
	element("approach").hidden = !walking;
	views.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
	if (castle) {
		if (castle.mesh.parent !== site) site.add(castle.mesh);
		castle.mesh.position.set(0, court.rise, court.keepZ);
		castle.mesh.visible = showKeep.checked;
	}
	const h = castle?.made.size[1] ?? 0;
	const special = court.kind === "terrain" ? terrainViews(court, h) : undefined;
	views.forEach((button, i) => {
		button.textContent = special?.[i]?.[0] ?? defaults[i]!;
	});
	views[3]!.disabled = !!castle && !showKeep.checked;
	element("compare").hidden = index !== 1;
	const plan = keepPlan(options);
	const main = plan.keeps[0]!;
	const cx = main.at[0] - plan.at[0],
		cz =
			court.keepZ +
			main.at[1] -
			plan.at[1] -
			(options.style === "hirajiro" ? 4 * options.span : 0);
	orbit.enabled = !inTown && !walking && index !== -1;
	if (index === -1) {
		stage.show(
			camera,
			orbit.target,
			{ ...options, style: selected, relief: factor },
			[grounds, bank],
		);
		shadows(50, orbit.target.x, orbit.target.z);
		element("how").textContent = "朱は会話位置、青は出入口と番人";
		camera.updateProjectionMatrix();
		draw();
		return;
	}
	stage.close();
	if (inTown) {
		const { outerGate, marketEnd } = court.district;
		camera.fov = 52;
		camera.position.set(outerGate, 1.58, marketEnd + 31);
		camera.lookAt(
			outerGate,
			court.kind === "terrain" ? 7.8 : 5,
			marketEnd - 18,
		);
		element("how").textContent =
			court.kind === "terrain" ? "町と城の接続部" : "通りの先に外堀の見附";
	} else {
		if (walking) {
			camera.fov = camera.aspect < 1 ? 85 : 70;

			camera.updateProjectionMatrix();
			renderer.shadowMap.needsUpdate = true;
			element("how").textContent = "つまみで道を進む";
			walkIn();
			return;
		}
		const facing = camera.position.clone().sub(orbit.target).normalize();
		const zoom = camera.position.distanceTo(orbit.target) / orbit.maxDistance;
		const fit = Math.min(1, Math.max(0.58, camera.aspect / 1.22));
		const { rise } = court;
		camera.fov = 41;
		orbit.minDistance = 18;
		orbit.maxDistance = 4400 / fit;
		const direction = new Vector3(0.328, 0.735, 1);
		let away = 485 / fit;
		orbit.target.set(-22, 2, 43);
		if (index === 1) {
			// Fit the entire procession between the top edge and the view
			// buttons, including when the buttons wrap to three rows.
			const frame = canvas.getBoundingClientRect();
			const bar = element("views").getBoundingClientRect();
			const room =
				bar.height === 0
					? 1
					: Math.max(0.46, (bar.top - frame.top - 26) / frame.height);
			const scale = Math.min(room, camera.aspect);
			const span = fixed.checked
				? 1590
				: court.kind === "terrain"
					? court.extent
					: 1008;
			const centre = court.kind === "terrain" ? court.centre : 28;
			orbit.target.set(0, 0, centre + (span * 0.5 * (1 - room)) / scale);
			direction.set(0, 1, 0.072);
			away = (span * 1.34) / scale;
			orbit.maxDistance = Math.max(orbit.maxDistance, away * 1.2);
		} else if (special?.[index]) {
			const [, at, dir, range, fov] = special[index]!;
			orbit.target.set(...at);
			direction.set(...dir);
			away = range / fit;
			if (selected === "gifu" && index === 10) away = range;
			camera.fov = fov ?? 41;
			orbit.minDistance = Math.min(12, range * 0.42);
		} else if (court.kind === "edo" && index === 8) {
			orbit.target.set(court.district.outerGate, 3.8, court.shore + 247);
			direction.set(-0.51, 0.28, 1);
			away = 71 / fit;
		} else if (court.kind === "edo" && index === 9) {
			orbit.target.set(15, 6, court.shore + 14);
			direction.set(0.82, 0.46, 1);
			away = 180 / fit;
		} else if (index === 10) {
			orbit.target.set(-98, 4, 126);
			direction.set(-0.64, 0.45, 1);
			away = 174 / fit;
		} else if (index === 11) {
			orbit.target.set(-24, 5, 5);
			direction.set(0, 1, 0.46);
			away = 753 / fit;
		} else if (index === 3) {
			orbit.target.set(
				cx,
				rise + options.base + (h - options.base) * 0.584,
				cz,
			);
			camera.fov = 28;
			direction.set(-0.47, 0.064, 1);
			away =
				(main.low[0] * 0.81 + main.low[1] / 2) / Math.min(1, camera.aspect);
			orbit.minDistance = Math.max(main.low[0], main.low[1]) * 0.56;
			orbit.maxDistance = away * 3;
		} else if (court.kind === "edo" && index === 4) {
			orbit.target.set(cx * 0.55, (h + rise) * 0.365, 0);
			direction.set(
				court.entrance - 1.61 - orbit.target.x,
				1.64 - orbit.target.y,
				court.shore - 1,
			);
			camera.fov = Math.min(
				89,
				Math.max(
					45,
					((Math.atan2(h + rise - 1.64, court.shore - 1 - cz) -
						Math.atan2(orbit.target.y - 1.64, court.shore - 1)) *
						360) /
						Math.PI +
						10,
				) / Math.min(1, camera.aspect),
			);
			away = direction.length();
		} else if (court.kind === "edo" && index === 5) {
			const { hallX, hallZ } = court;
			orbit.target.set(hallX + 2, rise + 3.3, hallZ + 1);
			direction.set(-0.465, 0.423, 1);
			camera.fov = 46;
			away = 37 / fit;
			orbit.minDistance = 11;
		} else if (court.kind === "edo" && index === 6) {
			const { lip } = court;
			orbit.target.set(court.stair - 11, rise + 6, lip - 3);
			direction.set(0.63, -0.28, 1);
			camera.fov = 63;
			away = 32 / Math.min(1, camera.aspect);
			orbit.minDistance = 10;
		}
		camera.position
			.copy(orbit.target)
			.addScaledVector(
				reset ? direction.normalize() : facing,
				reset ? away : zoom * orbit.maxDistance,
			);
		orbit.update();
		element("how").textContent =
			index === 1 ? "朱線は選択中の道" : "ドラッグで回転・ホイールで拡大";
	}
	if (!inTown)
		shadows(
			index === 1 || index === 0 || index === 11
				? Math.max(
						index === 1 ? 525 : 298,
						court.kind === "terrain" ? court.extent * 0.57 : 0,
					)
				: 132,
			orbit.target.x,
			orbit.target.z,
		);
	camera.updateProjectionMatrix();
	renderer.shadowMap.needsUpdate = true;
	draw();
}
const names = new Map<string, HTMLButtonElement>();
function build(reset: boolean) {
	castle?.mesh.removeFromParent();
	castle?.dispose();
	castle = undefined;
	if (selected !== "odawara") {
		options.style = selected;
		castle = sceneLandmark("japanese-castle", material, options, initial.seed);
	}
	enclose(castle?.made.size[0] ?? 0, castle?.made.size[2] ?? 0);
	const [name, description] = types[selected];
	document.querySelector("h1")!.textContent = name;
	document.querySelector("p")!.textContent = description;
	element("tower").hidden = !castle;
	element("relief").hidden = court.kind === "edo";
	element("factorLabel").textContent =
		selected === "odawara" ? "総構の広がり" : "曲輪の高低差";
	element("size").textContent = castle
		? castle.made.size.map((m) => m.toFixed(1)).join(" × ") + " m"
		: "";
	section();
	names.forEach((button, key) =>
		button.setAttribute("aria-pressed", String(key === selected)),
	);
	look(spot === 3 && castle && !showKeep.checked ? 0 : spot, reset);
}
function resize() {
	const width = canvas.clientWidth,
		height = canvas.clientHeight;
	renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2200 / width));
	renderer.setSize(width, height, false);
	camera.aspect = width / height;
	if (court) look(spot);
}
async function start() {
	resize();
	town = makeEdoScene(street, await loadModels(), undefined, 295, "both");
	scene.add(town.buildings);
	for (const style of siteValues.style.of) {
		const button = document.createElement("button");
		names.set(style, button);
		const [title, , short] = types[style];
		button.textContent = short ?? title;
		button.setAttribute("aria-label", title);
		button.onclick = () => {
			selected = style;
			alternate = false;
			walk.value = "0";
			build(true);
		};
		element("styles").append(button);
	}
	const resets: Array<() => void> = [];
	const relief = element("reliefInput") as HTMLInputElement;
	const syncRelief = () => {
		factor = relief.valueAsNumber / 100;
		element("factorValue").textContent = relief.value + "%";
	};
	relief.oninput = syncRelief;
	relief.onchange = () => {
		syncRelief();
		build(true);
	};
	showKeep.onchange = () => look(spot === 3 ? 0 : spot);
	fixed.onchange = () => look(1);
	for (const id of ["alternate", "primary"])
		element(id).onclick = () => {
			const pos = walk.valueAsNumber;
			alternate = id === "alternate";
			section();
			walk.value = String(pos);
			look(spot === 7 ? 7 : 1);
		};
	resets.push(() => {
		stage.reset();
		if (spot === -1) spot = 0;
		relief.value = "100";
		syncRelief();
		showKeep.checked = true;
		fixed.checked = false;
		alternate = false;
	});
	for (const [key, label, step] of [
		["span", "平面の倍率", 0.01],
		["height", "建物の高さ", 0.01],
		["base", "石垣の高さ", 0.5],
		["pitch", "屋根の勾配", 0.01],
	] as const) {
		const line = document.createElement("label"),
			range = document.createElement("input"),
			out = document.createElement("output");
		const { least, most, usual } = values[key];
		range.type = "range";
		range.name = key;
		range.min = String(least);
		range.max = String(most);
		range.step = String(step);
		range.setAttribute("aria-label", label);
		const sync = () => {
			options[key] = range.valueAsNumber;
			out.value =
				key === "base"
					? options[key].toFixed(1) + " m"
					: key === "pitch"
						? options[key].toFixed(2)
						: Math.round(options[key] * 100) + "%";
		};
		const reset = () => {
			range.value = String(usual);
			sync();
		};
		resets.push(reset);
		reset();
		range.oninput = sync;
		range.onchange = () => {
			sync();
			build(false);
		};
		line.append(label, out, range);
		element("controls").append(line);
	}
	views.forEach((button, i) => (button.onclick = () => look(i)));
	element("reset").onclick = () => {
		for (const reset of resets) reset();
		build(true);
	};
	const toggle = () => {
		document.body.classList.toggle("full");
		resize();
	};
	element("full").onclick = toggle;
	window.addEventListener("keydown", (e) => {
		if (e.key.toLowerCase() === "h" && !e.repeat) toggle();
	});
	canvas.addEventListener("dblclick", () => {
		if (document.body.classList.contains("full")) toggle();
	});
	window.addEventListener("resize", resize);
	orbit.addEventListener("change", () => {
		// Keep the lens above the court as the model is rotated from below.
		if (orbit.enabled && camera.position.y < 0.45) {
			camera.position.y = 0.45;
			camera.lookAt(orbit.target);
		}
		draw();
	});
	build(true);
}
void start().catch((error) => {
	element("wait").textContent = String(error);
	throw error;
});
