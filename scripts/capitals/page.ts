import { PerspectiveCamera, Vector3, WebGLRenderer } from "three";
import {
	capital,
	cities,
	restoreCapital,
	floor,
	walkOn,
	type City,
	type Capital,
} from "../../src/algorithms/grounds/capitals";
import {
	blockAt,
	blockLength,
	streetPlan,
	neighbourhoods,
	streetFloor,
} from "../../src/algorithms/grounds/capitals/street";
import { createCapitalPlace } from "../../src/places/capitals/scene";
import { settingsFor, capitalSetting } from "../../src/stages/capitals";
import { streetMap } from "./map";
import {
	choices,
	nextFork,
	promenade,
} from "../../src/algorithms/grounds/capitals/promenade";
import { markers, sceneFrom, type Selection } from "./scene";
import { daylight } from "../han-market/light";
import { surface } from "./river";

const titles: Record<City, [string, string]> = {
	changan: ["唐 長安", "坊門を抜けて大伽藍へ"],
	kaifeng: ["宋 開封", "汴河に架かる虹橋"],
	shangdu: ["元 上都", "草原の幕舎と宮城"],
	dadu: ["元 大都", "漕船の集う積水潭"],
	nanjing: ["明 南京", "四つの門を抜ける"],
};
const el = <T extends HTMLElement = HTMLElement>(name: string) =>
	document.querySelector<T>(name)!;
const output = el("output");
function fail(e: unknown) {
	output.hidden = false;
	output.textContent = String(e);
}
async function start() {
	const initial = restoreCapital(JSON.parse(el("#settings").textContent!));
	const hashCity = () => cities.find((c) => location.hash === "#" + c);
	let town = capital(
		{ ...initial.values, city: hashCity() ?? initial.values.city },
		initial.seed,
	);
	const canvas = el<HTMLCanvasElement>("canvas"),
		renderer = new WebGLRenderer({ canvas });
	const camera = new PerspectiveCamera(53, 1, 0.052, 650),
		eye = new Vector3();
	const light = daylight(renderer, camera, true);
	const model = await createCapitalPlace({ town });
	const river = surface();
	const marks = markers();
	light.scene.add(model.group, river, marks);
	let select: Selection = { mode: "fixed" };
	let origin = 0,
		showMarks = true;
	let cut: ReturnType<typeof capitalSetting> | undefined;
	const onStreet = () =>
		select.mode === "path" ||
		(select.mode === "stage" && typeof select.setting === "number");
	const ground = (x: number, z: number) =>
		(onStreet() ? streetFloor : floor)(town, x, z);
	const here = el("#here");
	const shots = el("#shots");
	const map = streetMap(),
		routes = el("#routes");
	const via = () => (select.mode === "path" ? (select.via ?? "auto") : "auto");
	const buttons = routes.querySelectorAll<HTMLButtonElement>("[data-via]");
	function progress() {
		for (const b of buttons)
			b.setAttribute("aria-pressed", String(b.dataset.via === via()));
	}
	let route: ReturnType<typeof promenade> | undefined,
		along = 0;
	const header = el("header"),
		aside = el("aside"),
		nav = el("nav"),
		walk = el("#walk");
	const field = (id: string) => el<HTMLInputElement>("#" + id);
	let late = false,
		letters = true,
		current = "",
		yaw = 0,
		pitch = 0,
		next = 0,
		previous = 0,
		pending = false;
	const keys = new Set<string>();
	function draw() {
		camera.rotation.set(pitch, -yaw, 0, "YXZ");
		camera.updateProjectionMatrix();
		const street = onStreet();
		const n = street ? blockAt(eye.z) : 0;
		const centre = -n * blockLength;
		if (origin !== centre) {
			origin = centre;
			model.set({ town, street, at: [0, origin] });
			renderer.shadowMap.needsUpdate = true;
		}
		camera.position.set(eye.x, eye.y, eye.z - origin);
		if (model.view(camera.position, letters))
			renderer.shadowMap.needsUpdate = true;
		const waterZ = street
			? -Math.round(-eye.z / (4 * blockLength)) * 4 * blockLength
			: 0;
		river.position.z = waterZ - origin;
		river.visible = town.water && Math.abs(eye.z - waterZ) < 48 && eye.y < 30;
		marks.visible = !!cut && showMarks;
		if (cut) {
			const [x, z] = cut.site.at!;
			marks.position.set(x, 0, z - origin);
		}
		if (select.mode === "path") {
			const distance = -eye.z;
			select.distance = distance;
			select.x = eye.x || undefined;
			select.yaw = yaw || undefined;
			map.update(town, eye.x, eye.z, yaw, via(), route);
			const part = streetPlan(town, n);
			const label =
				(part.junction && Math.abs(eye.x) > part.junction.setback
					? "路地裏"
					: neighbourhoods[part.kind]) +
				"　" +
				Math.round(distance) +
				" m";
			if (here.textContent !== label) here.textContent = label;
			if (document.activeElement !== field("metres"))
				field("metres").value = String(Math.round(distance * 100) / 100);
		}
		light.draw(street);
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
		route = undefined;
		keys.clear();
		walk.textContent = select.mode === "path" ? "歩き続ける" : "入城散策";
	}
	function resume() {
		if (!pending) {
			pending = true;
			requestAnimationFrame(tick);
		}
	}
	function tick(now: number) {
		pending = false;
		const dt = Math.max(0, Math.min(0.068, (now - previous) / 1000));
		previous = now;
		if (next && select.mode === "path") {
			if (!route) {
				route = promenade(town, [eye.x, eye.z], via());
				along = 0;
			}
			along += dt * 1.75;
			if (along >= route.total) {
				along -= route.total;
				route = promenade(town, route.at(route.total), via());
			}
			[eye.x, eye.z] = route.at(along);
			const [u, v] = route.at(along + 1.65);
			const [a, b] = route.at(along + 3);
			const heading =
				along >= route.total - 0.05 ? 0 : Math.atan2(u - eye.x, eye.z - v);
			const ahead = ground(a, b)! - ground(eye.x, eye.z)!;
			yaw +=
				Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) *
				(1 - Math.exp(-dt * 4.3));
			pitch +=
				(0.075 + Math.atan2(ahead, 3) * 0.72 - pitch) * (1 - Math.exp(-dt * 3));
		} else if (next) {
			const [x, z] = town.tour[next]!;
			const dx = x - eye.x,
				dz = z - eye.z,
				d = Math.hypot(dx, dz);
			const t = Math.min(1, (dt * 3.05) / Math.max(0.001, d));
			if (d > 0.001) {
				const a = Math.atan2(dx, -dz) - yaw;
				yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3.3);
				const slope =
					town.water && Math.abs(eye.z) < 12 && Math.abs(eye.x) < 3
						? eye.z * 0.018
						: 0;
				const rise =
					eye.z > 88
						? 0.216
						: town.values.city === "changan" && eye.z < 3
							? 0.16
							: 0.068;
				pitch += (slope + rise - pitch) * Math.min(1, dt * 2);
			}
			eye.x += t * dx;
			eye.z += t * dz;
			if (d < 0.002 && ++next === town.tour.length) stop();
		} else if (keys.size) {
			const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
			const f = held("w", "arrowup") - held("s", "arrowdown"),
				r = held("d", "arrowright") - held("a", "arrowleft");
			const v = (dt * 3) / Math.max(1, Math.hypot(f, r)),
				c = v * Math.cos(yaw),
				s = v * Math.sin(yaw);
			[eye.x, eye.z] = walkOn(
				ground,
				[eye.x, eye.z],
				s * f + c * r,
				s * r - c * f,
			);
		}
		if (next || keys.size) {
			eye.y = 1.65 + ground(eye.x, eye.z)!;
			resume();
		}
		draw();
	}
	function choose(name: string) {
		stop();
		current = name;
		const [x, y, z, tx, ty, tz, fov] = town.views[name]!;
		eye.set(x, y, z);
		yaw = Math.atan2(tx - x, z - tz);
		pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z));
		camera.fov = fov;
		camera.near = y > 15 ? 0.45 : 0.052;
		for (const b of nav.children)
			b.setAttribute("aria-pressed", String(b.textContent === name));
		draw();
	}
	function stageShot() {
		if (!cut || select.mode !== "stage") return;
		const { eye: from, to, fov } = cut.plan.shots[select.shot]!;
		const [x, z] = cut.site.at!;
		eye.set(from[0] + x, from[1], from[2] + z);
		yaw = Math.atan2(to[0] - from[0], from[2] - to[2]);
		pitch = Math.atan2(
			to[1] - from[1],
			Math.hypot(to[0] - from[0], to[2] - from[2]),
		);
		camera.near = 0.052;
		camera.fov = fov;
		for (const b of shots.querySelectorAll<HTMLButtonElement>("[data-shot]"))
			b.setAttribute("aria-pressed", String(b.dataset.shot === select.shot));
		draw();
	}
	function seek(distance: number, x = 0, facing = 0) {
		blockAt(-distance);
		stop();
		eye.set(x, 1.65 + streetFloor(town, x, -distance)!, -distance);
		camera.fov = 56;
		camera.near = 0.052;
		yaw = facing;
		pitch = 0.088;
		draw();
	}
	function show(p: Capital, selection: Selection = select) {
		const same = p.values.city === town.values.city;
		if (
			!same &&
			selection.mode === "stage" &&
			typeof selection.setting === "string" &&
			!Object.hasOwn(settingsFor(p), selection.setting)
		)
			selection = {
				mode: "stage",
				setting: Object.keys(settingsFor(p))[0]!,
				shot: selection.shot,
			};
		if (p !== town && selection === select && selection.mode !== "fixed") {
			selection = { ...selection, x: undefined, yaw: undefined };
		}
		select = selection;
		stop();
		town = p;
		cut =
			select.mode === "stage"
				? capitalSetting(town, select.setting, select.x)
				: undefined;
		const street = onStreet();
		origin = street
			? -blockAt(select.mode === "path" ? -select.distance : cut!.site.at![1]) *
				blockLength
			: 0;
		model.set({ town, street, at: [0, origin] });
		for (const b of el("#mode").querySelectorAll("button"))
			b.setAttribute("aria-pressed", String(b.id === select.mode));
		shots.hidden = !cut;
		routes.hidden =
			el("#travel").hidden =
			el("#cut").hidden =
				select.mode !== "path";
		map.panel.hidden = routes.hidden || aside.hidden;
		progress();
		walk.hidden = !!cut;
		here.textContent = "";
		output.hidden = true;
		light.change(late);
		const { city, street: width } = p.values;
		const [name, lead] = titles[city];
		el("h1").textContent = name;
		el("#lead").textContent = cut
			? cut.plan.means
			: street
				? "歩く先に街区を生成"
				: lead;
		field("street").value = String(width);
		field("seed").value = String(p.seed);
		for (const b of header.children)
			b.setAttribute("aria-pressed", String(b.textContent === name));
		nav.replaceChildren();
		nav.hidden = select.mode === "path";
		const choices = cut ? settingsFor(town) : p.views;
		if (!nav.hidden)
			for (const label of Object.keys(choices)) {
				const b = document.createElement("button");
				b.textContent = label;
				if (cut) {
					b.setAttribute("aria-pressed", String(cut.plan.means === label));
					b.onclick = () =>
						show(town, { mode: "stage", setting: label, shot: "wide" });
				} else b.onclick = () => choose(label);
				nav.append(b);
			}
		if (cut) {
			const [x, z] = cut.site.at!;
			const places = Object.values(cut.plan.marks);
			marks.children.forEach((mesh, i) => {
				mesh.visible = i < places.length;
			});
			places.forEach(({ at: [a, b] }, i) => {
				const mesh = marks.children[i]!;
				mesh.position.set(a, ground(x + a, z + b)! + 0.018, b);
				const dy =
					(ground(x + a, z + b + 0.02)! - ground(x + a, z + b - 0.02)!) / 0.04;
				mesh.rotation.x = -Math.PI / 2 - Math.atan(dy);
			});
			stageShot();
		} else if (select.mode === "path")
			seek(select.distance, select.x, select.yaw);
		else
			choose(
				same && current && Object.hasOwn(p.views, current)
					? current
					: Object.keys(p.views)[0]!,
			);
		document.body.dataset.city = city;
		if (location.hash !== "#" + city) location.hash = city;
	}
	el("#fixed").onclick = () => show(town, { mode: "fixed" });
	el("#stage").onclick = () =>
		show(town, {
			mode: "stage",
			setting: Object.keys(settingsFor(town))[0]!,
			shot: "wide",
		});
	el("#path").onclick = () =>
		show(town, {
			mode: "path",
			distance:
				select.mode === "stage" && typeof select.setting === "number"
					? select.setting
					: -21,
			x: select.mode === "stage" ? select.x : undefined,
			yaw: select.mode === "stage" ? select.yaw : undefined,
			via: select.mode !== "fixed" ? select.via : undefined,
		});
	for (const b of buttons)
		b.onclick = () => {
			if (select.mode !== "path") return;
			select.via = choices.find((v) => v === b.dataset.via);
			route = undefined;
			progress();
			draw();
		};
	el("#fork").onclick = () => seek(nextFork(town, eye.z));
	el("#back").onclick = () => seek(-eye.z - blockLength);
	el("#forward").onclick = () => seek(-eye.z + blockLength);
	el("#cut").onclick = () =>
		show(town, {
			mode: "stage",
			setting: -eye.z,
			shot: "wide",
			x: eye.x || undefined,
			yaw: yaw || undefined,
			via: select.mode === "path" ? select.via : undefined,
		});
	el("#travel").onsubmit = (e) => {
		e.preventDefault();
		try {
			output.hidden = true;
			seek(field("metres").valueAsNumber);
		} catch (e) {
			fail(e);
		}
	};
	for (const b of shots.querySelectorAll<HTMLButtonElement>("[data-shot]"))
		b.onclick = () => {
			if (select.mode === "stage") {
				select.shot = b.dataset.shot!;
				stageShot();
			}
		};
	function change(city: City) {
		if (city !== town.values.city)
			show(capital({ ...town.values, city }, town.seed));
	}
	for (const city of cities) {
		const b = document.createElement("button");
		b.textContent = titles[city][0];
		b.onclick = () => change(city);
		header.append(b);
	}
	window.addEventListener("hashchange", () =>
		change(hashCity() ?? initial.values.city),
	);
	walk.onclick = () => {
		if (next) {
			stop();
			draw();
			return;
		}
		if (select.mode === "fixed") {
			choose("南城門");
			const [x, z] = town.tour[0]!;
			eye.set(x, 1.65, z);
			yaw = 0;
			pitch = 0.21;
		}
		keys.clear();
		next = 1;
		walk.textContent = "止まる";
		resume();
	};
	function toggle(id: string, set: (v: boolean) => void) {
		const b = el("#" + id);
		b.onclick = () => {
			const on = b.getAttribute("aria-pressed") !== "true";
			b.setAttribute("aria-pressed", String(on));
			set(on);
			draw();
		};
	}
	toggle("marks", (v) => {
		showMarks = v;
	});
	toggle("evening", (v) => {
		late = v;
		light.change(v);
	});
	toggle("letters", (v) => {
		letters = v;
	});
	function menu(visible: boolean, handle = false) {
		header.hidden = aside.hidden = !visible;
		map.panel.hidden = !visible || select.mode !== "path";
		el("#open").hidden = !handle || visible;
	}
	el("#hide").onclick = () => menu(false, true);
	el("#open").onclick = () => menu(true);
	window.addEventListener("keydown", (e) => {
		if (e.target instanceof HTMLInputElement) return;
		const key = e.key.toLowerCase();
		if (key === "h") {
			menu(!!aside.hidden);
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
		if (cut && ground(eye.x, eye.z) === undefined) {
			const [x, z] = cut.site.at!;
			eye.set(x, 1.65 + ground(x, z)!, z);
		}
		if (eye.y > 12) choose("南城門");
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
		camera.fov = Math.min(76, Math.max(19, camera.fov + e.deltaY * 0.043));
		resume();
	};
	window.addEventListener("resize", () => {
		resize();
		resume();
	});
	el("#options").onsubmit = (e) => {
		e.preventDefault();
		try {
			show(
				capital(
					{ city: town.values.city, street: field("street").valueAsNumber },
					field("seed").valueAsNumber,
				),
			);
		} catch (error) {
			fail(error);
		}
	};
	el("#save").onclick = () => {
		const { version, values, seed } = town;
		const data =
			select.mode === "fixed"
				? { version, values, seed }
				: { version: 2, values, seed, ...select };
		const a = document.createElement("a");
		a.href = URL.createObjectURL(
			new Blob([JSON.stringify(data, null, 2)], {
				type: "application/json",
			}),
		);
		a.download = values.city + "-" + seed + ".json";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 5000);
	};
	const file = field("file");
	el("#load").onclick = () => file.click();
	file.onchange = async () => {
		try {
			if (file.files?.[0]) {
				const saved = sceneFrom(JSON.parse(await file.files[0].text()));
				show(saved.town, saved.select);
			}
		} catch (e) {
			fail(e);
		} finally {
			file.value = "";
		}
	};
	resize();
	show(town);
	menu(true);
	document.body.dataset.ready = "yes";
}
start().catch(fail);
