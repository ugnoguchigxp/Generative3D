import { WebGLRenderer } from "three";
import { makeShip } from "../../src/stages/ship";
import { submarineKinds, submarine } from "../../src/algorithms/boat/submarine";
import { dive, broadside } from "./dive";
import { shipTitles } from "./names";
import {
	wreckPoses,
	centreBreak,
	type Damage,
} from "../../src/algorithms/boat/wreck";
import { wreck } from "./wreck";
import { shipFor, stageFor, type ShipStage } from "../../src/stages/ship/plan";
import type { StageDrawn } from "../../src/player/drawn";
import type { Hour } from "../../src/play";
import {
	limitsOf,
	beagle,
	shipKinds,
	shipValues,
} from "../../src/algorithms/boat/ship";

const canvas = document.querySelector("canvas")!;
const renderer = new WebGLRenderer({
	canvas,
	antialias: true,
	preserveDrawingBuffer: true,
});
renderer.info.autoReset = false;
const field = (id: string) =>
	document.querySelector<HTMLSelectElement>("#" + id)!;
const what = field("kind"),
	view = field("view"),
	time = field("time"),
	motion = field("motion");
const pose = field("pose"),
	cut = document.querySelector<HTMLInputElement>("#cut")!,
	cutLabel = document.querySelector<HTMLElement>("#cut-label")!;
const lies = { upright: "直立", side: "横倒し", broken: "破断" };
for (const key of wreckPoses) pose.add(new Option(lies[key], key));
pose.value = centreBreak.pose;
cut.value = String(centreBreak.cut * 100);
function damage(): Damage {
	const name = wreckPoses.find((p) => p === pose.value);
	if (!name) throw RangeError("unknown wreck pose");
	if (name !== "broken") return { pose: name };
	const pct = Number.isFinite(cut.valueAsNumber)
		? Math.max(+cut.min, Math.min(+cut.max, Math.round(cut.valueAsNumber)))
		: centreBreak.cut * 100;
	cut.value = String(pct);
	return { pose: name, cut: pct / 100 };
}
const status = document.querySelector("output")!;
shipKinds.forEach((kind) => what.add(new Option(shipTitles[kind], kind)));
const subTitles = {
	"u-boat": "旧式潜水艦（Uボート風）",
	"modern-sub": "現代潜水艦（海自風）",
};
for (const k of submarineKinds) what.add(new Option(subTitles[k], k));
const subKind = () => submarineKinds.find((k) => what.value === k);
what.add(new Option("手漕ぎ舟", "rowing"));
const shots: Record<string, [ShipStage, string]> = {
	海から全景: ["ship-deck", "whole-ship"],
	甲板: ["ship-deck", "wide"],
	手すり: ["ship-deck", "by-handrail"],
	船橋: ["ship-bridge", "wide"],
	舵輪越し: ["ship-bridge", "over-helm"],
	海図台: ["ship-bridge", "chart-detail"],
	船橋の上から: ["ship-bridge", "above"],
	海底の沈没船: ["ship-deck", "whole-ship"],
};
const seats: typeof shots = {
	岸から: ["boat-seat", "wide"],
	舷側: ["boat-seat", "medium"],
	座板越し: ["boat-seat", "past-thwart"],
	上から: ["boat-seat", "above"],
};
let stage:
		Pick<StageDrawn, "draw" | "prepare" | "resize" | "dispose"> | undefined,
	loaded = "",
	serial = 0;
let second = 4,
	play = false;
const subViews = ["潜航中", "艦体全景", "海底の沈没船"];
const subPlan = (given: Record<string, string | number>) => {
	const kind = subKind();
	if (kind)
		return submarine(
			{
				kind,
				long: typeof given.long === "number" ? given.long : undefined,
				wide: typeof given.wide === "number" ? given.wide : undefined,
			},
			Number(given.variant ?? 0),
		);
};
const hour = (): Hour => ({
	time: time.value === "rain" ? "day" : (time.value as Hour["time"]),
	weather: time.value === "rain" ? "rain" : "clear",
});
const details = document.querySelector("details")!;
const inputs = [
	...details.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[name]"),
];
function standard() {
	details.hidden = what.value === "rowing";
	if (details.hidden) return;
	const kind = subKind();
	const { asked } = kind
		? submarine({ kind }, 0)
		: shipFor({ kind: what.value }).plan;
	details.querySelector("summary")!.textContent = kind
		? "寸法を変える"
		: "寸法・塗装を変える";
	for (const field of inputs) {
		field.parentElement!.hidden =
			(["canvas", "outfit"].includes(field.name) && what.value !== "barque") ||
			(!!kind &&
				![
					"long",
					"wide",
					...(kind === "modern-sub" ? ["variant"] : []),
				].includes(field.name));
		if (field.parentElement!.hidden) continue;
		if (field.name === "variant" && field instanceof HTMLInputElement) {
			field.value = String(shipValues.variant.usual);
			field.min = String(shipValues.variant.least);
			field.max = String(shipValues.variant.most);
		} else {
			const value = asked[field.name as keyof typeof asked];
			field.value = String(value);
			if (field instanceof HTMLInputElement && typeof value === "number") {
				const { least, most } = limitsOf(value);
				field.min = String(Number(least.toFixed(5)));
				field.max = String(Number(most.toFixed(5)));
				field.title = field.min + " 〜 " + field.max + " m";
			}
		}
	}
}
const values = (): Record<string, string | number> => {
	if (what.value === "rowing") return {};
	const picked: Record<string, string | number> = {
		kind: what.value,
		motion: motion.value,
	};
	for (const field of inputs) {
		if (field.parentElement!.hidden) continue;
		if (field instanceof HTMLInputElement) {
			const raw = field.valueAsNumber;
			if (!Number.isFinite(raw)) continue;
			const v = field.name === "variant" ? Math.round(raw) : raw;
			const bounded = Math.min(+field.max, Math.max(+field.min, v));
			field.value = String(bounded);
			picked[field.name] = bounded;
		} else picked[field.name] = field.value;
	}
	return picked;
};
let shot = stageFor("ship-deck").shots.wide;
const full = () =>
	view.value === "海から全景" ||
	view.value === "潜航中" ||
	view.value === "艦体全景";
let yaw = 0,
	pitch = 0,
	zoom = 1,
	along = 0;
function resetCamera() {
	yaw = 0;
	pitch = 0;
	zoom = 1;
	along = 0;
}
function orbit() {
	const [x, y, eyeZ] = shot.eye;
	const z = eyeZ - shot.to[2],
		center = shot.to[2] + along;
	const height = shot.to[1],
		r = Math.hypot(x, z),
		d = Math.hypot(r, y - height);
	const tilt = Math.min(
		1.44,
		Math.max(subKind() ? -1.44 : 0.01, Math.atan2(y - height, r) + pitch),
	);
	const turn = Math.atan2(z, x) + yaw;
	return {
		...shot,
		eye: [
			d * Math.cos(tilt) * Math.cos(turn),
			height + d * Math.sin(tilt),
			center + d * Math.cos(tilt) * Math.sin(turn),
		] as const,
		to: [0, height, center] as const,
		fov: shot.fov / zoom,
	};
}
canvas.onpointerdown = (e) => {
	if (full()) canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
	if (!full() || !canvas.hasPointerCapture(e.pointerId)) return;
	if (e.shiftKey) {
		const long =
			subPlan(values())?.asked.long ?? shipFor(values()).plan.asked.long;
		along = Math.min(
			long * 0.5,
			Math.max(
				-long * 0.5,
				along + (e.movementX * long) / canvas.clientWidth / zoom,
			),
		);
	} else {
		yaw -= e.movementX * 0.006;
		pitch = Math.max(
			subKind() ? -1.6 : -0.46,
			Math.min(1.24, pitch + e.movementY * 0.005),
		);
	}
	draw();
};
canvas.onwheel = (e) => {
	if (!full()) return;
	e.preventDefault();
	zoom = Math.min(7, Math.max(0.78, zoom * Math.exp(-e.deltaY * 0.0017)));
	draw();
};
canvas.ondblclick = () => {
	resetCamera();
	draw();
};
function draw(t = second) {
	second = t;
	renderer.info.reset();
	stage?.draw(full() ? orbit() : shot, second, hour());
}
async function open() {
	const given = values(),
		sub = subPlan(given),
		[name, key] = sub
			? shots["海底の沈没船"]!
			: (what.value === "rowing" ? seats : shots)[view.value]!,
		sunken = view.value === "海底の沈没船";
	pose.hidden = !sunken;
	cutLabel.hidden = !sunken || pose.value !== "broken";
	const damagePlan = sunken ? damage() : undefined;
	time.hidden = time.disabled = sunken || !!sub;
	motion.hidden = sunken;
	motion.disabled = sunken || name === "boat-seat";
	resetCamera();
	canvas.style.cursor = full() ? "grab" : "";
	canvas.style.touchAction = full() ? "none" : "auto";
	document.querySelector("aside")!.hidden = !full();
	const id = JSON.stringify([name, given, damagePlan, sub && view.value]);
	const which = ++serial;
	if (loaded !== id) {
		status.value = "読み込み中";
		const next = sunken
			? wreck(renderer, sub ?? shipFor(given).plan, damagePlan)
			: sub
				? dive(
						renderer,
						sub,
						view.value === "潜航中",
						motion.value === "underway",
					)
				: makeShip(name)(renderer, { seed: 7, name, values: given });
		next.resize(1920, 1080, 1);
		try {
			await next.prepare();
		} catch (e) {
			next.dispose();
			status.value = String(e);
			throw e;
		}
		if (which !== serial) {
			next.dispose();
			return;
		}
		stage?.dispose();
		stage = next;
		loaded = id;
	}
	shot = sub ? broadside(sub) : stageFor(name, given).shots[key]!;
	status.value = "";
	draw();
}
function views() {
	standard();
	const before = view.value;
	view.replaceChildren();
	for (const key of subKind()
		? subViews
		: Object.keys(what.value === "rowing" ? seats : shots))
		view.add(new Option(key, key));
	if ([...view.options].some((o) => o.value === before)) view.value = before;
}
const button = document.querySelector("button")!;
button.onclick = () => {
	play = !play;
	button.textContent = play ? "停止" : "再生";
};
let last = 0;
function frame(now: number) {
	if (play) draw(second + Math.min(0.1, (now - last) / 1000));
	last = now;
	requestAnimationFrame(frame);
}
document.querySelector<HTMLButtonElement>("#reset")!.onclick = () => {
	standard();
	pose.value = centreBreak.pose;
	cut.value = String(centreBreak.cut * 100);
	void open();
};
for (const control of [what, view, time, motion, pose, cut, ...inputs])
	control.onchange = () => {
		if (control === what) views();
		void open();
	};
const survey = location.hash === "#beagle";
const start = [...shipKinds, ...submarineKinds].find(
	(k) => location.hash === "#" + k,
);
if (survey) what.value = beagle.kind;
else if (start) what.value = start;
views();
if (survey) {
	for (const field of inputs) {
		if (field.name === "outfit") field.value = beagle.outfit;
	}
}
void open();
requestAnimationFrame(frame);
Object.assign(window, {
	shipBench: {
		async show(kind: string, where: string, hour: string, sail = "underway") {
			what.value = kind;
			views();
			view.value = where;
			time.value = hour;
			motion.value = sail;
			await open();
		},
		draw,
		stats() {
			return renderer.info.render;
		},
	},
});
