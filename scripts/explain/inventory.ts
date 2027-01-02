import { registered } from "../play/registered";
import { nameOf, propNameOf, spellOf } from "../play/japanese";
import { keys, spec } from "../../src/explain/core/catalog";
/** Development-time audit only. Never imported by the browser or a question. */
export function inventory() {
	const supported = new Map(
		keys.flatMap((k) => {
			const src = spec(k).source;
			return src ? [[src, k] as const] : [];
		}),
	);
	const rows = [];
	for (const kind of ["stages", "props", "spells"] as const) {
		for (const [id, d] of Object.entries(registered[kind] ?? {})) {
			const ref = kind + "/" + id + "@" + d.version;
			const key = supported.get(ref);
			const title = (
				kind === "spells" ? spellOf : kind === "props" ? propNameOf : nameOf
			)(id);
			rows.push({
				ref,
				title,
				adapter: key ?? null,
				reason: key ? undefined : "解説用の操作と表示は未検証",
			});
			supported.delete(ref);
		}
	}
	if (supported.size)
		throw new Error(
			"登録の消失または版違い " + [...supported.keys()].join(", "),
		);
	return rows;
}
