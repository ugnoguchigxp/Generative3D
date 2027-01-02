/** Out of which recordings each move is made. */
import { Vector3 } from "three";
import type { Recorded } from "./bvh";
import {
	about,
	changed,
	type Clip,
	cut,
	during,
	eased,
	type Frame,
	home,
	leans,
	type Limb,
	mirrored,
	reaches,
	reachesTo,
	joined,
	scaled,
	timed,
	yawOf,
} from "./clip";

export type Made = { clip: Clip; met: number; near?: number; busy?: true };
type From = (file: string) => Recorded;
const F = 1 / 120;

/** Walking backwards: two metres of it. */
const backwards = (from: From) => {
	const clip = cut(from("40_02"), 4625, 4915);
	return timed(clip, [
		[0, 0],
		[1.75, 289 * F],
	]);
};
/** A run-up and a kick, and back to where it began. */
const kicked = (
	from: From,
	file: string,
	[first, met, last]: readonly [number, number, number],
	joint = "RightToeBase",
): Made => ({
	clip: home(
		cut(from(file), first, last, { joint, from: met - 5, to: met + 1 }),
		backwards(from),
	),
	met: (met - first) * F,
});
/** Turns a foot out from the hip, by so many degrees. */
const outwards = (limb: Limb, degrees: number) => {
	const turn = about("y", degrees);
	limb.foot.premultiply(turn);
	limb.knee.applyQuaternion(about("y", degrees * 0.6));
};
/** Has a foot where it is told, by its toes, looking so many degrees round and up. */
const foots = (
	limb: Limb,
	much: number,
	at: readonly [number, number, number],
	round: number,
	up: number,
) => {
	limb.toe.lerp(new Vector3(...at), much);
	limb.foot.slerp(about("y", round).multiply(about("x", -up)), much);
	limb.bend *= 1 - much;
};

/** Up to where a ball comes down: a step, and the left foot is planted before them. */
const steps = (from: From, last: number) =>
	cut(from("74_03"), 146, last, { joint: "Hips", from: 168, to: 200 });
/** Arms out to both sides, for balance. */
const wings = (
	f: Frame,
	much: number,
	[out, high, ahead]: readonly [number, number, number],
) => {
	for (const [limb, g] of [
		[f.left, 1],
		[f.right, -1],
	] as const)
		reaches(limb, much, {
			upper: [g * out, high, -0.12],
			fore: [g * 0.62 * out, high + 0.45, ahead],
			palm: [g * -0.1, -0.9, 0.3],
			fingers: [g * 0.55, high + 0.4, ahead],
		});
};

/** Takes the turn of the breast round against the hips out of it, so much. */
const squares = (f: Frame, much: number) => {
	const round = (yawOf(f.chest) * 180) / Math.PI;
	f.chest.premultiply(about("y", -round * much));
};
/** The arm of one who pitches from under: back and up, down and round behind, and ahead just over the ground. */
const SWEEPS = [
	[-0.8, -0.1, -0.5, -0.35, -0.6, -0.72],
	[-0.75, -0.5, 0.35, -0.5, -0.5, 0.72],
	[-0.1, -0.25, 0.95, 0.5, 0.25, 0.8],
] as const;
const sweeps = (f: Frame, s: number) => {
	const [a, b, c] = SWEEPS;
	const [ahead, after] = [eased(s, -0.13, 0), eased(s, 0, 0.13)];
	const at = (i: number) =>
		a[i]! + (b[i]! - a[i]!) * ahead + (c[i]! - b[i]!) * after;
	const fore: [number, number, number] = [at(3), at(4), at(5)];
	reachesTo(f, "right", during(s, -0.13, 0.13, 0.2, 0.22), {
		upper: [at(0), at(1), at(2)],
		fore,
		fingers: fore,
	});
};
/** Crouched with the glove up: it goes out to the ball, and the knees and the back open to it. */
const gloved = (f: Frame, t: number, met: number, apart: number) => {
	const down = eased(t, 0.3, 1);
	leans(f, -22 * down);
	outwards(f.left, apart * down);
	outwards(f.right, -apart * down);
	const out = during(t, met - 0.06, met + 0.02, 0.5, 0.5);
	reachesTo(f, "left", 0.95 * down, {
		upper: [0.25, -0.75 + 0.3 * out, 0.5 + 0.4 * out],
		fore: [-0.25, 0.4 - 0.3 * out, 0.9],
		palm: [-0.05, 0, 1],
		fingers: [0.1, 1, 0.1],
	});
	reachesTo(f, "right", 0.9 * down, {
		upper: [-0.45, -0.85, -0.1],
		fore: [0.25, -0.75, 0.2],
		palm: [0.9, 0, 0.1],
		fingers: [0.2, -0.9, 0.2],
	});
};

export const RECIPES: Record<string, (from: From) => Made> = {
	"shoot-ball": (from) => kicked(from, "11_01", [180, 408, 545]),
	"long-ball": (from) => kicked(from, "10_06", [205, 413, 520]),
	"pass-ball": (from) => {
		const first = 150;
		const met = 217;
		const clip = timed(
			cut(from("74_03"), first, 300, {
				joint: "RightToeBase",
				from: met - 5,
				to: met + 1,
			}),
			[
				[0, 0],
				[0.62, 46 * F],
				[0.95, 67 * F],
				[1.25, 84 * F],
				[1.9, 150 * F],
			],
		);
		return {
			clip: home(
				changed(clip, (f, t) => {
					const it = during(t, 0.85, 1.1, 0.3, 0.35);
					outwards(f.right, -62 * it);
					// (It goes low, and no farther than it has to.)
					f.right.toe.y *= 1 - 0.55 * during(t, 0.6, 1.3, 0.3);
				}),
				backwards(from),
			),
			met: 0.95,
		};
	},
	"trap-ball": (from) => {
		const first = 140;
		const met = 0.72;
		const clip = timed(
			cut(from("74_03"), first, 250, {
				joint: "RightToeBase",
				from: 212,
				to: 218,
			}),
			[
				[0, 0],
				[0.5, 60 * F],
				[met, 78 * F],
				[1.1, 88 * F],
				[1.6, 94 * F],
			],
		);
		// (From where the left foot stands: the ball is taken ahead of it, and brought back beside it.)
		const stood = clip[Math.round(met / F)]!.left.toe.clone();
		return {
			met,
			clip: home(
				changed(clip, (f, t) => {
					const own = eased(t, met - 0.46, met - 0.03);
					const gives = eased(t, met, met + 0.34);
					// (Then it is set down beside the other.)
					const down = eased(t, met + 0.42, met + 0.75);
					const { x, z } = stood;
					foots(
						f.right,
						own,
						[
							x - 0.3 + 0.03 * down,
							(0.14 - 0.1 * gives) * (1 - down) +
								0.06 * Math.sin(Math.PI * down),
							z + 0.5 - 0.24 * gives - 0.22 * down,
						],
						-62 + 40 * down,
						18 * (1 - gives),
					);
					f.right.knee.applyQuaternion(about("y", -38 * own * (1 - down)));
					f.hips.y -= 0.06 * during(t, met, met + 0.35, 0.3, 0.4);
					leans(f, 12 * own * (1 - 0.6 * down), 0, -6 * own * (1 - down));
					wings(
						f,
						0.45 * during(t, met - 0.1, met + 0.3, 0.3, 0.4),
						[0.8, -0.6, 0.5],
					);
				}),
				backwards(from),
			),
		};
	},
	volley: (from) => {
		const [first, met, last] = [72, 164, 250];
		const all = cut(from("74_04"), first, last, {
			joint: "RightToeBase",
			from: met - 5,
			to: met + 1,
		});
		const own = timed(all, [
			[0, 0],
			[0.75, 70 * F],
			[0.98, 92 * F],
			[1.3, 118 * F],
			[1.85, 178 * F],
		]);
		return { clip: home(own, backwards(from)), met: 0.98 };
	},
	"head-ball": (from) => {
		// A run, off both feet, and legs that are thrown forward from behind as the breast is.
		const first = 32;
		const met = (105 - first) * F;
		return {
			met,
			clip: home(
				changed(
					scaled(
						cut(from("75_03"), first, 176, {
							joint: "Hips",
							from: 60,
							to: 104,
						}),
						0.55,
					),
					(f, t) => {
						const s = t - met;
						leans(
							f,
							-27 * during(s, -0.13, -0.07, 0.16, 0.13) +
								28 * during(s, 0.04, 0.1, 0.13, 0.3),
						);
						wings(
							f,
							0.55 * during(s, -0.06, 0.06, 0.24, 0.3),
							[0.9, -0.15, 0.6],
						);
					},
				),
				backwards(from),
			),
		};
	},
	"chest-trap": (from) => {
		// Up to it, far back on a bent leg as it comes, and up again over where it falls.
		const back = timed(cut(from("49_22"), 290, 600, { yaw: 0 }), [
			[0, 40 * F],
			[0.5, 250 * F],
			[0.8, 262 * F],
			[1.4, 0],
		]);
		const clip = joined(steps(from, 208), back, 0.36);
		const met = 0.78;
		return {
			met,
			clip: home(
				changed(clip, (f, t) => {
					const s = t - met;
					const own = during(s, -0.16, 0.1, 0.35, 0.4);
					squares(f, during(s, -0.4, 0.8, 0.3));
					leans(f, -20 * own + 22 * during(s, 0.5, 0.75, 0.3, 0.4));
					wings(f, 0.95 * during(s, -0.2, 0.25, 0.35, 0.5), [0.9, -0.35, 0.7]);
				}),
				backwards(from),
			),
		};
	},
	"thigh-trap": (from) => {
		const up = cut(from("86_06"), 6712, 6880, 6781);
		const clip = joined(steps(from, 206), up, 0.25);
		const met = clip.length * F - (6880 - 6772) * F;
		return {
			met,
			clip: home(
				changed(clip, (f, t) => {
					const s = t - met;
					const own = during(s, -0.3, 0.3, 0.25, 0.35);
					squares(f, 0.7 * own);
					leans(f, -18 * own);
					wings(f, 0.9 * own, [0.85, -0.5, 0.6]);
				}),
				backwards(from),
			),
		};
	},
	"throw-in": (from) => {
		const first = 425;
		const met = (531 - first) * F;
		const clip = cut(from("141_11"), first, 610, {
			joint: "RightHand",
			from: 527,
			to: 533,
		});
		return {
			met,
			busy: true,
			clip: changed(clip, (f, t) => {
				const s = t - met;
				// (Both arms do the same: the shoulders stay square to where it goes.)
				squares(f, during(s, -0.5, 0.3, 0.3));
				leans(
					f,
					-24 * during(s, -0.3, -0.16, 0.3, 0.12) +
						34 * during(s, 0.06, 0.16, 0.18, 0.45),
				);
			}),
		};
	},
	"dive-head": (from) => {
		const run = timed(
			cut(from("127_23"), 2, 112, {
				joint: "Hips",
				from: 24,
				to: 74,
			}),
			[
				[0, 0],
				[0.5, 48 * F],
				[0.5 + 62 * F, 110 * F],
			],
		);
		const up = timed(cut(from("140_01"), 120, 570, 560), [
			[0, 0],
			[0.9, 60 * F],
			[3.1, 440 * F],
		]);
		const met = 0.61;
		const clip = joined(run, up, 0.38, 0);
		const low = 0.9;
		return {
			met,
			clip: home(
				changed(clip, (f, t) => {
					const s = t - met;
					const flies = during(s, -0.1, low - met + 0.25, 0.2, 0.4);
					for (const [limb, g] of [
						[f.left, 1],
						[f.right, -1],
					] as const)
						reaches(limb, 0.75 * during(s, -0.05, 0.1, 0.2, 0.3), {
							upper: [g * 0.75, 0.25, 0.5],
							fore: [g * 0.1, 0.3, 0.9],
						});
					// (The head is what goes first.)
					leans(f, -14 * flies);
				}),
				backwards(from),
			),
		};
	},
	"catch-high": (from) => {
		const first = 82;
		const met = (192 - first) * F;
		return {
			met,
			busy: true,
			clip: changed(cut(from("16_04"), first, 330, 130), (f, t) =>
				leans(f, -10 * during(t - met, -0.1, 0.02, 0.25, 0.25)),
			),
		};
	},
	"save-ball": (from) => {
		// A hop to the right that does not come down on the feet, and then how somebody gets up who lies on that side.
		const hop = timed(cut(from("143_07"), 60, 122), [
			[0, 0],
			[0.36, 46 * F],
			[0.8, 56 * F],
		]);
		const up = timed(cut(from("140_03"), 110, 740), [
			[0, 0],
			[0.6, 30 * F],
			[3, 540 * F],
			[3.5, 629 * F],
		]);
		const met = 0.6;
		const clip = joined(hop, up, 0.52, 0);
		const [off, down] = [0.36, 0.88];
		const [from_, to] = [off, down].map((t) => clip[Math.round(t / F)]!.hips.y);
		const long = down - off;
		const falls = 11.5;
		const jumps = (to! - from_! + (falls * long * long) / 2) / long;
		const walks = cut(from("16_33"), 60, 250, 120);
		return {
			met,
			busy: true,
			clip: home(
				changed(clip, (f, t) => {
					const s = Math.min(Math.max(t - off, 0), long);
					for (const v of [f.hips, f.left.toe, f.right.toe])
						v.x -= (1.25 * s) / long;
					if (t > off && t < down) {
						f.hips.y = from_! + jumps * s - (falls * s * s) / 2;
						const lifts = 0.3 * Math.sin((Math.PI * s) / long);
						f.left.toe.y += lifts;
						f.right.toe.y += lifts;
					}
					// (Shoulders are wider than theirs who was recorded: the lower one is not in the ground.)
					const lying = during(t, down, down + 1, 0.2, 0.6);
					f.hips.y += 0.07 * lying;
					leans(f, 0, 0, 10 * lying);
				}),
				walks,
			),
		};
	},
	pitch: (from) => {
		const [first, met, last] = [196, 440, 560];
		const clip = cut(from("124_01"), first, last, {
			joint: "RightHand",
			from: met - 4,
			to: met + 3,
		});
		return { met: (met - first) * F, clip: home(clip, backwards(from)) };
	},
	"pitch-under": (from) => {
		// The same legs, far lower; the breast bent over to the side of the arm, and the hand just over the ground.
		const [first, met, last] = [196, 440, 560];
		const at = (met - first) * F;
		const clip = cut(from("124_01"), first, last, {
			joint: "RightHand",
			from: met - 4,
			to: met + 3,
		});
		return {
			met: at,
			clip: home(
				changed(clip, (f, t) => {
					const s = t - at;
					const low = during(s, -0.2, 0.12, 0.45, 0.55);
					f.hips.y -= 0.27 * low;
					f.hips.z += 0.1 * low;
					f.left.toe.z += 0.22 * eased(s, -0.5, -0.2);
					const chest = f.pelvis.clone().multiply(f.chest);
					const over = about("x", 26 * low).multiply(about("z", 60 * low));
					f.pelvis.premultiply(
						about("x", 12 * low).multiply(about("z", 24 * low)),
					);
					f.chest.copy(
						f.pelvis.clone().invert().multiply(chest.premultiply(over)),
					);
					sweeps(f, s);
				}),
				backwards(from),
			),
		};
	},
	"throw-ball": (from) => {
		// The same without the leg that goes up: a step, and the arm.
		const [first, met, last] = [318, 440, 540];
		const clip = cut(from("124_01"), first, last, {
			joint: "RightHand",
			from: met - 4,
			to: met + 3,
		});
		const own = timed(clip, [
			[0, 0],
			[0.5, 80 * F],
			[0.5 + 42 * F, 122 * F],
			[0.5 + 142 * F, 222 * F],
		]);
		const at = 0.5 + 42 * F;
		return {
			met: at,
			clip: home(
				changed(own, (f, t) => {
					const low = 1 - eased(t, at - 0.1, at + 0.1);
					const { toe } = f.left;
					toe.y *= 1 - 0.72 * low;
					toe.x += (f.hips.x - toe.x) * 0.5 * low;
					toe.z += (f.hips.z + 0.1 - toe.z) * 0.5 * low;
				}),
				backwards(from),
			),
		};
	},
	"catch-ball": (from) => {
		const met = 1;
		const all = cut(from("143_20"), 335, 420, 380);
		const up = timed(all, [
			[0, 0],
			[met, 54 * F],
			[met + 0.45, 76 * F],
		]);
		const down = timed(all, [
			[0, 36 * F],
			[0.8, 5 * F],
		]);
		return {
			met,
			clip: changed(mirrored(joined(up, down, 0.35)), (f, t) => {
				// (Arms as long as theirs who plays would cross before the face.)
				const much = during(t, met - 0.35, met + 0.45, 0.4);
				reaches(f.left, 0.55 * much, { fore: [0.25, 0.75, 0.6] });
				reaches(f.right, 0.55 * much, { fore: [-0.15, 0.7, 0.6] });
			}),
		};
	},
	"scoop-ball": (from) => {
		const own = timed(
			cut(from("33_01"), 770, 940, {
				yaw: yawOf(from("33_01").turn("Hips", 842)) - 0.3,
			}),
			[
				[0, 0],
				[1.05, 72 * F],
				[1.3, 90 * F],
				[2.1, 170 * F],
			],
		);
		const met = 1.05;
		return {
			met,
			clip: changed(own, (f, t) => {
				const low = during(t, met - 0.06, met + 0.05, 0.45, 0.4);
				f.hips.y -= 0.13 * low;
				leans(f, 12 * low);
				reachesTo(f, "left", low, {
					upper: [-0.05, -0.85, 0.35],
					fore: [-0.1, -0.95, 0.2],
					palm: [0, 0.25, 1],
					fingers: [0, -1, 0.3],
				});
				reachesTo(f, "right", 0.8 * low, {
					upper: [0, -0.85, 0.4],
					fore: [0.15, -0.8, 0.45],
					palm: [0.3, -0.6, -0.4],
					fingers: [0.1, -0.6, 0.8],
				});
			}),
		};
	},
	"catch-low": (from) => {
		const met = 1.9;
		const clip = timed(cut(from("139_09"), 196, 400, 300), [
			[0, 0],
			[0.85, 66 * F],
			[met, 110 * F],
			[3.6, 150 * F],
		]);
		return { met, clip: changed(clip, (f, t) => gloved(f, t, met, 34)) };
	},
	"knee-catch": (from) => {
		const met = 1.9;
		const clip = timed(cut(from("139_17"), 430, 660, 480), [
			[0, 230 * F],
			[1.15, 25 * F],
			[met, 12 * F],
			[3.6, 0],
		]);
		return { met, clip: changed(clip, (f, t) => gloved(f, t, met, 12)) };
	},
	bunt: (from) => {
		const first = 128;
		const met = (290 - first) * F;
		return { met, busy: true, clip: cut(from("124_08"), first, 442, 292) };
	},
};
