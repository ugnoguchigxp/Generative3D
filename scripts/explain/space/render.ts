import * as T from "three";
import { deskItems } from "../../../src/explain/core/catalog";
import {
	visible,
	findNode,
	is3D,
	type CameraOffset,
	type Scene,
	type Element3D,
} from "../../../src/explain/core/scenario";
import { free, type Build, type Subject } from "./shapes";
import { cameraControls } from "./camera";
const lookup: Partial<
	Record<Element3D["key"], () => Promise<{ build: Build }>>
> = {
	"bascule-bridge": () => import("./lift"),
	"dutch-canal": () => import("./lift"),
	courtroom: () => import("./court"),
	interior: () => import("./room"),
	courtyard: () => import("./room"),
	pair: () => import("./pair"),
	"waterfall-basin": () => import("./falls"),
	"station-hall": () => import("./station"),
	"station-platform": () => import("./station"),
	flight: () => import("./models"),
	airliner: () => import("./models"),
	bridges: () => import("./models"),
	cockpit: () => import("./cockpit"),
};
type World = {
	subject: Subject;
	world: T.Scene;
	sun: T.DirectionalLight;
	shadowAt?: number;
};
function light(subject: Subject): World {
	const world = new T.Scene();
	if (subject.background !== undefined)
		world.background = new T.Color(subject.background);
	const sun = new T.DirectionalLight(0xfff0da, 2.5);
	sun.position.set(3, 7, 4);
	const rim = new T.DirectionalLight(0xafddff, 1.65);
	rim.position.set(-3, 4, -4);
	if (subject.shadows) {
		sun.position.set(-10, 18, 9);
		sun.intensity = 3.15;
		rim.intensity = 0.85;
		sun.castShadow = true;
		sun.shadow.mapSize.set(1536, 1536);
		Object.assign(sun.shadow.camera, {
			left: -15,
			right: 15,
			top: 15,
			bottom: -13,
			near: 0.1,
			far: 55,
		});
		sun.shadow.camera.updateProjectionMatrix();
		sun.shadow.bias = -0.00026;
		sun.shadow.normalBias = 0.023;
	}
	world.add(
		new T.HemisphereLight(0xf6fcff, 0xbdccce, 1.72),
		sun,
		rim,
		subject.body,
	);
	return { world, subject, sun };
}
function setup(s: Scene) {
	const nodes = visible(s).filter(is3D),
		first = nodes[0]!;
	const loader = deskItems.includes(first.key)
		? () => import("./desk")
		: lookup[first.key];
	if (!loader) throw new Error("未対応の模型です。");
	const id = JSON.stringify([
		s.staging,
		nodes.map((n) => [
			s.template,
			n.id,
			n.version,
			s.motion,
			s.steps[s.step]!.highlight,
			n.values,
			n.from && findNode(s, n.from).values,
			n.place,
		]),
	]);
	return { id, nodes, loader };
}
export function studio(
	canvas: HTMLCanvasElement,
	change?: (offset?: CameraOffset) => void,
) {
	const renderer = new T.WebGLRenderer({
		canvas,
		antialias: false,
		alpha: false,
		powerPreference: "high-performance",
	});
	const camera = new T.PerspectiveCamera();
	const controls = change ? cameraControls(canvas, change) : undefined;
	const aim = new T.Vector3();
	let active = new Map<string, World>();
	function resetShadows() {
		for (const w of active.values()) delete w.shadowAt;
	}
	canvas.addEventListener("webglcontextrestored", resetShadows);
	const pending = new Map<
		string,
		{ promise: Promise<World>; controller: AbortController; refs: number }
	>();
	function collect() {
		for (const [id, entry] of pending) {
			if (entry.refs) continue;
			pending.delete(id);
			entry.controller.abort();
			void entry.promise.then(
				(w) => {
					if (active.get(id) !== w) free(w.world);
				},
				() => {},
			);
		}
	}
	async function prepare(scenes: Scene[], signal: AbortSignal) {
		const next = new Map<string, World>();
		const held = new Set<NonNullable<ReturnType<typeof pending.get>>>();
		let released = false;
		const release = () => {
			if (released) return;
			released = true;
			for (const e of held) e.refs--;
			queueMicrotask(collect);
		};
		signal.addEventListener("abort", release, { once: true });
		try {
			for (const s of scenes) {
				signal.throwIfAborted();
				const { id, nodes, loader } = setup(s);
				const hit = active.get(id) ?? next.get(id);
				if (hit) {
					next.set(id, hit);
					continue;
				}
				let load = pending.get(id);
				if (!load) {
					const controller = new AbortController();
					const promise = loader()
						.then((m) => {
							controller.signal.throwIfAborted();
							return m.build(nodes, s, controller.signal);
						})
						.then(light);
					load = { promise, controller, refs: 0 };
					pending.set(id, load);
				}
				load.refs++;
				held.add(load);
				const w = await load.promise;
				signal.throwIfAborted();
				next.set(id, w);
			}
			return (
				progress: number,
				offset: CameraOffset | undefined,
				commit: () => void,
			) => {
				signal.throwIfAborted();
				// Exercise all materials and both cameras before publishing or retiring a world.
				const trial = new T.WebGLRenderTarget(640, 400);
				try {
					renderer.setRenderTarget(trial);
					draw(scenes, progress, offset, false, next);
					signal.throwIfAborted();
					commit();
				} finally {
					renderer.setRenderTarget(null);
					trial.dispose();
					release();
				}
				for (const [id, item] of active) if (!next.has(id)) free(item.world);
				active = next;
			};
		} catch (e) {
			release();
			throw e;
		}
	}
	function draw(
		scenes: Scene[],
		p: number,
		offset?: CameraOffset,
		overview = false,
		worlds = active,
	) {
		const preview = worlds !== active;
		const w = preview ? 640 : canvas.clientWidth,
			h = preview ? 400 : canvas.clientHeight;
		if (!w || !h) return;
		// Fine truss members need subpixel coverage even on a 1× display.
		const fine = [...worlds.values()].some(({ subject }) => subject.shadows);
		const pixel = Math.min(
			fine ? 2 : devicePixelRatio,
			2,
			Math.sqrt(2073600 / (w * h)),
		);
		if (
			!preview &&
			(canvas.width !== Math.floor(w * pixel) ||
				canvas.height !== Math.floor(h * pixel))
		) {
			renderer.setPixelRatio(pixel);
			renderer.setSize(w, h, false);
		}
		renderer.setScissorTest(true);
		// A fixed overview shares the active world and the playback clock.
		if (overview) scenes = [scenes[0]!, ...scenes];
		const stacked = w < 580;
		const width = stacked ? w : w / scenes.length,
			height = stacked ? h / scenes.length : h;
		scenes.forEach((s, i) => {
			const { id, nodes } = setup(s);
			const item = worlds.get(id);
			if (!item) return;
			const { world, subject } = item;
			const left = stacked ? 0 : i * width,
				bottom = stacked ? (scenes.length - i - 1) * height : 0;
			renderer.setScissor(left, bottom, width, height);
			renderer.setViewport(left, bottom, width, height);
			renderer.setClearColor(
				s.staging?.stage === "frontier"
					? 0xacd5eb
					: i || scenes.length === 1
						? 0x1a3449
						: 0x243c4f,
			);
			const fixed = overview && i === 0;
			const previous = !overview && i === 0 && scenes.length === 2;
			const time =
				previous && (s.motion || s.staging?.events.length) ? s.progress : p;
			if (!overview || fixed) subject.tick?.(time);
			// The courtroom's removable walls cast no shadows. A new view or pane
			// can reuse this light's shadow map until the actors move again.
			if (nodes[0]!.key === "courtroom") {
				const shadow = item.sun.shadow;
				shadow.autoUpdate = false;
				shadow.needsUpdate = item.shadowAt !== time || !shadow.map;
				item.shadowAt = time;
			}
			const lead =
				nodes.find((n) => n.id === (s.selected ?? s.viewTarget)) ?? nodes[0]!;
			const view = fixed ? "wide" : (lead.view ?? nodes[0]!.view ?? "wide");
			const shot = subject.shot?.(view);
			const span = (subject.span ??= shot
				? 1
				: new T.Box3()
						.setFromObject(subject.body)
						.getSize(new T.Vector3())
						.length());
			const aspect = width / height;
			camera.aspect = aspect;
			camera.fov = shot?.fov ?? 38;
			camera.near = 0.001;
			camera.far = 300;
			if (shot) {
				camera.position.set(...shot.eye);
				aim.set(...shot.to);
				if (shot.frame) {
					const [w, h] = shot.frame;
					const size = Math.max(h, w / aspect);
					camera.fov = T.MathUtils.radToDeg(
						2 * Math.atan((0.5 * size) / camera.position.distanceTo(aim)),
					);
					camera.near = 0.1;
				} else if (aspect < 1.1)
					camera.fov = Math.min(85, (camera.fov * 1.1) / aspect);
			} else {
				const gear = lead.key === "pair",
					top = view === "above";
				if (gear)
					aim.set(Number(findNode(s, lead.from!).values.others) * 0.005, 0, 0);
				else aim.set(0, deskItems.includes(lead.key) ? span * 0.19 : 0, 0);
				const angle = top
					? [0, 1, 0.002]
					: view === "side"
						? [0, 0.05, 1]
						: gear
							? [0.13, 0.24, 1]
							: [0.56, 0.61, 1];
				camera.position
					.set(angle[0]!, angle[1]!, angle[2]!)
					.normalize()
					.multiplyScalar((span * 1.62) / Math.min(1, aspect))
					.add(aim);
			}
			const mode = shot?.inside
				? "eye"
				: deskItems.includes(lead.key) || shot
					? "orbit"
					: "free";
			if (!controls) {
				camera.lookAt(aim);
				camera.updateProjectionMatrix();
			} else
				controls.frame(
					camera,
					aim,
					mode,
					width,
					height,
					fixed ? undefined : offset,
					preview || fixed,
				);
			renderer.shadowMap.enabled = !!subject.shadows;
			renderer.render(world, camera);
		});
	}
	function dispose() {
		canvas.removeEventListener("webglcontextrestored", resetShadows);
		controls?.dispose();
		for (const { world } of active.values()) free(world);
		active.clear();
		collect();
		renderer.dispose();
	}
	return { prepare, draw, dispose };
}
