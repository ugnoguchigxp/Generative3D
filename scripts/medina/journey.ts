import { PerspectiveCamera, Scene } from "three";
import {
	keyOf,
	offset,
	origin,
	profiles,
	size,
	world,
	type Direction,
	type Profile,
} from "../../src/algorithms/medina/district";
import {
	advance,
	step,
	routeCache,
	walkable,
} from "../../src/algorithms/medina/walk";
import { far } from "../../src/algorithms/medina/ground";
import { createMedinaPlace } from "../../src/places/medina/scene";
import {
	bookmark,
	restore,
	type Visit,
} from "../../src/stages/medina/bookmark";
import { medinaSetting } from "../../src/stages/medina/plan";
import { study } from "../../src/stages/medina/study";
import {
	sites,
	sets,
	type Kind,
	type Site,
} from "../../src/stages/medina/ground";
import { findSets, type Request } from "../../src/stages/medina/search";
import type { Medina } from "../../src/algorithms/medina";
const el = (id: string) => document.getElementById(id)!;
const field = (id: string) => el(id) as HTMLSelectElement;
type Place = Awaited<ReturnType<typeof createMedinaPlace>>;
type Pending = ReturnType<typeof findSets>;
type Candidate = ReturnType<Pending["next"]>["candidates"][number];
const direction = () => field("heading").value as Direction;
const title = {
	wide: "全景",
	medium: "二人",
	above: "上から",
	reverse: "切り返し",
	shoulder: "肩越し",
	hands: "手元",
	entrance: "門の外から",
	detail: "器具",
	door: "庭を望む",
	roofs: "屋根と通り",
};
export function journey(
	camera: PerspectiveCamera,
	scene: Scene,
	original: () => Medina,
	toggle: (active: boolean) => void,
	light: () => void,
	paint: (shadows: boolean) => void,
) {
	let state: Visit | undefined,
		place: Place | undefined,
		worker: Worker | undefined;
	let workerUrl: string | undefined;
	let busy = false,
		request = 0,
		walkBlocks: ReturnType<typeof routeCache>;
	let search: Pending | undefined,
		picks: Candidate[] = [];
	let shot: ReturnType<typeof medinaSetting> | undefined;
	let mapKey = "",
		mapAngle = Infinity;
	const status = (message: string) => {
		el("status").textContent = message;
	};
	function reset() {
		search = undefined;
		picks = [];
	}
	function clear() {
		worker?.terminate();
		if (workerUrl) URL.revokeObjectURL(workerUrl);
		workerUrl = undefined;
		worker = undefined;
		busy = false;
		place?.dispose();
		place = undefined;
		shot = undefined;
		mapKey = "";
	}
	for (const [k, v] of Object.entries(profiles))
		field("region").add(new Option(v, k));
	for (const [k, v] of Object.entries(sets))
		field("setting").add(new Option(v, k));
	for (const name of ["scope", "setting", "condition"])
		field(name).onchange = reset;
	function map() {
		const {
			walk: {
				at,
				point: [x, z],
			},
			stage,
		} = state!;
		const key = [keyOf(at), x.toFixed(1), z.toFixed(1), stage?.site.part].join(
			"/",
		);
		if (mapKey === key && Math.abs(camera.rotation.y - mapAngle) < 0.03) return;
		mapKey = key;
		mapAngle = camera.rotation.y;
		const shapes: string[] = [];
		for (let i = -1; i <= 1; i++)
			for (let j = -1; j <= 1; j++) {
				const dx = i * size - x,
					dz = j * size - z;
				if (dx > 45 || dz > 29 || dx + size < -45 || dz + size < -29) continue;
				const b = walkBlocks(offset(at, i, j));
				shapes.push('<g transform="translate(' + dx + " " + dz + ')">');
				for (const [l, t, r, h] of b.walls)
					if (l + dx < 45 && r + dx > -45 && t + dz < 29 && h + dz > -29)
						shapes.push(
							'<rect x="' +
								l +
								'" y="' +
								t +
								'" width="' +
								(r - l) +
								'" height="' +
								(h - t) +
								'" fill="#a99880"/>',
						);
				for (const c of b.courts) {
					shapes.push(
						'<circle cx="' +
							c.x +
							'" cy="' +
							c.z +
							'" r="1.8" fill="#437e78"/>',
					);
					if (c.basin)
						shapes.push(
							'<rect x="' +
								c.basin[0] +
								'" y="' +
								c.basin[1] +
								'" width="4" height="6" fill="#6a9b9b"/>',
						);
				}
				shapes.push("</g>");
			}
		el("map").innerHTML =
			shapes.join("") +
			'<path transform="rotate(' +
			(-camera.rotation.y * 180) / Math.PI +
			')" d="M0 -4.2 L2.6 2.5 0 1.4 -2.6 2.5Z" fill="#913e21" stroke="white" stroke-width=".5"/><text x="38" y="-22" font-size="5" fill="#263b40">北</text>';
		el("address").textContent =
			"街区 " +
			at.ix +
			" , " +
			at.iz +
			"　" +
			(stage
				? sets[stage.site.part] + " · " + stage.site.plot
				: Math.floor(x) + " m / " + Math.floor(z) + " m");
	}
	function applyDoor() {
		const s = state?.stage;
		if (s && s.door !== undefined)
			place?.setDoor(s.site.at, s.site.plot, s.door);
	}
	field("door").oninput = () => {
		const s = state?.stage;
		if (s && s.door !== undefined) {
			s.door = Number(field("door").value);
			applyDoor();
			paint(true);
		}
	};
	function sync(force = false) {
		if (!state || !place) return;
		const { walk, stage } = state;
		el("shot-row").hidden = !stage;
		el("door-row").hidden = stage?.door === undefined;
		if (stage?.door !== undefined) field("door").value = String(stage.door);
		el("auto").textContent = state.auto ? "一時停止" : "自動散歩";
		if (stage && shot) {
			const s = shot.plan.shots[stage.shot]!;
			const [x, z] = shot.centre;
			camera.position.set(x + s.eye[0], s.eye[1], z + s.eye[2]);
			camera.lookAt(x + s.to[0], s.to[1], z + s.to[2]);
			camera.fov = s.fov;
		} else {
			camera.position.set(walk.point[0], 1.6, walk.point[1]);
			camera.rotation.set(state.pitch, state.yaw, 0);
			camera.fov = 57;
		}
		camera.near = 0.06;
		camera.updateProjectionMatrix();
		const changed = place.view(walk.at, shot?.centre ?? walk.point, force);
		applyDoor();
		map();
		paint(changed);
	}
	function film(site: Site, name = "wide", keep = false) {
		const visit = state!;
		shot = medinaSetting(visit.w, site);
		visit.auto = false;
		if (visit.stage?.door !== undefined)
			place?.setDoor(visit.stage.site.at, visit.stage.site.plot, 1);
		const door = shot.plan.shots.door
			? ((keep && visit.stage?.site === site ? visit.stage.door : undefined) ??
				(site.part === "darkroom" ? 0 : 1))
			: undefined;
		visit.stage = { site, shot: name, door };
		if (!keep) {
			visit.walk = { ...visit.walk, at: site.at, point: shot.centre, via: [] };
			const { eye, to } = shot.plan.shots[name]!;
			visit.yaw = Math.atan2(eye[0] - to[0], eye[2] - to[2]);
			visit.pitch = 0;
		}
		const list = field("shot");
		list.replaceChildren();
		for (const [k, s] of Object.entries(shot.plan.shots))
			list.add(new Option(title[k as keyof typeof title] ?? s.means, k));
		list.value = name;
		sync(true);
		status(
			shot.plan.shots[name]!.means +
				"。" +
				(shot.reference
					? shot.reference.subject + "を参考にした架空の配置です"
					: "緑の印は中庭です"),
		);
	}
	function openWorker() {
		const url = URL.createObjectURL(
			new Blob([el("worker").textContent!], { type: "text/javascript" }),
		);
		workerUrl = url;
		// A single classic bundle also works from an opaque file:// origin.
		return new Worker(url);
	}
	async function open(visit: Visit, retain = false) {
		const ticket = ++request;
		if (!retain) reset();
		const room = study(visit.w.profile);
		const next = await createMedinaPlace(visit.w, room);
		if (ticket !== request) {
			next.dispose();
			return;
		}
		clear();
		state = visit;
		place = next;
		try {
			worker = openWorker();
		} catch {
			worker = undefined;
		}
		walkBlocks = routeCache(visit.w);
		scene.add(place.group);
		field("region").value = visit.w.profile;
		field("heading").value = visit.walk.toward;
		field("walk-seed").value = String(visit.walk.seed);
		field("seed").value = String(visit.w.seed);
		field("time").value = visit.time;
		document.body.classList.add("roaming");
		el("journey").hidden = false;
		toggle(true);
		light();
		status("矢印キーで歩く · 緑の印は中庭です");
		if (visit.stage) film(visit.stage.site, visit.stage.shot, true);
		else sync(true);
	}
	async function start(
		profile: Profile,
		seed: bigint,
		inherit = false,
		values?: Medina["values"],
	) {
		const w = world(profile, seed, inherit ? original().values : values);
		const b = routeCache(w)(origin),
			c = b.courts[0]!;
		const visit: Visit = {
			w,
			walk: {
				at: origin,
				point: [c.gate, c.box[3] + 1.5],
				toward: direction(),
				seed: state?.walk.seed ?? 39,
				via: [],
			},
			time: field("time").value,
			yaw: 0,
			pitch: 0.08,
			auto: false,
		};
		if (c.landmark)
			visit.stage = {
				site: { at: origin, plot: c.name, part: c.landmark },
				shot: "wide",
			};
		await open(visit);
	}
	function leave() {
		request++;
		clear();
		state = undefined;
		reset();
		document.body.classList.remove("roaming");
		el("journey").hidden = true;
		field("seed").value = String(original().seed);
		camera.fov = 55;
		toggle(false);
	}
	el("enter").onclick = () =>
		start(original().values.style, BigInt(original().seed), true);
	el("leave").onclick = leave;
	field("region").onchange = () =>
		start(field("region").value as Profile, state!.w.seed);
	field("shot").onchange = () =>
		film(state!.stage!.site, field("shot").value, true);
	function manual() {
		if (!state) return;
		const returning = !!state.stage;
		if (state.stage) {
			if (state.stage.door !== undefined)
				place?.setDoor(state.stage.site.at, state.stage.site.plot, 1);
			state.stage = undefined;
			shot = undefined;
		}
		state.auto = false;
		reset();
		sync(returning);
		status("矢印キーで歩く · 緑の印は中庭です");
	}
	el("resume").onclick = manual;
	el("auto").onclick = () => {
		const current = state!;
		if (current.auto) {
			manual();
			return;
		}
		manual();
		current.auto = true;
		sync();
		status("進む方角を変えられます。ドラッグで自由歩行へ");
	};
	field("walk-seed").onchange = () => {
		const value = field("walk-seed").value;
		const walk = state!.walk;
		if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
			status("散歩の種は整数です");
			field("walk-seed").value = String(walk.seed);
			return;
		}
		walk.seed = Number(value);
		walk.via = [];
	};
	field("heading").onchange = () => {
		const w = state!.walk;
		w.toward = direction();
		w.via = [];
	};
	el("here").onclick = () => {
		const { walk } = state!,
			block = walkBlocks(walk.at);
		const closest = sites(block).sort(
			(a, b) => far(walk.point, a.centre) - far(walk.point, b.centre),
		);
		const p =
			closest.find(
				(p) =>
					p.site.part === field("setting").value &&
					far(walk.point, p.centre) < 12,
			) ?? closest[0]!;
		reset();
		film(p.site, "wide", true);
	};
	el("search").onclick = async () => {
		const current = state!,
			kind = field("setting").value as Kind;
		const filters: Record<string, Partial<Request>> = {
			pair: { handoff: true },
			water: { water: true },
			through: { entrances: 2 },
			walk: { distance: 24 },
			seat: { seats: true },
			four: { people: 4 },
		};
		const mode = field("scope").value as "near" | "city" | "worlds";
		search ??= findSets(
			current.w,
			current.walk.at,
			{ kind, ...filters[field("condition").value] },
			mode === "near"
				? { mode, metres: 300, point: current.walk.point }
				: { mode },
		);
		if (!picks.length) {
			const { candidates, reason, done } = search.next();
			picks = candidates;
			if (!picks.length) {
				status(reason ?? "候補がありません");
				if (done) reset();
				return;
			}
		}
		const { world: w, site } = picks.shift()!;
		if (w.seed !== current.w.seed) {
			await open(
				{
					...current,
					w,
					time: field("time").value,
					auto: false,
					stage: undefined,
					walk: {
						...current.walk,
						at: site.at,
						point: medinaSetting(w, site).centre,
						via: [],
					},
				},
				true,
			);
			if (state?.w !== w) return;
		}
		film(site);
	};
	function pump() {
		const current = place;
		if (!current) return;
		if (current.more()) paint(true);
		if (busy) return;
		const t = current.task();
		if (!t) return;
		const order = request;
		const fallback = () => {
			if (t.apply(t.build())) {
				applyDoor();
				paint(true);
			}
		};
		if (!worker) {
			fallback();
			return;
		}
		busy = true;
		worker.onerror = (e) => {
			e.preventDefault();
			if (order !== request) return;
			worker?.terminate();
			worker = undefined;
			busy = false;
			fallback();
			status("この環境では建物を一軒ずつ画面側で組み立てます");
		};
		worker.onmessage = (e) => {
			if (order !== request) return;
			busy = false;
			if (t.apply(e.data)) {
				applyDoor();
				paint(true);
			}
		};
		worker.postMessage(t.job);
	}
	function advanceBy(m: number, s: number) {
		const v = state!;
		const a = (v.walk = advance(walkBlocks, v.walk, m));
		const next = advance(walkBlocks, a, 1.75);
		const u = next.point[0] + Number(next.at.ix - a.at.ix) * size - a.point[0],
			z = next.point[1] + Number(next.at.iz - a.at.iz) * size - a.point[1];
		const angle = Math.atan2(-u, -z) - v.yaw;
		v.yaw +=
			Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-4 * s));
		v.pitch = 0.055;
		sync();
	}
	return {
		get active() {
			return !!state;
		},
		get place() {
			return place;
		},
		get ready() {
			return !busy && !!place && !place.stats.pending;
		},
		get data() {
			return state
				? bookmark({ ...state, time: field("time").value })
				: undefined;
		},
		async load(data: unknown) {
			await open(restore(data));
		},
		start,
		leave,
		manual,
		next() {
			const v = state!;
			return start(v.w.profile, v.w.seed + 1n, false, v.w.values);
		},
		reseed() {
			const value = field("seed").value;
			if (!/^-?\d+$/.test(value)) {
				status("種は整数です");
				return;
			}
			return start(state!.w.profile, BigInt(value), false, state!.w.values);
		},
		look() {
			if (state) {
				state.pitch = camera.rotation.x;
				state.yaw = camera.rotation.y;
				map();
				paint(false);
			}
		},
		move(dx: number, dz: number) {
			if (!state) return;
			if (state.stage || state.auto) manual();
			state.walk = step(walkBlocks, state.walk, dx, dz);
			sync();
		},
		frame(dt: number) {
			if (state?.auto) {
				try {
					advanceBy(dt * 1.7, dt);
				} catch (e) {
					manual();
					status(String(e));
				}
			}
			pump();
		},
		advanceBy,
		get valid() {
			return state && walkable(walkBlocks(state.walk.at), state.walk.point);
		},
	};
}
