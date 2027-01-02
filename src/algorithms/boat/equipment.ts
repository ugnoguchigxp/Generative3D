import type { V } from "../vector";

/** Base at the mounting surface. A moving mesh has its own origin at the bearing. */
type Joint = { pivot: V; axis: V; grip: V };
const x: V = [1, 0, 0],
	y: V = [0, 1, 0],
	z: V = [0, 0, 1];
export const equipment = {
	helm: { pivot: [0, 1.12, -0.16], axis: z, grip: [0.49, 1.12, -0.16] },
	telegraph: { pivot: [0, 1.1, 0], axis: z, grip: [0, 1.46, -0.05] },
	winch: { pivot: [0, 0.52, 0], axis: x, grip: [0, 0.81, 0] },
	valve: { pivot: [0, 1, 0], axis: y, grip: [0.25, 1, 0] },
	davit: { pivot: [0, 2.25, 0], axis: z, grip: [0.95, 2.25, 0] },
	binoculars: { pivot: [0, 1.44, 0], axis: y, grip: [0, 1.44, -0.23] },
	bearing: { pivot: [0, 0, 0], axis: x, grip: [0, 0.16, 0] },
} as const satisfies Record<string, Joint>;
export type Gear = keyof typeof equipment;
export type Fitting = {
	id: string;
	host: string;
	gear: Gear;
	at: V;
	yaw: number;
	angle: number;
};
