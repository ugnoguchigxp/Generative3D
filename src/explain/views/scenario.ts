import { label, line } from "./drawing";
import { courtSummary, evidence } from "./court";
import { schedule, fps } from "../core/staging";
import { halls, isHall } from "../core/templates/rooms";
import { hallItems, isHallItem } from "../core/templates/hall-items";
import { spec } from "../core/catalog";
import { findNode, visible, type Scene } from "../core/scenario";
import { trail, rotation, differences } from "../core/evidence";
export const fmt = (n: number) => String(Number(n.toFixed(5)));
export const origin = (s: Scene) => {
	const n = visible(s)[0]!;
	return n.from ? findNode(s, n.from) : n;
};
export function duration(s: Scene) {
	if (s.staging?.events.length) return schedule(s.staging).frames / fps;
	const n = origin(s);
	if (s.motion?.length)
		return s.motion.includes("evidence") ? evidence.duration : 2;
	if (n.key === "waterfall-basin") return 4;
	if (spec(n.key).axis === "lift") return n.values.occupied === "yes" ? 0 : 7;
	if (visible(s).some((x) => x.key === "chest")) return 2;
	if (n.key === "ratio" && visible(s).some((v) => v.key === "pair")) return 4;
	if (n.key === "route" && trail(s.sources.links!).valid)
		return s.sources.links!.length;
	return 0;
}
export const title = (s: Scene) =>
	isHall(s.template)
		? halls[s.template].title
		: s.nodes[0]?.key === "courtroom"
			? s.staging?.stage === "frontier"
				? "西部の町の公開裁判"
				: spec("courtroom").title
			: visible(s)
					.map((n) => spec(n.key).title)
					.join("・");
export function conclusion(s: Scene, p = s.progress) {
	const n = origin(s),
		v = n.values,
		t = title(s);
	if (n.key === "courtroom") return courtSummary(s, p);
	const item = s.nodes[1]?.key;
	if (isHall(s.template) && item && isHallItem(item))
		return {
			summary:
				t +
				"　・　" +
				(s.selected === "item"
					? spec(item).title
					: n.view === "side"
						? "横から"
						: "全景"),
			text: hallItems[item].about,
		};
	if (n.key === "ratio") {
		const a = Number(v.teeth),
			b = Number(v.others),
			r = rotation(a, b);
		const summary =
			"駆動側 " +
			a +
			"枚 ・ 1 回転 → 従動側 " +
			b +
			"枚 ・ " +
			fmt(r) +
			" 回転";
		return {
			summary,
			text:
				"駆動側が1回転すると、相手は逆向きに " +
				a +
				" / " +
				b +
				" 回転（" +
				fmt(-r) +
				" 回転）します。接点を通る歯の数が同じだからです。" +
				([a, b].some((x) => x < 10 || x > 48)
					? " この立体の範囲外なので、表で示します。"
					: ""),
		};
	}
	if (n.key === "delta") {
		const rows = differences(s.sources.rows!);
		return {
			summary: "入力 " + rows.length + "項目　前の値 → 今の値",
			text:
				"入力した表で「今 − 前」を計算しました。変化率は差を前の値で割った値です。\n" +
				rows
					.map(
						(r) =>
							r.name +
							"　" +
							(r.issue ||
								String(r.change!) +
									r.unit +
									" ・ " +
									(r.percent === null
										? "基準が0のため比率なし"
										: r.percent + "％")),
					)
					.join("\n"),
		};
	}
	if (n.key === "route") {
		const a = trail(s.sources.links!);
		return {
			summary:
				a.nodes.length +
				"地点 ・ " +
				s.sources.links!.length +
				"本　奇数の地点 " +
				a.odd.length,
			text:
				(a.valid
					? "一度ずつ通れます。 " + a.path.join(" → ")
					: "全部を一度ずつ通れません。") +
				(a.connected
					? " 通る道が奇数本の地点は始点か終点にしかなれません。今回は" +
						(a.odd.join("・") || "該当なし") +
						"です。"
					: " 道が二つ以上の組に分かれています。"),
		};
	}
	if (n.key === "clearance")
		return {
			summary: "側面図　・　寸法未指定",
			text: "橋桁を上げると、船の上に空間ができます。マストの高さと橋の下の高さを比べてみましょう。模式図なので、特定の船が通れるかは判断できません。",
		};
	if (spec(n.key).axis === "lift") {
		const open = v.occupied === "yes" ? 0 : v.open === "yes" ? p : 1 - p;
		return {
			summary:
				t +
				"　" +
				Math.round(100 * open) +
				"% ・ " +
				(open > 0 ? "進入禁止" : "閉鎖位置"),
			text:
				(n.key === "dutch-canal"
					? "木の跳ね橋は、門柱の上で長い腕が回ります。後ろのおもりが下がると、先端の吊り材が一枚の橋桁を引き上げます。"
					: "鋼の跳ね橋は、両岸の丸い支点を中心に二枚の橋桁が反対向きに回ります。赤い三角形を連ねた骨組みが、橋の床を支えています。") +
				" この模型では遮断機が下りてから橋桁が上がります。開く動きも閉じる動きも7秒です。",
		};
	}
	const details = visible(s)
		.map((x) => {
			const a = x.values;
			switch (x.key) {
				case "mug":
					return (
						"マグは高さ" +
						fmt(Number(a.high) * 100) +
						"cm、取っ手" +
						(a.ear === "none" ? "なし" : "付き") +
						"です。" +
						(a.full === "yes" ? "中身を入れた状態です。" : "中は空です。")
					);
				case "kettle":
					return (
						"やかんは高さ" +
						fmt(Number(a.high) * 100) +
						"cm。横から見ると、本体と注ぎ口のつながりが分かります。"
					);
				case "chest":
					return "ふたは背面の蝶番を軸に回ります。金色の線が支点を結んだ軸です。接触の有無は判定していません。";
				case "station-hall":
				case "station-platform":
					return (
						(a.built === "now" ? "現代" : a.built + "年ごろ") +
						"に造られた駅の例です。屋根や改札のつくりに注目してください。"
					);
				case "cockpit":
					return "操縦室の模式例です。外観の機体との機種や寸法の一致は確認していません。";
				case "flight":
					return "機体を外側から見ています。次に操縦室へ視点を移せます。";
				case "waterfall-basin":
					return "滝の模式例です。滝つぼのそばで上を向くと、水の落ち始める縁に視線が移ります。";
				case "bridges":
					return "街と経路を対応づける立体模型です。橋の接続はこの例に限られます。";
				default:
					return "";
			}
		})
		.join(" ");
	const era =
		spec(n.key).axis === "station"
			? " ・ " + (v.built === "now" ? "現代" : v.built + "年")
			: "";
	return { summary: t + era, text: details };
}

export function ratioAt(
	c: CanvasRenderingContext2D,
	s: Scene,
	w: number,
	h: number,
) {
	const n = origin(s);
	const light = "#eaf3f4",
		green = "#75d2c3",
		warm = "#eab47e",
		muted = "#9cb5c6";
	c.fillStyle = "#142e43";
	c.fillRect(0, 0, w, h);
	const a = Number(n.values.teeth),
		b = Number(n.values.others);
	label(c, "歯数と回転数", w / 2, h * 0.16, light, 16);
	for (const [i, text] of ["駆動側", "従動側"].entries()) {
		const y = h * (0.4 + 0.24 * i);
		label(c, text, w * 0.2, y, muted);
		label(c, (i ? b : a) + " 枚", w * 0.49, y, light, 16);
		label(
			c,
			(i ? fmt(rotation(a, b)) : "1") + " 回転",
			w * 0.8,
			y,
			i ? warm : green,
			15,
		);
		line(c, w * 0.08, y + h * 0.115, w * 0.92, y + h * 0.115, "#365067");
	}
	label(c, "− は逆向きの回転", w / 2, h * 0.88, muted);
}
