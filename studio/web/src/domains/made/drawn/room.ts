/**
 * Where the model of a chat is seen, turned, and set to other values. It is drawn beside React, which is told what is
 * shown (../model.tsx). The sums come from the cage, one moment after the other: a picture is never waited for.
 */
import { Box3, type PerspectiveCamera, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
	askedFor,
	between,
	cameraFor,
	captioned,
	fewDoubts,
	firstValues,
	openProgram,
	openScene,
	placed,
	type Described,
	type Model,
	type Moment,
	type Program,
	type Shown,
	type Values,
	type View,
} from "@shared/made";
import type { Order } from "@shared/play";

/** What is told of one of the pictures: there are two while values are compared. */
export type Read = { q: Readonly<Record<string, number>>; caption: string };
export type Seen = {
	/** "none": no model is shown. */
	state: "none" | "opening" | "ready" | "failed";
	/** Of the work, which has this model since. */
	version: number;
	model?: Model | undefined;
	described?: Described | undefined;
	values: Values;
	/** What the values are compared with, if they are. */
	against?: Values | undefined;
	playing: boolean;
	t: number;
	/** Of the values, and of what they are compared with. */
	read: readonly Read[];
	/** What went wrong with it, or with the values that somebody chose. */
	why?: string | undefined;
	doubts: readonly string[];
	/** Somebody said that the model is wrong. */
	wrong: boolean;
};
type Saved = { version: number; model?: Model; view?: View };
/** How a model is to be looked at that is opened. */
type From = Partial<
	Pick<Seen, "values" | "against" | "t" | "doubts" | "wrong" | "playing">
>;

/** Milliseconds between two readings of the numbers, and after which it is kept how the model is looked at. */
const [READ, KEEP] = [120, 1000];
/** Seconds that two pictures stand beside each other as the same, and in which the one then goes to its other values. */
const [REST, WAY] = [0.6, 3];
const none: Seen = {
	state: "none",
	version: 0,
	values: {},
	playing: false,
	t: 0,
	read: [],
	doubts: [],
	wrong: false,
};

function rendererOf(canvas: HTMLCanvasElement) {
	try {
		const renderer = new WebGLRenderer({ canvas, antialias: true });
		renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
		return renderer;
	} catch (error) {
		console.error(error);
		return undefined;
	}
}

export function createRoom(
	keepView: (view: View) => Promise<void>,
	open = openProgram,
) {
	let state = none;
	let version = 0;
	/** What is open. All of it goes when another model comes. */
	let here:
		| {
				gone: AbortController;
				program: Program;
				scenes: [Shown, Shown];
				box: Box3;
		  }
		| undefined;
	let going = new AbortController();
	/** Something is to be drawn anew, or to be asked for first. */
	let [stale, asking, turned] = [false, false, false];
	let moments: Moment[] = [];
	/** What was found wrong with the numbers of a version: that can be before the version is here. */
	let found: { of: number; doubts: readonly string[] } | undefined;
	/** The last that something could be shown for. Only that is kept: what cannot be reckoned would never open again. */
	let good: Pick<Seen, "values" | "against" | "t"> | undefined;
	/** What is to be seen has been changed, and is kept as soon as it is seen. */
	let unkept = false;
	/** It was opened as it is at first: there is nothing else to go back to. */
	let atFirst = false;
	/** How the next version is looked at, if that is the same model in another picture. */
	let carried: From | undefined;
	/** The values go from some to others before the eyes of whoever asked what would come of it. */
	let way: { from: Values; to: Values; passed: number } | undefined;
	let frame = 0;
	let before: number | undefined;
	let told = 0;
	let later: ReturnType<typeof setTimeout> | undefined;
	/** There as soon as a model is to be seen: most works have none. */
	let renderer: WebGLRenderer | undefined;
	const canvas = document.createElement("canvas");
	const names = document.createElement("div");
	names.className = "model-names";
	names.ariaHidden = "true";
	let place: HTMLElement | undefined;
	let camera: PerspectiveCamera | undefined;
	let controls: OrbitControls | undefined;
	/** Somebody has turned it: it is not put right any more when the window changes. */
	let own: View["camera"];
	const listeners = new Set<() => void>();
	function set(now: Partial<Seen>) {
		state = { ...state, ...now };
		for (const listener of listeners) listener();
	}

	/** Nobody is told if it cannot be: only how it was looked at is lost. */
	function keepNow() {
		if (later === undefined) return;
		clearTimeout(later);
		later = undefined;
		if (!good || state.state !== "ready") return;
		const { doubts, wrong } = state;
		const { values, against, t } = good;
		const view: View = {
			version,
			values,
			...(against && { against }),
			t,
			...(own && { camera: own }),
			...(doubts.length > 0 && { doubts: [...doubts] }),
			...(wrong && { wrong }),
		};
		void keepView(view).catch(() => {});
	}
	function keep() {
		clearTimeout(later);
		later = setTimeout(keepNow, KEEP);
	}
	const many = () => (state.against ? 2 : 1);
	/** Each picture's place in the window, from its left and top. */
	function windows() {
		const [w, h] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
		if (many() === 1) return [{ x: 0, y: 0, w, h }];
		// (Whichever makes them larger: a model is made for a wide picture.)
		const large = (w: number, h: number) => Math.min(h, (w * 9) / 16);
		return large(w / 2, h) >= large(w, h / 2)
			? [0, 1].map((i) => ({ x: (i * w) / 2, y: 0, w: w / 2 - 1, h }))
			: [0, 1].map((i) => ({ x: 0, y: (i * h) / 2, w, h: h / 2 - 1 }));
	}
	function aim() {
		if (!here || !state.described) return;
		const { w, h } = windows()[0]!;
		const { camera: made, target } = cameraFor(
			state.described,
			w / h,
			here.box,
		);
		if (own) {
			made.position.set(...own.eye);
			target.set(...own.to);
			made.lookAt(target);
		}
		controls?.dispose();
		camera = made;
		controls = new OrbitControls(made, canvas);
		controls.target.copy(target);
		controls.enableDamping = false;
		controls.update();
		controls.addEventListener("change", () => (turned = true));
		controls.addEventListener("end", () => {
			own = {
				eye: made.position.toArray(),
				to: controls!.target.toArray(),
			};
			keep();
		});
		turned = true;
	}

	/** Asks for what is to be seen now, unless that is being waited for. */
	async function ask() {
		if (!here || asking || !stale) return;
		const { program, gone } = here;
		const { values, against, t, model } = state;
		[asking, stale] = [true, false];
		// (What it is compared with is the older one, and stands first.)
		const views = (against ? [against, values] : [values]).map((values) => ({
			values,
			t,
		}));
		try {
			const came = await program.moments(views, model!.per);
			if (gone.signal.aborted) return;
			for (const [i, moment] of came.entries()) here.scenes[i]!.show(moment);
			moments = came;
			good = { values, against, t };
			if (unkept && !way) {
				unkept = false;
				keep();
			}
			turned = true;
			const now = performance.now();
			if ((!state.playing && !way) || now - told > READ) {
				told = now;
				const read = came.map((it) => ({
					q: it.q,
					caption: captioned(state.described!, it),
				}));
				set({ read, ...(state.state === "opening" && { state: "ready" }) });
			}
		} catch (error) {
			if (gone.signal.aborted) return;
			const why = `この値では計算できませんでした（${error instanceof Error ? error.message : error}）。`;
			const { doubts, wrong } = state;
			// (It is opened anew as it was when it could last be shown, or else as it is at first.)
			if (good) void start({ ...good, doubts, wrong }, why);
			else if (!atFirst) void start({ doubts, wrong }, why);
			else set({ state: "failed", playing: false, why });
		} finally {
			asking = false;
		}
	}
	function draw(now: number) {
		frame = requestAnimationFrame(draw);
		if (!here || !place || state.state === "failed") return;
		if (!renderer)
			return set({
				state: "failed",
				playing: false,
				why: "3Dを描けません。ブラウザーのグラフィックスの設定を確かめてください。",
			});
		const passed =
			before === undefined ? 0 : Math.min(250, now - before) / 1000;
		before = now;
		if (state.playing && !asking) {
			// (Shown again from the beginning, as it is told that all has been seen by then.)
			const t = (state.t + passed) % state.described!.long;
			state = { ...state, t };
			stale = true;
		}
		if (way && !asking) {
			way.passed += passed;
			const much = (way.passed - REST) / WAY;
			const values = between(state.described!, way.from, way.to, much);
			state = { ...state, values };
			stale = true;
			if (much >= 1) [way, unkept] = [undefined, true];
		}
		void ask();
		if (!turned || !camera || !moments.length) return;
		turned = false;
		const all = windows();
		place.dataset.over = String(all.length > 1 && all[1]!.y > 0);
		renderer.setScissorTest(all.length > 1);
		camera.aspect = all[0]!.w / all[0]!.h;
		camera.updateProjectionMatrix();
		names.replaceChildren();
		for (const [i, { x, y, w, h }] of all.entries()) {
			const scene = here.scenes[i]!;
			const moment = moments[i];
			if (!moment) continue;
			const up = canvas.clientHeight - y - h;
			renderer.setViewport(x, up, w, h);
			renderer.setScissor(x, up, w, h);
			renderer.render(scene.scene, camera);
			name(moment, x, y, w, h);
		}
	}
	const sizes = new Map<string, { width: number; height: number }>();
	let pen: CanvasRenderingContext2D | null | undefined;
	const sizeOf = (text: string) => {
		let size = sizes.get(text);
		if (!size) {
			pen ??= document.createElement("canvas").getContext("2d");
			if (pen) pen.font = "600 13px sans-serif";
			size = { width: (pen?.measureText(text).width ?? 0) + 14, height: 22 };
			sizes.set(text, size);
		}
		return size;
	};
	function name(moment: Moment, x: number, y: number, w: number, h: number) {
		const labels = moment.things.flatMap((it) =>
			it.is === "label" ? [{ text: it.text, at: it.at }] : [],
		);
		const size = { width: w, height: h };
		for (const it of placed(labels, camera!, size, sizeOf)) {
			if (it.hidden) continue;
			const one = document.createElement("span");
			one.textContent = it.text;
			one.style.left = `${x + it.x}px`;
			one.style.top = `${y + it.y}px`;
			names.append(one);
		}
	}

	function leave() {
		going.abort();
		[way, good, unkept] = [undefined, undefined, false];
		controls?.dispose();
		controls = undefined;
		if (!here) return;
		here.program.close();
		for (const scene of here.scenes) scene.close();
		here = undefined;
		moments = [];
	}
	/** Runs the model that is to be seen, and shows it as `from` says. `why`: what went wrong with it before. */
	async function start(from: From, why?: string) {
		leave();
		const { signal } = (going = new AbortController());
		const gone = going;
		const model = state.model!;
		set({ state: "opening", playing: false, why });
		try {
			const program = await open(model.code, signal);
			if (signal.aborted) return program.close();
			const { described } = program;
			const values = { ...firstValues(described), ...from.values };
			const scenes = [0, 1].map(() => openScene(described, model.per));
			const box = new Box3();
			const looks = await program.moments(
				described.looks.map((t) => ({ values: firstValues(described), t })),
				model.per,
			);
			if (signal.aborted) {
				program.close();
				return;
			}
			for (const moment of looks) {
				scenes[0]!.show(moment);
				box.union(scenes[0]!.box());
			}
			here = { gone, program, scenes: scenes as [Shown, Shown], box };
			// (One that was written for a question about the one before begins with what was asked for.)
			const { kind, beside } = model.plan;
			const asked =
				why === undefined &&
				from.values === undefined &&
				(kind === "rewrite" || beside)
					? askedFor(described)
					: undefined;
			atFirst = !asked && from.values === undefined && !from.t;
			unkept = found?.of === version;
			set({
				described,
				values: asked?.to ?? values,
				against: asked?.from ?? from.against,
				t: from.t ?? 0,
				doubts: fewDoubts([
					...(model.doubts ?? []),
					...(unkept ? found!.doubts : (from.doubts ?? [])),
				]),
				wrong: from.wrong ?? false,
			});
			if (asked && !beside) go(asked.from, asked.to);
			aim();
			stale = true;
			if (from.playing ?? (why === undefined && from.values === undefined))
				if (!calm()) play();
		} catch (error) {
			if (signal.aborted) return;
			set({
				state: "failed",
				why: `模型を動かせませんでした（${error instanceof Error ? error.message : error}）。`,
			});
		}
	}
	const calm = () =>
		globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
		false;
	/** Has the values go there bit by bit, if there is anything on the way. */
	function go(from: Values, to: Values) {
		const half = between(state.described!, from, to, 0.5);
		const some = Object.keys(to).some((name) => half[name] !== to[name]);
		if (!some || calm()) return;
		way = { from, to, passed: 0 };
		set({ values: between(state.described!, from, to, 0) });
	}
	function change(now: Partial<Seen>) {
		const framed = many();
		if (now.values) way = undefined;
		set({ ...now, why: undefined });
		if (framed !== many()) aim();
		[stale, unkept] = [true, true];
	}
	function play() {
		if (here) set({ playing: true });
	}
	function stop() {
		if (state.playing) change({ playing: false });
	}
	function fit() {
		const { clientWidth: w, clientHeight: h } = place ?? canvas;
		if (!w || !h) return;
		renderer?.setSize(w, h, false);
		aim();
	}
	const lost = (event: Event) => {
		event.preventDefault();
		set({
			state: "failed",
			playing: false,
			why: "画面の描画が止まりました。ページを開き直してください。",
		});
	};
	canvas.addEventListener("webglcontextlost", lost);

	return {
		now: () => state,
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => void listeners.delete(listener);
		},
		/** Shows the model of a version, if it has one, as it was looked at last. */
		put({ version: next, model, view }: Saved) {
			if (next === version && model?.code === state.model?.code) return;
			keepNow();
			const as = view ?? carried;
			version = next;
			carried = undefined;
			own = view?.camera;
			if (!model) {
				leave();
				state = none;
				return set({});
			}
			state = { ...none, version, model };
			void start(as ?? {});
		},
		mount(at: HTMLElement) {
			place = at;
			renderer ??= rendererOf(canvas);
			at.append(canvas, names);
			const size = new ResizeObserver(fit);
			size.observe(at);
			frame = requestAnimationFrame(draw);
			return () => {
				cancelAnimationFrame(frame);
				size.disconnect();
				canvas.remove();
				names.remove();
				[place, before] = [undefined, undefined];
			};
		},
		play,
		stop,
		to: (t: number) => change({ t, playing: false }),
		set: (values: Values) => change({ values: { ...state.values, ...values } }),
		/** Shows two side by side, or, without the other, only what there is. */
		compare: (against: Values | undefined, values = state.values) =>
			change({ against, values }),
		/** The same, for whoever asked what would come of it: the values go from the ones to the others. */
		answer(against: Values | undefined, values: Values) {
			change({ against, values });
			if (here && against) go(against, values);
		},
		first() {
			if (state.described)
				change({ values: firstValues(state.described), against: undefined });
		},
		look() {
			own = undefined;
			aim();
			keep();
		},
		doubt(doubts: readonly string[], of: number) {
			found = { of, doubts };
			// (One that is only being opened finds them.)
			if (of !== version || !here) return;
			set({ doubts: fewDoubts([...(state.model?.doubts ?? []), ...doubts]) });
			if (state.state === "ready") keep();
			else unkept = true;
		},
		say(wrong: boolean) {
			set({ wrong });
			keep();
		},
		/** The next version is the same model in another picture: it is looked at as this one, but by its own camera. */
		carry() {
			const { values, against, t, doubts, wrong, playing } = state;
			carried = { values, against, t, doubts, wrong, playing };
			return () => void (carried = undefined);
		},
		/** Does what whoever watches says, if it is something that a model can do. */
		obey(order: Order) {
			if (!here) return false;
			if (order.do === "go") play();
			else if (order.do === "stop") stop();
			else if (order.do === "again" || order.do === "begin") {
				change({ t: 0 });
				play();
			} else if (order.do === "leave") this.look();
			else if (order.do === "view") {
				if (!camera || !controls) return false;
				const from = camera.position.clone().sub(controls.target);
				const far = from.length();
				if (order.shot === "above") from.set(0, far, far * 0.02);
				else if (order.shot === "medium") from.multiplyScalar(0.6);
				else if (order.shot === "wide") from.multiplyScalar(1.5);
				else from.applyAxisAngle(new Vector3(0, 1, 0), Math.PI / 3);
				camera.position.copy(controls.target).add(from);
				controls.update();
				own = {
					eye: camera.position.toArray(),
					to: controls.target.toArray(),
				};
				turned = true;
				keep();
			} else return false;
			return true;
		},
		close() {
			keepNow();
			leave();
			cancelAnimationFrame(frame);
			canvas.removeEventListener("webglcontextlost", lost);
			renderer?.dispose();
			renderer?.forceContextLoss();
			listeners.clear();
		},
	};
}
export type Room = ReturnType<typeof createRoom>;
