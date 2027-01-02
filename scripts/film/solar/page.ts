import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
	bodies,
	names,
	type Name,
	wrap,
} from "../../../src/algorithms/solar/bodies";
import { randomOf } from "../../../src/algorithms/random";
import { loadSolar, stage, validateShot, type Shot } from "../../../film/solar";
import { lightPath, shadowChart } from "../../../film/solar/guides";
import { reference, systems, type System } from "../../../film/solar/orbits";
import { defaults, el, panel, type Tab } from "./panel";
import { systemView } from "../../../film/solar/system";

const canvas = el<HTMLCanvasElement>("gl"),
	overlay = el<HTMLCanvasElement>("overlay"),
	stars = el<HTMLCanvasElement>("stars"),
	pen = overlay.getContext("2d")!;
const assets = JSON.parse(el("assets").textContent!) as Record<string, string>;
el("assets").remove();
const renderer = new T.WebGLRenderer({
	canvas,
	alpha: true,
	antialias: true,
	preserveDrawingBuffer: true,
});
renderer.autoClear = false;
const fault = (e: unknown) => {
	el("fault").hidden = false;
	el("fault").textContent = String(e);
};
renderer.debug.onShaderError = (gl, _program, vs, fs) =>
	fault((gl.getShaderInfoLog(vs) ?? "") + (gl.getShaderInfoLog(fs) ?? ""));
window.onunhandledrejection = (e) => fault(e.reason);
const maps = await loadSolar("data:image/webp;base64," + assets.land);
const left = stage(maps),
	right = stage(maps),
	system = systemView(maps);
const timeline = el<HTMLInputElement>("timeline"),
	play = el<HTMLButtonElement>("play"),
	editor = el<HTMLDialogElement>("editor"),
	json = el<HTMLTextAreaElement>("json");
const loaded = new Map<string, T.Group>(),
	busy = new Set<Name>();
const bytes = (name: Name) =>
	Uint8Array.from(atob(assets[name]!), (ch) => ch.charCodeAt(0));
let tab: Tab = "one",
	s: Shot,
	previous: Shot | undefined,
	selected: { lon: number; lat: number } | undefined;
let controls: ReturnType<typeof panel>,
	playing = false,
	last = 0,
	frame = 0,
	w = 1,
	h = 1;
function schedule() {
	if (!frame) frame = requestAnimationFrame(draw);
}
function setPlaying(value: boolean) {
	playing = value;
	last = performance.now();
	play.textContent = playing ? "Ⅱ　停止" : "▶　再生";
	schedule();
}
function load(name: Name) {
	if (busy.has(name)) return;
	busy.add(name);
	new GLTFLoader().parse(
		bytes(name).buffer,
		"",
		({ scene }) => {
			loaded.set(name, scene);
			busy.delete(name);
			schedule();
		},
		fault,
	);
}
function compare(value: boolean) {
	previous = value ? { ...s } : undefined;
	el("compare").textContent = previous ? "比較を終了" : "左右で比較";
	schedule();
}
function choose(to: Tab, id: string, custom?: Shot) {
	tab = to;
	s = custom ?? defaults(to, id);
	system.clear();
	setPlaying(false);
	compare(false);
	selected = undefined;
	const solar = tab === "system";
	el<HTMLButtonElement>("compare").disabled = solar;
	for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]"))
		b.classList.toggle("on", b.dataset.tab === tab);
	controls = panel(tab, s, (k) => choose(tab, k), schedule);
	const save = el<HTMLAnchorElement>("save");
	save.href = "data:model/gltf-binary;base64," + assets[s.body];
	save.download = s.body + ".glb";
	save.parentElement!.hidden = solar;
	el("bytes").textContent =
		((assets[s.body]!.length * 0.75) / 1e6).toFixed(2) + " MB";
	el("footnote").textContent = solar
		? "共通の平面上の円軌道です。天体の初期位置は説明用です。間隔と大きさを左端にすると実寸比になります。"
		: "完成 GLB は標準の地表と環を保存します。雲・影・視点などの設定は「設定を編集」から保存できます。";
	el("coords").textContent = "";
	el("tag").textContent = solar
		? "ORBIT   /   MODEL"
		: s.observation
			? "JPL HORIZONS   /   UT"
			: tab === "eclipse"
				? "ECLIPSE   /   MODEL"
				: `SOLAR SYSTEM    /    ${String(names.indexOf(s.body) + 1).padStart(2, "0")}    ·    14`;
	el("title").textContent = solar
		? systems[s.body as System]
		: bodies[s.body].label;
	el("metrics").textContent = solar
		? "円軌道の模式図"
		: `半径 ${bodies[s.body].km.toLocaleString("ja-JP")} km`;
	el("info").textContent = solar
		? "ドラッグで視点を回転　·　天体をクリックして単体を見る　·　時間は地球日"
		: s.observation
			? "受光時刻 UT　·　正面と光は観測表から設定　·　直径は拡大表示"
			: s.event !== "none"
				? "中央通過からの分数　·　赤道上の円軌道を仮定　·　線は影の範囲"
				: "ドラッグで回転　·　ホイールで拡大　·　クリックで地点を固定　·　右ドラッグで移動";
	document.querySelector("aside")!.scrollTop = 0;
	schedule();
}
function resize() {
	w = canvas.clientWidth;
	h = canvas.clientHeight;
	const dpi = Math.min(2, devicePixelRatio);
	renderer.setPixelRatio(dpi);
	renderer.setSize(w, h, false);
	for (const c of [overlay, stars]) {
		c.width = w * dpi;
		c.height = h * dpi;
		c.getContext("2d")!.scale(dpi, dpi);
	}
	const bg = stars.getContext("2d")!,
		r = randomOf(9);
	for (let i = 0; i < (w * h) / 900; i++) {
		bg.fillStyle = `rgba(207,225,255,${0.14 + r() ** 3 * 0.56})`;
		bg.beginPath();
		bg.arc(w * r(), h * r(), 0.32 + 0.78 * r() ** 4, 0, 7);
		bg.fill();
	}
	schedule();
}
function single(state: Shot, second: boolean) {
	const width = previous ? w / 2 : w,
		x = second && previous ? width : 0;
	const layer = second ? right : left;
	const model = loaded.get(state.body);
	if (state.data === "glb" && !model) {
		load(state.body);
		return false;
	}
	renderer.setViewport(x, 0, width, h);
	renderer.setScissor(x, 0, width, h);
	renderer.setScissorTest(true);
	const v = layer.draw(renderer, state, width, h, model);
	renderer.setScissorTest(false);
	if (previous) {
		pen.font = "12px system-ui";
		pen.textAlign = "center";
		pen.fillStyle = "#b2e1ee";
		pen.fillText(second ? "調整中" : "比較元", x + width / 2, h - 24);
	}
	if (selected) {
		const at = layer.at(selected.lon, selected.lat);
		if (second)
			el("coords").textContent =
				`${selected.lon >= 0 ? "東経" : "西経"} ${Math.abs(selected.lon).toFixed(2)}°　${selected.lat >= 0 ? "北緯" : "南緯"} ${Math.abs(selected.lat).toFixed(2)}°　${at.visible ? "" : "裏側 · "}${at.day ? "昼" : "夜"}　雲 ${Math.round(at.cloud * 100)}%`;
		if (at.visible && at.x >= 0 && at.x <= 1 && at.y >= 0 && at.y <= 1) {
			pen.lineWidth = 2;
			pen.strokeStyle = "#ffe2a6";
			pen.beginPath();
			pen.arc(x + width * at.x, at.y * h, 6, 0, 7);
			pen.stroke();
		}
	}
	if (second) {
		el("key").textContent =
			state.event !== "none"
				? ""
				: state.data === "glb"
					? "GLB   /   1 m"
					: state.fov
						? `PERSPECTIVE  ${state.fov}°`
						: "ORTHOGRAPHIC";
		if (v.obs) {
			const m = v.obs;
			el("recordInfo").textContent =
				`${m.observer}から　${m.event}　視直径 ${m.arcsec.toFixed(3)}″　光行時間 ${(m.lightMinutes * 60).toFixed(2)}秒　位相角 ${m.phase.toFixed(2)}°`;
			el("metrics").textContent =
				`正面 ${m.lon.toFixed(2)}°, ${m.lat.toFixed(2)}°\n北 ${m.north.toFixed(2)}°`;
			const utc = new Date(
				Date.UTC(2026, 0, 1) + m.emittedUT * 60000,
			).toISOString();
			el("recordInfo").textContent +=
				"　発光側 " + utc.slice(5, 10) + " " + utc.slice(11, 19) + " UT";
			if (!previous) lightPath(pen, state, m, w, h);
			if (m.hidden) message("イオは木星の裏にあります");
		} else if (!previous) shadowChart(pen, state, w, h);
	}
	return true;
}
function message(text: string) {
	el("message").hidden = false;
	el("message").textContent = text;
}
function draw(now: number) {
	frame = 0;
	if (!w || !h) return;
	const k = controls.key;
	if (playing) {
		const span = +timeline.max - Number(timeline.min);
		const speed = tab === "one" ? 1 : span / (tab === "system" ? 60 : 30);
		s[k] += speed * Math.max(0, now - last) * 0.001;
		last = now;
		if (s[k] >= +timeline.max) {
			s[k] = +timeline.max;
			setPlaying(false);
		}
	}
	timeline.value = String(s[k]);
	const t = s[k];
	el("readout").textContent =
		k === "minuteUT"
			? ("0" + Math.floor(t / 60)).slice(-2) +
				":" +
				("0" + Math.floor(t % 60)).slice(-2) +
				" UT"
			: t.toFixed(2) +
				(tab === "system" ? " 日" : k === "minutes" ? " 分" : " 秒");
	pen.clearRect(0, 0, w, h);
	renderer.setViewport(0, 0, w, h);
	renderer.clear();
	el("message").hidden = true;
	if (tab === "system") {
		el("key").textContent = "";
		system.draw(renderer, pen, s, s.body as System, w, h);
	} else {
		if (previous) {
			single(previous, false);
			pen.strokeStyle = "#53677a";
			pen.beginPath();
			pen.moveTo(w / 2, 0);
			pen.lineTo(w / 2, h);
			pen.stroke();
		}
		if (!single(s, true)) message("GLB を読み込んでいます");
	}
	if (playing) schedule();
}
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]"))
	b.onclick = () => {
		const target = b.dataset.tab as Tab;
		if (target === tab) return;
		choose(
			target,
			target === "system"
				? reference(s.body)
				: target === "eclipse"
					? s.body === "earth"
						? "solar"
						: s.body === "moon"
							? "lunar"
							: s.body === "jupiter"
								? "transit"
								: "io"
					: target === "record"
						? s.body === "io"
							? "io"
							: "earth"
						: s.body,
		);
	};
el("compare").onclick = () => compare(!previous);
el("reset").onclick = () => choose(tab, s.event !== "none" ? s.event : s.body);
play.onclick = () => {
	if (!playing && s[controls.key] >= +timeline.max)
		s[controls.key] = +timeline.min;
	setPlaying(!playing);
};
el("rewind").onclick = () => {
	s[controls.key] = +timeline.min;
	setPlaying(false);
};
timeline.addEventListener("pointerdown", () => setPlaying(false));
const clamp = (v: number, limit: number) =>
	Math.max(-limit, Math.min(limit, v));
let drag:
	| {
			x: number;
			y: number;
			lon: number;
			lat: number;
			move: boolean;
			dx: number;
			dy: number;
	  }
	| undefined;
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
	canvas.setPointerCapture(e.pointerId);
	drag = {
		x: e.clientX,
		y: e.clientY,
		lon: s.lon,
		lat: s.lat,
		move: e.button === 2 || e.shiftKey,
		dx: s.offsetX,
		dy: s.offsetY,
	};
};
canvas.onpointermove = (e) => {
	if (!drag || s.observation) return;
	const dx = e.clientX - drag.x,
		dy = e.clientY - drag.y;
	if (drag.move && tab !== "system") {
		s.offsetX = clamp(drag.dx + dx / w, 2);
		s.offsetY = clamp(drag.dy + dy / h, 2);
	} else {
		const f = 125 / (s.diameter * Math.min(h, previous ? w / 2 : w));
		s.lon = wrap(drag.lon - dx * f);
		s.lat = clamp(drag.lat + dy * f, 90);
	}
	controls.update();
	schedule();
};
canvas.onpointercancel = () => (drag = undefined);
canvas.onpointerup = (e) => {
	const moved = !drag || Math.hypot(drag.x - e.clientX, drag.y - e.clientY) > 4;
	drag = undefined;
	if (moved) return;
	const { left: originX, top } = canvas.getBoundingClientRect();
	const x = e.clientX - originX,
		y = e.clientY - top;
	if (tab === "system") {
		for (const [name, [u, v]] of system.positions)
			if (Math.hypot(x - u, y - v) < 24) {
				choose("one", name);
				return;
			}
	} else {
		const side = previous && x < w / 2;
		const p = (side ? left : right).locate(
			previous ? x / (w / 2) - (side ? 0 : 1) : x / w,
			y / h,
		);
		selected = p;
		if (!p) el("coords").textContent = "";
		schedule();
	}
};
canvas.addEventListener(
	"wheel",
	(e) => {
		e.preventDefault();
		s.diameter = Math.min(
			6,
			Math.max(0.06, s.diameter * Math.exp(-0.001 * e.deltaY)),
		);
		controls.update();
		schedule();
	},
	{ passive: false },
);
el("edit").onclick = () => {
	setPlaying(false);
	el("error").textContent = "";
	json.value = JSON.stringify({ tab, shot: s }, null, 2);
	editor.showModal();
};
el("cancel").onclick = () => editor.close();
const local = el<HTMLInputElement>("local");
el("import").onclick = () => {
	local.value = "";
	local.click();
};
local.onchange = async () => {
	if (local.files?.[0]) json.value = await local.files[0].text();
};
function withInput(use: (tab: Tab, shot: Shot) => void) {
	try {
		const data = JSON.parse(json.value);
		const state: Shot = data.shot;
		if (!["one", "eclipse", "record", "system"].includes(data.tab) || !state)
			throw Error("tab / shot");
		validateShot(state);
		if (
			(data.tab === "record") !== state.observation ||
			(data.tab === "eclipse") !== (state.event !== "none") ||
			(data.tab === "system" && !Object.hasOwn(systems, state.body))
		)
			throw Error("画面と天体の組み合わせを確認してください");
		use(data.tab, state);
	} catch (e) {
		el("error").textContent = String(e);
	}
}
el("apply").onclick = () =>
	withInput((tab, shot) => {
		choose(tab, shot.body, shot);
		editor.close();
	});
el("download").onclick = () =>
	withInput((tab, shot) => {
		const link = document.createElement("a");
		link.href = URL.createObjectURL(
			new Blob([JSON.stringify({ tab, shot }, null, 2) + "\n"], {
				type: "text/plain",
			}),
		);
		link.download = shot.body + ".json";
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	});
const target = location.hash.slice(1);
choose("one", Object.hasOwn(bodies, target) ? target : "earth");
new ResizeObserver(resize).observe(el("space"));
resize();
