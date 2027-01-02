/**
 * Gloves that a ball is caught with: a bowl of leather over the whole hand, which is hidden in it. Measured from the
 * wrist along the hand, toward the thumb, and out of the palm; each goes with the hand alone.
 */
import { Vector3 } from "three";
import type { Person } from "./asked";
import { builder, lerp, mixed, type Point, smooth } from "./extras-mesh";
import type { Model } from "./model";
import type { Made } from "./person";
import type { Art, Piece } from "./piece";
import type { Rig } from "./rig";
import type { Choice } from "./wear-kind";

export const mitts: Choice[] = [
	{ name: "none", label: "なし" },
	{ name: "fielder", label: "グラブ" },
	{ name: "oldFielder", label: "昔のグラブ" },
	{ name: "catcher", label: "キャッチャーミット" },
];
export const hands: Choice[] = [
	{ name: "left", label: "左手" },
	{ name: "right", label: "右手" },
];

interface Cut {
	/** Metres from the wrist to the middle of the pocket, and from there to the tips, the heel, the thumb's side and the other. */
	middle: number;
	tips: number;
	heel: number;
	thumb: number;
	little: number;
	/** How deep the pocket is, and how thick the padding round it. */
	deep: number;
	thick: number;
	/** How far apart the fingers' ends stand, of their length. */
	fingers: number;
	/** What is laced between thumb and forefinger: 0 a strap, 1 a broad web. */
	web: number;
}
const cuts: Record<string, Cut> = {
	fielder: {
		middle: 0.115,
		tips: 0.175,
		heel: 0.115,
		thumb: 0.125,
		little: 0.098,
		deep: 0.034,
		thick: 0.03,
		fingers: 0.1,
		web: 1,
	},
	oldFielder: {
		middle: 0.1,
		tips: 0.125,
		heel: 0.1,
		thumb: 0.1,
		little: 0.084,
		deep: 0.016,
		thick: 0.034,
		fingers: 0.17,
		web: 0,
	},
	catcher: {
		middle: 0.115,
		tips: 0.145,
		heel: 0.118,
		thumb: 0.128,
		little: 0.122,
		deep: 0.04,
		thick: 0.046,
		fingers: 0,
		web: 0.5,
	},
};
/** How far in front of the palm a ball lies in it. */
export const pocketOf = (kind: string) => {
	const cut = cuts[kind];
	return cut && { along: cut.middle, out: 0.03 };
};

const AROUND = 40;
/** How far the edge is from the middle of the pocket: 0 at the tips, a quarter round at the thumb. */
function edge(cut: Cut, turn: number) {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const along = c > 0 ? cut.tips : cut.heel;
	const across = s > 0 ? cut.thumb : cut.little;
	const whole = 1 / Math.hypot(c / along, s / across);
	// Four fingers from the far side round to the web, each with a round end.
	const degrees = (turn * 180) / Math.PI;
	const fan = (degrees + 62) / 23;
	const fingered = smooth(-66, -56, degrees) * (1 - smooth(24, 34, degrees));
	const gaps = Math.abs(Math.sin(fan * Math.PI)) ** 0.5;
	// Between the forefinger and the thumb the web stands back a little, or there is next to nothing.
	const web = Math.exp(-(((degrees - 47) / 13) ** 2));
	return (
		whole *
		(1 - cut.fingers * (1 - gaps) * fingered) *
		(1 - lerp(0.42, 0.05, cut.web) * web * (cut.fingers ? 1 : 0.3))
	);
}

/** Cuts and sews them; `hidden` has 1 for each corner of the hand that is within. */
export function gloved(model: Model, rig: Rig) {
	const sides = (["left", "right"] as const).map((side) => {
		const bone = (name: string) => rig.names.indexOf(`${side}_${name}`);
		const own = new Set(
			rig.names.flatMap((name, i) =>
				name.startsWith(`${side}_hand`) ? [i] : [],
			),
		);
		const within = Array.from({ length: model.corners }, (_, v) => v).filter(
			(v) => {
				let much = 0;
				for (let k = 0; k < 4; k++)
					if (own.has(rig.of[v * 4 + k]!)) much += rig.hold[v * 4 + k]!;
				return much > 200;
			},
		);
		return {
			within,
			hand: bone("hand"),
			middle: bone("hand_middle_1"),
			index: bone("hand_index_1"),
			pinky: bone("hand_pinky_1"),
		};
	});
	return (
		made: Made,
		{ wear }: Person,
	): { pieces: Piece[]; hidden: Uint8Array } => {
		const hidden = new Uint8Array(model.corners);
		const cut = cuts[wear.mitt];
		if (!cut) return { pieces: [], hidden };
		const left = wear.mittHand !== "right";
		const side = sides[left ? 0 : 1]!;
		for (const v of side.within) hidden[v] = 1;
		const spot = (j: number) => new Vector3().fromArray(made.joints, j * 3);
		const wrist = spot(side.hand);
		const along = spot(side.middle).sub(wrist).normalize();
		const thumb = spot(side.index).sub(spot(side.pinky));
		thumb.addScaledVector(along, -thumb.dot(along)).normalize();
		const palm = new Vector3()
			.crossVectors(along, thumb)
			.multiplyScalar(left ? 1 : -1);
		const size = spot(side.middle).distanceTo(wrist) / 0.1;
		const mesh = builder();
		const at = (r: number, k: number, out: number) => {
			const turn = (k / AROUND) * Math.PI * 2;
			const far = edge(cut, turn) * r;
			return wrist
				.clone()
				.addScaledVector(along, (cut.middle + Math.cos(turn) * far) * size)
				.addScaledVector(thumb, Math.sin(turn) * far * size)
				.addScaledVector(palm, out * size);
		};
		const { deep, thick } = cut;
		// From the bottom of the pocket over the rim and round behind to the middle of the back.
		const rows: [r: number, out: number, front: boolean][] = [
			[0.02, 0.012, true],
			[0.3, 0.014, true],
			[0.58, 0.012 + deep * 0.34, true],
			[0.8, 0.012 + deep * 0.86, true],
			[0.93, 0.012 + deep * 1.06, true],
			[1, 0.012 + deep * 0.92, true],
			[1, 0.012 + deep * 0.9, false],
			[1.0, deep * 0.6 - thick * 0.2, false],
			[0.9, deep * 0.2 - thick * 0.7, false],
			[0.68, -thick * 1.02, false],
			[0.36, -thick * 1.24, false],
			[0.02, -thick * 1.28, false],
		];
		mesh.loft(
			rows.map(([r, out]) =>
				Array.from({ length: AROUND }, (_, k) => at(r, k, out)),
			),
			{
				closed: true,
				uv: (i, k): Point => {
					const [r, , front] = rows[i]!;
					const turn = (k / AROUND) * Math.PI * 2;
					return [
						(front ? 0.25 : 0.75) + Math.sin(turn) * r * 0.235,
						0.5 - Math.cos(turn) * r * 0.47,
					];
				},
				bind: () => [[side.hand, 1]],
			},
		);
		return {
			pieces: [mesh.piece("mitt", mittArt(wear.mitt, wear.mittColour))],
			hidden,
		};
	};
}

function mittArt(kind: string, colour: string): Art {
	const size = 256;
	const cut = cuts[kind]!;
	return {
		key: `mitt:${kind}:${colour}`,
		width: size * 2,
		height: size,
		draw: (on) => {
			on.fillStyle = colour;
			on.fillRect(0, 0, size * 2, size);
			const ink = mixed(colour, "#1d1412", 0.55);
			const lace = mixed(colour, "#f0dcb4", 0.45);
			/** A place by its turn and how far out it is, before or behind. */
			const spot = (degrees: number, r: number, front: boolean) => {
				const a = (degrees * Math.PI) / 180;
				return [
					((front ? 0.5 : 1.5) + Math.sin(a) * r * 0.47) * size,
					(0.5 - Math.cos(a) * r * 0.47) * size,
				] as const;
			};
			const run = (
				places: (readonly [number, number])[],
				fill: string,
				wide: number,
			) => {
				on.strokeStyle = fill;
				on.lineWidth = wide;
				on.lineCap = "round";
				on.beginPath();
				for (const [i, [x, y]] of places.entries())
					on[i ? "lineTo" : "moveTo"](x, y);
				on.stroke();
			};
			for (const front of [true, false]) {
				if (front) {
					on.fillStyle = mixed(colour, "#1d1412", 0.16);
					on.beginPath();
					on.ellipse(...spot(0, 0, true), size * 0.2, size * 0.22, 0, 0, 7);
					on.fill();
				}
				if (cut.fingers)
					for (const degrees of [-62, -39, -16, 7, 30])
						run(
							[0.5, 0.75, 1].map((r) => spot(degrees, r, front)),
							ink,
							4,
						);
				if (cut.web) {
					// Crossed thongs between forefinger and thumb.
					for (const r of [0.62, 0.74, 0.86])
						run([spot(32, r, front), spot(62, r, front)], lace, 4);
					for (const degrees of [34, 47, 60])
						run(
							[spot(degrees, 0.58, front), spot(degrees, 0.94, front)],
							lace,
							4,
						);
				} else run([spot(34, 0.6, front), spot(64, 0.6, front)], lace, 7);
				const ring = Array.from({ length: 41 }, (_, i) =>
					spot(i * 9, 0.9, front),
				);
				if (!cut.fingers) run(ring, lace, 3);
				run([spot(150, 0.9, front), spot(120, 0.4, front)], ink, 3);
			}
			// The strap over the back of the wrist.
			run([spot(150, 0.62, false), spot(210, 0.62, false)], ink, 13);
			run([spot(150, 0.62, false), spot(210, 0.62, false)], lace, 8);
		},
	};
}
