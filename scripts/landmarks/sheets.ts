import {
	landmarkNames,
	type LandmarkName,
} from "../../src/algorithms/landmark";
import type { View } from "./look-page";

export type Sheet = {
	cells: {
		name: LandmarkName;
		changes?: Record<string, string | number>;
		called?: string;
		view?: View;
	}[];
	across: number;
	size?: [number, number];
};
export const sheets: Record<string, Sheet> = {
	washington: {
		across: 2,
		size: [720, 430],
		cells: [
			{
				name: "white-house",
				view: { yaw: 8, up: 6, far: 0.74, aim: [0, 0.45, 0] },
			},
			{
				name: "white-house",
				view: { yaw: 204, up: 7, far: 0.81, aim: [0, 0.45, 0] },
			},
			{ name: "pentagon", view: { yaw: -12, up: 68, far: 0.94 } },
			{
				name: "pentagon",
				view: { yaw: 50, up: 2, far: 0.18, aim: [0, 0.36, 0.39] },
			},
		],
	},
	all: { across: 4, cells: landmarkNames.map((name) => ({ name })) },
	coarse: {
		across: 4,
		cells: landmarkNames.map((name) => ({ name, view: { detail: 0 } })),
	},
	night: {
		across: 4,
		cells: landmarkNames.map((name) => ({ name, view: { night: true } })),
	},
	temples: {
		across: 3,
		cells: [
			{ name: "greek-temple", called: "doric" },
			{
				name: "greek-temple",
				changes: { order: "ionic", columns: 8 },
				called: "ionic, 8 columns",
			},
			{
				name: "greek-temple",
				changes: { ruin: 0.45, stone: "limestone" },
				called: "ruin 0.45",
			},
			{ name: "roman-temple", called: "corinthian" },
			{
				name: "roman-temple",
				changes: { order: "ionic", columns: 4, porch: 2, flank: 4 },
				called: "ionic, 4 columns",
			},
			{ name: "roman-temple", changes: { ruin: 0.8 }, called: "ruin 0.8" },
			{ name: "egyptian-temple" },
			{
				name: "egyptian-temple",
				changes: { court: 0, hall: 0, paint: "none" },
				called: "gate alone",
			},
			{
				name: "egyptian-temple",
				changes: { paint: "fresh" },
				view: { yaw: 40, up: 38, far: 0.9 },
				called: "fresh",
			},
		],
	},
	churches: {
		across: 3,
		cells: [
			{ name: "village-church", called: "spire" },
			{
				name: "village-church",
				changes: {
					top: "battlements",
					stone: "honey",
					clock: "yes",
					roof: "clay",
				},
				called: "battlements",
			},
			{
				name: "village-church",
				changes: { top: "saddle", stone: "red", porch: "no", tower: 18 },
				called: "saddle",
			},
			{ name: "boarded-church", called: "white" },
			{
				name: "boarded-church",
				changes: { windows: "round", shutters: "yes", long: 22 },
				called: "round windows",
			},
			{
				name: "boarded-church",
				changes: { paint: "old", windows: "flat", steeple: 19 },
				called: "old paint",
			},
			{ name: "cathedral" },
			{
				name: "cathedral",
				changes: { spires: 2, stone: "grey" },
				view: { yaw: 12, up: 6 },
				called: "two spires",
			},
			{ name: "cathedral", view: { yaw: 150, up: 16 }, called: "from behind" },
		],
	},
	backs: {
		across: 4,
		cells: [
			[32, 14],
			[212, 30],
			[-60, -8],
			[150, 3],
		].flatMap(([yaw, up]) =>
			landmarkNames.map((name) => ({
				name,
				view: { yaw, up, far: 0.8, backs: true, detail: 1 as const },
			})),
		),
	},
	open: {
		across: 3,
		size: [720, 480],
		cells: [
			{
				name: "cathedral",
				view: { yaw: 60, up: 25, far: 0.25, aim: [0.2, 0.5, 0.1], backs: true },
			},
			{
				name: "cathedral",
				view: { yaw: 160, up: 30, far: 0.3, aim: [0, 0.5, 0.35], backs: true },
			},
			{
				name: "cathedral",
				view: { yaw: -50, up: 10, far: 0.3, aim: [0, 0.55, 0.45], backs: true },
			},
			{
				name: "castle",
				view: { yaw: 190, up: 35, far: 0.45, aim: [0, 0.2, 0.3], backs: true },
			},
			{
				name: "egyptian-temple",
				view: { yaw: 160, up: 35, far: 0.35, aim: [0, 0.3, 0.4], backs: true },
			},
			{
				name: "tenshu",
				view: { yaw: 200, up: -8, far: 0.45, aim: [0, 0.6, 0], backs: true },
			},
			{
				name: "greek-temple",
				changes: { ruin: 0.5 },
				view: { yaw: 35, up: 40, far: 0.5, backs: true },
			},
			{
				name: "roman-temple",
				changes: { ruin: 0.3 },
				view: { yaw: 150, up: 40, far: 0.6, backs: true },
			},
			{
				name: "castle",
				changes: { roofs: "pointed", shape: "square" },
				view: { yaw: 40, up: 30, far: 0.45, aim: [0.4, 0.4, 0.4], backs: true },
			},
		],
	},
	castles: {
		across: 3,
		cells: [
			{ name: "tenshu", called: "five storeys, white" },
			{
				name: "tenshu",
				changes: {
					look: "black",
					floors: 5,
					base: 7,
					top: 0.62,
					pitch: 0.5,
					high: 32,
				},
				called: "black",
			},
			{
				name: "tenshu",
				changes: {
					look: "wood",
					floors: 3,
					wide: 12,
					deep: 11,
					high: 21,
					base: 5,
					gables: 1,
				},
				called: "three storeys",
			},
			{ name: "castle" },
			{
				name: "castle",
				changes: { shape: "square", keep: "none", between: 0, stone: "honey" },
				called: "square towers",
			},
			{
				name: "castle",
				changes: { roofs: "pointed", keep: "round", stone: "pale", towers: 20 },
				called: "pointed roofs",
			},
			{
				name: "castle",
				view: { yaw: -35, up: 38, far: 0.85 },
				called: "from above",
			},
			{
				name: "castle",
				view: { yaw: 8, up: 2, far: 0.42, aim: [0, 0.22, 0.4] },
				called: "gate",
			},
			{
				name: "tenshu",
				view: { yaw: 25, up: -4, far: 0.5, aim: [0, 0.55, 0.2] },
				called: "eaves",
			},
		],
	},
	near: {
		across: 3,
		size: [720, 480],
		cells: [
			{
				name: "tenshu",
				view: { yaw: 28, up: 8, far: 0.2, aim: [0.1, 0.86, 0] },
				called: "ridge",
			},
			{
				name: "tenshu",
				view: { yaw: 30, up: 4, far: 0.3, aim: [0.2, 0.14, 0.3] },
				called: "stones",
			},
			{
				name: "tenshu",
				changes: { look: "black" },
				view: { yaw: 35, up: 8, far: 0.4, aim: [0, 0.6, 0] },
				called: "black",
			},
			{
				name: "castle",
				view: { yaw: 25, up: 12, far: 0.32, aim: [0.05, 0.45, -0.1] },
				called: "keep",
			},
			{
				name: "egyptian-temple",
				changes: { paint: "fresh" },
				view: { yaw: 22, up: 3, far: 0.32, aim: [0, 0.45, 0.4] },
				called: "fresh paint",
			},
			{
				name: "egyptian-temple",
				view: { yaw: 150, up: 25, far: 0.35, aim: [0, 0.2, 0.05] },
				called: "court",
			},
			{
				name: "boarded-church",
				view: { yaw: 25, up: 3, far: 0.42, aim: [0, 0.28, 0.4] },
				called: "boards",
			},
			{
				name: "cathedral",
				view: { yaw: 60, up: 12, far: 0.28, aim: [0.3, 0.35, 0] },
				called: "arches",
			},
			{
				name: "roman-temple",
				view: { yaw: 18, up: 2, far: 0.55, aim: [0, 0.4, 0.3] },
				called: "porch",
			},
		],
	},
	capitals: {
		across: 3,
		size: [640, 520],
		cells: (["doric", "ionic", "corinthian"] as const).map((order) => ({
			name: "greek-temple",
			changes: { order, columns: 4, flank: 5 },
			called: order,
			view: { yaw: 25, up: -6, far: 0.24, aim: [0.3, 0.68, 0.45] },
		})),
	},
};
