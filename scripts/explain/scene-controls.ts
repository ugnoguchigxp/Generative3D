import { pressed } from "./controls";
import { demonstration, directScene, type Direction } from "./direction";
import { recorded } from "./direction-example";
import { actors, type Actor } from "../../src/explain/core/staging";
import { spec, type Key } from "../../src/explain/core/catalog";
import {
	visible,
	type DocumentState,
	type Element3D,
} from "../../src/explain/core/scenario";
import { courtOptions } from "../../src/explain/core/templates/court-options";
import { seats, vacant } from "../../src/explain/core/templates/court";
import { savable } from "../../src/explain/core/templates/desk";
import {
	hallItems,
	isHallItem,
} from "../../src/explain/core/templates/hall-items";
import { courtDescription } from "../../src/explain/views/court-places";
const labels: Record<string, string> = {
	wide: "全景",
	side: "横から",
	above: "上から",
	"from-the-door": "入口から",
	panel: "計器",
	"close-to-the-pool": "水辺へ",
	lookUpHere: "上を見る",
	"at-the-gates": "改札から",
};

export function sceneControls(
	current: () => DocumentState,
	panel: HTMLElement,
	direct: (changes: object[], choices?: Key[]) => void,
	apply: (
		doc: DocumentState,
		mode: "position" | "edit",
		animate?: boolean,
	) => Promise<void>,
	add: (
		panel: HTMLElement,
		label: string,
		run: () => void,
		style?: string,
	) => HTMLButtonElement,
	field: (n: Element3D, k: string, caption: string) => void,
	library: () => void,
	busy: boolean,
) {
	const doc = current(),
		s = doc.scene,
		list = visible(s);
	const choose = (changes: object[]) => () => direct(changes);
	if (list[0]!.key === "interior" || list[0]!.key === "courtyard") {
		const item = list[1]?.key;
		if (!item || !isHallItem(item)) return;
		for (const [target, view, label] of [
			["room", "wide", "全景"],
			["item", "close", hallItems[item].close],
			["room", "side", "横から"],
		] as const) {
			pressed(
				add(panel, label, choose([{ target, view }])),
				s.selected === target &&
					list.find((n) => n.id === target)?.view === view,
			);
		}
	} else if (list[0]!.key === "courtroom") {
		const { roles, set, invoke } = courtOptions(s);
		const room = list[0]!;
		const target = s.selected ?? "witness";
		const actor = list.find((n) => n.id === target)!;
		const select = document.createElement("select");
		select.ariaLabel = "人物を選択";
		for (const [id, role] of Object.entries(roles))
			select.add(new Option(role, id));
		select.value = target;
		select.onchange = () => {
			const next = current();
			void apply(
				{ ...next, scene: { ...next.scene, selected: select.value } },
				"position",
			);
		};
		const view = (name: string, id: string) =>
			pressed(
				add(panel, name, choose([{ target: "room", view: id }])),
				room.view === id,
			);
		const following =
			s.motion?.includes("evidence") || !!s.staging?.events.length;
		if (following) view("自動カメラ", "follow");
		view("全景", "wide");
		if (!following) view("俯瞰", "above");
		const host = panel;
		const more = document.createElement("div");
		more.id = "moreActions";
		const toggle = add(host, "その他の操作", () => {
			toggle.ariaExpanded = String(host.classList.toggle("expanded"));
		});
		toggle.classList.toggle("compactOnly", !following);
		toggle.ariaExpanded = String(host.classList.contains("expanded"));
		toggle.setAttribute("aria-controls", more.id);
		host.append(more);
		panel = more;
		panel.append(select);
		const directTake = (patch: Direction) => {
			const result = directScene(current(), patch);
			host.classList.remove("expanded");
			void apply(result.doc, "edit", result.animate);
		};
		const west = s.staging?.stage === "frontier";
		add(panel, west ? "法廷に戻す" : "西部の町へ", () =>
			directTake({ stage: west ? "court" : "frontier" }),
		);
		if (actors.includes(target as Actor)) {
			const swap = document.createElement("select");
			swap.ariaLabel = "演者を入れ替える";
			swap.add(new Option("演者を交換…", ""));
			for (const id of actors)
				if (id !== target) swap.add(new Option(roles[id] + "と交換", id));
			swap.onchange = () => {
				if (!swap.value) return;
				const cast = { ...s.staging?.cast };
				const a = target as Actor,
					b = swap.value as Actor;
				[cast[a], cast[b]] = [cast[b] ?? b, cast[a] ?? a];
				directTake({ cast });
			};
			panel.append(swap);
		}
		if (following) {
			if (!window.exploreExplain)
				add(panel, "AIの演出例", () => directTake(recorded));
			add(panel, "間を置いて提示", () => directTake(demonstration));
			add(panel, "証人をワンカットで", () =>
				directTake({ shots: [["witness", "push", 0, 0]] }),
			);
		}
		if (following) view("俯瞰", "above");
		view("傍聴席", "gallery");
		view("顔に寄る", "to-" + target);
		view("ここから見る", "from-" + target);
		const speak = room.values.speaker === target;
		if (actor.key === "testifier") {
			const stand = set.witness.pose === "standing";
			add(
				panel,
				stand ? "立たせる" : "座らせる",
				choose([{ target, set: set.witness }]),
				"primary",
			);
		}
		add(
			panel,
			speak
				? "発言を終える"
				: target === "witness"
					? "証言する"
					: "発言者にする",
			choose([{ target: "room", set: { speaker: speak ? "none" : target } }]),
		);
		const empty = vacant(s);
		if (actor.key === "visitor")
			for (const seat of empty)
				add(panel, seat + "席へ移す", choose([{ target, set: { seat } }]));
		const places = document.createElement("select");
		places.ariaLabel = "席を選択";
		places.add(new Option("席から見る…", ""));
		for (const [id, name] of Object.entries(seats))
			places.add(new Option(name + (empty.includes(id) ? "（空席）" : ""), id));
		places.onchange = () => {
			if (places.value)
				direct([{ target: "room", view: "from-" + places.value }]);
		};
		panel.append(places);
		const [kind, seat] = room.view!.split("-");
		if (seat && Object.hasOwn(seats, seat)) {
			places.value = seat;
			if (kind === "from") view("席に寄る", "to-" + seat);
			else view("席から見る", "from-" + seat);
		}
		for (const fill of invoke.room ?? [])
			add(
				panel,
				seats[fill.seat as "A" | "B" | "C"].replace("傍聴席 ", "") +
					"に傍聴人を追加",
				choose([{ target: "room", invoke: fill }]),
			);
		const [give, present] = invoke.paper;
		if (present && !s.motion?.includes("evidence"))
			add(
				panel,
				"証拠を突きつける",
				choose([{ target: "paper", invoke: present }]),
			);
		add(
			panel,
			roles[give.to] + "に書類を渡す",
			choose([{ target: "paper", invoke: give }]),
		);
		const caption = document.createElement("small");
		caption.textContent =
			courtDescription(s, target) + "　" + courtDescription(s, "paper");
		panel.append(caption);
	} else {
		const options = list.filter((n) => spec(n.key).views);
		if (options.length > 1) {
			const select = document.createElement("select");
			select.ariaLabel = "操作対象";
			select.add(new Option("操作対象を選択", ""));
			for (const n of options)
				select.add(new Option(spec(n.key).title + " ・ " + n.id, n.id));
			select.value = s.selected ?? "";
			select.onchange = () =>
				void apply(
					{
						...doc,
						camera: undefined,
						scene: { ...s, selected: select.value || undefined },
					},
					"position",
				);
			panel.append(select);
		}
		const node =
			options.find((v) => v.id === (s.selected ?? s.viewTarget)) ??
			options[0] ??
			list[0]!;
		const target = node.id;
		function set(k: string, v: string | number) {
			direct([{ target, set: { [k]: v } }]);
		}
		for (const view of spec(node.key).views ?? [])
			pressed(
				add(panel, labels[view] ?? view, choose([{ target, view }])),
				node.view === view,
			);
		const v = node.values;
		if ("open" in v) {
			const lift = spec(node.key).axis === "lift";
			const open = v.open === "yes";
			add(
				panel,
				open ? "閉じる" : lift ? "レバーで開く" : "ふたを開く",
				choose([
					{
						target: target + (lift ? ".drawbridge" : ""),
						invoke: { op: open ? "close" : "open" },
					},
				]),
				"primary",
			);
			if (lift) {
				add(panel, v.occupied === "yes" ? "荷物を除く" : "橋に荷物を置く", () =>
					set("occupied", v.occupied === "yes" ? "no" : "yes"),
				).disabled = open;
				if (!doc.comparison)
					add(panel, "材質を比較", () =>
						direct(
							[
								{
									target,
									replace: { choice: "c1", values: v, view: node.view },
								},
								{ compare: "previous" },
							],
							[
								node.key === "bascule-bridge"
									? "dutch-canal"
									: "bascule-bridge",
							],
						),
					);
			}
		}
		if (node.key === "mug") {
			add(panel, v.ear === "none" ? "取っ手を付ける" : "取っ手を外す", () =>
				set("ear", v.ear === "none" ? "round" : "none"),
			);
			add(panel, v.full === "yes" ? "空にする" : "満たす", () =>
				set("full", v.full === "yes" ? "no" : "yes"),
			);
		}
		if (node.key === "bridges")
			for (const [key, label] of [
				["old-town", "街"],
				["to-lines", "地図"],
				["seven-lines", "七本"],
				["six-lines", "六本"],
			] as const)
				pressed(
					add(panel, label, () => set("scene", key)),
					v.scene === key,
				);
		if (spec(node.key).axis === "station")
			for (const era of ["1900", "now"])
				add(
					panel,
					era === "now" ? "現代" : "1900年",
					choose([{ target, set: { built: era, seen: era } }]),
				);
		if (node.key === "chest") field(node, "wide", "幅（m）");
		if ("high" in v) field(node, "high", "高さ（m）");

		if (node.key === "mug") {
			const drink = document.createElement("select");
			drink.ariaLabel = "飲み物";
			for (const [name, caption] of Object.entries({
				tea: "紅茶",
				"green-tea": "緑茶",
				coffee: "コーヒー",
				milk: "牛乳",
				water: "水",
			}))
				drink.add(new Option(caption, name));
			drink.value = String(v.drink);
			drink.onchange = () => set("drink", drink.value);
			panel.append(drink);
		}
	}
	add(
		panel,
		window.sceneLibrary && savable(s)
			? "組み合わせを保存・開く"
			: "シーンを開く",
		library,
	).disabled = busy;
}
