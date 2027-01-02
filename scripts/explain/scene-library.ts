import {
	expand,
	registered,
	templates,
	type Template,
} from "../../src/explain/core/templates";
import {
	recipe,
	restore,
	savable,
} from "../../src/explain/core/templates/desk";
import { spec } from "../../src/explain/core/catalog";
import type { DocumentState, Scene } from "../../src/explain/core/scenario";
import { check } from "../../src/explain/core/protocol";
import { studio } from "./space/render";
declare global {
	interface Window {
		sceneLibrary?: (input: string) => Promise<unknown>;
	}
}
export function example(template: string) {
	return expand(template as Template);
}
function caption(s: Scene) {
	const lead = s.nodes.find((n) => n.id === s.viewTarget)!;
	const view =
		lead.view === "wide" ? "全景" : lead.view === "above" ? "上から" : "横から";
	return (
		s.nodes
			.map(
				(n) =>
					spec(n.key).title +
					(n.place?.side === "left"
						? "（左隣）"
						: n.place?.side
							? "（右隣）"
							: ""),
			)
			.join("・") +
		" ／ " +
		view
	);
}
export async function browse(
	doc: DocumentState | undefined,
	valid: () => boolean,
	note: (s: string) => void,
) {
	const shelf = document.createElement("dialog");
	shelf.className = "shelf";
	shelf.ariaLabel = "シーンを開く";
	document.body.append(shelf);
	let next: Scene | undefined, preview: ReturnType<typeof studio> | undefined;
	const closed = new Promise<void>(
		(resolve) => (shelf.onclose = () => resolve()),
	);
	const owner = new AbortController();
	shelf.addEventListener("close", () => owner.abort());
	const text = (tag: string, value: string) => {
		const e = document.createElement(tag);
		e.textContent = value;
		shelf.append(e);
		return e;
	};
	let pending = false;
	function button(
		where: HTMLElement,
		label: string,
		fn: () => void | Promise<void>,
	) {
		const b = document.createElement("button");
		b.textContent = label;
		b.className = "choice";
		b.onclick = async () => {
			if (pending || !valid()) return;
			pending = true;
			try {
				await fn();
			} catch {
				status.textContent =
					"この組み合わせを利用できません。登録版と保存先を確認してください。";
			} finally {
				pending = false;
			}
		};
		where.append(b);
		return b;
	}
	const status = text("p", "");
	status.role = "status";
	shelf.oncancel = (e) => {
		if (pending) e.preventDefault();
	};
	shelf.showModal();
	try {
		const send = (request: object) =>
			window.sceneLibrary!(JSON.stringify(request));
		if (doc && window.sceneLibrary && savable(doc.scene)) {
			const data = recipe(doc.scene);
			const scene = restore(JSON.stringify(data));
			text("h2", "組み合わせを保存");
			text(
				"p",
				(doc.comparison ? "現在側のみ。" : "") +
					caption(scene) +
					"。手動の視点と選択を外し、動作の終わりを保存します。",
			);
			const canvas = document.createElement("canvas");
			shelf.append(canvas);
			preview = studio(canvas);
			const apply = await preview.prepare([scene], owner.signal);
			apply(1, undefined, () => {});
			preview.draw([scene], 1);
			button(text("section", ""), "この配置を保存", async () => {
				check(valid());
				await send({ op: "save", recipe: data });
				note("組み合わせを保存しました。");
				shelf.close();
			});
		}
		text("h2", "シーンテンプレート");
		const examples = text("section", "");
		for (const t of registered().filter(
			(k) => !document.body.dataset.scene || k === document.body.dataset.scene,
		))
			button(examples, templates[t].title, () => {
				next = example(t);
				shelf.close();
			});
		if (window.sceneLibrary) {
			text("h2", "保存した組み合わせ");
			const entries = (await send({ op: "list" })) as {
				id: number;
				body?: string;
			}[];
			if (!entries.length) text("p", "卓上に2点以上を置くと保存できます。");
			for (const { id, body } of entries) {
				const row = text("section", "");
				let scene: Scene | undefined;
				if (body) scene = restore(body);
				button(
					row,
					id + "　" + (scene ? caption(scene) : "この版は開けません"),
					async () => {
						next = restore((await send({ op: "open", id })) as string);
						shelf.close();
					},
				).disabled = !scene;
				if (body)
					button(row, "構成を見る", () => {
						const pre = document.createElement("pre");
						pre.textContent = JSON.stringify(JSON.parse(body), null, 2);
						row.querySelector("pre")?.remove();
						row.append(pre);
					});
				const remove = button(row, "削除", async () => {
					if (remove.textContent === "削除") {
						remove.textContent = "削除を確定";
						return;
					}
					await send({ op: "delete", id });
					row.remove();
				});
			}
		}
		button(text("section", ""), "閉じる", () => shelf.close());
		await closed;
		return next;
	} finally {
		shelf.remove();
		owner.abort();
		preview?.dispose();
	}
}
