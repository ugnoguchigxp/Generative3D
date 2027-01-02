import { choices, fieldOf } from "../trying/fields";
import { robot } from "./index";
import { robots, robotValues, type Options, type RobotValues } from "./values";
import { studio } from "./view";

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const canvas = el("canvas") as HTMLCanvasElement;
const view = studio(canvas);
const labels: Record<string, string> = {
	idle: "待機",
	walk: "歩く",
	run: "走る",
	wave: "手を振る",
	talk: "話す",
	nod: "うなずく",
};
let index = 0;
let values: Options = {};
let actor = robot();
let action = "idle",
	turn = 0.32,
	up = 0.08,
	second = 0;
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const clip = () => actor.clips.find((c) => c.name === action)!;
function applicable(name: string, { head, sensor, body }: RobotValues) {
	if (name === "taper") return body !== "円筒";
	if (name === "heightHead") return head !== "胴に内蔵";
	if (name === "widthHead") return head !== "胴に内蔵" && head !== "ドーム";
	if (name === "round")
		return sensor === "両目" || head === "独立" || head === "埋め込み";
	return true;
}
function draw() {
	actor.stand(clip().at(second), input("open").valueAsNumber);
	view.draw(actor, turn, up, input("zoom").valueAsNumber);
}
function show() {
	const name = robots[index]?.[0] ?? "読み込み";
	el("model").textContent =
		name + "　" + (values.hand ?? robotValues.hand.usual);
	el("measure").textContent =
		"基準身長 " +
		actor.values.height.toFixed(2) +
		" m　歩行速度 " +
		actor.clips.find((c) => c.name === "walk")!.speed.toFixed(2) +
		" m/s";
	el("code").textContent = JSON.stringify(actor.values, null, 2);
	draw();
}
function build(next: Options) {
	const made = robot(next);
	actor.dispose();
	actor = made;
	values = next;
	show();
}
function refreshFields() {
	const keys = Object.keys(robotValues);
	Array.from(el("values").children).forEach((field, i) => {
		const slider = field.querySelector("input");
		if (slider) slider.disabled = !applicable(keys[i]!, actor.values);
	});
}
function controls() {
	el("values").replaceChildren(
		...Object.entries(robotValues).map(([name, own]) =>
			fieldOf(
				name,
				own,
				{ valueOf: () => own.means, wordOf: (_, word) => word },
				values,
				() => {
					build(values);
					if ("of" in own) refreshFields();
				},
			),
		),
	);
	refreshFields();
	Array.from(el("gallery").children).forEach((button, i) =>
		button.setAttribute("aria-pressed", String(index === i)),
	);
}
function choose(i: number) {
	index = i;
	build({ ...robots[i]![1] });
	controls();
}
view.resize(384, 480);
for (const [i, [name, spec]] of robots.entries()) {
	const one = robot(spec);
	const image = document.createElement("canvas");
	image.width = canvas.width;
	image.height = canvas.height;
	view.draw(one, 0.32, 0.08, 0.94);
	image.getContext("2d")!.drawImage(canvas, 0, 0);
	const button = document.createElement("button");
	button.append(image, name);
	button.onclick = () => choose(i);
	el("gallery").append(button);
	one.dispose();
}
choices(
	"moves",
	actor.clips.map((c) => [c.name, labels[c.name]!]),
	action,
	(what) => {
		action = what;
		second = what === "wave" ? 1 : 0;
		draw();
	},
);
const play = () => {
	el("play").textContent = playing ? "一時停止" : "再生";
};
el("play").onclick = () => {
	playing = !playing;
	play();
};
play();
el("reset").onclick = () => choose(Math.max(index, 0));
el("front").onclick = () => {
	turn = 0;
	up = 0;
	input("zoom").value = "1";
	draw();
};
input("open").oninput = input("zoom").oninput = draw;
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
	if (!canvas.hasPointerCapture(e.pointerId)) return;
	turn += e.movementX * 0.012;
	up = Math.max(-1.3, Math.min(1.3, up + e.movementY * 0.009));
	draw();
};
el("save").onclick = () => {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(
		new Blob([el("code").textContent!], { type: "application/json" }),
	);
	a.download = "robot.json";
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
el("load").onclick = () => input("file").click();
input("file").onchange = async () => {
	const file = input("file").files?.[0];
	if (!file) return;
	try {
		const next = JSON.parse(await file.text());
		if (!next || typeof next !== "object" || Array.isArray(next))
			throw new Error("設定はオブジェクトです");
		const old = index;
		index = -1;
		try {
			build(next);
		} catch (e) {
			index = old;
			throw e;
		}
		controls();
	} catch (e) {
		el("measure").textContent = "読めませんでした　" + String(e);
	}
	input("file").value = "";
};
controls();
show();
new ResizeObserver(() => {
	const factor = Math.min(devicePixelRatio, 2);
	view.resize(
		Math.round(canvas.clientWidth * factor),
		Math.round(canvas.clientHeight * factor),
	);
	draw();
}).observe(canvas);
let last = 0;
function tick(t: number) {
	if (playing && t - last >= 1000 / 30) {
		second = (second + Math.min((t - last) / 1000, 0.1)) % clip().seconds;
		draw();
		last = t;
	}
	requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
