/**
 * Offline iterative likeness tuning pipeline.
 * Whoever is on file (catalog/people) may be tuned, at an age of theirs: "nikola-tesla:26".
 *   bun scripts/people/likeness.ts <id[:age]...> [--rounds=3] [--critic=llm|larm|both] [--ref=<image>] [--blind]
 * Outputs go to verification-reports/likeness/<id>/ (not kept by git).
 */
import { mkdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { merged, type OnFile } from "../cast/form";
import { everybody } from "../cast/store";
import type { Asked } from "../../src/people/asked";
import { beards, brows, hairs, irises, kinds } from "../../src/people/choices";
import {
	bodyDials,
	faceDials,
	hairDials,
	lookDials,
} from "../../src/people/dials";
import { extras } from "../../src/people/extras";
import { hairKinds, hats } from "../../src/people/hair";
import { baldness } from "../../src/people/hairline";
import {
	blindIdentify,
	type CriticKind,
	critiqueLikeness,
	hasLarm,
	makeFeatureCard,
	observeGeometry,
} from "./likeness-critic";
import { shootFour, stackProgress } from "./likeness-sheet";
import { openStudio } from "./studio";
import { understood } from "../../src/people/understood";

const args = process.argv.slice(2);
const flags = new Map<string, string>();
const ids: string[] = [];
for (const a of args) {
	if (a.startsWith("--")) {
		const [k, v = "true"] = a.slice(2).split("=");
		flags.set(k!, v);
	} else ids.push(a);
}
if (!ids.length) {
	console.error(
		"Usage: bun scripts/people/likeness.ts <id[:age]...> [--rounds=3] [--critic=llm|larm|both|two-stage] [--ref=<image>] [--blind] [--observe-only]",
	);
	process.exit(1);
}

const rounds = Math.max(1, Math.min(6, Number(flags.get("rounds") ?? 3)));
const requestedCritic = flags.get("critic") ?? "llm";
if (
	requestedCritic !== "llm" &&
	requestedCritic !== "larm" &&
	requestedCritic !== "both" &&
	requestedCritic !== "two-stage"
) {
	console.error(
		"Use --critic=llm, --critic=larm, --critic=both, or --critic=two-stage.",
	);
	process.exit(1);
}
const fallback = requestedCritic === "larm" && !hasLarm();
if (fallback) {
	console.warn("LARM_BASE_URL / LARM_API_TOKEN not set; falling back to llm");
}
const critic: CriticKind = fallback ? "llm" : requestedCritic;
const refPath = flags.get("ref");
const doBlind = flags.has("blind");
const observeOnly = flags.has("observe-only");

const CATALOG = [
	`kinds.contour: ${kinds.contour.map((k) => k.name).join(", ")}`,
	`kinds.eyes: ${kinds.eyes.map((k) => k.name).join(", ")}`,
	`kinds.nose: ${kinds.nose.map((k) => k.name).join(", ")}`,
	`kinds.mouth: ${kinds.mouth.map((k) => k.name).join(", ")}`,
	`kinds.ears: ${kinds.ears.map((k) => k.name).join(", ")}`,
	`hair.kind: ${hairKinds.map((h) => h.name).join(", ")}`,
	`hair.bald: ${baldness.join(", ")}`,
	`hair.hat: ${hats.map((h) => h.name).join(", ")}`,
	`hair dials: ${hairDials.map(([n, , l, h]) => `${n}(${l}..${h})`).join(", ")}`,
	`look.hair: ${Object.keys(hairs).join(", ")}`,
	`look.iris: ${Object.keys(irises).join(", ")}`,
	`look.brow: ${brows.map((b) => b.name).join(", ")}`,
	`look.beard: ${beards.map((b) => b.name).join(", ")}`,
	`look dials: ${Object.values(lookDials)
		.flat()
		.map(([n, , l, h]) => `${n}(${l}..${h})`)
		.join(", ")}`,
	`wear.glasses: ${extras.glasses.map((g) => g.name).join(", ")}`,
	`face dials: ${Object.values(faceDials)
		.flat()
		.map((d) => `${d.name}(${d.low}..${d.high})`)
		.join(", ")}`,
	`body dials: ${Object.values(bodyDials)
		.flat()
		.map((d) => `${d.name}(${d.low}..${d.high})`)
		.join(", ")}`,
	`top-level: likeness(0..1), drawn(0..1), origin({middleEastern,asian,white,black}), age(18..85), sex(-1..1)`,
].join("\n");

function mergeAsked(base: Asked, patch: Record<string, unknown>): Asked {
	const merged: Record<string, unknown> = { ...base };
	for (const key of ["kinds", "face", "body", "hair", "wear", "look", "mood"]) {
		const next = patch[key];
		if (next && typeof next === "object" && !Array.isArray(next)) {
			merged[key] = {
				...((base as Record<string, unknown>)[key] as object),
				...next,
			};
		}
	}
	for (const [k, v] of Object.entries(patch)) {
		if (["kinds", "face", "body", "hair", "wear", "look", "mood"].includes(k))
			continue;
		if (v !== undefined) merged[k] = v;
	}
	return understood(merged);
}

const mediaTypeOf = (p: string) => {
	const ext = extname(p).toLowerCase();
	if (ext === ".png") return "image/png";
	if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
	return "image/webp";
};

async function loadRef() {
	if (!refPath) return undefined;
	return {
		bytes: new Uint8Array(await Bun.file(refPath).arrayBuffer()),
		mediaType: mediaTypeOf(refPath),
	};
}

const known = (await everybody()).filter((it) => it.kind === "real");
/** Whom a blind look may choose from: thirty-one others from the same part of the world, taken evenly. */
function choicesFor(one: OnFile) {
	const others = known.filter(
		(it) => it.region === one.region && it.id !== one.id,
	);
	const step = Math.max(1, others.length / 31);
	return [
		one,
		...Array.from(
			{ length: Math.min(31, others.length) },
			(_, i) => others[Math.floor(i * step)]!,
		),
	]
		.map((it) => ({ id: it.id, label: it.names[0]! }))
		.sort((a, b) => a.id.localeCompare(b.id));
}

const studio = await openStudio();
const refImage = await loadRef();
try {
	for (const rawId of ids) {
		const [id, variant] = rawId.split(":");
		const entry = known.find((it) => it.id === id);
		if (!entry) {
			console.error(`Nobody real is on file as ${id}`);
			continue;
		}
		const chosenVariant = variant ?? entry.usual;
		const era = entry.variants[chosenVariant];
		if (!era) {
			console.error(
				`${id} has no ${chosenVariant}: ${Object.keys(entry.variants).join(", ")}`,
			);
			continue;
		}
		const folder = join(
			"verification-reports/likeness",
			`${id}-${chosenVariant}`,
		);
		await mkdir(folder, { recursive: true });
		let current = understood(merged(entry.base, era)) as Asked;
		if (observeOnly) {
			const sheetPath = join(folder, "observe.webp");
			await shootFour(studio, current, sheetPath);
			const sheet = new Uint8Array(await Bun.file(sheetPath).arrayBuffer());
			const backend = critic === "larm" && hasLarm() ? "larm" : "llm";
			const obs = await observeGeometry(backend, { sheet, refImage });
			await Bun.write(
				join(folder, "observation.json"),
				JSON.stringify(obs, null, 2),
			);
			console.log(
				`[observe:${backend}] ${id}:${chosenVariant} -> ${obs.topDiffs.join(" / ")}`,
			);
			continue;
		}

		if (doBlind) {
			const sheetPath = join(folder, "final.webp");
			await shootFour(studio, current, sheetPath);
			const sheet = new Uint8Array(await Bun.file(sheetPath).arrayBuffer());
			const backend = critic === "larm" && hasLarm() ? "larm" : "llm";
			const guess = await blindIdentify(backend, sheet, choicesFor(entry));
			await Bun.write(
				join(folder, "blind.json"),
				JSON.stringify(
					{
						target: id,
						variant: chosenVariant,
						backend,
						correct: guess.bestId === id,
						...guess,
					},
					null,
					2,
				),
			);
			console.log(
				`[blind] ${id}:${chosenVariant} -> ${guess.bestId} (${guess.bestId === id ? "OK" : "MISS"}, free="${guess.freeGuess}", conf=${guess.confidence.toFixed(2)})`,
			);
			continue;
		}

		const card = await makeFeatureCard(
			{
				id: id!,
				name: entry.names[0]!,
				age: current.age ?? 35,
				era: chosenVariant,
			},
			refImage,
		);
		await Bun.write(join(folder, "card.json"), JSON.stringify(card, null, 2));

		const roundPaths: string[] = [];
		for (let r = 0; r <= rounds; r++) {
			const sheetPath = join(folder, `round-${r}.webp`);
			await shootFour(studio, current, sheetPath);
			roundPaths.push(sheetPath);
			if (r === rounds) break;
			const sheet = new Uint8Array(await Bun.file(sheetPath).arrayBuffer());
			const result = await critiqueLikeness(critic, {
				card,
				current: current as Record<string, unknown>,
				catalog: CATALOG,
				sheet,
				refImage,
			});
			await Bun.write(
				join(folder, `critique-${r}.json`),
				JSON.stringify(result, null, 2),
			);
			current = mergeAsked(current, result.patch);
			console.log(
				`[${id}:${chosenVariant} r${r}] gaps: ${result.gaps.join(" / ")}`,
			);
		}
		await stackProgress(roundPaths, join(folder, "progress.webp"));
		await Bun.write(
			join(folder, "person.json"),
			JSON.stringify(current, null, 2),
		);
		console.log(`Saved ${folder}/progress.webp and person.json`);
	}
} finally {
	await studio.close();
}
