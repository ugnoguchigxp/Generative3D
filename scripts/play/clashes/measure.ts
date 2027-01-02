/** Runs in the page that plays a work, beside it (../clashes.ts puts it there): has ./look.ts look at its scenes, and takes pictures of them. */
import { type Camera, Vector3 } from "three";
import type { V } from "../../../src/algorithms/vector";
import { withOwn } from "../../../src/play";
import type {} from "../page";
import { registered } from "../registered";
import type { Heap } from "./geometry";
import { look } from "./look";
import { roomOf } from "./shapes";

const place = new Vector3();
let camera: Camera | undefined;
/** Has the renderer say through which camera it drew last. */
function listen() {
	const { renderer } = window.play!;
	const { render } = renderer;
	renderer.render = function (scene, through) {
		if ("isPerspectiveCamera" in through) camera = through;
		render.call(this, scene, through);
	};
}

const rooms = new Map<string, Map<string, Heap>>();
function roomFor(stage: string) {
	const { work } = window.play!.judged;
	const own = withOwn(work!, registered).stages[stage]!;
	const room = rooms.get(stage) ?? roomOf(work!, stage, own);
	rooms.set(stage, room);
	return room;
}

/** A picture of a second of the work, with a ring where that place is. */
function pictured(second: number, at: V, label: string) {
	const { show, renderer } = window.play!;
	const [wide, high] = [640, 360];
	show.resize(wide, high, 2);
	show.draw(second);
	const canvas = document.createElement("canvas");
	[canvas.width, canvas.height] = [wide, high];
	const flat = canvas.getContext("2d")!;
	flat.drawImage(renderer.domElement, 0, 0, wide, high);
	const { x, y } = place.set(...at).project(camera!);
	flat.lineWidth = 3;
	flat.strokeStyle = "#ff2d55";
	flat.beginPath();
	flat.arc(((x + 1) / 2) * wide, ((1 - y) / 2) * high, 26, 0, 2 * Math.PI);
	flat.stroke();
	flat.font = "15px system-ui";
	flat.fillStyle = "#000b";
	flat.fillRect(0, 0, flat.measureText(label).width + 14, 24);
	flat.fillStyle = "#fff";
	flat.fillText(label, 7, 17);
	return canvas.toDataURL("image/webp", 0.9);
}

const clashes = {
	scenes: () => window.play!.show.tables().map(({ scene }) => scene),
	look(scene: string, every: number) {
		const { show } = window.play!;
		show.clock.stop(performance.now() / 1000);
		show.resize(192, 108, 1);
		const table = show.tables().find((it) => it.scene === scene)!;
		const { actors, groundAt } = window.play!.stage(table.stage);
		return look(table, every, {
			show,
			actors,
			camera: () => camera,
			room: roomFor(table.stage),
			groundAt,
		});
	},
	pictured,
};
declare global {
	interface Window {
		clashes?: typeof clashes;
	}
}
listen();
window.clashes = clashes;
