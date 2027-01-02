import { bent, plate, type V } from "../solid";
import { sub } from "../vector";
import { blanket, pipe } from "./exterior";
import { circle, Kit, origin, pi, tau, up } from "./kit";
import { putDrum, putHub, putRib, ribLine, wheelForm } from "./rover-wheel";

const axle: V = [1, 0, 0];
function wheel(k: Kit) {
	const tire = new Kit(k.detail);
	putDrum(tire.get("graphite"), tire.get("graphite"), [19, 38, 76][k.detail]!);
	for (let i = 0; i < wheelForm.ribs; i++) putRib(tire.get("tile"), ribLine(i));
	putHub(tire, (own, points, width) => pipe(own, "satin", points, width));
	return tire.surfaces();
}

/**
 * On each side a long arm, `rocker`, swings about the body; it holds the front wheel, and at its other end a short one,
 * `bogie`, with the middle and the rear wheel. Those at the four corners can be steered.
 */
function suspension(k: Kit) {
	const rim = wheel(k);
	for (const s of [-1, 1]) {
		// (It faces +z: its left hand is on the side of +x.)
		const side = s < 0 ? "right" : "left";
		const at = (x: number, y: number, z: number): V => [s * x, y, z];
		const pivot = at(0.82, 0.81, 0.12),
			joint = at(0.886, 0.63, -0.57);
		k.rod("dark", at(0.62, 0.81, 0.12), at(0.94, 0.81, 0.12), 0.246);
		const [rocker, bogie] = [new Kit(k.detail), new Kit(k.detail)];
		rocker.rod("satin", at(0.83, 0.63, -0.57), at(0.964, 0.63, -0.57), 0.18);
		pipe(
			rocker,
			"ivory",
			[at(0.939, 0.583, 1.065), at(0.915, 0.84, 0.74), pivot, joint],
			0.102,
			1,
		);
		pipe(
			bogie,
			"pearl",
			[
				at(0.93, 0.56, -1.04),
				joint,
				at(0.9, 0.52, -0.099),
				at(0.894, 0.25, -0.08),
			],
			0.086,
		);
		bogie.rod("pearl", at(0.84, 0.25, -0.08), at(1, 0.25, -0.08), 0.144);
		bogie.rod("black", at(0.838, 0.25, -0.08), at(0.857, 0.25, -0.08), 0.111);
		if (k.detail) {
			pipe(
				rocker,
				"black",
				[
					at(0.95, 0.63, 1.065),
					at(0.944, 0.9, 0.74),
					at(0.86, 0.87, 0.12),
					at(0.9, 0.696, -0.57),
				],
				0.027,
				2,
			);
			pipe(
				bogie,
				"black",
				[at(0.9, 0.696, -0.57), at(0.93, 0.665, -0.8), at(0.95, 0.618, -1.04)],
				0.027,
				2,
			);
			bogie.rod("dark", at(0.94, 0.63, -0.56), at(0.979, 0.63, -0.56), 0.103);
			rocker.rod("dark", at(0.94, 0.81, 0.12), at(0.979, 0.81, 0.12), 0.103);
		}
		// Each arm lies about its own joint, and is hung there.
		const hung = (own: Kit, about: V) => {
			own.transform((p) => sub(p, about));
			return own.surfaces();
		};
		k.put("rocker-" + side, hung(rocker, pivot), pivot, 0, {
			hinge: axle,
			turn: -0.2,
		});
		k.put(
			"bogie-" + side,
			hung(bogie, joint),
			sub(joint, pivot),
			0,
			{ hinge: axle, turn: -0.3 },
			undefined,
			"rocker-" + side,
		);
		for (const [name, z, parent, about] of [
			["front", 1.065, "rocker-", pivot],
			["middle", -0.08, "bogie-", joint],
			["rear", -1.04, "bogie-", joint],
		] as const) {
			const own = side + "-" + name;
			const hub = at(name === "middle" ? 1.16 : 1.144, 0.25, z);
			let [holder, from] = [parent + side, about];
			if (name !== "middle") {
				const steer = new Kit(k.detail);
				const post = at(0.94, 0.54, z);
				steer.rod("dark", at(0.94, 0.51, z), at(0.94, 0.667, z), 0.136);
				steer.rod("alloy", at(0.92, 0.54, z), at(0.92, 0.23, z), 0.077);
				steer.rod("gold", at(0.94, 0.56, z), at(0.94, 0.62, z), 0.143);
				steer.rod("pearl", at(0.84, 0.25, z), at(1, 0.25, z), 0.144);
				steer.rod("black", at(0.838, 0.25, z), at(0.857, 0.25, z), 0.111);
				k.put(
					"steer-" + own,
					hung(steer, post),
					sub(post, about),
					0,
					{ hinge: up, turn: (name === "front" ? -s : s) * 0.75 },
					undefined,
					holder,
				);
				[holder, from] = ["steer-" + own, post];
			}
			k.put(
				"wheel-" + own,
				rim,
				sub(hub, from),
				s < 0 ? pi : 0,
				{ hinge: axle, turn: s * tau },
				undefined,
				holder,
			);
		}
	}
}

function mast(k: Kit) {
	const post = (y: number): V => [-0.449, y, 0.66];
	k.rod("dark", post(1.096), post(1.29), 0.224);
	k.rod("ivory", post(1.23), post(1.871), 0.139);
	for (const y of [1.27, 1.46, 1.75, 1.836])
		k.rod("satin", post(y), post(y + 0.033), 0.164);
	for (const s of [-1, 1])
		k.rod("pearl", post(1.49), [-0.449 + s * 0.216, 1.49, 0.66], 0.043);
	if (k.detail)
		pipe(
			k,
			"dark",
			[
				[-0.385, 1.22, 0.756],
				[-0.378, 1.45, 0.689],
				[-0.378, 1.74, 0.689],
				[-0.35, 1.84, 0.695],
			],
			0.028,
			2,
		);
	const head = new Kit(k.detail);
	head.box("ivory", [-0.155, 0, -0.192], [0.155, 0.34, 0.15], 0.028);
	head.box("pearl", [-0.29, 0.035, -0.06], [0.29, 0.151, 0.19], 0.014);
	head.box("tile", [-0.167, 0.038, 0.15], [0.167, 0.157, 0.201]);
	function lens(x: number, y: number, z: number, d: number) {
		head.rod("graphite", [x, y, z], [x, y, z + 0.061], d);
		head.rod("satin", [x, y, z + 0.054], [x, y, z + 0.066], d * 1.025);
		head.rod("black", [x, y, z + 0.065], [x, y, z + 0.069], d * 0.91);
		head.rod("glass", [x, y, z + 0.068], [x, y, z + 0.071], d * 0.68);
	}
	lens(0, 0.247, 0.145, 0.172);
	for (const s of [-1, 1]) {
		lens(s * 0.093, 0.097, 0.191, s > 0 ? 0.088 : 0.074);
		head.box(
			"ivory",
			[0.172 * s, 0.019, 0.114],
			[0.297 * s, 0.17, 0.201],
			0.009,
		);
		for (const y of [0.061, 0.131]) lens(s * 0.239, y, 0.196, 0.051);
		head.rod("dark", [0.14 * s, 0.2, -0.046], [0.196 * s, 0.2, -0.046], 0.107);
	}
	const swivel = new Kit(k.detail);
	swivel.rod("dark", [-0.113, 0, 0], [0.113, 0, 0], 0.104);
	k.put("head", swivel.surfaces(), post(1.86), 0, {
		hinge: up,
		turn: pi * 0.71,
	});
	k.put(
		"camera",
		head.surfaces(),
		origin,
		0,
		{ hinge: axle, turn: 0.82 },
		undefined,
		"head",
	);
}

function arm(k: Kit) {
	const arm = new Kit(k.detail),
		forearm = new Kit(k.detail);
	const elbow: V = [-1.22, -0.264, 0.07];
	arm.rod("ivory", [0, 0, 0], elbow, 0.129);
	const shoulder = new Kit(k.detail);
	shoulder.rod("dark", [0, -0.124, 0], [0, 0.133, 0], 0.191);
	shoulder.rod("satin", [-0.104, 0, 0], [0.104, 0, 0], 0.16);
	arm.rod("satin", [-1.22, -0.39, 0.07], [-1.22, -0.119, 0.07], 0.186);
	if (k.detail)
		pipe(
			arm,
			"tile",
			[
				[0, 0.07, 0],
				[-0.318, 0.008, 0.036],
				[-1.18, -0.18, 0.092],
			],
			0.024,
			2,
		);
	k.rod("pearl", [0.61, 0.94, 0.79], [0.61, 0.94, 1.075], 0.176);
	k.put("elevation", shoulder.surfaces(), [0.61, 0.94, 1.075], 0, {
		hinge: axle,
		turn: 0.17,
	});
	k.put(
		"shoulder",
		arm.surfaces(),
		origin,
		0,
		{ hinge: up, turn: 1.42 },
		undefined,
		"elevation",
	);
	const wrist: V = [0.886, -0.045, 0.327];
	forearm.rod("dark", [0, 0, 0], [0.086, -0.02, 0.119], 0.15);
	forearm.rod("pearl", [0.066, -0.02, 0.105], wrist, 0.101);
	forearm.rod("satin", [0.689, -0.04, 0.281], wrist, 0.128);
	forearm.rod("dark", [0.886, -0.045, 0.29], [0.886, -0.045, 0.491], 0.214);
	k.put(
		"elbow",
		forearm.surfaces(),
		elbow,
		0,
		{ hinge: up, turn: -2.54, follow: true },
		undefined,
		"shoulder",
	);
	const tools = new Kit(k.detail);
	tools.box("ivory", [-0.172, -0.119, -0.028], [0.172, 0.139, 0.15], 0.028);
	tools.rod("graphite", [0, 0, 0.145], [0, 0, 0.187], 0.174);
	tools.rod("glass", [0, 0, 0.182], [0, 0, 0.19], 0.103);
	for (const x of [-0.115, 0.115]) {
		tools.rod("satin", [x, 0, 0], [x, -0.189, 0], 0.088);
		tools.rod("dark", [x, -0.178, 0], [x, -0.257, 0], 0.044);
	}
	k.put(
		"turret",
		tools.surfaces(),
		[0.886, -0.045, 0.491],
		0,
		{ hinge: axle, turn: pi / 2 },
		undefined,
		"elbow",
	);
}

function front(k: Kit) {
	// Recess the two pairs of hazard cameras under the lip of the deck.
	k.box("satin", [-0.68, 0.59, 0.835], [0.68, 0.623, 0.879]);
	for (const s of [-1, 1]) {
		k.box("dark", [s * 0.285, 0.981, 0.841], [s * 0.497, 1.084, 0.922], 0.014);
		for (const u of [0.344, 0.438]) {
			const x = u * s;
			k.rod("black", [x, 1.035, 0.918], [x, 1.028, 0.962], 0.078);
			k.rod("glass", [x, 1.028, 0.96], [x, 1.027, 0.967], 0.05);
		}
		k.box("pearl", [s * 0.035, 0.676, 0.854], [s * 0.607, 0.951, 0.872], 0.006);
		k.box("ivory", [s * 0.054, 0.694, 0.871], [s * 0.589, 0.934, 0.884]);
		for (const x of [0.083, 0.558])
			for (const y of [0.712, 0.914])
				k.rod("dark", [s * x, y, 0.883], [s * x, y, 0.892], 0.016);
		pipe(
			k,
			"satin",
			[
				[s * 0.64, 0.632, 0.854],
				[s * 0.64, 0.97, 0.869],
				[s * 0.55, 1.037, 0.86],
			],
			0.025,
			1,
		);
		for (const z of [0.235, 0.49, 0.762])
			k.box("satin", [s * 0.728, 0.66, z], [s * 0.738, 1.046, z + 0.023]);
	}
	k.box("dark", [-0.152, 0.976, 0.853], [0.152, 1.031, 0.878]);
	for (let j = 0; j < 6; j++) {
		const x = -0.139 + j * 0.048;
		k.box("alloy", [x, 0.985, 0.876], [x + 0.027, 1.023, 0.884]);
	}
}

function deck(k: Kit, seed: number) {
	k.box("ivory", [-0.71, 0.581, -0.768], [0.71, 1.089, 0.857], 0.049);
	plate(
		k.get("pearl"),
		[
			[-0.75, 0.91],
			[0.75, 0.91],
			[0.75, -0.57],
			[0.54, -0.88],
			[-0.54, -0.88],
			[-0.75, -0.57],
		],
		"y",
		[1.068, 1.12],
	);
	for (const s of [-1, 1]) {
		k.box("dark", [s * 0.699, 0.61, -0.636], [s * 0.728, 1.028, -0.15]);
		k.box("brass", [s * 0.699, 0.658, 0.219], [s * 0.73, 1.05, 0.811]);
		if (k.detail)
			blanket(
				k,
				[s * 0.728, 0.634, s > 0 ? -0.17 : -0.616],
				[0, 0, -0.446 * s],
				[0, 0.364, 0],
				0.008,
				seed + 1 + s,
			);
		for (const j of [0, 1, 2]) {
			const z = -0.52 + 0.41 * j;
			k.box(
				j === 1 ? "dark" : "ivory",
				[s * 0.102, 1.115, z],
				[s * 0.618, 1.202, z + 0.303],
				0.012,
			);
			k.rod(
				"alloy",
				[s * 0.311, 1.193, z + 0.154],
				[s * 0.311, 1.225, z + 0.154],
				0.155,
			);
		}
		pipe(
			k,
			"pearl",
			[
				[0.51 * s, 0.64, -0.73],
				[0.435 * s, 0.87, -1.47],
				[0.456 * s, 1.029, -0.75],
			],
			0.073,
		);
		if (k.detail)
			pipe(
				k,
				"copper",
				[
					[s * 0.68, 1.126, 0.61],
					[s * 0.594, 1.14, 0.183],
					[s * 0.546, 1.143, -0.51],
					[s * 0.283, 1.108, -0.853],
				],
				0.023,
				4,
			);
	}
	// Finned generator on the sloping rear cradle.
	const at = (t: number): V => [0, 0.841 + t * 0.29, -0.71 - t * 0.946];
	k.rod("dark", at(0), at(0.851), 0.426);
	for (let i = 0; i < 8; i++)
		k.rod("satin", at(0.175 + i * 0.082), at(0.204 + i * 0.082), 0.566);
	k.rod("pearl", at(0.798), at(0.866), 0.45);
	k.rod("dark", [0.58, 1.108, 0.565], [0.58, 1.499, 0.565], 0.059);
	k.rod("ivory", [0.58, 1.468, 0.565], [0.58, 1.702, 0.565], 0.102);
	k.rod("satin", [0.47, 1.132, -0.37], [0.47, 1.499, -0.37], 0.079);
	const antenna = k.get("ivory");
	const first = antenna.position.length / 3;
	plate(
		antenna,
		circle(6).map((a) => [0.211 * Math.cos(a), 0.211 * Math.sin(a)]),
		"z",
		[-0.04, 0.04],
	);
	bent(
		antenna,
		([x, y, z]) => [
			0.47 + x,
			1.515 + y * 0.8 + z * 0.6,
			-0.37 - y * 0.6 + z * 0.8,
		],
		first,
	);
}

export function curiosity(k: Kit, seed: number) {
	deck(k, seed);
	front(k);
	suspension(k);
	mast(k);
	arm(k);
}
