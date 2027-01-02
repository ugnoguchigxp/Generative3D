/** Compare a draft or a finished cast with existing parts, without running any film or rewriting its source. */
import { basename, dirname, join, relative } from "node:path";
import { z } from "zod";
import { plainHair } from "../../src/people/hair";
import { readModel } from "../../src/people/model";
import { plainWear } from "../../src/people/outfit";
import { maker } from "../../src/people/person";
import { scales, type Axis } from "../people/portrait-card";
import { portraitMeasures, type Vector } from "../people/portrait-measures";
import { openStudio } from "../people/studio";
import { castOf } from "../../src/acting";
import { misasked } from "../play/asked";
import { reports, root, source } from "./build";

const object = z.record(z.string(), z.unknown());
const script = z.object({
	cast: z.array(
		z.object({ id: z.string(), name: z.string().optional(), person: object }),
	),
	scenes: z
		.array(
			z.object({
				begins: z.union([z.literal("as-left"), z.object({ at: object })]),
			}),
		)
		.optional(),
});

/** A cast without blocking yet includes everyone. A staged script may also contain voice-only parts. */
export function roles(file: string, raw: unknown) {
	const { cast, scenes } = Array.isArray(object.parse(raw).cast)
		? script.parse(raw)
		: script.parse({
				cast: Object.entries(z.record(z.string(), object).parse(raw)).map(
					([id, person]) => ({ id, person }),
				),
			});
	const onStage = new Set(
		scenes?.flatMap(({ begins }) =>
			begins === "as-left" ? [] : Object.keys(begins.at),
		),
	);
	return cast
		.filter((c) => !scenes || onStage.has(c.id))
		.map(({ id, name, person }) => {
			const p = castOf(person);
			const missing = [
				...misasked(person).map((e) => e.why),
				...["seed", "looks", "drawn", "likeness"].filter(
					(key) => person[key] === undefined,
				),
				...(!p.portrait ? ["portrait"] : []),
				...(!Object.values(p.face).some((v) => v !== 0) ? ["face"] : []),
				...(!p.look.relief ? ["look.relief"] : []),
			];
			return { key: file + "#" + id, name, p, missing };
		});
}
type Role = ReturnType<typeof roles>[number];

// Measure the finished head in portrait-card steps. Clothes, colour, hair and build don't enter the ranking.
const features = {
	輪郭: ["length", "jaw", "cheek", "chinLength", "chinProjection", "forehead"],
	目元: [
		"tilt",
		"opening",
		"eyeWidth",
		"spacing",
		"depth",
		"lidPeak",
		"browGap",
		"browSlope",
		"arch",
	],
	鼻: ["noseLength", "noseWidth", "noseBridge", "projection", "noseTip"],
	口元: ["noseToMouth", "mouthWidth", "upperLip", "lowerLip"],
} satisfies Record<string, Axis[]>;
const axes = Object.values(features).flat();
function distance(a: Vector, b: Vector, keys: readonly Axis[] = axes) {
	return Math.sqrt(
		keys.reduce((sum, k) => sum + ((a[k] - b[k]) / scales[k]) ** 2, 0) /
			keys.length,
	);
}

/** Compare the cut independently of the face, hair colour and hat. */
function hairDistance(a: Role, b: Role) {
	const x = a.p.hair,
		y = b.p.hair;
	const parts = [
		"long",
		"full",
		"part",
		"partDepth",
		"frontLift",
		"sweep",
		"fringe",
		"line",
		"recess",
	] as const;
	return parts.reduce(
		(sum, k) => sum + (x[k] - y[k]) ** 2,
		Number(x.bald !== y.bald),
	);
}

export function comparisons(
	current: Role[],
	past: Role[],
	model: ReturnType<typeof readModel>,
) {
	const make = maker(model),
		measure = portraitMeasures(model);
	const all = [...current, ...past].map((role) => {
		const neutral = { ...role.p, mood: {} };
		return { role, shape: measure(neutral, make(neutral)) };
	});
	return all.slice(0, current.length).map(({ role, shape }) => {
		const others = all
			.filter((other) => other.role !== role)
			.map((other) => ({ ...other, d: distance(shape, other.shape) }))
			.sort((a, b) => a.d - b.d);
		const nearest = others.map((o) => o.role);
		// Order the cut matches only. The face search above always considers the entire cast.
		const group = ({ p }: Role) =>
			Math.sign(p.sex) !== Math.sign(role.p.sex)
				? 2
				: Bun.deepEquals(p.origin, role.p.origin)
					? 0
					: 1;
		const sameHair = nearest
			.filter((r) => r.p.hair.kind === role.p.hair.kind)
			.sort(
				(a, b) =>
					group(a) - group(b) ||
					hairDistance(role, a) - hairDistance(role, b) ||
					Math.abs(a.p.age - role.p.age) - Math.abs(b.p.age - role.p.age),
			);
		const inWork = nearest.find((r) => current.includes(r));
		const inPast = nearest.find((r) => !current.includes(r));
		const hair = sameHair.find((r) => r !== inWork && r !== inPast);
		// An earlier age or a change of costume can occupy the closest slot.
		// Keep it in the picture, but compare the nearest distinct seeds too.
		const different = others.filter((o) => o.role.p.seed !== role.p.seed);
		const neighbours = [
			different.find((o) => current.includes(o.role)),
			different.find((o) => !current.includes(o.role)),
		].flatMap((o) =>
			o
				? [
						{
							key: o.role.key,
							distance: o.d,
							features: Object.entries(features).map(([name, keys]) => ({
								name,
								distance: distance(shape, o.shape, keys),
							})),
						},
					]
				: [],
		);
		return {
			neighbours,
			row: [role, inWork, inPast, hair].filter((r): r is Role => !!r),
			sameHair,
			sameSeed: nearest.filter((r) => r.p.seed === role.p.seed),
			sameFace: others.filter((o) => o.d === 0).map((o) => o.role),
		};
	});
}

const keys = (items: Role[]) => items.map((it) => it.key).join(", ");
/** Second row: show the same faces with their brows and features visible, without the clues of dress and expression. */
export function portraitRows(row: Role[]) {
	const cast = row.map((it) => it.p);
	return cast.concat(
		cast.map<Role["p"]>((p) => ({
			...p,
			mood: {},
			hair: { ...plainHair, kind: "sidePart", part: 0.8, frontLift: 0.4 },
			wear: { ...plainWear, top: "tee" },
			look: { ...p.look, hair: "darkBrown", beard: "none", tattoo: "none" },
		})),
	);
}

async function draw(rows: Role[][], dir: string) {
	const studio = await openStudio();
	try {
		for (const [index, row] of rows.entries()) {
			const path = join(dir, index + 1 + ".webp");
			await studio.draw(
				{
					people: portraitRows(row),
					turns: [0, 37],
					columns: row.length * 2,
					view: "face",
					width: 182,
					height: 202,
				},
				path,
			);
			console.log(relative(root, path), keys(row));
		}
	} finally {
		await studio.close();
	}
}

export function otherCasts(target: string) {
	return ["scripts/play/tales/*.json", "works/*/cast.json"]
		.flatMap((pattern) => [
			...new Bun.Glob(pattern).scanSync({
				cwd: root,
				absolute: true,
				onlyFiles: true,
			}),
		])
		.filter((path) => path !== target)
		.sort();
}

async function main(args: string[]) {
	const paths = args.filter((a) => a !== "--draw");
	const file = paths[0];
	if (!file || paths.length !== 1 || !file.endsWith(".json"))
		throw Error(
			"bun scripts/film/portraits.ts <台本.json または cast.json> [--draw]",
		);
	const target = source(file);
	const load = async (path: string) =>
		roles(relative(root, path), await Bun.file(path).json());
	const current = await load(target);
	if (!current.length) {
		console.log("画面に出る人はいません。");
		return;
	}
	const past = (await Promise.all(otherCasts(target).map(load))).flat();
	const model = readModel(
		await Bun.file(join(root, "src/people/assets/people.bin")).bytes(),
	);
	const matches = comparisons(current, past, model);
	console.log(
		"今回",
		current.length,
		"役、ほかの作品",
		past.length,
		"役。順に本人、同作と他作で顔が近い役、髪が近い役（該当なしは省略）。",
	);
	console.log(
		"顔の差は24寸法の二乗平均平方根。各寸法は観察カードの1段を単位とし、0に近いほど似ています。",
	);
	for (const { row, sameHair, sameSeed, sameFace, neighbours } of matches) {
		const role = row[0]!;
		console.log(keys(row), role.name ?? "", role.p.hair.kind);
		for (const match of neighbours)
			console.log(
				"  顔の差",
				match.key,
				match.distance.toFixed(2),
				match.features
					.map((f) => f.name + " " + f.distance.toFixed(2))
					.join("、"),
			);
		if (role.missing.length) {
			console.error(role.key, "指定を確認", role.missing.join(", "));
			process.exitCode = 1;
		}
		if (sameSeed.length) console.log("  同じ seed", keys(sameSeed));
		if (sameFace.length) console.log("  顔の寸法が一致", keys(sameFace));
		const shared = sameHair.filter((r) => current.includes(r));
		if (shared.length) console.log("  同作で同じ髪型", keys(shared));
		if (sameHair.length)
			console.log(
				"  同じ髪型",
				sameHair.length,
				"役",
				keys(sameHair.slice(0, 3)),
			);
	}
	if (args.includes("--draw")) {
		console.log("上段は本来の配役、下段は髪形と服をそろえた無表情の顔です。");
		const name =
			basename(target) === "cast.json"
				? basename(dirname(target))
				: basename(target, ".json");
		await draw(
			matches.map((m) => m.row),
			join(reports, "portraits", name),
		);
	}
}
if (import.meta.main) await main(Bun.argv.slice(2));
