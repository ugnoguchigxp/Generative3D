/** Read-only boundary. The text, motions and cast of a work never leave this module. */
import { join, basename } from "node:path";
import { roomAsked, roomValues } from "../../../src/rooms";
import { check } from "../../../src/play/check";
import { madeOf, withOwn } from "../../../src/play/own-stages";
import { lying } from "../../../src/play/beginning";
import type { Work, SceneScript } from "../../../src/play/script";
import type { Standing } from "../../../src/play/standing";
import type { StagePlan } from "../../../src/play/registered";
import { registered } from "../../play/registered";
import { repositoryRoot } from "../../root";
import { additionalLayout } from "./more-layouts";
import { hallItems } from "../../../src/explain/core/templates/hall-items";

const root = repositoryRoot();
type Settings = Record<string, string | number>;
export type Layout = {
	stage: string;
	room: Settings;
	item: string;
	source: string;
	at: string;
	position: readonly number[];
	yaw?: number;
	still: string;
};
export type Entry = {
	id: string;
	sample: boolean;
	reason: string;
	kind?: string;
	removed?: number;
	lit?: number;
	signature?: string;
	layout?: Layout;
	neutral?: boolean;
	setup?: string;
	items?: { type: string; position: readonly number[]; high: number }[];
};
export function canonical(data: unknown): string {
	return JSON.stringify(data, (_, v: unknown) =>
		v && typeof v === "object" && !Array.isArray(v)
			? Object.fromEntries(
					Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
				)
			: v,
	);
}
export function digest(data: unknown) {
	return new Bun.CryptoHasher("sha256").update(canonical(data)).digest("hex");
}
// Styles can override the generic defaults. Compare their effective values
// while leaving the author's compact choices intact in the published book.
export function effectiveRoom(room: Settings) {
	const overrides = Object.fromEntries(
		Object.entries(room).filter(([key]) => Object.hasOwn(roomValues, key)),
	);
	const fields = registered.stages.room!.values!;
	const defaults = Object.fromEntries(
		Object.entries(fields).map(([k, v]) => [
			k,
			"usual" in v ? v.usual : undefined,
		]),
	);
	return { ...defaults, ...room, ...roomAsked(overrides) };
}
function attached(o: Standing) {
	const removed = new Set([
		...o.holds.values(),
		...o.keeps.keys(),
		...o.wears.keys(),
	]);
	for (let n = -1; n !== removed.size;) {
		n = removed.size;
		for (const [child, parent] of o.within)
			if (removed.has(parent)) removed.add(child);
	}
	return removed;
}

/** Compare the resolved opening while keeping the original cast and actions on each source. */
function setupOf(
	work: Work,
	scene: SceneScript,
	stage: StagePlan,
	o: Standing,
) {
	if (scene.begins === "as-left") return;
	const { like, values = {} } = madeOf(work, scene.stage);
	const part = new Map(work.props.map((prop) => [prop.id, prop]));
	const ordered = [...o.at].map(([id, at]) => {
		const prop = part.get(id);
		if (!prop)
			return [
				id,
				canonical({
					at,
					role: o.became.get(id) ?? "person",
					down: o.down.get(id),
					afloat: o.afloat.has(id),
				}),
			] as const;
		const def = registered.props[prop.prop]!;
		const settings = Object.fromEntries(
			Object.entries(def.values ?? {}).map(([key, field]) => [
				key,
				"usual" in field ? field.usual : undefined,
			]),
		);
		const { in: _container, ...pose } = lying(stage, id, o);
		return [
			id,
			canonical({
				at,
				type: prop.prop,
				version: def.version,
				settings: { ...settings, ...prop.values },
				pose,
				state: o.much.get(id),
				open: o.opened.has(id),
			}),
		] as const;
	});
	const relations = [
		o.holds,
		o.wears,
		o.keeps,
		o.within,
		o.faces,
		o.sits,
		o.looks,
	];
	const names = new Map(ordered);
	const labels = ordered.map(([, label]) => label);
	// Equal nodes with links can occupy different roles in the graph. Retain those sources separately.
	const same = new Set(
		labels.filter((label, i) => labels.indexOf(label) !== i),
	);
	if (
		relations.some((relation) =>
			[...relation].some(
				([a, b]) =>
					same.has(names.get(a) ?? "") || same.has(names.get(b) ?? ""),
			),
		)
	)
		return;
	const links = relations.map((relation) =>
		[...relation]
			.map(([a, b]) => canonical([names.get(a) ?? a, names.get(b) ?? b]))
			.sort(),
	);
	const room = { ...values, ...stage.instead };
	return digest([
		like,
		stage.version,
		like === "room" ? effectiveRoom(room) : room,
		work.seed,
		scene.time,
		scene.weather ?? "clear",
		scene.seen,
		labels.sort(),
		links,
		Object.keys(stage.fixtures ?? {})
			.map((id) => [id, o.much.get(id) ?? 0])
			.sort(),
	]);
}
function sceneOf(
	id: string,
	w: Work,
	s: SceneScript,
	stage: StagePlan,
	o: Standing,
): Entry {
	const b = s.begins;
	if (b === "as-left") return { id, sample: false, reason: "previous" };
	const { like, values = {} } = madeOf(w, s.stage);
	if (like !== "room")
		return { id, sample: false, reason: "stage", kind: like };
	const explicit = w.props.filter((p) => Object.hasOwn(b.at, p.id));
	const complex =
		!!b.are ||
		s.beats[0]?.events.some((e) => e.do === "sit" && e.already) ||
		Object.keys(b.at).length + 1 > 12 ||
		explicit.some(
			(p) =>
				!!b.faces?.[p.id] ||
				Object.hasOwn(b.at, b.at[p.id]!) ||
				Object.keys(p.values ?? {}).some((k) => {
					const rule = registered.props[p.prop]?.values?.[k];
					return k === "does" || !rule || "longest" in rule;
				}),
		);
	if (complex) return { id, sample: false, reason: "complex" };
	const removed = attached(o);
	const kept = w.props.filter((p) => o.at.has(p.id) && !removed.has(p.id));
	const room = { ...values, ...stage.instead };
	const active = Object.keys(stage.fixtures ?? {})
		.filter((k) => o.much.get(k))
		.sort();
	const items = kept.map((p) => {
		const def = registered.props[p.prop]!;
		const pose = lying(stage, p.id, o);
		const settings: Settings = {};
		for (const [key, field] of Object.entries(def.values ?? {})) {
			if ("longest" in field) continue;
			settings[key] = p.values?.[key] ?? field.usual;
		}
		const neutral =
			(p.prop === "chessrows" && settings.seats === "seats-empty") ||
			(p.prop === "tierseats" && settings.who === "nobody");
		if (p.prop === "chessrows") settings.seats = "seats-empty";
		if (p.prop === "tierseats") settings.who = "nobody";
		return {
			type: p.prop,
			version: def.version,
			at: o.at.get(p.id)!,
			position: pose.at,
			yaw: pose.yaw,
			high: pose.high ?? 0,
			settings,
			state: o.much.get(p.id) ?? 0,
			neutral,
		};
	});
	const row: Entry = {
		id,
		sample: true,
		reason: "unclassified",
		removed: removed.size,
		lit: active.length,
		items: items.map(({ type, position, high }) => ({ type, position, high })),
		signature: digest([
			stage.version,
			effectiveRoom(room),
			items.length === 1 && items[0]!.type === "chessrows" ? [] : active,
			items.map((v) => canonical({ ...v, neutral: undefined })).sort(),
		]),
	};
	if (!items.length) return { ...row, reason: "room-only" };
	if (items.length !== 1) return row;
	const item = items[0]!;
	if (
		item.type === "letter" &&
		item.version === 3 &&
		(stage.version === 2 || stage.version === 3) &&
		item.high > 0 &&
		item.at === "table-middle"
	)
		return { ...row, reason: "paper-only" };
	if (
		item.type !== "wreathscale" &&
		item.type !== "chessrows" &&
		item.type !== "tierseats"
	)
		return row;
	const selected = hallItems[item.type];
	const balance = item.type === "wreathscale";
	const chess = item.type === "chessrows";
	if (
		(stage.version !== 2 && stage.version !== 3) ||
		item.version !== (balance ? 3 : 1) ||
		item.high !== 0 ||
		item.state !== 0 ||
		(!chess && active.length > 0) ||
		item.yaw !== 0 ||
		room.table !== "none" ||
		(balance && !Number(room.pillars)) ||
		stage.instead ||
		removed.size
	)
		return { ...row, reason: "unsupported-layout" };
	// Everything that could select another pose is checked before using the static GLB.
	if (
		Object.keys(item.settings).join() !==
		(balance ? "" : chess ? "seats" : "who")
	)
		return { ...row, reason: "unknown-setting" };
	let position = item.position;
	if (item.type === "tierseats") {
		const [x, z] = position;
		const edge = Number(room.wide) / 2 - 4;
		// Leave clearance for the end of the benches and the trim on the wall.
		const inside = Math.min(edge, Math.max(-edge, x));
		if (!(edge > 0) || Math.abs(inside - x) > 0.65)
			return { ...row, reason: "unsupported-layout" };
		position = [inside, z];
	}
	return {
		...row,
		reason: "candidate",
		neutral: item.neutral,
		layout: {
			// Room v3 changed the draw distance of table seats. This room has none.
			stage: "stages/room@2",
			room,
			item: item.type,
			source: "props/" + item.type + "@" + item.version,
			at: item.at,
			position,
			still: selected.still,
		},
	};
}

export function extract(
	name: string,
	raw: unknown,
	includeSetups = false,
): Entry[] {
	const result = check(raw, registered);
	if (!result.work || result.faults.length) {
		const details = result.faults
			.slice(0, 3)
			.map(({ of, why }) => (of ? `${of}: ${why}` : why));
		throw new Error(
			[
				`${name} の台本検査に失敗しました（${result.faults.length}件）。`,
				...details,
			].join("\n"),
		);
	}
	const { work, scenes } = result;
	const { stages } = withOwn(work, registered);
	return work.scenes.map((s, i) => {
		const id = name + "#" + s.id;
		if (s.as === "title") return { id, sample: false, reason: "title" };
		const j = scenes[i]!;
		if (j.other || !j.opening)
			return { id, sample: false, reason: "unresolved" };
		const place = stages[s.stage]!;
		const row = sceneOf(id, work, s, place, j.opening);
		return {
			...additionalLayout(row, work, s, place, j.opening),
			...(includeSetups && { setup: setupOf(work, s, place, j.opening) }),
		};
	});
}

const files = (glob: string) => [...new Bun.Glob(glob).scanSync(root)].sort();

export async function scanTales() {
	const rows: Entry[] = [];
	const tales = files("scripts/play/tales/*.json");
	for (const path of tales)
		rows.push(
			...extract(
				basename(path, ".json"),
				await Bun.file(join(root, path)).json(),
			),
		);
	return { tales: tales.length, rows };
}

export async function scan() {
	const tales = await scanTales();
	// Never evaluate a film program to discover its chapters.
	const works = [];
	for (const file of files("works/*/episode.json")) {
		const name = file.split("/")[1]!;
		if (!(await Bun.file(join(root, "works", name, "main.json")).exists()))
			continue;
		const source = await Bun.file(join(root, file)).json();
		const scenes = source.do?.find(
			(line: { let?: { episode?: unknown } }) => line.let?.episode,
		)?.let.episode.scenes;
		const uses = new Set<string>();
		for (const path of files("works/" + name + "/**/*.json")) {
			const data = await Bun.file(join(root, path)).json();
			if (data?.format !== "film") continue;
			for (const [ref, names] of Object.entries(data.needs ?? {})) {
				if (ref.endsWith("/film/tabletop")) uses.add("tabletop");
				if (Array.isArray(names) && names.includes("planRoom"))
					uses.add("planRoom");
			}
		}
		works.push({
			name,
			chapters: Array.isArray(scenes) ? scenes.length : null,
			uses: [...uses].sort(),
			reason: "needs-static-layout",
		});
	}
	return { ...tales, works };
}
