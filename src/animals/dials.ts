/**
 * Parameter definitions, bounds, and defaults for parametric quadrupeds.
 * Bounds are chosen to stay clear of self-intersection and skin folding.
 */

export type CoatPattern =
	| "solid"
	| "urajiro"
	| "mask"
	| "tanPoints"
	| "tiger"
	| "tabby"
	| "spotted"
	| "piebald"
	| "calico";

export type PupilShape = "round" | "vertical" | "horizontal";
export type EarKind =
	"pointed" | "rounded" | "lopLong" | "lopShort" | "folded" | "rose";
export type TailKind = "straight" | "curled" | "bushy" | "tufted" | "bob";
export type HornKind = "none" | "antler" | "goat" | "sheep";
export type CoatKind = "smooth" | "double" | "long" | "curly";
export type PoseKind = "stand" | "alert" | "sit" | "lie" | "graze";
export type MotionKind = "idle" | "walk" | "trot" | "run" | "sit" | "graze";

export interface DialBound {
	min: number;
	max: number;
	default: number;
	label: string;
}

/** Body & head residual dials mapped into `animals.bin`. */
export const BODY_DIALS = {
	chest_deep: { min: -0.9, max: 1.2, default: 0, label: "胸の深さ" },
	waist_tuck: { min: -0.8, max: 1.2, default: 0, label: "腰のくびれ" },
	muscle: { min: -0.8, max: 1.2, default: 0, label: "筋肉量" },
	fat: { min: -0.7, max: 1.2, default: 0, label: "脂肪量" },
	neck_thick: { min: -0.8, max: 1.2, default: 0, label: "首の太さ" },
	tail_thick: { min: -0.6, max: 1.2, default: 0, label: "尾の太さ" },
} as const satisfies Record<string, DialBound>;

export const HEAD_DIALS = {
	muzzle_len: { min: -0.7, max: 1.2, default: 0, label: "マズル長" },
	muzzle_wide: { min: -0.7, max: 1.2, default: 0, label: "マズル幅" },
	stop_angle: { min: -0.8, max: 1.2, default: 0, label: "額の段差" },
	skull_wide: { min: -0.7, max: 1.2, default: 0, label: "頭蓋幅" },
	jaw_wide: { min: -0.7, max: 1.2, default: 0, label: "顎幅" },
	eye_size: { min: -0.6, max: 1.1, default: 0, label: "目の大きさ" },
	eye_apart: { min: -0.7, max: 1.1, default: 0, label: "眼間幅" },
	ear_len: { min: -0.6, max: 1.2, default: 0, label: "耳の長さ" },
	ear_wide: { min: -0.6, max: 1.2, default: 0, label: "耳の幅" },
	ear_round: { min: 0, max: 1, default: 0, label: "耳の丸さ" },
} as const satisfies Record<string, DialBound>;

export const ALL_DIAL_BOUNDS: Record<string, DialBound> = {
	...BODY_DIALS,
	...HEAD_DIALS,
};

export const COAT_PATTERNS: readonly CoatPattern[] = [
	"solid",
	"urajiro",
	"mask",
	"tanPoints",
	"tiger",
	"tabby",
	"spotted",
	"piebald",
	"calico",
];

export const PUPIL_SHAPES: readonly PupilShape[] = [
	"round",
	"vertical",
	"horizontal",
];

export const EAR_KINDS: readonly EarKind[] = [
	"pointed",
	"rounded",
	"lopLong",
	"lopShort",
	"folded",
	"rose",
];

export const TAIL_KINDS: readonly TailKind[] = [
	"straight",
	"curled",
	"bushy",
	"tufted",
	"bob",
];

export const HORN_KINDS: readonly HornKind[] = [
	"none",
	"antler",
	"goat",
	"sheep",
];

export const COAT_KINDS: readonly CoatKind[] = [
	"smooth",
	"double",
	"long",
	"curly",
];

export const POSE_KINDS: readonly PoseKind[] = [
	"stand",
	"alert",
	"sit",
	"lie",
	"graze",
];

export const MOTION_KINDS: readonly MotionKind[] = [
	"idle",
	"walk",
	"trot",
	"run",
	"sit",
	"graze",
];

export function clamp(v: number, min: number, max: number): number {
	return v < min ? min : v > max ? max : v;
}
