/** The coachbuilt van body, with a rolled roof, pressed panels and two independently hinged rear doors. */
import {
	block,
	boxed,
	cornered,
	plate,
	post,
	rounds,
	type Flat,
} from "../solid";
import { eachDoor, type Bench } from "./older";
import { box, set } from "./panels";

const back = -2.162;
const nose = 0.049;
const half = 0.812;
const floor = 0.553;
const eaves = 2.016;

/** A bead pressed up out of a panel. The panel itself closes the middle. */
function bead(wide: number, high: number, detail: number) {
	const lip = box();
	boxed(
		lip,
		cornered(wide, high, 0.069, detail ? 5 : 2),
		rounds(
			[
				[0, -0.004],
				[0, 0.009, 0.005],
				[-0.016, 0.016, 0.006],
				[-0.035, -0.003],
			],
			detail ? 2 : 1,
		),
		{ open: "both" },
	);
	return lip;
}

export function deliveryBox(
	{ add, pair, joints }: Bench,
	axle: number,
	extra: number,
	detail: number,
) {
	const [side, roof, cap, frame, boards] = [box(), box(), box(), box(), box()];
	const middle = (back + nose) / 2;
	// Cut the wheel opening through the side, then close it from within the load space.
	const aft = axle - 0.53 - extra;
	const arch: Flat[] = Array.from({ length: 17 }, (_, i) => {
		const a = (Math.PI * i) / 16;
		return [
			axle - (0.53 + (i < 8 ? extra : 0)) * Math.cos(a),
			0.385 + 0.514 * Math.sin(a),
		];
	});
	const edge: Flat[] = [
		[back, floor],
		[aft, floor],
		...arch.slice(2, -2),
		[axle + 0.53, floor],
		[nose, floor],
		[nose, eaves],
		[back, eaves],
	];
	plate(side, edge, "x", [half - 0.038, half]);
	block(frame, [0.516, 0.511, aft - 0.03], [0.56, 0.953, axle + 0.56], 0.009);
	block(
		frame,
		[0.53, 0.93, aft - 0.03],
		[half - 0.025, 0.966, axle + 0.56],
		0.009,
	);
	for (const z of [aft - 0.03, axle + 0.535])
		block(frame, [0.523, 0.511, z], [half - 0.023, 0.942, z + 0.025], 0.006);
	for (const z of [back, nose - 0.066])
		block(
			side,
			[half - 0.063, floor, z],
			[half + 0.01, eaves, z + 0.066],
			0.009,
		);
	for (const [a, b] of [
		[back, aft],
		[axle + 0.53, nose],
	] as const) {
		block(frame, [0.51, 0.48, a], [half, 0.566, b], 0.007);
		block(boards, [0.5, 0.566, a], [half - 0.025, 0.592, b], 0);
	}
	for (let i = 0; i < 5; i++)
		block(
			boards,
			[0.002 + i * 0.104, 0.541, back],
			[0.102 + i * 0.104, 0.592, nose],
			0.002,
		);
	block(frame, [0, 0.44, back], [0.523, 0.548, nose], 0, ["-x"]);
	block(
		cap,
		[-half + 0.04, floor, nose - 0.034],
		[half - 0.04, eaves, nose],
		0.008,
	);
	// Rounded roof with its own drip rail, continuous around all four corners.
	boxed(
		roof,
		(inset) =>
			cornered(
				1.672 - 2 * inset,
				nose - back + 0.038 - 2 * inset,
				0.086 - inset * 0.24,
				detail ? 6 : 3,
			)(0),
		rounds(
			[
				[-0.034, eaves - 0.022],
				[0, eaves - 0.018, 0.006],
				[0, eaves + 0.009, 0.005],
				[-0.012, eaves + 0.015],
				[-0.026, 2.098, 0.079],
				[-0.111, 2.175, 0.062],
				[-0.221, 2.18],
			],
			detail ? 3 : 1,
		),
	);
	set(cap, roof, [0, 0, middle], [0, 1, 0]);
	set(
		side,
		bead(1.964, 0.874, detail),
		[half, 1.487, middle],
		[1, 0, 0],
		[0, 1, 0],
	);
	const trim = box();
	block(
		trim,
		[half - 0.006, 0.984, back + 0.056],
		[half + 0.016, 1.011, nose - 0.056],
		0.005,
	);
	block(
		trim,
		[half - 0.002, 1.956, back + 0.056],
		[half + 0.008, 1.968, nose - 0.056],
		0.002,
	);
	pair("box sides", "paint", side);
	pair("box rails", "chrome", trim);
	add("box roof and headboard", "paint", cap);
	pair("box frame", "trim", frame);
	pair("plank floor", "wood", boards);

	const [door, irons, pins, latch] = [box(), box(), box(), box()];
	block(
		door,
		[0.004, 0.599, back - 0.007],
		[0.746, eaves - 0.024, back + 0.038],
		0.009,
	);
	for (const [y, h] of [
		[1.503, 0.824],
		[0.839, 0.365],
	] as const)
		set(
			door,
			bead(0.635, h, detail),
			[0.374, y, back - 0.007],
			[0, 0, -1],
			[0, 1, 0],
		);
	const pin = back - 0.036;
	for (const y of [0.823, 1.747]) {
		block(irons, [0.559, y - 0.018, pin], [0.754, y + 0.018, back], 0.004);
		block(
			pins,
			[0.751, y - 0.022, pin],
			[0.804, y + 0.022, back + 0.006],
			0.004,
		);
		post(pins, [0.753, y - 0.05, pin], [0.753, y + 0.05, pin], [0.028, 0.028], {
			sides: 8,
		});
	}
	post(
		latch,
		[0.063, 1.008, back],
		[0.063, 1.008, back - 0.06],
		[0.048, 0.035],
		{ sides: 10 },
	);
	block(
		latch,
		[0.043, 0.999, back - 0.07],
		[0.206, 1.021, back - 0.045],
		0.007,
	);
	eachDoor(add, "cargo door", "paint", door, "cargo");
	eachDoor(add, "hinges", "steel", irons, "cargo");
	add("latch", "chrome", latch, "cargo.L");
	pair("hinge pins", "steel", pins);
	for (const s of [1, -1])
		joints.push({
			name: s > 0 ? "cargo.L" : "cargo.R",
			at: [0.753 * s, 1.23, pin],
			about: [0, -s, 0],
			most: Math.PI / 2,
		});
	const [ring, light] = [box(), box()];
	post(
		ring,
		[0.68, 0.53, back + 0.014],
		[0.68, 0.53, back - 0.03],
		[0.118, 0.112],
		{ sides: 16 },
	);
	post(
		light,
		[0.68, 0.53, back - 0.03],
		[0.68, 0.53, back - 0.046],
		[0.093, 0.083],
		{ sides: 16 },
	);
	pair("tail rings", "chrome", ring);
	pair("tail lamps", "red", light);
}
