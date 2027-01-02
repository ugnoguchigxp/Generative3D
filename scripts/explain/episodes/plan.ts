import { readFileSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../../root";
import { digest, effectiveRoom, type Entry, type Layout } from "./extract";
import {
	hallItems,
	isHallItem,
} from "../../../src/explain/core/templates/hall-items";
import checks from "./checks.json";

const root = repositoryRoot();
export type Book = Record<string, Layout & { title: string }>;
export type Decision = {
	id: string;
	action: "create" | "reuse" | "skip" | "hold";
	reason: string;
	template?: string;
	representative?: string;
	layout?: string;
};
type Review = (typeof checks)[number];
export const fingerprint = (path: string) =>
	new Bun.CryptoHasher("sha256")
		.update(readFileSync(join(root, path)))
		.digest("hex");
export const registryFile = join(root, "src/explain/core/templates/rooms.json");

export function verified() {
	return checks.filter((c) => {
		if (
			!/^[a-z][a-z0-9-]+@[1-9]\d*$/.test(c.template) ||
			!isHallItem(c.item) ||
			!c.clear ||
			c.checked.join() !== "wide,close,side" ||
			!c.observation
		)
			return false;
		return (
			c.renderer === fingerprint("scripts/explain/space/room.ts") &&
			(c.item !== "tierseats" ||
				c.geometry === fingerprint("src/crowd/benches.ts")) &&
			c.asset ===
				fingerprint(
					"src/props/modelled/assets/" + hallItems[c.item].asset + ".glb",
				) &&
			c.note ===
				fingerprint("catalog/scenes/" + c.template.split("@")[0] + ".md")
		);
	});
}
export function layoutDigest(data: Layout) {
	return digest({
		...data,
		room: data.stage.startsWith("stages/room@")
			? effectiveRoom(data.room)
			: data.room,
	});
}
function published(data: Book[string]) {
	const { title, ...layout } = data;
	return { title, key: layoutDigest(layout) };
}
export function select(rows: Entry[], existing: Book, approved: Review[]) {
	const decisions: Decision[] = [],
		additions: Book = {},
		issues: string[] = [];
	const order = rows.toSorted(
		(a, b) =>
			Number(!!b.neutral) - Number(!!a.neutral) ||
			(a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
	);
	const groups = new Map<string, Entry[]>();
	for (const row of order) {
		if (!row.layout) {
			decisions.push({
				id: row.id,
				action: ["room-only", "paper-only", "title"].includes(row.reason)
					? "skip"
					: "hold",
				reason: row.reason,
			});
			continue;
		}
		const key = layoutDigest(row.layout);
		const group = groups.get(key) ?? [];
		group.push(row);
		groups.set(key, group);
	}
	const matched = new Set<string>();
	for (const [key, group] of groups) {
		const leader = group[0]!,
			layout = leader.layout!;
		const hits = approved.filter(
			(c) => c.clear && c.item === layout.item && c.layout === key,
		);
		const previous = Object.keys(existing).filter(
			(k) => published(existing[k]!).key === key,
		);
		const review = hits.length === 1 ? hits[0] : undefined;
		const id = review?.template;
		const hold = (reason: string) => {
			for (const r of group)
				decisions.push({ id: r.id, action: "hold", reason, layout: key });
		};
		if (!review || !id) {
			hold("needs-review");
			continue;
		}
		if (
			previous.length > 1 ||
			(previous.length === 1 && previous[0] !== id) ||
			Object.hasOwn(additions, id) ||
			(Object.hasOwn(existing, id) &&
				(!previous.length || existing[id]!.title !== review.title))
		) {
			issues.push(id + " の登録と配置が一致しません。");
			hold("conflicting-registration");
			continue;
		}
		// A second configuration for the same instrument needs an explicit comparison.
		if (
			!previous.length &&
			[...Object.values(existing), ...Object.values(additions)].some(
				(x) => x.item === layout.item,
			)
		) {
			hold("similar-layout");
			continue;
		}
		matched.add(id);
		if (!previous.length) additions[id] = { title: review.title, ...layout };
		for (const row of group) {
			const create = !previous.length && row === leader;
			decisions.push({
				id: row.id,
				action: create ? "create" : "reuse",
				template: id,
				layout: key,
				representative: leader.id,
				reason: previous.length
					? "published"
					: create
						? "reviewed"
						: "same-layout",
			});
		}
	}
	for (const id of Object.keys(existing))
		if (!matched.has(id)) issues.push(id + " の検証済み出典が見つかりません。");
	decisions.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
	return { decisions, additions, issues };
}
export function totals(list: Decision[]) {
	const counts = { create: 0, reuse: 0, skip: 0, hold: 0 };
	for (const row of list) counts[row.action]++;
	return counts;
}
