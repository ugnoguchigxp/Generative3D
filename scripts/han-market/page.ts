import { PerspectiveCamera, WebGLRenderer } from "three";
import {
	advance,
	hanMarket,
	marketFloor,
	restoreMarket,
	type Market,
	type MarketOptions,
} from "../../src/algorithms/grounds/han-market";
import { createHanMarket } from "../../src/parts/han-market/three";
import { daylight } from "./light";
const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
	document.querySelector<T>(selector)!;
const status = el("output");
function fail(e: unknown) {
	status.hidden = false;
	status.textContent = String(e);
}

type View = [number, number, number, number, number, number, number];
function views({
	X,
	house: h,
	target: x,
	h: w,
	city: { x: e, z: s, north: n, height: y },
}: Market): Record<string, View> {
	return {
		大通り: [x - 5.5, 1.6, -w + 2.1, 0, 3.37, 0.5, 48],
		西門: [-X - 3, 1.6, 0, 0, 3.75, 0, 45],
		店先: [x - 0.81, 1.55, -w + 2.34, x + 0.06, 1.25, -w - 0.45, 51],
		市楼前: [-13.5, 1.6, 2.65, 0, 5.24, 0, 52],
		脇道: [-7.62, 1.6, -w - 6.36, -24, 1.58, -w - 5.45, 52],
		布店: [x - 4.33, 1.58, -w + 2.31, x - 3, 1.37, -w - 0.35, 53],
		穀物店: [x + 1.7, 1.58, -w + 2.33, x + 3, 1.4, -w - 0.35, 53],
		中庭: [h - 5.8, 1.6, 2.1, h - 9, 1.83, -5, 57],
		井戸: [h - 6, 1.6, 5.44, h - 4, 1.24, 7.3, 57],
		かまど: [h - 10.37, 1.6, 5.97, h - 12, 0.745, 8.28, 54],
		塀越し: [h - 13.35, 1.6, 6.38, 0, 4, 0, 43],
		鳥瞰: [-23, 70, 57, -6, 0, 0, 43],
		東城門: [e + 26, 1.63, 8.7, e, 6.12, 0, 45],
		門道: [e + 5.9, 1.655, 0, e - 25, 4, 0, 61],
		城内: [e - 26, 1.63, -2.36, e, 6.3, 0, 46],
		城壁: [e + 12.7, 1.6, 41, e + 2.7, 4.03, 4, 55],
		隅櫓: [e + 31, 24, s + 18, e - 2, 4, s - 9, 47],
		全景: [27, 198, 142, 0, 0, 15, 54],
		門前通り: [107, 1.63, 1.62, 69, 3.39, 0, 56],
		番所: [99, 1.63, -2.41, 103, 1.81, -7.05, 52],
		荷下ろし: [98.64, 1.63, 2.32, 92, 1.61, 7.31, 56],
		共同井戸: [83.18, 1.63, -2.5, 80.41, 1.53, -7.76, 51],
		木工房: [58.69, 1.64, -5.16, 57.61, 1.28, -7.14, 57],
		染め場: [59.62, 1.63, 2.95, 55.63, 1.87, 7.13, 56],
		横路: [n + 1.42, 1.6, 8.58, n, 2.76, -40, 48],
		北城門: [n - 6.37, 1.61, -s - 24, n, 5.65, -s, 49],
		馬道: [114.5, 1.6, 54.22, 114.55, 5.29, 29, 54],
		階段: [114.55, 1.6, -32.07, 114.5, 6.15, -16, 55],
		城壁上: [120.31, 1.6 + y, -31.61, 117.02, 8.73, -3.85, 57],
		城内俯瞰: [124, 35, 27, 78, 1, 3, 46],
	};
}

// Ease into a sideways glance as each yard comes into view. Keep the gate on axis.
function glance(x: number) {
	let yaw = 0,
		pause = 0;
	for (const [centre, side, angle] of [
		[103, 1, 0.56],
		[93, -1, 0.74],
		[81, 1, 0.91],
		[57, -1, 0.79],
	] as const) {
		const t = Math.max(0, 1 - Math.abs(x - centre - 2.6) / 6.48);
		const weight = t * t * (3 - 2 * t);
		yaw += angle * side * weight;
		pause = Math.max(pause, weight);
	}
	return { yaw, pause };
}
async function start() {
	const began = performance.now();
	let town = restoreMarket(JSON.parse(el("#settings").textContent!));
	const canvas = el<HTMLCanvasElement>("canvas"),
		renderer = new WebGLRenderer({ canvas });
	const camera = new PerspectiveCamera(48, 1, 0.052, 650);
	const light = daylight(renderer, camera);
	const market = await createHanMarket(town);
	light.scene.add(market.group);
	const keys = new Set<string>(),
		nav = el("nav"),
		walk = el("#walk"),
		enter = el("#enter");
	let yaw = 0,
		pitch = 0,
		current =
			location.hash === "#gate"
				? "東城門"
				: location.hash === "#avenue"
					? "門前通り"
					: "大通り",
		late = false,
		coarse = false,
		letters = true;
	let entering = false;
	let next = 0,
		previous = 0,
		request = 0;
	const eye = camera.position;
	function draw() {
		camera.rotation.set(pitch, -yaw, 0, "YXZ");
		camera.updateProjectionMatrix();
		market.view(eye, coarse, letters);
		light.draw();
	}
	function resize() {
		camera.aspect = innerWidth / innerHeight;
		renderer.setPixelRatio(
			Math.min(devicePixelRatio, Math.max(1, 1920 / innerWidth)),
		);
		renderer.setSize(innerWidth, innerHeight, false);
	}
	function stop() {
		next = 0;
		keys.clear();
		entering = false;
		enter.textContent = "入城";
		walk.textContent = "ひと巡り";
	}
	function resume() {
		if (!request) request = requestAnimationFrame(tick);
	}
	function tick(now: number) {
		request = 0;
		const dt = Math.max(0, Math.min((now - previous) / 1000, 0.067));
		previous = now;
		if (next) {
			const path = entering ? town.crossing : town.route;
			const [x, z] = path[entering ? path.length - 1 - next : next]!,
				dx = x - eye.x,
				dz = z - eye.z;
			const length = Math.hypot(dx, dz);
			// Turn to the counter, then lift the gaze to the drum as the route leaves the shop.
			const nearShop =
				!entering && (next === 6 || next === 7)
					? Math.max(0, 1 - Math.abs(eye.x - town.target) / 4.3)
					: 0;
			const toward = length < 0.002 ? yaw : Math.atan2(dx, -dz);
			const shop = Math.atan2(town.target - eye.x, eye.z + town.h + 0.46);
			const glanceAt = entering ? glance(eye.x) : { yaw: 0, pause: 0 };
			const a = toward + glanceAt.yaw + (shop - toward) * nearShop - yaw;
			yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 4 * dt);
			const rise =
				(entering
					? 0.054 -
						0.083 * glanceAt.pause +
						0.16 * Math.min(1, Math.max(0, (eye.x - town.city.x - 7) / 13))
					: next === 7
						? 0.22
						: 0.057) *
					(1 - nearShop) -
				0.125 * nearShop;
			pitch += (rise - pitch) * Math.min(1, 3 * dt);
			if (length < 0.002) {
				if (++next === path.length) stop();
			} else {
				const step = Math.min(
					1,
					(dt *
						(entering ? 3.15 - 1.3 * glanceAt.pause : 1.96 - 1.36 * nearShop)) /
						length,
				);
				eye.x += dx * step;
				eye.z += dz * step;
			}
		} else if (keys.size) {
			const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
			const f = held("w", "arrowup") - held("s", "arrowdown"),
				r = held("d", "arrowright") - held("a", "arrowleft");
			const v = (dt * 2.44) / Math.max(1, Math.hypot(f, r));
			const c = Math.cos(yaw) * v,
				s = Math.sin(yaw) * v;
			[eye.x, eye.z] = advance(
				town,
				[eye.x, eye.z],
				s * f + c * r,
				s * r - c * f,
			);
		}
		if (next || keys.size) {
			eye.y = 1.6 + (marketFloor(town, eye.x, eye.z) ?? 0);
			resume();
		}
		draw();
	}
	function setView(name: string) {
		stop();
		current = name;
		const [x, y, z, tx, ty, tz, fov] = views(town)[name]!;
		yaw = Math.atan2(tx - x, z - tz);
		pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z));
		eye.set(x, y, z);
		camera.fov = fov;
		camera.near = y > 15 ? 0.6 : 0.052;
		for (const b of nav.children)
			b.setAttribute("aria-pressed", String(b.textContent === name));
		draw();
	}
	for (const name of Object.keys(views(town))) {
		const b = document.createElement("button");
		b.textContent = name;
		b.onclick = () => setView(name);
		nav.append(b);
	}
	enter.onclick = () => {
		if (entering) {
			stop();
			return;
		}
		setView("東城門");
		const [x, z] = town.crossing.at(-1)!;
		eye.set(x, 1.655, z);
		yaw = -Math.PI / 2;
		pitch = 0.214;
		next = 1;
		entering = true;
		enter.textContent = "止まる";
		resume();
	};
	walk.onclick = () => {
		if (next && !entering) {
			stop();
			return;
		}
		setView("中庭");
		const [x, z] = town.route[0]!;
		eye.set(x, 1.6, z);
		yaw = 0.73;
		pitch = 0;
		next = 1;
		walk.textContent = "止まる";
		resume();
	};
	const toggle = (id: string, fn: (on: boolean) => void) => {
		const button = el("#" + id);
		button.onclick = () => {
			const on = button.getAttribute("aria-pressed") !== "true";
			button.setAttribute("aria-pressed", String(on));
			fn(on);
			draw();
		};
	};
	toggle("evening", (on) => {
		late = on;
		light.change(on);
	});
	toggle("coarse", (on) => {
		coarse = on;
		renderer.shadowMap.needsUpdate = true;
	});
	toggle("letters", (on) => {
		letters = on;
	});
	const aside = el("aside"),
		open = el("#open");
	function menu(visible: boolean) {
		aside.hidden = !visible;
		open.hidden = visible;
	}
	el("#hide").onclick = () => menu(false);
	open.onclick = () => menu(true);
	window.addEventListener("keydown", (e) => {
		if (e.target instanceof HTMLElement && e.target.matches("input, select"))
			return;
		const key = e.key.toLowerCase();
		if (key === "h") {
			menu(!!aside.hidden);
			open.hidden = true;
			return;
		}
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
			].includes(key)
		)
			return;
		e.preventDefault();
		if (current === "城内俯瞰") setView("門前通り");
		if (current === "鳥瞰") setView("大通り");
		if (current === "隅櫓" || current === "全景") setView("東城門");
		if (next) stop();
		keys.add(key);
		resume();
	});
	window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
	window.addEventListener("blur", () => keys.clear());
	canvas.onpointerdown = (e) => {
		if (next) stop();
		canvas.setPointerCapture(e.pointerId);
	};
	canvas.onpointermove = (e) => {
		if (!canvas.hasPointerCapture(e.pointerId)) return;
		const k = (camera.fov * 0.021) / innerHeight;
		yaw -= e.movementX * k;
		pitch = Math.min(1.4, Math.max(-1.55, pitch + e.movementY * k));
		resume();
	};
	canvas.onwheel = (e) => {
		camera.fov = Math.min(76, Math.max(19, camera.fov + e.deltaY * 0.042));
		resume();
	};
	window.addEventListener("resize", () => {
		resize();
		resume();
	});
	const field = (id: string) => el<HTMLInputElement>("#" + id);
	function display(t: number) {
		for (const [name, value] of Object.entries({
			...town.values,
			seed: town.seed,
		}))
			field(name).value = String(value);
		const shops = town.rows.reduce((n, row) => n + row.shops.length, 0);
		el("#stats").textContent =
			`${town.X * 2} × ${town.Z * 2} m　${shops} 軒　描画指示まで ${Math.round(performance.now() - t)} ms`;
		status.hidden = true;
	}
	function change(p: Market) {
		const t = performance.now();
		town = p;
		market.update(p);
		light.change(late);
		setView(current);
		display(t);
	}
	el("form").onsubmit = (e) => {
		e.preventDefault();
		try {
			change(
				hanMarket(
					{
						street: field("street").valueAsNumber,
						bays: field("bays").valueAsNumber,
						focus: field("focus").value as MarketOptions["focus"],
					},
					field("seed").valueAsNumber,
				),
			);
		} catch (e) {
			fail(e);
		}
	};
	el("#save").onclick = () => {
		const { version, seed, values } = town;
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob([JSON.stringify({ version, seed, values }, null, 2)], {
				type: "application/json",
			}),
		);
		a.download = "han-market-" + seed + ".json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 5000);
	};
	const file = field("file");
	el("#load").onclick = () => file.click();
	file.onchange = async () => {
		try {
			if (file.files?.[0])
				change(restoreMarket(JSON.parse(await file.files[0].text())));
		} catch (e) {
			fail(e);
		} finally {
			file.value = "";
		}
	};
	resize();
	setView(current);
	display(began);
	menu(true);
	document.body.dataset.ready = "yes";
	if (location.hash === "#measure") {
		const gl = renderer.getContext(),
			pixel = new Uint8Array(4);
		const flush = () =>
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
		flush();
		const initial = performance.now() - began;
		const durations: number[] = [];
		for (let seed = 0; seed < 20; seed++) {
			await new Promise(requestAnimationFrame);
			const t = performance.now();
			change(hanMarket(town.values, seed));
			flush();
			durations.push(performance.now() - t);
		}
		durations.sort((a, b) => a - b);
		renderer.info.autoReset = false;
		const traverse = async (view: string, stride: number) => {
			setView(view);
			const startX = eye.x,
				t = performance.now();
			for (let i = 0; i < 180; i++) {
				await new Promise(requestAnimationFrame);
				renderer.info.reset();
				eye.x = startX + i * stride;
				draw();
			}
			flush();
			return { fps: 180000 / (performance.now() - t), ...renderer.info.render };
		};
		const marketRun = await traverse("大通り", 0.05);
		const avenueRun = await traverse("門前通り", -0.32);
		document.body.dataset.measure = JSON.stringify({
			width: canvas.width,
			height: canvas.height,
			initial,
			p50: durations[9],
			p95: durations[18],
			...marketRun,
			avenue: avenueRun,
		});
		renderer.info.autoReset = true;
	}
}
void start().catch(fail);
