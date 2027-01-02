import * as T from "three";
import {
	block,
	meshOf,
	plate,
	solid,
	type Flat,
	type Mesh,
} from "../../../src/algorithms/solid";
import { roomAlbedo, type RoomStuff } from "../../../src/parts/rooms/kinds";
import { buildRoom, planRoom, type Planned } from "../../../src/rooms";
import { bigscreen } from "../../../src/things/bigscreen";
import { chair } from "../../../src/things/chair";
import { deskmic } from "../../../src/things/deskmic";
import { fence } from "../../../src/things/fence";
import { laptop } from "../../../src/things/laptop";
import { letter } from "../../../src/things/letter";
import { monitor } from "../../../src/things/monitor";
import { pen } from "../../../src/things/pen";
import { table } from "../../../src/things/table";
import type { Thing } from "../../../src/things/kit/thing";
import { mesh } from "./shapes";

type V = [number, number, number];
const pi = Math.PI;
export const seatHeight = 0.42;
export type Place = { x: number; y: number; z: number; angle: number };
const palette: Partial<Record<RoomStuff, number>> = {
	"carpet-floor": 0x527575,
	"cream-wall": 0xe4d8be,
	"timber-wall": 0xa77a53,
	"nap-blue": 0x315a60,
	"brown-leather": 0x5c3830,
	"lit-dark": 0x244664,
	pane: 0xc2dfeb,
};
export function group(parent: T.Group, position: V, angle = 0, name = "") {
	const g = new T.Group();
	g.name = name;
	g.position.set(...position);
	g.rotation.y = angle;
	parent.add(g);
	return g;
}
// Metre-scale grain stays aligned to the board, including where the room turns a wall.
function surface(g: T.Group, shape: Mesh, stuff: RoomStuff, name: string) {
	const color = palette[stuff] ?? new T.Color(...roomAlbedo(stuff)).getHex();
	const m = mesh(shape, color);
	m.name = name;
	const mat = m.material;
	if (stuff === "pane" || stuff.startsWith("lit-")) {
		mat.emissive.copy(mat.color).multiplyScalar(stuff === "lit-red" ? 1 : 0.36);
	}
	if (/^(oak|walnut|timber-wall)/.test(stuff)) {
		const axis =
			stuff.endsWith("-up") || stuff === "timber-wall"
				? 1
				: stuff.endsWith("-in")
					? 2
					: 0;
		const coords = shape.extra?.on?.data ?? shape.position;
		const uv = new Float32Array((coords.length / 3) * 2);
		for (let i = 0, j = 0; i < coords.length; i += 3) {
			uv[j++] = coords[i + axis]!;
			uv[j++] = coords[i + ((axis + 1) % 3)]! + coords[i + ((axis + 2) % 3)]!;
		}
		m.geometry.setAttribute("grain", new T.BufferAttribute(uv, 2));
		mat.onBeforeCompile = (s) => {
			s.vertexShader =
				"attribute vec2 grain; varying vec2 wood;\n" +
				s.vertexShader.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nwood=grain;",
				);
			s.fragmentShader =
				"varying vec2 wood;\n" +
				s.fragmentShader.replace(
					"#include <color_fragment>",
					`#include <color_fragment>
				float t = wood.y * 83. + 1.5*sin(wood.x*3.+wood.y*9.) + .4*sin(wood.x*7.);
				float line = (.034*sin(t) + .024*sin(2.35*t+.3) + .03*sin(t*.28)) / (1. + fwidth(t));
				diffuseColor.rgb *= 1. + line;
			`,
				);
		};
	}
	g.add(m);
	return m;
}
export function furnish(g: T.Group, item: Thing) {
	for (const p of item.parts) surface(g, p.shape, p.stuff, p.name);
	return g;
}
function fit(g: T.Group, name: string, item: Thing, at: V, angle = 0) {
	return furnish(group(g, at, angle, name), item);
}
function boards(
	g: T.Group,
	name: string,
	stuff: RoomStuff,
	parts: [V, V, number?][],
) {
	const out = solid();
	for (const [a, b, bevel] of parts) block(out, a, b, bevel ?? 0.004);
	return surface(g, meshOf(out), stuff, name);
}

function interior(body: T.Group) {
	const plan = planRoom({
		style: "office",
		wide: 11,
		deep: 10,
		high: 4,
		windows: 0,
		doors: 0,
		lamps: 6,
		lamp: "tube",
		filing: "none",
		wallStuff: "cream-wall",
		dado: "timber-wall",
		dadoHigh: 1.35,
		crown: "yes",
		trimStuff: "walnut",
		skirting: 0.12,
		casing: 0.075,
	});
	const side = (sign: number): Planned["walls"][number] => {
		const openings: Planned["walls"][number]["openings"][number][] = [
			{
				is: "window",
				head: "flat",
				kind: "fixed",
				at: 5,
				wide: 2.55,
				high: 1.5,
				low: 1.87,
				blind: 0.64,
				stuff: "oak",
			},
			{
				is: "door",
				head: "flat",
				kind: "double",
				at: 5 + sign * 3.4,
				wide: 1.65,
				high: 2.32,
				low: 0,
				stuff: "walnut",
			},
		];
		return { openings: openings.sort((a, b) => a.at - b.at) };
	};
	const room = buildRoom({
		...plan,
		lamps: plan.lamps.map((lamp) => ({ ...lamp, drop: 0.18 })),
		walls: [
			{
				openings: [-1, 1].map((sign) => ({
					is: "door",
					head: "flat",
					kind: "flush",
					at: 5.5 + sign * 4.54,
					wide: 1,
					high: 2.11,
					low: benchHeight,
					stuff: "walnut",
				})),
			},
			side(1),
			plan.walls[2]!,
			side(-1),
		],
	});
	const front = group(body, [0, 0, 0], 0, "gallery-wall");
	const shell = group(body, [0, 0, 0], 0, "court-interior");
	for (const p of room.pieces) {
		if (p.role === "unseen") continue;
		const inside = p.near || p.name === "ceiling" || p.name.startsWith("lamp-");
		const m = surface(inside ? front : shell, p.shape, p.stuff, p.name);
		if (p.role === "wall") m.material.side = T.FrontSide;
	}
	// The acoustic wood lining behind the judges is clear of the staff doors.
	const slats: [V, V, number][] = [];
	for (let i = -34; i <= 34; i++) {
		const x = i * 0.108;
		slats.push([[x - 0.051, 1.35, -4.999], [x + 0.051, 3.48, -4.958], 0.003]);
	}
	boards(shell, "rear-panels", "oak-up", slats);
	boards(shell, "cornice", "walnut", [
		[
			[-3.75, 3.46, -5],
			[3.75, 3.54, -4.91],
		],
		[
			[-3.75, 1.32, -5],
			[3.75, 1.39, -4.91],
		],
	]);
	const screens = bigscreen({ inches: 65, stands: "wall", shows: "text" });
	for (const sign of [-1, 1])
		fit(
			shell,
			"wall-display",
			screens,
			[sign * 5.456, 1.72, -2.55],
			(-sign * pi) / 2,
		);
	return front;
}

export const benchHeight = 0.35;
const radius = 10.2,
	centre = radius - 4.05,
	pitch = 0.095;
export function judgePlace(i: number): Place {
	const a = i * pitch;
	return {
		x: radius * Math.sin(a),
		y: benchHeight,
		z: centre - radius * Math.cos(a),
		angle: -a,
	};
}
export function daisEdge(x: number) {
	return centre - Math.sqrt((radius - 1.23) ** 2 - x * x);
}

const top = 0.76;
function tribunal(body: T.Group, speaker: string) {
	const g = group(body, [0, 0, 0], 0, "law-bench");
	// A continuous deck, two equal rises, and a tread along the entire curved edge.
	const points = (n: number, at: (u: number) => Flat) =>
		Array.from({ length: n + 1 }, (_, i) => at((2 * i) / n - 1));
	function level(
		name: string,
		stuff: RoomStuff,
		depth: number,
		lower: number,
		upper: number,
	) {
		const outline = points(48, (u) => [u * 5.46, daisEdge(u * 5.46) + depth]);
		const part = solid();
		plate(part, [...outline, [5.46, -4.999], [-5.46, -4.999]], "y", [
			lower,
			upper,
		]);
		surface(g, meshOf(part), stuff, name);
	}
	level("lower-step", "walnut", 0.295, 0.001, 0.155);
	level("tread", "oak", 0.31, 0.155, 0.175);
	level("dais", "walnut", 0, 0.175, benchHeight - 0.017);
	level("deck", "carpet-floor", 0.012, benchHeight - 0.017, benchHeight);
	const ring = (r: number, from: number, to: number, n: number) =>
		points(n, (u) => {
			const a = from + ((to - from) * (u + 1)) / 2;
			return [Math.sin(a) * r, centre - Math.cos(a) * r];
		});
	const edge = 4.5 * pitch;
	function strip(
		name: string,
		stuff: RoomStuff,
		z: number,
		depth: number,
		y: number,
		height: number,
	) {
		const shape = solid();
		plate(
			shape,
			[
				...ring(radius - z, -edge, edge, 45),
				...ring(radius - z + depth, edge, -edge, 45),
			],
			"y",
			[benchHeight + y, benchHeight + y + height],
		);
		surface(g, meshOf(shape), stuff, name);
	}
	strip("base", "walnut", 1.08, 0.22, 0, 0.094);
	strip("bench-front", "oak", 1.06, 0.1, 0.094, 0.61);
	strip("rail", "walnut", 1.09, 0.13, 0.65, 0.06);
	strip("lip", "walnut", 1.125, 0.675, 0.7, 0.038);
	strip("arc-top", "oak", 1.135, 0.696, 0.738, top - 0.738);
	strip("edge", "walnut", 1.1, 0.045, top, 0.09);
	for (let i = -4.5; i <= 4.5; i++) {
		const a = i * pitch;
		const r = radius - 1.063;
		const stile = group(
			g,
			[r * Math.sin(a), benchHeight, centre - r * Math.cos(a)],
			-a,
		);
		boards(stile, "upright", "walnut-up", [
			[
				[-0.022, 0.087, -0.048],
				[0.022, 0.675, 0.021],
			],
		]);
	}
	const display = monitor({
		kind: "slim",
		inches: 15,
		stands: "foot",
		up: 0.05,
		tilt: 15,
		shows: "text",
		lights: "none",
	});
	for (let i = -4; i <= 4; i++) {
		const { x, y, z, angle } = judgePlace(i);
		const desk = group(g, [x, y + top, z], angle, "judge-station");
		const id = i === 0 ? "judge" : Math.abs(i) === 1 ? "associates" : "lay";
		fit(desk, "bench-monitor", display, [0.179, 0, 0.936], pi);
		fit(
			desk,
			"notes",
			letter({ wide: 0.182, deep: 0.25 }),
			[-0.075, 0, 0.65],
			pi,
		);
		sound(desk, -0.257, 0.835, id === speaker, -0.36);
	}
}
function sound(g: T.Group, x: number, z: number, on: boolean, turn: number) {
	fit(
		g,
		"microphone",
		deskmic({ live: on ? "yes" : "no" }),
		[x, 0, z],
		pi + turn,
	);
}
function worktop(
	body: T.Group,
	x: number,
	z: number,
	width: number,
	angle: number,
	name: string,
) {
	const desk = group(body, [x, 0, z], angle, name);
	furnish(
		desk,
		table({
			wide: width,
			high: top,
			deep: 0.68,
			wood: "oak",
			stands: "panels",
			trim: "moulded",
			thickness: 1.45,
		}),
	);
	const w = width / 2 - 0.07;
	boards(desk, "apron", "oak", [
		[
			[-w, 0.076, 0.263],
			[w, 0.724, 0.305],
		],
	]);
	boards(desk, "frame", "walnut", [
		[
			[-w, 0.07, 0.257],
			[w, 0.139, 0.319],
		],
		[
			[-w, 0.63, 0.255],
			[w, 0.719, 0.32],
		],
		[
			[-w, 0.132, 0.303],
			[-w + 0.052, 0.64, 0.315],
		],
		[
			[w - 0.052, 0.132, 0.303],
			[w, 0.64, 0.315],
		],
	]);
	return group(desk, [0, top, 0]);
}
function workspaces(body: T.Group, speaker: string) {
	const computer = laptop({
		kind: "business",
		inches: 14,
		shows: "text",
		open: 104,
	});
	const clerk = worktop(body, 0, -1.42, 1.56, 0, "clerk-desk");
	fit(clerk, "laptop", computer, [0.1, 0, -0.085], pi);
	fit(clerk, "record", letter(), [-0.262, 0, -0.075], pi);
	sound(clerk, 0.43, 0.11, speaker === "clerk", 0.51);
	for (const sign of [-1, 1]) {
		const id = sign < 0 ? "prosecutor" : "counsel";
		const desk = worktop(
			body,
			sign * 2.65,
			0.15,
			2.54,
			(-sign * pi) / 2,
			id + "-desk",
		);
		const at = sign < 0 ? 0 : -0.49;
		fit(desk, "laptop", computer, [at - 0.19, 0, 0.037], pi);
		fit(desk, "record", letter({ says: "lines" }), [at + 0.176, 0, -0.074], pi);
		fit(desk, "pen", pen(), [at + 0.32, 0, -0.074], pi / 2);
		sound(desk, at + 0.215, 0.18, speaker === id, 0.35);
		if (sign > 0) sound(desk, 0.66, 0.16, speaker === "defendant", 0.32);
	}
	const witness = worktop(body, 0, 0.41, 1.26, pi, "witness-stand");
	const screen = monitor({
		kind: "slim",
		inches: 14,
		tilt: 0,
		stands: "none",
		shows: "text",
		lights: "none",
	});
	fit(witness, "pen-display", screen, [0, 0.019, -0.24], pi).rotation.x =
		pi / 2;
	fit(witness, "pen", pen(), [-0.216, 0, -0.14], 1.46);
	sound(witness, 0.266, -0.078, speaker === "witness", 0.38);
}
export const galleryRows = [
	{ z: 3.18, fixed: [-2.97, -2.06, 2.07, 3, 3.75] },
	{ z: 4.46, fixed: [-1.7, 2.08, 3.57] },
] as const;
function gallery(body: T.Group) {
	const barrier = fence({ kind: "laths", wide: 2.438, high: 0.855 });
	for (const sign of [-1, 1]) {
		const g = group(body, [0, 0, 0], sign < 0 ? pi : 0);
		for (let i = 0; i < 2; i++)
			fit(g, "gallery-rail", barrier, [
				0.61 + (i + 0.5) * 2.438,
				0,
				sign * 2.32,
			]);
		boards(g, "handrail", "walnut", [
			[
				[0.585, 0.849, sign * 2.32 - 0.066],
				[5.49, 0.909, sign * 2.32 + 0.066],
				0.012,
			],
		]);
	}
	const row = chair({
		wide: 1.87,
		seat: seatHeight,
		deep: 0.46,
		back: "padded",
		top: "padded",
		wood: "walnut",
		rise: 0.46,
		cover: "nap-blue",
		stands: "panels",
	});
	for (const { z } of galleryRows)
		for (const x of [-3.48, -1.565, 1.565, 3.48])
			fit(body, "gallery-bench", row, [x, 0, z], pi);
}
export function room(body: T.Group, speaker: string, western = false) {
	const front = western ? group(body, [0, 0, 0], 0, "sky") : interior(body);
	tribunal(body, speaker);
	workspaces(body, speaker);
	gallery(body);
	return front;
}
export function seatOf(id: string) {
	// The officer and the visitors share the gallery benches.
	if (id === "guard" || id === "audience" || id.startsWith("guest")) return;
	const judge = id === "judge",
		court = judge || id === "associates",
		high = court || id === "lay";
	return chair({
		seat: seatHeight,
		wide: judge ? 0.655 : high ? 0.575 : 0.55,
		deep: 0.49,
		top: "padded",
		back: "padded",
		rise: judge ? 0.725 : high ? 0.59 : 0.52,
		arms: high ? "wood" : "none",
		wood: "walnut",
		cover: court ? "brown-leather" : "nap-blue",
	});
}
