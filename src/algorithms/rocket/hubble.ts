import { solarPanel } from "./solar";
import type { V } from "../solid";
import { about, add } from "../vector";
import { Kit, circle, pi, radial, skin, tau } from "./kit";

const axis: V = [1, 0, 0];
const hinge: V = [0, 13.2, -1.62];
const opening = 1.84;

function aperture(k: Kit) {
	// The protective door rests open. Its pivot is at the back edge of the tube.
	const door = new Kit(k.detail);
	door.can("pearl", 1.61, -0.034, 0.058);
	door.can("tile", 1.53, -0.071, -0.031);
	door.rim("bright", 1.64, -0.072, 0.173, 0.07);
	for (const a of circle(k.detail ? 12 : 6)) {
		door.rod("alloy", radial(0.26, a, 0.075), radial(1.58, a, 0.075), 0.06);
		if (k.detail)
			door.rod(
				"graphite",
				radial(0.22, a, -0.074),
				radial(1.46, a, -0.074),
				0.03,
			);
	}
	door.can("satin", 0.28, 0.044, 0.105);
	door.transform((p) => about(axis, -opening, add(p, [0, 0, 1.62])));
	k.put("door", door.surfaces(), hinge, 0, { hinge: axis, turn: opening });
	k.rod("dark", [-0.58, 13.2, -1.62], [0.58, 13.2, -1.62], 0.19);
	for (const s of [-1, 1]) {
		k.box("steel", [s * 0.33, 12.87, -1.72], [s * 0.51, 13.23, -1.41]);
		k.rod("bright", [s * 0.06, 13.2, -1.62], [s * 0.27, 13.2, -1.62], 0.23);
	}

	// Recessed mirror, secondary spider and a stack of baffles.
	const tube = new Kit(k.detail);
	skin(
		tube.get("steel"),
		[
			[1.56, 5.87],
			[1.56, 13.08],
		],
		0,
		tau,
		k.sides,
	);
	tube.rim("black", 1.545, 5.86, 7.25, 0.055);
	tube.rim("bright", 1.625, 12.99, 0.115, 0.17);
	tube.can("tile", 1.54, 5.82, 5.91);
	tube.can("alloy", 1.2, 5.9, 5.98);
	tube.can("black", 0.32, 5.96, 6.72, 0.21);
	for (let i = 0; i < (k.detail ? 9 : 4); i++)
		tube.rim("tile", 1.505, 12.73 - i * (k.detail ? 0.63 : 1.27), 0.04, 0.16);
	tube.can("dark", 0.29, 10.67, 11.09, 0.24);
	for (const a of circle(4, pi / 4))
		tube.rod("graphite", radial(0.22, a, 10.95), radial(1.51, a, 10.94), 0.038);
	for (const y of [6.42, 7.51, 9.22, 10.92, 12.84]) {
		tube.rim("satin", 1.59, y, 0.082, 0.055);
		if (k.detail) tube.rim("bright", 1.603, y + 0.063, 0.025, 0.056);
	}
	if (k.detail)
		for (const a of circle(16)) {
			tube.rod("alloy", radial(1.562, a, 6.05), radial(1.562, a, 13), 0.026);
			for (const y of [6.53, 9.31, 11.02])
				tube.patch("satin", 1.571, a + 0.025, a + 0.102, y, y + 0.14);
		}
	k.put("tube", tube.surfaces());
}

// The two rigid SA3 leaves meet along the drive shaft. Their separate
// hinge lines leave room for both frames when folded face to face.
function array(k: Kit) {
	const mast = new Kit(k.detail);
	mast.rod("dark", [1.56, 0, 0], [4.12, 0, 0], 0.154);
	mast.rod("gold", [0, 0, 0], [0.53, 0, 0], 0.25);
	mast.rod("satin", [0.51, 0, 0], [1.6, 0, 0], 0.116);
	for (const x of [0.55, 1.4, 1.58, 2.78, 3.96])
		mast.rod("bright", [x - 0.045, 0, 0], [x + 0.045, 0, 0], 0.202);
	const n = [5, 15, 30][k.detail]!;
	const face = {
		columns: [n, 0.012, 0.024 / n],
		rows: [n, 0.009, 0.018 / n],
		cell: (_i: number, j: number) => (j % 5 === 0 ? "cell" : "solar"),
		wire: (i: number) => (i % (n / 5) === 0 ? "brass" : "graphite"),
	} as const;
	const leaves = ([-1, 1] as const).map((sign) => {
		const panel = new Kit(k.detail);
		solarPanel(
			panel,
			"graphite",
			[1.57, sign * 0.055, -0.036],
			[4.04, sign * 3.42, 0.036],
			2,
			face,
			face,
		);
		for (const x of [1.55, 4.06])
			panel.rod("alloy", [x, 0, 0], [x, sign * 3.44, 0], 0.067);
		for (const y of [0.034, 3.435])
			panel.rod("bright", [1.54, y * sign, 0], [4.07, y * sign, 0], 0.072);
		for (const x of [1.58, 2.78, 3.96]) {
			mast.rod("steel", [x, 0, 0], [x, sign * 0.12, 0], 0.095);
			panel.rod("brass", [x - 0.075, 0, 0], [x + 0.075, 0, 0], 0.11);
		}
		return { sign, mesh: panel.surfaces() };
	});
	const support = mast.surfaces();
	for (const s of [-1, 1]) {
		const name = s < 0 ? "solar-left" : "solar-right";
		k.box("pearl", [s * 1.83, 4.85, -0.31], [s * 2.24, 5.52, 0.31], 0.042);
		k.rod("satin", [s * 2.15, 5.18, 0], [s * 2.33, 5.18, 0], 0.42);
		k.put(name, support, [s * 2.28, 5.18, 0], s < 0 ? pi : 0, {
			hinge: axis,
			turn: (s * pi) / 2,
		});
		for (const { sign, mesh } of leaves) {
			k.put(
				name + (sign < 0 ? "-lower" : "-upper"),
				mesh,
				[0, sign * 0.12, 0],
				0,
				{ hinge: axis, turn: (sign * s * pi) / 2 },
				undefined,
				name,
			);
		}
	}
}

function aerials(k: Kit) {
	const dish = new Kit(k.detail);
	dish.lathe("ivory", [
		[0, 0],
		[0.34, 0.043],
		[0.64, 0.16],
		[0.64, 0.2],
		[0.34, 0.086],
		[0, 0.042],
	]);
	dish.can("dark", 0.11, -0.16, 0.033);
	dish.can("pearl", 0.044, 0.02, 0.42);
	dish.can("tile", 0.087, 0.4, 0.49);
	for (const a of circle(3))
		dish.rod("satin", radial(0.46, a, 0.12), [0, 0.39, 0], 0.025);
	dish.transform((p) => about(axis, pi * 0.37, p));
	const arm = new Kit(k.detail);
	const end: V = [0, 1.69, 2.64];
	for (const x of [-0.2, 0.2]) {
		arm.rod("steel", [x, 0, 0], end, 0.092);
		arm.rod("satin", [x, 0.42, 0.63], [0, 0.98, 1.54], 0.095);
	}
	arm.rod("graphite", [-0.14, 1.69, 2.64], [0.14, 1.69, 2.64], 0.29);
	const mast = arm.surfaces(),
		mesh = dish.surfaces();
	for (const s of [-1, 1]) {
		const side = s < 0 ? "back" : "front";
		k.box("tile", [-0.27, 3.42, s * 1.95], [0.27, 4.02, s * 2.27], 0.06);
		k.rod("alloy", [-0.33, 3.74, s * 2.16], [0.33, 3.74, s * 2.16], 0.21);
		k.put("boom-" + side, mast, [0, 3.74, s * 2.16], s < 0 ? pi : 0, {
			hinge: axis,
			turn: -0.93,
		});
		// Keep the dish facing away from the tube as its arm comes alongside.
		k.put(
			"antenna-" + side,
			mesh,
			end,
			0,
			{ hinge: axis, turn: 0.93 + pi * 0.13, follow: true },
			undefined,
			"boom-" + side,
		);
	}
}

export function hubble(k: Kit) {
	k.rim("alloy", 1.63, 0, 0.33, 0.22);
	k.can("dark", 2, 0.23, 6.04);
	k.can("satin", 2.084, 5.93, 6.29, 1.58);
	for (const y of [0.24, 1.97, 3.21, 5.9]) k.rim("bright", 2.1, y, 0.105, 0.13);
	for (const [i, a] of circle(16).entries()) {
		for (const [j, [low, high]] of (
			[
				[0.36, 1.95],
				[2.09, 3.19],
				[3.34, 5.86],
			] as const
		).entries()) {
			const r = 2.066;
			k.patch(
				j === 2 ? (i % 3 ? "pearl" : "ivory") : i % 4 ? "steel" : "satin",
				r,
				a - 0.182,
				a + 0.182,
				low,
				high,
			);
			if (!k.detail) continue;
			k.rod(
				"alloy",
				radial(r, a + pi / 16, low),
				radial(r, a + pi / 16, high),
				0.043,
			);
			for (const y of [low + 0.13, high - 0.13]) {
				const p = radial(2.13, a - 0.081, y),
					q = radial(2.13, a + 0.081, y);
				k.rod("gold", p, q, 0.036);
				for (const [angle, end] of [
					[a - 0.081, p],
					[a + 0.081, q],
				] as const)
					k.rod("dark", radial(2, angle, y), end, 0.052);
			}
			if (j === 2)
				for (let l = 0; l < 4; l++)
					k.patch(
						"satin",
						2.08,
						a - 0.118,
						a + 0.118,
						3.75 + l * 0.13,
						3.81 + l * 0.13,
					);
		}
	}
	array(k);
	aerials(k);
	aperture(k);
}
