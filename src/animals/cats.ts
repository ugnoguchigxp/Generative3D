import type { CoatKind } from "./dials";
import type { AskedAnimal } from "./asked";
import type { FamilyModel, SpeciesEntry } from "./model";

type Build = "american" | "round" | "square" | "wedge" | "bob";
export const catMarkings = {
	plain: "単色",
	mackerel: "細い縞",
	classic: "渦巻き",
	rosette: "ロゼット",
	ticked: "ティッキング",
	point: "ポイント",
	tortie: "サビ",
	calico: "三毛",
	tuxedo: "ハチワレ・靴下",
};
export type CatMarking = keyof typeof catMarkings;
export const catControls = {
	forehead: "額の丸み",
	bridge: "鼻筋の高さ",
	nose: "鼻先の前後",
	noseWidth: "鼻の幅",
	pads: "ひげ袋の丸み",
	chin: "顎先の前後",
	cheeks: "頬の張り",
	earSet: "耳の開き",
	eyeDepth: "目の出方",
	eyeTilt: "目尻の角度",
	aperture: "目の開き",
	eyeBalance: "開きの左右差",
	pupil: "瞳孔の幅",
	browStripes: "額の縞の幅",
	cheekStripes: "頬の縞の傾き",
	leftStripe: "左頬の縞の高さ",
	rightStripe: "右頬の縞の高さ",
	whorl: "渦巻きの位置",
	blaze: "鼻筋の白",
	blazeOffset: "白の左右位置",
	tufts: "耳先の房",
	bib: "胸の白",
	tailTip: "尾先の白",
	socks: "靴下の高さ",
	frontLeft: "左前脚の増減",
	frontRight: "右前脚の増減",
	hindLeft: "左後脚の増減",
	hindRight: "右後脚の増減",
};
export type CatDial = keyof typeof catControls;
export type CatOptions = {
	breed: CatBreed;
	marking?: CatMarking;
} & Partial<Record<CatDial, number>>;
export type Cat = Required<CatOptions>;
interface Portrait {
	label: string;
	shape: Build;
	blend?: readonly [Build, number];
	height: number;
	coat: CoatKind;
	colours: readonly [string, string, string, string];
	marking: CatMarking;
	features?: Partial<Record<CatDial, number>>;
}
const silver = ["#b4b6b7", "#eee8dd", "#302d30", "#889875"] as const;
const brown = ["#a58b6e", "#e6d8c3", "#4e4238", "#a59461"] as const;
const seal = ["#d4c3ab", "#f0e6d5", "#57433b", "#749cb3"] as const;

function portrait(
	label: string,
	shape: Build,
	height: number,
	coat: CoatKind,
	colours: Portrait["colours"],
	marking: CatMarking,
	features?: Portrait["features"],
	blend?: Portrait["blend"],
): Portrait {
	return { label, shape, height, coat, colours, marking, features, blend };
}
export const catBreeds = {
	americanShorthair: portrait(
		"アメリカンショートヘア",
		"american",
		0.25,
		"smooth",
		silver,
		"classic",
	),
	domestic: portrait(
		"イエネコ",
		"american",
		0.245,
		"smooth",
		brown,
		"mackerel",
		{ pads: -0.3, chin: -0.3 },
		["wedge", 0.22],
	),
	britishShorthair: portrait(
		"ブリティッシュショートヘア",
		"round",
		0.25,
		"double",
		["#858a92", "#bbb9b4", "#4b505a", "#bd8a50"],
		"plain",
		{ earSet: 0.14, noseWidth: 0.18, pads: 0.48, cheeks: 0.39, forehead: 0.4 },
	),
	siamese: portrait("シャム", "wedge", 0.26, "smooth", seal, "point", {
		bridge: 0.55,
		cheeks: -0.6,
		pads: -0.65,
		earSet: 0.39,
		eyeTilt: 0.22,
		aperture: -0.29,
	}),
	maineCoon: portrait(
		"メインクーン",
		"square",
		0.329,
		"long",
		brown,
		"mackerel",
		{
			earSet: -0.32,
			noseWidth: 0.45,
			tufts: 0.86,
			aperture: -0.24,
			pads: 0.55,
			chin: 0.28,
		},
	),
	ragdoll: portrait(
		"ラグドール",
		"american",
		0.301,
		"long",
		seal,
		"point",
		{ blaze: 0.72, bib: 0.72, socks: 0.88, cheeks: 0.23 },
		["round", 0.38],
	),
	bengal: portrait(
		"ベンガル",
		"american",
		0.265,
		"smooth",
		["#b99061", "#ead5b7", "#49372e", "#919457"],
		"rosette",
		{ nose: 0.31, bridge: 0.46, aperture: 0.18 },
		["square", 0.3],
	),
	abyssinian: portrait(
		"アビシニアン",
		"wedge",
		0.247,
		"smooth",
		["#ae7146", "#deaf81", "#51382d", "#a89852"],
		"ticked",
		{ earSet: 0.11, eyeTilt: -0.24, forehead: 0.12 },
		["american", 0.33],
	),
	norwegian: portrait(
		"ノルウェージャンフォレストキャット",
		"square",
		0.307,
		"long",
		silver,
		"classic",
		{ tufts: 0.36, bridge: 0.93, forehead: -0.42, cheeks: -0.32, pads: -0.3 },
		["wedge", 0.43],
	),
	japaneseBobtail: portrait(
		"ジャパニーズボブテイル",
		"bob",
		0.244,
		"smooth",
		["#e9dec8", "#b97948", "#4c413c", "#a39964"],
		"calico",
		{ blaze: 0.45, bib: 0.45, socks: 0.6 },
	),
};
type CatBreed = keyof typeof catBreeds;
export const catDialNames = Object.keys(catControls) as CatDial[];
/** Ranges for the shared quadruped sliders when fitting a feline base.
 * The cat's nose and bridge own the whole profile. Stacking the canine
 * muzzle and stop on top can pull the lips through the nose. */
export const catRanges: Record<string, readonly [number, number]> = {
	chest_deep: [-0.35, 0.4],
	waist_tuck: [-0.35, 0.4],
	muscle: [-0.4, 0.5],
	fat: [-0.35, 0.55],
	neck_thick: [-0.35, 0.4],
	tail_thick: [-0.3, 0.45],
	muzzle_wide: [-0.2, 0.3],
	skull_wide: [-0.25, 0.4],
	jaw_wide: [-0.25, 0.3],
	eye_size: [-0.2, 0.3],
	eye_apart: [-0.2, 0.25],
	ear_len: [-0.3, 0.3],
	ear_wide: [-0.2, 0.25],
	ear_round: [0, 0.25],
};
export const catHeight = [0.18, 0.38] as const;

/** Apply the same restrictions to a saved portrait and a programmatic
 * request. Preserve the legacy quadruped inputs for existing films. */
export function fitCatInput(input: AskedAnimal): AskedAnimal {
	if (input.species !== "cat" || !input.cat) return input;
	const result = { ...input };
	delete result.mixWith;
	delete result.mixAmount;
	delete result.horns;
	delete result.ears;
	const limit = (v: number, lo: number, hi: number) =>
		Math.min(hi, Math.max(lo, v));
	if (result.shoulderHeight !== undefined)
		result.shoulderHeight = limit(result.shoulderHeight, ...catHeight);
	if (input.dials) {
		result.dials = {};
		for (const [key, bounds] of Object.entries(catRanges)) {
			const n = input.dials[key];
			if (n !== undefined && Number.isFinite(n))
				result.dials[key] = limit(n, ...bounds);
		}
	}
	if (input.look) result.look = { ...input.look, pupil: "vertical" };
	if (input.tail) result.tail = { bushiness: input.tail.bushiness };
	if (input.coat) {
		const coat = { ...input.coat };
		delete coat.mane;
		delete coat.beard;
		delete coat.wool;
		result.coat = coat;
	}
	return result;
}
export function catMin(key: CatDial) {
	return ["tufts", "blaze", "bib", "socks", "tailTip"].includes(key) ? 0 : -1;
}
export function readCat(raw: unknown): CatOptions | undefined {
	if (!raw || typeof raw !== "object") return;
	const value = raw as Record<string, unknown>;
	if (typeof value.breed !== "string" || !Object.hasOwn(catBreeds, value.breed))
		return;
	const result: CatOptions = { breed: value.breed as CatBreed };
	if (
		typeof value.marking === "string" &&
		Object.hasOwn(catMarkings, value.marking)
	)
		result.marking = value.marking as CatMarking;
	for (const key of catDialNames) {
		const n = value[key];
		if (typeof n === "number" && Number.isFinite(n))
			result[key] = Math.min(1, Math.max(catMin(key), n));
	}
	return result;
}
export function catPortrait(options: CatOptions): Cat {
	const p = catBreeds[options.breed];
	const result: Cat = {
		breed: options.breed,
		marking: options.marking ?? p.marking,
		forehead: 0,
		bridge: 0,
		nose: 0,
		noseWidth: 0,
		earSet: 0,
		eyeBalance: 0,
		leftStripe: 0,
		rightStripe: 0,
		whorl: 0,
		pads: 0,
		chin: 0,
		cheeks: 0,
		eyeDepth: 0,
		eyeTilt: 0,
		aperture: 0,
		pupil: 0,
		browStripes: 0,
		cheekStripes: 0,
		blaze: 0,
		blazeOffset: 0,
		socks: 0,
		bib: 0,
		tailTip: 0,
		frontLeft: 0,
		frontRight: 0,
		hindLeft: 0,
		hindRight: 0,
		tufts: 0,
		...p.features,
	};
	if (result.marking === "tuxedo") {
		result.blaze = 0.5;
		result.bib = 0.5;
		result.socks = 0.42;
	}
	for (const key of catDialNames) result[key] = options[key] ?? result[key];
	return result;
}

/** Blend in metres. Each compressed shape has its own quantization step. */
type Base = Omit<SpeciesEntry, "delta"> & {
	delta: SpeciesEntry["delta"] | Float32Array;
};
export function catBase(family: FamilyModel, cat: Cat): Base {
	const { shape, blend } = catBreeds[cat.breed];
	function resolve(key: Build) {
		const base = family.catShapes?.find((entry) => entry.name === key);
		if (!base)
			throw new Error(
				"猫の基準形がありません。動物の素体を作り直して reduce を実行してください。",
			);
		return base;
	}
	const a = resolve(shape);
	if (!blend) return a;
	const [key, t] = blend,
		b = resolve(key);
	const mix = (left: Float32Array, right: Float32Array) =>
		left.map((x, i) => x * (1 - t) + right[i]! * t);
	return {
		...a,
		step: 1,
		delta: Float32Array.from(
			a.delta,
			(x, i) => (1 - t) * x * a.step + t * b.delta[i]! * b.step,
		),
		boneHead: mix(a.boneHead, b.boneHead),
		boneTail: mix(a.boneTail, b.boneTail),
		boneUp: mix(a.boneUp, b.boneUp),
		girth: mix(a.girth, b.girth),
	};
}
