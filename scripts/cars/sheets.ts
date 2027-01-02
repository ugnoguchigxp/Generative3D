import { carNames, type CarName } from "../../src/algorithms/car";
import type { View } from "./look-page";

export type Sheet = {
	cells: {
		name: CarName;
		changes?: Record<string, string | number>;
		called?: string;
		view?: View;
	}[];
	across: number;
	size?: [number, number];
};
const all = (view: View): Sheet => ({
	across: 5,
	size: [480, 330],
	cells: carNames.map((name) => ({ name, view })),
});
export const sheets: Record<string, Sheet> = {
	"delivery-doors": {
		across: 2,
		size: [760, 480],
		cells: [
			{
				name: "delivery-truck",
				changes: { paint: "sky", wings: "paint" },
				view: { yaw: 41, up: 15, open: { all: 1 } },
			},
			{
				name: "delivery-truck",
				changes: { paint: "sky", wings: "paint" },
				view: {
					yaw: 164,
					up: 12,
					open: { all: 1 },
					aim: [0, 1.1, -1.15],
					far: 0.76,
				},
			},
			{
				name: "delivery-truck",
				changes: { paint: "wine", long: 4.9 },
				view: { yaw: -53, up: 13, far: 0.63, aim: [0, 0.95, 1.27] },
			},
			{
				name: "delivery-truck",
				changes: { paint: "cream", long: 4, tyre: 0.83 },
				view: { yaw: -139, up: 11, open: { "cargo.R": 0.52 } },
			},
		],
	},
	near: {
		across: 3,
		size: [720, 440],
		cells: [
			{
				name: "beetle",
				view: { yaw: 30, up: 14, far: 0.45, aim: [0, 0.7, 1.2] },
			},
			{
				name: "model-t",
				view: { yaw: 35, up: 8, far: 0.5, aim: [0, 0.8, 1.0] },
			},
			{ name: "jeep", view: { yaw: 35, up: 8, far: 0.5, aim: [0, 0.9, 1.2] } },
			{ name: "bus", view: { yaw: 60, up: 6, far: 0.3, aim: [0.6, 1.3, 4] } },
			{
				name: "school-bus",
				view: { yaw: 40, up: 6, far: 0.32, aim: [0, 1.4, 4] },
			},
			{
				name: "bus",
				view: { yaw: 130, up: 6, far: 0.3, aim: [0.6, 1.1, -4.4] },
			},
		],
	},
	opened: {
		across: 3,
		size: [720, 440],
		cells: [
			{ name: "beetle", view: { yaw: 40, up: 16, open: { all: 1 } } },
			{ name: "toyoda-aa", view: { yaw: 40, up: 16, open: { all: 1 } } },
			{
				name: "model-t",
				changes: { top: "down" },
				view: { yaw: 40, up: 16, open: { all: 1 } },
			},
			{
				name: "jeep",
				changes: { top: "off" },
				view: { yaw: 40, up: 16, open: { all: 1 } },
			},
			{ name: "bus", view: { yaw: 60, up: 10, far: 0.6, open: { all: 1 } } },
			{
				name: "school-bus",
				view: { yaw: -50, up: 12, far: 0.7, open: { all: 1 } },
			},
		],
	},
	coarse: all({ yaw: 38, detail: 0 }),
	front: all({ yaw: 38 }),
	rear: all({ yaw: 142 }),
	side: all({ yaw: 90, up: 2, far: 0.95 }),
	open: all({ yaw: 40, up: 16, open: { all: 1 } }),
};
