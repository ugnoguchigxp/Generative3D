import { dataPacket, localBuilder } from "./offline-data";
/** Small deterministic grammar for the file export. AI mode uses discovery + typed proposals. */
import { deskItems, spec } from "../../src/explain/core/catalog";
import { visible } from "../../src/explain/core/scenario";
import type { Inquiry, Packet } from "./discovery";
import { normalize } from "./requests";
export function offline(inquiry: Inquiry): Packet {
	return dataPacket(inquiry) ?? objects(inquiry);
}
export function objects(inquiry: Inquiry): Packet {
	const { question, base, current } = inquiry,
		q = normalize(question);
	const { pack, missing, node, show, compose } = localBuilder(inquiry);
	const unavailable = (capability = "other") =>
		pack({ kind: "unsupported", reason: "unavailable", capability });
	// Only complete forms are executable in the file export.
	const simple = [
		/^(?:前と比べて|比較して|比較を終える|さっきと比べて)$/,
		/^(?:大きい方|小さい方|駆動側|従動側)(?:の歯数)?を\d+枚?(?:にして|に変更|に)(?:前と比べて)?$/,
		/^(?:七つ|7つ)の橋(?:の街)?(?:を立体で)?(?:見たい|を見せて)?$/,
		/^(?:船(?:のマスト)?が通るとき)(?:なぜ)?道路を(?:持ち)?上げるの$/,
		/^(?:滝つぼ|滝壺|滝|水面|ここから)(?:を見せて|に近づいて|に寄って|上を見たい|を見上げて)?$/,
		/^(?:旅客機|飛行機|操縦室|コックピット)(?:を外から見たい|に入って|を見せて|の外観|を上から見たい)?$/,
		/^(?:(?:1900|1950|1980)年の|昔と今の)?(?:駅(?:のホーム)?|ホーム|改札)(?:を見せて|から見たい|を比べたい)?$/,
		/^(?:鋼|鋼鉄|木製|木|鋼と木|木と鋼)の(?:跳ね橋|可動橋|橋)(?:を立体で)?(?:を?見たい|を見せて|を開けて|を開いて|と比べて|を比べたい)?$/,
		/^(?:木箱|宝箱|マグカップ|マグ|やかん|ケトル)(?:のふたの仕組み)?(?:を見たい|を見せて|を上から見たい|を横から見たい|を開けて|を閉じて)?$/,
		/^(?:(?:マグカップ|マグ|やかん|木箱)の)?(?:隣|右|左)に(?:マグカップ|マグ|やかん|木箱)を(?:置いて|足して)$/,
		/^(?:木箱の)?(?:ふた|蓋|橋)?[をは]?(?:開けて|開いて|閉じて|閉めて|持ち上げて)$/,
		/^(?:(?:マグ|マグカップ)の)?(?:取っ手|持ち手)[はを]?(?:外して|なくして|付けて|つけて)$/,
		/^(?:いっぱいまで注いで|空にして|満たして)$/,
		/^(?:上|横|真上|上空)から(?:中を)?(?:見たい|見せて|見る)$/,
	];
	if (!simple.some((r) => r.test(q))) {
		if (/一筆|一度ずつ|一回ずつ|経路|廊下/.test(q))
			return missing("connections");
		if (/価格|値段|先月|前年|棒グラフ|売上/.test(q)) return missing("data");
		if (/歯車|ギア/.test(q)) return missing("teeth");
		if (/それ|これ|片方|そちら/.test(q)) return missing("target");
		return unavailable("negation");
	}
	const edit = (...changes: object[]) => pack({ kind: "edit", base, changes });
	const previous = { compare: "previous" };
	const compare = /比|比較|並べ/.test(q) && !/歯数比|回転比/.test(q);
	const nums = q.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
	const view = /上から|上空|真上/.test(q)
		? "above"
		: /横から|側面/.test(q)
			? "side"
			: undefined;
	const open = /開け|開い|開く|上げ|持ち上/.test(q);
	const shut = /閉じ|閉め|下げ/.test(q);
	const props = deskItems.filter((k) =>
		spec(k)
			.words.split(" ")
			.some((w) => w.length > 1 && q.includes(w)),
	);
	const s = current?.scene,
		prior = s && visible(s),
		head = prior?.[0];
	const modify = (target: string, set: object) =>
		edit({ target, set }, ...(compare ? [previous] : []));
	if (/^(前と比べて|比較して|比較を終える|さっきと比べて)$/.test(q))
		return edit(/終/.test(q) ? { compare: "off" } : previous);
	const driver = s?.nodes.find((n) => n.key === "ratio");
	if (driver && nums.length === 1 && /歯|枚|大きい|小さい|駆動|従動/.test(q)) {
		const { teeth, others } = driver.values;
		if (/大きい|小さい/.test(q) && teeth === others) return missing("target");
		const first = /大きい/.test(q)
			? Number(teeth) > Number(others)
			: /小さい/.test(q)
				? Number(teeth) < Number(others)
				: /駆動/.test(q);
		const field = first ? "teeth" : "others";
		return modify(driver.id, { [field]: nums[0] });
	}
	if (/七つの橋|7つの橋/.test(q)) return compose([node("bridges", "town")]);
	if (/船|マスト|道路/.test(q) && !/立体/.test(q))
		return compose([node("clearance", "river")]);
	if (
		/滝|落水/.test(q) ||
		(head?.key === "waterfall-basin" && /上を|近づ|寄って|水面/.test(q))
	) {
		const look = /見上げ|上を/.test(q)
			? "lookUpHere"
			: /近|寄|水面/.test(q)
				? "close-to-the-pool"
				: "wide";
		return head?.key === "waterfall-basin"
			? edit({ target: head.id, view: look })
			: compose([node("waterfall-basin", "falls", { view: look })]);
	}
	if (/操縦|パイロット|コックピット/.test(q))
		return compose([node("cockpit", "stage")]);
	if (/飛行機|機外|旅客機/.test(q))
		return compose([
			node("flight", "stage", { view }),
			node("airliner", "plane"),
		]);
	const station = head && spec(head.key).axis === "station";
	if (/駅|ホーム|改札/.test(q) || (station && /年|昔/.test(q))) {
		const k = /駅舎|改札/.test(q) ? "station-hall" : "station-platform";
		const era =
			(q.match(/1900|1950|1980/) ?? [])[0] ??
			(/昔|古い/.test(q) ? "1900" : "now");
		const years = (built: string) => ({ built, seen: built });
		if (compare)
			return compose(
				[node(k, "old", { values: years("1900") }), node(k, "today")],
				[show("old"), show("today")],
				true,
			);
		if (station && head && head.key === k && !/改札/.test(q))
			return modify(head.id, years(era));
		return compose([
			node(k, "station", {
				values: years(era),
				view: /改札/.test(q) ? "at-the-gates" : undefined,
			}),
		]);
	}
	const lifting = head && spec(head.key).axis === "lift";
	if (
		/跳ね橋|可動橋|運河|木の橋|鋼/.test(q) ||
		(head?.key === "clearance" && /実物|立体/.test(q)) ||
		(lifting && /木|鋼/.test(q))
	) {
		const wood = /木|運河|片側/.test(q);
		const k = wood ? "dutch-canal" : "bascule-bridge";
		if (lifting && head && compare)
			return edit(
				{
					target: head.id,
					replace: {
						choice: node(k, "new").choice,
						view: view ?? head.view,
						values: head.values,
					},
				},
				previous,
			);
		if (wood && /鋼|鉄/.test(q))
			return compose(
				[node("bascule-bridge", "steel"), node("dutch-canal", "wood")],
				[show("steel"), show("wood")],
				true,
			);
		return compose([
			node(k, "river", { view, values: { open: open ? "yes" : "no" } }),
		]);
	}
	if (head && s && prior) {
		const target =
			prior.find((n) => props.includes(n.key) && !q.startsWith("隣")) ??
			prior.find((n) => n.id === s.selected) ??
			head;
		const extra = props.find((k) => !prior.some((n) => n.key === k));
		if (
			extra &&
			deskItems.includes(head.key) &&
			/隣|足し|置い|追加|並べ|横に/.test(q)
		)
			return edit({
				add: node(extra, "item" + base, {
					place: {
						on: "desk.top",
						nextTo: target.id,
						side: q.includes("左") ? "left" : "right",
					},
				}),
			});
		if (!extra) {
			if (
				prior.length > 1 &&
				deskItems.includes(head.key) &&
				!s.selected &&
				!props.length
			)
				return pack({
					kind: "clarify",
					reason: "ambiguous-target",
					choices: prior.map((n) => n.id),
				});
			if (target.key === "mug") {
				if (/取っ手|持ち手/.test(q))
					return modify(target.id, {
						ear: /なく|なし|外|取る|消/.test(q) ? "none" : "round",
					});
				if (/注|満|空|いっぱい/.test(q))
					return modify(target.id, { full: q.includes("空") ? "no" : "yes" });
			}
			if (
				(open || shut) &&
				((lifting && !/ふた|蓋|木箱/.test(q)) ||
					(target.key === "chest" && !q.includes("橋")))
			)
				return edit({
					target: target.id + (lifting ? ".drawbridge" : ""),
					invoke: { op: open ? "open" : "close" },
				});
			if (view) return edit({ target: target.id, view });
		}
	}
	if (
		props.length &&
		prior &&
		props.length === 1 &&
		prior.some((n) => n.key === props[0])
	)
		return unavailable();
	if (props.length)
		return compose(
			props.map((k) =>
				node(k, k, {
					view,
					values:
						k === "chest" && open
							? { open: "yes" }
							: k === "mug" && /外|なし/.test(q)
								? { ear: "none" }
								: {},
				}),
			),
		);
	if (!s && /それ|これ|片方|そちら/.test(q)) return missing("target");
	return unavailable();
}
