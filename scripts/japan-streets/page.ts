import {
	Group,
	Mesh,
	MeshBasicMaterial,
	PCFShadowMap,
	PerspectiveCamera,
	RingGeometry,
	WebGLRenderer,
} from "three";
import {
	current,
	edoBlock,
	type Course,
} from "../../src/algorithms/japan-streets";
import { landmarks } from "../../src/algorithms/edo";
import { edoDistricts } from "../../src/places/edo/districts";
import { daylight } from "../../src/places/edo/light";
import {
	edoSetting,
	settingsNear,
	type Use,
} from "../../src/stages/japan-streets/plan";
import { initial, loadModels } from "../edo/input";
import { departure, districtNumber, Journey, wrap } from "./journey";

const by = (id: string) => document.getElementById(id)!;
const field = (id: string) => by(id) as HTMLInputElement;
const canvas = document.querySelector("canvas")!;
const view = new PerspectiveCamera(60, 1, 0.045, 310);
const renderer = new WebGLRenderer({ canvas });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const light = daylight(renderer);
const options = by("options"),
	stages = by("stages"),
	foot = document.querySelector("footer")!;
const shots = document.querySelectorAll<HTMLButtonElement>("[data-shot]");
type Stage = ReturnType<typeof edoSetting>;
function download(data: object, name: string) {
	const link = document.createElement("a");
	link.download = name + ".json";
	link.href = URL.createObjectURL(
		new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
	);
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function start() {
	const town = edoDistricts(await loadModels(), light.reflection);
	const spots = new Group();
	const ring = new RingGeometry(0.18, 0.245, 40);
	const paint = new MeshBasicMaterial({ color: 0xffdf94 });
	const keys = new Set<string>();
	town.scene.add(spots);
	let walk = new Journey(departure(initial.seed));
	let running = false;
	let picked: Stage | undefined,
		candidates: Stage[] = [];
	let shot = "wide",
		offset = 0,
		search = 0n;
	let pending = false,
		last = 0,
		frame = 0;
	function status() {
		const s = walk.state;
		const index = picked ? search : BigInt(s.block);
		const plan =
			picked && search !== BigInt(s.block)
				? edoBlock(search, s.seed, walk.edition)
				: walk.plan;
		const kind = plan.values.district === "market" ? "商いの町" : "職人の町";
		const label =
			kind +
			"　地区 " +
			index +
			"　／　" +
			(picked
				? picked.title
				: Math.abs(s.z) > 4
					? "裏路地"
					: s.direction === 1
						? "表通り・東へ"
						: "表通り・西へ");
		if (by("place").textContent !== label) by("place").textContent = label;
		const sight = by("sight");
		const feature = plan.lots.find((l) => l.landmark)?.landmark;
		sight.hidden = !feature || !stages.hidden || !options.hidden;
		if (feature) {
			const name = landmarks[feature] + "を見る　›";
			if (sight.textContent !== name) sight.textContent = name;
		}
	}
	function draw(still = false) {
		const s = walk.state;
		if (picked) {
			const camera = picked.plan.shots[shot]!;
			view.position.set(
				picked.x + camera.eye[0],
				camera.eye[1],
				picked.z + camera.eye[2],
			);
			view.lookAt(
				picked.x + camera.to[0],
				camera.to[1],
				picked.z + camera.to[2],
			);
			view.fov = camera.fov;
		} else {
			view.position.set(s.x, 1.58, s.z);
			view.rotation.set(s.pitch, s.yaw - Math.PI / 2, 0, "YXZ");
			view.fov = 60;
		}
		view.updateProjectionMatrix();
		spots.visible = !!picked && field("marks").checked;
		const update = town.update(
			s.seed,
			picked ? search : BigInt(s.block),
			view.position,
			still,
			walk.edition,
		);
		if (update.dirty) renderer.shadowMap.needsUpdate = true;
		pending = update.pending;
		light.render(town.scene, view);
		status();
		if (pending) schedule();
	}
	function resize() {
		renderer.setSize(innerWidth, innerHeight, false);
		view.aspect = innerWidth / innerHeight;
		draw(true);
	}
	function pause() {
		running = false;
		keys.clear();
		by("auto").textContent =
			walk.state.next === null ? "▶ 自動散歩" : "▶ 続きから";
	}
	function close() {
		picked = undefined;
		spots.clear();
		stages.hidden = options.hidden = true;
		foot.hidden = false;
		document.body.classList.remove("panel");
		by("issue").hidden = true;
		field("course").value = walk.state.course;
		pause();
		draw(true);
	}
	function error(message: string) {
		by("issue").textContent = message;
		by("issue").hidden = false;
	}
	function panel(show: HTMLElement) {
		pause();
		by("sight").hidden = true;
		document.body.classList.add("panel");
		options.hidden = show !== options;
		stages.hidden = show !== stages;
		foot.hidden = true;
		by("issue").hidden = true;
	}
	function look(name: string) {
		shot = name;
		for (const b of shots)
			b.setAttribute("aria-pressed", String(b.dataset.shot === name));
		draw(true);
	}
	function choose(stage: Stage, name = "wide") {
		picked = stage;
		by("choice").hidden = false;
		const { key, plan } = stage;
		spots.clear();
		for (const m of Object.values(plan.marks)) {
			const mark = new Mesh(ring, paint);
			mark.rotation.x = -Math.PI / 2;
			mark.position.set(stage.x + m.at[0], 0.075, stage.z + m.at[1]);
			spots.add(mark);
		}
		by("details").textContent =
			key.use === "road"
				? "24 m の道と、途中で立ち止まれる10か所。"
				: key.people + "人の立ち位置と、二人の間で物を渡せる場所。";
		for (const [i, button] of Array.from(by("results").children).entries())
			button.setAttribute(
				"aria-pressed",
				String(stage === candidates[offset + i]),
			);
		look(name);
	}
	function results(preferred?: Stage, name?: string) {
		const box = by("results");
		box.replaceChildren();
		const list = candidates.slice(offset, offset + 3);
		const landmark = field("use").value === "landmark";
		by("further").textContent = landmark ? "次の目印へ" : "隣の地区へ";
		by("more").hidden = offset + 3 >= candidates.length;
		by("choice").hidden = !list.length;
		if (!list.length) {
			picked = undefined;
			box.textContent = landmark
				? "この地区には目印がありません。「次の目印へ」で街道の先を探せます。"
				: "この井戸端では二人まで立ち話ができます。人数か場面を変えてください。";
			draw(true);
			return;
		}
		for (const entry of list) {
			const button = document.createElement("button");
			button.textContent = entry.title;
			const side = document.createElement("span");
			side.textContent =
				entry.key.lot < 0
					? "24 m"
					: (entry.z < 0 ? "北側" : "南側") + " " + (entry.key.lot + 1) + "番";
			button.append(side);
			button.onclick = () => choose(entry);
			box.append(button);
		}
		choose(preferred ?? list[0]!, name);
	}
	function find() {
		const s = walk.state;
		const here = search === BigInt(s.block);
		candidates = settingsNear(
			here ? walk.plan : edoBlock(search, s.seed, walk.edition),
			here ? s : { x: 0, z: 0 },
			field("use").value as Use,
			field("people").value === "3" ? 3 : 2,
		);
		offset = 0;
		results();
	}
	function browse(use: string) {
		panel(stages);
		field("use").value = use;
		(
			by("use").querySelector('[value="landmark"]') as HTMLOptionElement
		).disabled = walk.edition !== current;
		field("people").value = "2";
		search = BigInt(walk.state.block);
		find();
	}
	by("finder").onclick = () => browse("any");
	by("sight").onclick = () => browse("landmark");
	field("use").onchange = field("people").onchange = find;
	by("more").onclick = () => {
		offset += 3;
		results();
	};
	by("further").onclick = () => {
		const s = walk.state;
		for (let n = 0; n < 16; n++) {
			search += BigInt(s.direction);
			if (
				field("use").value !== "landmark" ||
				edoBlock(search, s.seed, walk.edition).lots.some((l) => l.landmark)
			)
				break;
		}
		find();
	};
	field("marks").onchange = () => draw();
	for (const b of shots) b.onclick = () => look(b.dataset.shot!);
	by("from").onclick = () => {
		if (!picked) return;
		walk = new Journey(
			{
				...walk.state,
				block: String(search),
				x: picked.x,
				z: picked.z,
				pitch: 0,
				yaw:
					picked.key.use === "road" ? 0 : (Math.sign(-picked.z) * Math.PI) / 2,
				next: null,
			},
			walk.edition,
		);
		if (picked.key.use === "landmark") {
			const view = walk.sight()!;
			walk.state.yaw = view.yaw;
			walk.state.pitch = view.pitch;
		}
		close();
	};
	by("export").onclick = () => {
		if (!picked) return;
		download(
			{
				version: walk.edition,
				seed: walk.state.seed,
				block: String(search),
				setting: picked.key,
				shot,
				origin: [picked.x, picked.z],
				plan: picked.plan,
			},
			"edo-stage-" + search,
		);
	};
	by("open").onclick = () => {
		if (picked) close();
		panel(options);
		const s = walk.state;
		field("seed").value = String(s.seed);
		field("trip").value = String(s.trip);
		field("block").value = s.block;
	};
	by("apply").onclick = () => {
		try {
			const seed = field("seed").valueAsNumber,
				trip = field("trip").valueAsNumber,
				block = String(districtNumber(field("block").value));
			const s = walk.state;
			const base = seed === s.seed && block === s.block ? s : departure(seed);
			walk = new Journey(
				{
					...base,
					seed,
					trip,
					block,
					course: s.course,
					next: null,
				},
				walk.edition,
			);
			close();
		} catch {
			error("種は 0〜4294967295 の整数、地区番号は整数で指定してください。");
		}
	};
	by("save").onclick = () =>
		download(
			{ version: walk.edition, walk: walk.state },
			"edo-walk-" + walk.state.block,
		);
	by("load").onclick = () => field("file").click();
	field("file").onchange = async () => {
		const file = field("file").files?.[0];
		field("file").value = "";
		if (!file) return;
		try {
			const data = JSON.parse(await file.text());
			const version = data.version;
			if (version !== current && version !== "edo-walk-1")
				throw new RangeError();
			if (data.walk) {
				walk = new Journey(data.walk, version);
				close();
			} else {
				const block = districtNumber(data.block);
				const stage = edoSetting(
					edoBlock(block, data.seed, version),
					data.setting,
				);
				if (!["wide", "medium", "above"].includes(data.shot))
					throw new RangeError();
				walk = new Journey(
					{
						...departure(data.seed),
						block: data.block,
						x: stage.x,
						z: stage.z,
					},
					version,
				);
				panel(stages);
				(
					by("use").querySelector('[value="landmark"]') as HTMLOptionElement
				).disabled = version !== current;
				search = block;
				field("use").value = stage.key.use;
				field("people").value = String(stage.key.people);
				candidates = [stage];
				offset = 0;
				results(stage, data.shot);
			}
		} catch {
			error("この版の江戸町歩きで保存したしおりか舞台を選んでください。");
		}
	};
	for (const b of document.querySelectorAll<HTMLButtonElement>(".close"))
		b.onclick = close;
	by("home").onclick = () => {
		walk = new Journey(
			{
				...departure(walk.state.seed),
				trip: walk.state.trip,
				course: walk.state.course,
			},
			walk.edition,
		);
		close();
	};
	function play() {
		if (walk.state.next === null) walk.start();
		running = true;
		by("auto").textContent = "Ⅱ 一時停止";
		schedule();
	}
	by("auto").onclick = () => {
		if (running) pause();
		else play();
	};
	field("course").onchange = () => {
		walk.state.course = field("course").value as Course;
		walk.state.next = null;
		field("course").blur();
		if (running) walk.start();
		else pause();
	};
	by("reverse").onclick = () => {
		const s = walk.state;
		s.direction = s.direction === 1 ? -1 : 1;
		s.next = null;
		if (running) walk.start();
		else {
			s.yaw = wrap(s.yaw + Math.PI);
			pause();
			draw();
		}
	};
	function schedule() {
		if (!frame) {
			last = performance.now();
			frame = requestAnimationFrame(tick);
		}
	}
	function tick(t: number) {
		const dt = Math.max(0, Math.min(0.09, (t - last) / 1000));
		last = t;
		if (running) walk.advance(dt * 1.75);
		else if (keys.size) {
			const on = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
			const f = on("w", "arrowup") - on("s", "arrowdown"),
				r = on("d", "arrowright") - on("a", "arrowleft");
			move(f * dt * 3, r * dt * 3);
		}
		draw();
		frame = running || keys.size || pending ? requestAnimationFrame(tick) : 0;
	}
	function move(f: number, r: number) {
		const a = walk.state.yaw;
		walk.move(
			f * Math.cos(a) + r * Math.sin(a),
			-f * Math.sin(a) + r * Math.cos(a),
		);
	}
	function manual() {
		walk.state.next = null;
		pause();
	}
	let drag: number | undefined;
	canvas.onpointerdown = (e) => {
		if (!options.hidden || !stages.hidden) return;
		manual();
		drag = e.pointerId;
		canvas.setPointerCapture(drag);
	};
	canvas.onlostpointercapture = () => {
		drag = undefined;
	};
	canvas.onpointermove = (e) => {
		if (e.pointerId !== drag) return;
		const s = walk.state;
		s.yaw = wrap(s.yaw - e.movementX * 0.004);
		s.pitch = Math.min(1.5, Math.max(-1.5, s.pitch - e.movementY * 0.004));
		draw();
	};
	canvas.onwheel = (e) => {
		e.preventDefault();
		if (!options.hidden || !stages.hidden) return;
		manual();
		move(Math.max(-0.7, Math.min(0.7, -e.deltaY * 0.005)), 0);
		draw();
	};
	window.addEventListener("keydown", (e) => {
		const k = e.key.toLowerCase();
		if (k === "escape") {
			document.body.classList.remove("hide");
			close();
			return;
		}
		if (e.target instanceof HTMLInputElement) return;
		if (k === "h" && !e.repeat) document.body.classList.toggle("hide");
		if (
			!options.hidden ||
			!stages.hidden ||
			e.target instanceof HTMLSelectElement
		)
			return;
		if (
			![
				"w",
				"a",
				"s",
				"d",
				"arrowup",
				"arrowdown",
				"arrowleft",
				"arrowright",
			].includes(k)
		)
			return;
		e.preventDefault();
		if (running || walk.state.next !== null) manual();
		keys.add(k);
		schedule();
	});
	window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
	window.addEventListener("blur", () => keys.clear());
	window.addEventListener("resize", resize);
	window.addEventListener("pagehide", (e) => {
		if (e.persisted) return;
		cancelAnimationFrame(frame);
		paint.dispose();
		ring.dispose();
		town.dispose();
		light.dispose();
		renderer.dispose();
	});
	resize();
	by("wait").hidden = true;
	document.querySelector("main")!.hidden = false;
}
void start().catch((e) => {
	by("wait").textContent = String(e);
	throw e;
});
