import { PCFShadowMap, PerspectiveCamera, WebGLRenderer } from "three";
import {
	sites,
	advance,
	indiaFloor,
	lengthOfWalk,
	type Point,
	type Site,
} from "../../src/algorithms/india";
import { walkingView, type ready } from "../../src/stages/india/plan";
import type { Hour } from "../../src/places/india";

const $ = (id: string) => document.getElementById(id)!;
export async function viewer<K extends Site>(
	start: K,
	labels: Record<K, [string, string, string]>,
	create: (key: K) => ReturnType<typeof ready>,
) {
	const canvas = document.querySelector("canvas")!;
	const camera = new PerspectiveCamera(53, 16 / 9, 0.018, 280);
	camera.rotation.order = "YXZ";
	const renderer = new WebGLRenderer({ canvas, antialias: true });
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	renderer.shadowMap.autoUpdate = false;
	const time = $("hour") as HTMLSelectElement;
	let stage: Awaited<ReturnType<typeof ready>>;
	let site: K = start,
		shot = 0,
		distance = 0,
		turning = 0,
		auto = false,
		busy = false,
		dirty = true;
	const down = new Set<string>();
	function render() {
		stage.draw(renderer, camera);
		dirty = false;
	}
	function resize() {
		renderer.setSize(innerWidth, innerHeight, false);
		camera.aspect = innerWidth / innerHeight;
		camera.updateProjectionMatrix();
		dirty = true;
	}
	resize();
	window.addEventListener("resize", resize);
	function paint(hour: Hour) {
		time.value = hour;
		stage.light(hour);
		renderer.shadowMap.needsUpdate = true;
		dirty = true;
	}
	time.onchange = () => paint(time.value as Hour);
	function face(view: ReturnType<typeof walkingView>) {
		camera.position.set(...view.eye);
		camera.lookAt(...view.to);
		camera.fov = view.fov;
		camera.updateProjectionMatrix();
		dirty = true;
	}
	function tour(on: boolean) {
		auto = on;
		turning = 0;
		$("tour").textContent = on ? "Ⅱ 一時停止" : "▶ 自動散歩";
		$("tour").setAttribute("aria-pressed", String(on));
	}
	function mark(id: number) {
		if (shot === id && id < 0) return;
		shot = id;
		for (const [i, node] of Array.from($("sights").children).entries())
			node.setAttribute("aria-pressed", String(i === id));
	}
	function showPrint(on: boolean) {
		stage.showPrint?.(on);
		$("plate").setAttribute("aria-pressed", String(on));
		$("plate").textContent = on ? "石の写真に戻す" : "1892年の図版を重ねる";
		$("note").textContent = on
			? "1892年刊『Epigraphia Indica』第1巻の図版を表示中。数字の末尾にある小さな丸がゼロです。"
			: labels[site][2];
		dirty = true;
	}
	$("plate").onclick = () =>
		showPrint($("plate").getAttribute("aria-pressed") !== "true");
	function go(id: number) {
		tour(false);
		mark(id);
		const view = stage.views[id]!;
		if (stage.showPrint) showPrint("print" in view);
		face(view);
	}
	function walk(m: number) {
		mark(-1);
		distance = (m + lengthOfWalk) % lengthOfWalk;
		face(walkingView(distance));
		// Look into the portico while walking past. Keep the route tangent for movement.
		const { x, z } = camera.position;
		const glance = z < 2 ? Math.exp(-((x + 2.9) ** 2) / 26) : 0;
		camera.rotation.y += turning + glance * 1.27;
		camera.rotation.x += glance * 0.16;
	}
	$("tour").onclick = () => {
		if (busy) return;
		if (auto) tour(false);
		else {
			tour(true);
			walk(shot === -1 ? distance : 0);
		}
	};
	function button(container: Element, label: string) {
		const b = document.createElement("button");
		b.textContent = label;
		container.append(b);
		return b;
	}
	async function change(next: K) {
		if (busy) return;
		busy = true;
		down.clear();
		tour(false);
		$("wait").hidden = false;
		const links = document.querySelectorAll("nav button");
		for (const link of links) link.setAttribute("disabled", "");
		try {
			const made = await create(next);
			stage?.dispose();
			stage = made;
			site = next;
			const [era, name, note] = labels[site];
			$("era").textContent = era;
			document.querySelector("h1")!.textContent = name;
			$("note").textContent = note;
			for (const link of links)
				link.setAttribute(
					"aria-pressed",
					String(link.textContent === sites[site]),
				);
			$("sights").replaceChildren();
			stage.views.forEach((v, i) => {
				button($("sights"), v.name).onclick = () => go(i);
			});
			$("tour").hidden = site !== "calcutta";
			$("plate").hidden = !stage.showPrint;
			paint(time.value as Hour);
			go(0);
			render();
			document.body.dataset.ready = site;
			$("wait").hidden = true;
		} catch (error) {
			$("wait").textContent = "舞台を読み込めませんでした";
			throw error;
		} finally {
			busy = false;
			for (const link of links) link.removeAttribute("disabled");
		}
	}
	const places = Object.keys(labels) as K[];
	const nav = document.querySelector("nav")!;
	nav.hidden = places.length === 1;
	if (!nav.hidden)
		for (const key of places) {
			button(nav, sites[key]).onclick = () => change(key);
		}
	$("hide").onclick = () => document.body.classList.toggle("clear");
	const keys: Record<string, string> = {
		arrowup: "w",
		arrowdown: "s",
		arrowleft: "a",
		arrowright: "d",
	};
	function press(key: string) {
		if (busy) return;
		if (auto) tour(false);
		down.add(key);
	}
	window.addEventListener("keydown", (e) => {
		if (e.target === time && e.key.startsWith("Arrow")) return;
		const k = e.key.toLowerCase();
		if (k === "h") $("hide").click();
		if (k === "escape") document.body.classList.remove("clear");
		if (k in keys || ["w", "a", "s", "d"].includes(k)) {
			e.preventDefault();
			press(keys[k] ?? k);
		}
	});
	window.addEventListener("keyup", (e) => {
		const k = e.key.toLowerCase();
		down.delete(keys[k] ?? k);
	});
	window.onblur = () => down.clear();
	for (const [k, label] of Object.entries({ a: "←", w: "↑", s: "↓", d: "→" })) {
		const el = button($("arrows"), label);
		el.onpointerdown = (e) => {
			el.setPointerCapture(e.pointerId);
			press(k);
		};
		el.onlostpointercapture = () => down.delete(k);
	}
	let drag: Point | undefined;
	canvas.onpointerdown = (e) => {
		canvas.setPointerCapture(e.pointerId);
		drag = [e.clientX, e.clientY];
	};
	canvas.onlostpointercapture = () => {
		drag = undefined;
	};
	canvas.onpointermove = (e) => {
		if (!drag) return;
		const delta = (drag[0] - e.clientX) * 0.004;
		camera.rotation.y += delta;
		if (auto) turning += delta;
		else
			camera.rotation.x = Math.max(
				-1.56,
				Math.min(1.56, camera.rotation.x + (drag[1] - e.clientY) * 0.004),
			);
		drag = [e.clientX, e.clientY];
		dirty = true;
	};
	canvas.onwheel = (e) => {
		if (auto) tour(false);
		camera.fov = Math.min(85, Math.max(14, camera.fov + e.deltaY * 0.036));
		camera.updateProjectionMatrix();
		dirty = true;
	};
	function move(dt: number) {
		const forward = +down.has("w") - +down.has("s"),
			right = +down.has("d") - +down.has("a");
		if (!forward && !right) return;
		let { x, z } = camera.position;
		if (indiaFloor(site, x, z) === undefined) {
			go(0);
			({ x, z } = camera.position);
		}
		if (camera.rotation.x < -1.3) camera.rotation.x = -0.11;
		const a = camera.rotation.y,
			rate = (dt * 2.64) / Math.hypot(forward, right);
		const c = Math.cos(a) * rate,
			s = Math.sin(a) * rate;
		const [u, v] = advance(
			site,
			[x, z],
			right * c - forward * s,
			-forward * c - right * s,
		);
		const target = indiaFloor(site, u, v)! + 1.57;
		camera.position.set(
			u,
			camera.position.y +
				(target - camera.position.y) * (1 - Math.exp(-dt * 17)),
			v,
		);
		mark(-2);
		dirty = true;
	}
	let previous = 0;
	function frame(now: number) {
		const dt = Math.min(0.06, (now - previous) / 1000);
		previous = now;
		if (!busy) {
			if (auto) walk(distance + dt * 2.05);
			else if (down.size) move(dt);
			if (dirty) render();
		}
		requestAnimationFrame(frame);
	}
	await change(start);
	Object.assign(window, {
		india: {
			state: () => ({
				site,
				shot,
				eye: camera.position.toArray(),
				distance,
				auto,
			}),
			picture(i: number, h: Hour, metres?: number) {
				paint(h);
				go(i);
				if (metres !== undefined) walk(metres);
				render();
				return canvas.toDataURL("image/webp", 0.91);
			},
		},
	});
	requestAnimationFrame(frame);
}
