import { z } from "zod";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../../root";

const name = z.string().regex(/^[a-z][a-z0-9-]*$/);
const text = z.string().min(1),
	integer = z.int().nonnegative();
const point = z.tuple([integer, integer]);
const line = z.strictObject({ id: text, text });
const common = { id: name, intent: text };
const choice = z
	.strictObject({
		...common,
		cue: text,
		context: z.tuple([line, line, line]),
		window: z.strictObject({
			fromStop: text,
			untilStop: text,
			minWaitSeconds: z.number().min(4),
		}),
		captionRect: z.tuple([integer, integer, integer, integer]),
		samples: z
			.array(
				z.strictObject({
					id: text,
					fraction: z.number().min(0).max(1),
					offset: z.int(),
					rings: z.tuple([z.boolean(), z.boolean()]),
				}),
			)
			.length(4),
		annuli: z
			.array(
				z.strictObject({
					id: text,
					center: point,
					inner: integer,
					outer: integer,
				}),
			)
			.length(2),
	})
	.superRefine((v, ctx) => {
		const bad = (message: string) => ctx.addIssue({ code: "custom", message });
		const [x, y, right, bottom] = v.captionRect;
		if (!(x < right && right <= 960 && y < bottom && bottom <= 540))
			bad("字幕領域");
		if (
			v.context[0].id !== v.window.fromStop ||
			v.context[1].id !== v.cue ||
			v.window.untilStop !== v.cue
		)
			bad("台詞の順");
		for (const [i, a] of v.annuli.entries()) {
			const [cx, cy] = a.center;
			if (
				a.id !== ["B+", "A-"][i] ||
				a.inner >= a.outer ||
				Math.min(cx, cy, 959 - cx, 539 - cy) < a.outer + 3
			)
				bad("円環 " + a.id);
		}
		for (const [i, s] of v.samples.entries()) {
			if (
				s.id !== ["beforeB", "showB", "beforeA", "showA"][i] ||
				s.fraction !== (i < 2 ? 0 : 0.48) ||
				s.offset !== (i % 2) - 1 ||
				s.rings[0] !== i > 0 ||
				s.rings[1] !== (i === 3)
			)
				bad("表示順 " + s.id);
		}
	});
export type Choice = z.infer<typeof choice>;
const event = z.enum([
	"PAPER",
	"YARD",
	"FIX",
	"OVER",
	"FIVE",
	"TWENTY",
	"FIELD",
	"HIT",
	"WAITS",
	"LANDS",
	"HIT2",
	"WAITS2",
	"LANDS2",
	"NEAR20",
	"VANISH",
	"TAPES",
	"LAST",
	"HIT3",
	"LANDS3",
	"PRINT",
]);
const fields = {
	entry: text,
	take: text,
	size: z.tuple([z.literal(960), z.literal(540)]),
	fps: z.int().positive(),
};
const film = z
	.discriminatedUnion("clock", [
		z.strictObject({
			...fields,
			clock: z.literal("hayabusa"),
			scenes: z
				.array(
					z.union([choice, z.strictObject({ ...common, cue: text, text })]),
				)
				.min(1),
		}),
		z.strictObject({
			...fields,
			clock: z.literal("train"),
			scenes: z
				.array(z.strictObject({ ...common, seconds: z.number().nonnegative() }))
				.min(1),
		}),
		z.strictObject({
			...fields,
			clock: z.literal("quantum-cat"),
			scenes: z
				.array(z.strictObject({ ...common, view: text, lens: text }))
				.min(1),
		}),
		z.strictObject({
			...fields,
			clock: z.literal("pascal"),
			scenes: z
				.array(z.strictObject({ ...common, before: text, after: text }))
				.min(1),
		}),
		z.strictObject({
			...fields,
			clock: z.literal("six-wheels"),
			scenes: z
				.array(z.strictObject({ ...common, events: z.array(event).min(1) }))
				.min(1),
		}),
	])
	.superRefine((v, ctx) => {
		const train = v.clock === "train";
		const folder = (train ? "examples/film/" : "works/") + v.clock + "/";
		if (
			!v.entry.startsWith(folder) ||
			!/^[-a-z0-9_]+\.json$/.test(v.entry.slice(folder.length)) ||
			v.take !== (train ? "soft" : "default") ||
			v.fps !== (train ? 30 : 24)
		)
			ctx.addIssue({ code: "custom", message: "入口、候補、fps " + v.entry });
		if (new Set(v.scenes.map((s) => s.id)).size !== v.scenes.length)
			ctx.addIssue({ code: "custom", message: "重複ID" });
	});
export type Work = z.infer<typeof film>;
export type Clock = Work["clock"];
export const digest = (s: string | Uint8Array) => Bun.SHA256.hash(s, "hex");
const folder = join(repositoryRoot(), "test/fixtures/film-regression");
const hex = z.string().regex(/^[0-9a-f]{64}$/);
const index = z.strictObject({
	schemaVersion: z.literal(1),
	baseCommit: z.string().regex(/^[a-f0-9]{40}$/),
	suite: name,
	hash: hex,
});
const rules = z.strictObject({
	detector: z.literal("v1"),
	dark: z.literal(100),
	off: z.literal(0.05),
	low: z.literal(0.2),
	high: z.literal(0.7),
	outside: z.literal(0.1),
	bright: z.literal(195),
	noCaption: z.literal(100),
	caption: z.literal(2000),
	delta: z.literal(8),
	global: z.literal(0.005),
	tile: z.literal(0.05),
	region: z.literal(0.01),
});
export type Rules = z.infer<typeof rules>;
const json = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
export function suite(version: string) {
	const path = join(folder, name.parse(version));
	const settings = rules.parse(json(join(path, "rules.json")));
	const works = readdirSync(path)
		.sort()
		.filter((p) => p !== "rules.json")
		.map((p) => {
			const data = film.parse(json(join(path, p)));
			if (p !== data.clock + ".json") throw Error("登録名 " + p);
			return data;
		});
	if (!works.length) throw Error("登録が空です");
	const detector = digest(
		readFileSync(join(repositoryRoot(), "scripts/film/regression/compare.ts")),
	);
	const hash = digest(JSON.stringify([settings, works, detector]));
	return { version, settings, works, detector, hash };
}
export type Suite = ReturnType<typeof suite>;
export function registry() {
	const spec = index.parse(json(join(folder, "index.json")));
	const base = suite(spec.suite);
	if (base.hash !== spec.hash)
		throw Error("採用済みの定義と異なります。新しい版を作ってください。");
	return { base, commit: spec.baseCommit };
}
export function mode(env: Record<string, string | undefined>) {
	const {
		FILM_CASE: id,
		FILM_ALL: all,
		FILM_MIGRATE: migrate,
		FILM_CALIBRATE: calibrate,
	} = env;
	if (
		[id, all, migrate, calibrate].filter((x) => x !== undefined).length > 1 ||
		(all !== undefined && all !== "1") ||
		(calibrate !== undefined && calibrate !== "1") ||
		id === "" ||
		migrate === ""
	)
		throw Error(
			"FILM_CASE、FILM_ALL=1、FILM_MIGRATE、FILM_CALIBRATE=1 の一つを指定してください",
		);
	if (calibrate && env.FILM_COMMIT !== undefined)
		throw Error("校正は作業版専用です。FILM_COMMIT は指定できません");
	if (env.FILM_BASE_DEPS !== undefined && (!migrate || !env.FILM_BASE_DEPS))
		throw Error(
			"FILM_BASE_DEPS は移行時に旧版の依存を準備した場所を指定してください",
		);
	return { id, all: all === "1", migrate, calibrate: calibrate === "1" };
}
export function ids(work: Work) {
	return work.scenes.map((s) => work.clock + "." + s.id);
}
