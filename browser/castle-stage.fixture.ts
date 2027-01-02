import { WebGLRenderer } from "three";
import { check } from "../src/play";
import { createShow, type Show } from "../src/player";
import { createMakers } from "../scripts/play/makers";
import { readModel } from "../src/people";
import { registered } from "../scripts/play/registered";
import { castleRehearsal } from "../test/castle-stage.fixture";

const canvas = document.createElement("canvas");
document.body.append(canvas);
const renderer = new WebGLRenderer({ canvas, antialias: true });
let show: Show | undefined;
const trial = {
	async open(style: string, place: string) {
		show?.dispose();
		const judged = check(castleRehearsal(style, place), registered);
		if (!judged.work || judged.faults.length)
			throw new Error(JSON.stringify(judged.faults));
		const model = readModel(
			new Uint8Array(await (await fetch("/people.bin")).arrayBuffer()),
		);
		show = createShow({ renderer, registered, makers: createMakers(model) });
		show.resize(1920, 1080, 1);
		await show.put(judged, 0);
		return show.tables()[0]!.events.map(({ from, to }) => [from, to] as const);
	},
	picture(shot: string, time: number) {
		show!.view.choose(shot);
		show!.draw(time);
		return canvas.toDataURL("image/webp", 0.93);
	},
	async pace(at: number) {
		const gl = renderer.getContext(),
			pixel = new Uint8Array(4);
		const times: number[] = [];
		show!.view.choose("wide");
		for (let i = -8; i < 48; i++) {
			await new Promise((resolve) => setTimeout(resolve, 1000 / 24));
			const start = performance.now();
			show!.draw(at + Math.max(0, i) / 24);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
			if (i >= 0) times.push(performance.now() - start);
		}
		return times.sort((a, b) => a - b)[24]!;
	},
	close() {
		show?.dispose();
		renderer.dispose();
	},
};
declare global {
	interface Window {
		castleTrial: typeof trial;
	}
}
window.castleTrial = trial;
