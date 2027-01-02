import { WebGLRenderer } from "three";
import type { Profile } from "@shared/schemas/profiles";
import { people, readModel } from "@shared/stage/people";
import {
	aged,
	castOf,
	moods,
	scene,
	type View,
	weighed,
} from "@shared/stage/portrait";

export type PortraitShape = {
	age?: number;
	weight?: number;
	face?: Record<string, number>;
	look?: Record<string, number>;
	hair?: Record<string, number>;
};

export type PortraitOptions = {
	expression: string;
	motion: string;
	view: Extract<View, "body" | "bust" | "face" | "eyes" | "mouth">;
	angle: number;
	paused: boolean;
	shape?: PortraitShape;
};

/** Play the model's existing motion clips. Keep the same rig and canvas when comparing faces. */
export function openPortrait(host: HTMLElement, failed: () => void) {
	const controller = new AbortController();
	const { signal } = controller;
	let renderer: WebGLRenderer | undefined;
	let stage: ReturnType<typeof scene> | undefined;
	let person: Profile | undefined;
	let options: PortraitOptions;
	let clips: ReturnType<ReturnType<typeof scene>["motions"]> | undefined;
	let frame = 0;
	let seconds = 0;
	let previous: number | undefined;

	function close() {
		controller.abort();
		cancelAnimationFrame(frame);
		renderer?.domElement.remove();
		renderer?.dispose();
		renderer?.forceContextLoss();
		renderer = undefined;
		stage = undefined;
		clips = undefined;
	}
	function fail() {
		if (signal.aborted) return;
		close();
		failed();
	}
	function draw(now: number) {
		frame = 0;
		if (!renderer || !stage || !person) return;
		// The model casts shadows even in a small preview. Limit playback on high-refresh displays.
		if (previous !== undefined && now - previous < 1000 / 30 - 1) return wake();
		try {
			if (!clips) {
				const own = castOf(person.portrait);
				const { age = own.age, weight, face, look, hair } = options.shape ?? {};
				const model = aged(own, age);
				if (weight !== undefined) model.body = weighed(model.body, weight);
				Object.assign(model.face, face);
				Object.assign(model.look, look);
				Object.assign(model.hair, hair);
				const preset = moods.find(({ label }) => label === options.expression);
				stage.show(preset ? { ...model, mood: preset.mood } : model, true);
				clips = stage.motions();
			}
			if (previous !== undefined)
				seconds += Math.min(now - previous, 250) / 1000;
			previous = options.paused ? undefined : now;
			clips[options.motion]!(seconds);
			renderer.render(
				stage.all,
				stage.look(options.view, (options.angle * Math.PI) / 180, 4 / 5, 600),
			);
			if (!options.paused) frame = requestAnimationFrame(draw);
		} catch {
			fail();
		}
	}
	function wake() {
		if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
	}
	async function prepare() {
		const response = await fetch(people, { signal });
		if (!response.ok) throw new Error("人物の模型を読み込めませんでした。");
		const bytes = new Uint8Array(await response.arrayBuffer());
		signal.throwIfAborted();
		renderer = new WebGLRenderer({ antialias: true });
		renderer.setSize(480, 600, false);
		renderer.domElement.addEventListener("webglcontextlost", fail, { signal });
		host.append(renderer.domElement);
		stage = scene(renderer, readModel(bytes), 0.5);
		wake();
	}
	void prepare().catch(fail);
	return {
		show(next: Profile, controls: PortraitOptions) {
			if (
				next !== person ||
				controls.expression !== options.expression ||
				controls.shape !== options.shape
			)
				clips = undefined;
			if (next !== person || controls.motion !== options.motion) seconds = 0;
			person = next;
			options = controls;
			previous = undefined;
			wake();
		},
		close,
	};
}
