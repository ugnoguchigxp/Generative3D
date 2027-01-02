/** A model as an AI writes them, by hand: a see-saw. No test asks an AI for one. */
import { planForm } from "../../scripts/made/forms";

export const plan = planForm.parse({
	kind: "model",
	title: "シーソーのつり合い",
	says: "支点から遠いほど、同じ重さでも強く回します。",
	core: ["重りの位置で傾きが変わる"],
	shows: ["回す強さの矢印"],
	values: ["重りの位置"],
	expects: [
		{
			change: "重りを遠くへ置く",
			effect: "回す強さが増える",
			sure: "textbook",
		},
		{ change: "板がしなる", effect: "少し下がる", sure: "depends" },
	],
});

/** `way`: what it claims to come of moving the weight away. */
export const seesaw = (way = "up", more = "") => `const G = 9.8;
export const params = {
	far: { label: "重りの位置", unit: "m", min: 0.2, max: 2, step: 0.1, initial: 1 },
	side: { label: "置く側", of: [{ value: "right", label: "右" }, { value: "left", label: "左" }], initial: "right" },
};
export const quantities = {
	turning: { label: "回す強さ", unit: "N·m", digits: 1 },
	weight: { label: "重さ", unit: "N", digits: 1, scale: "force" },
};
export const scales = { force: { unit: "N", reach: 1.5, most: 2.5 } };
export const assumes = ["板はしならない"];
export const camera = { eye: [0, 3, 12], to: [0, 1, 0], fov: 35 };
export const long = 4;
export const looks = [0.5, 1, 2, 3];
export const claims = [{ of: 0, set: { far: 2 }, against: { far: 0.5 }, quantity: "turning", way: "${way}" }];
export function solve(v, t) {
	${more}
	const s = v.side === "right" ? 1 : -1;
	const weight = 10 * G;
	const tilt = -s * Math.min(20, v.far * 10) * Math.min(1, t);
	return { q: { turning: weight * v.far, weight }, s: { tilt, x: s * v.far * 2 } };
}
export function things({ q, s }, t, scaled) {
	const a = (s.tilt * Math.PI) / 180;
	const at = [s.x * Math.cos(a), 1 + s.x * Math.sin(a) + 0.45, 0];
	return {
		caption: "回す強さは {turning} です。",
		things: [
			{ id: "foot", is: "cone", r: 0.5, h: 1, at: [0, 0.5, 0], color: "#777777" },
			{ id: "board", is: "box", size: [8.4, 0.15, 1], at: [0, 1, 0], turn: [0, 0, s.tilt], color: "#c58b4a" },
			{ id: "load", is: "box", size: [0.7, 0.7, 0.7], at, color: "#3366cc" },
			{ id: "pull", is: "arrow", at, dir: [0, -1, 0], of: "weight", value: q.weight, color: "#cc3333" },
			{ is: "label", at: [at[0], at[1] + 0.8, 0], text: "重り" },
			{ is: "label", at: [0, 0.2, 0], text: "支点" },
		],
	};
}`;

/** The same drawn larger. */
export const drawing = `export const scales = { force: { unit: "N", reach: 2, most: 3 } };
export const camera = { eye: [0, 3, 10], to: [0, 1, 0], fov: 35 };
export const looks = [0.5, 1, 2, 3];
export function things({ q, s }, t, scaled) {
	const a = (s.tilt * Math.PI) / 180;
	const at = [s.x * Math.cos(a), 1 + s.x * Math.sin(a) + 0.6, 0];
	return {
		caption: "回す強さは {turning} です。",
		things: [
			{ id: "foot", is: "cone", r: 0.5, h: 1, at: [0, 0.5, 0], color: "#777777" },
			{ id: "board", is: "box", size: [8.4, 0.15, 1], at: [0, 1, 0], turn: [0, 0, s.tilt], color: "#c58b4a" },
			{ id: "load", is: "ball", r: 0.6, at, color: "#3366cc" },
			{ id: "pull", is: "arrow", at, dir: [0, -1, 0], of: "weight", value: q.weight, color: "#cc3333" },
		],
	};
}`;
