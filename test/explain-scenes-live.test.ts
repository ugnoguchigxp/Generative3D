import { expect, test } from "bun:test";
import { isDeepStrictEqual } from "node:util";
import { expand } from "../src/explain/core/templates";
import { propose, type Scene } from "../src/explain/core/scenario";
import { explore } from "../scripts/explain/ai";
import { encodeInquiry } from "../scripts/explain/scene-requests";
import { resolvePacket } from "../scripts/explain/discovery";
const room = (view: string) => ({ target: "room", view });
const set = (target: string, field: string, value: string | number) => ({
	target,
	set: { [field]: value },
});
const pose = set("witness", "pose", "standing");
const questions: [string, object | string][] = [
	["カップの持ち手を取って", set("a", "ear", "none")],
	["マグを満杯にして", set("a", "full", "yes")],
	["マグを真上から映して", { target: "a", view: "above" }],
	["マグを真横から見せて", { target: "a", view: "side" }],
	["取っ手のないマグに変えて", set("a", "ear", "none")],
	["カップの高さは何センチ？", "9.5cm"],
	["マグの高さを12cmにして", set("a", "high", 0.12)],
	["カップを8センチの高さに縮めて", set("a", "high", 0.08)],
	["マグの中はいま空っぽ？", "空"],
	["マグに取っ手があるか教えて", "取っ手付き"],
	["マグの飲み物を緑茶に変更して", set("a", "drink", "green-tea")],
	["マグに入れる飲み物を牛乳に変えて", set("a", "drink", "milk")],
	["マグの飲み物の設定を水にして", set("a", "drink", "water")],
	["カップを高さ0.1mに調整して", set("a", "high", 0.1)],
	["マグに寄らず上から見下ろして", { target: "a", view: "above" }],
	["マグを横向きの視点で観察したい", { target: "a", view: "side" }],
	["マグに今の飲み物をいっぱい入れて", set("a", "full", "yes")],
	["マグの取っ手なしにしてほしい", set("a", "ear", "none")],
	["カップの飲み物をコーヒーへ切り替えて", set("a", "drink", "coffee")],
	["マグカップの高さを11センチに変えて", set("a", "high", 0.11)],
];
const table: [string, object | string][] = [
	["やかんだけ高さを30センチにして", set("b", "high", 0.3)],
	["カップだけ横から見たい", { target: "a", view: "side" }],
	["やかんの方を上から見下ろして", { target: "b", view: "above" }],
	["マグの持ち手をなくして", set("a", "ear", "none")],
	["やかんの高さは？", "24cm"],
	["マグの高さを教えて", "9.5cm"],
	["マグは空のままですか", "中は空"],
	["やかんの高さを0.2mに変更して", set("b", "high", 0.2)],
	["カップはそのままで、やかんを横から見せて", { target: "b", view: "side" }],
	["マグを上から観察しよう", { target: "a", view: "above" }],
	["マグカップのほうをいっぱいにして", set("a", "full", "yes")],
	["やかんの背丈を28cmに設定して", set("b", "high", 0.28)],
	["マグの背を13cmに設定して", set("a", "high", 0.13)],
	["やかんに対して横からの視点にして", { target: "b", view: "side" }],
	["手前のカップに取っ手は付いてる？", "取っ手付き"],
	["マグを今の中身で満たして", set("a", "full", "yes")],
	["カップの高さを90ミリに変えて", set("a", "high", 0.09)],
	["やかんを高さ22cmのものに変えて", set("b", "high", 0.22)],
	["マグで飲む物を緑茶に切り替えて", set("a", "drink", "green-tea")],
	["やかんの高さを25センチに揃えて", set("b", "high", 0.25)],
];
const court: [string, object | string][] = [
	["証人に起立してもらって", pose],
	["証人の顔を大きく映して", room("to-witness")],
	["証人の目線に切り替えて", room("from-witness")],
	["上から法廷全体を見下ろして", room("above")],
	["証言台の位置を教えて", "法壇の正面"],
	["裁判長の側から眺めたい", room("from-judge")],
	["書記官に寄って", room("to-clerk")],
	["検察官の顔が見たい", room("to-prosecutor")],
	["裁判長を強調して", set("room", "speaker", "judge")],
	["弁護人を発言者にして", set("room", "speaker", "counsel")],
	["証人に証言してもらって", set("room", "speaker", "witness")],
	[
		"傍聴席の後列に一人追加して",
		{ target: "room", invoke: { op: "fill", slot: "guest2", seat: "C" } },
	],
	["傍聴人1をB席に移して", set("guest1", "seat", "B")],
	[
		"弁護人から被告人に書類を手渡して",
		{ target: "paper", invoke: { op: "give", to: "defendant" } },
	],
	["今だれが書類を持ってるの？", "弁護人"],
	["証人を立たせてから顔に寄って", [pose, room("to-witness")]],
	["被告人の目から見せて", room("from-defendant")],
	["裁判員を発言者として示して", set("room", "speaker", "lay")],
	["検察官からの視界にして", room("from-prosecutor")],
	["証言台の方に寄って", room("to-witnessSeat")],
];
function initial(group: number): Scene {
	const scene = expand(group === 2 ? "courtroom@1" : "tea-service@1");
	if (group === 0) {
		delete scene.template;
		delete scene.viewTarget;
		scene.nodes.pop();
		scene.steps[0]!.show.pop();
	}
	return scene;
}
if (process.env.EXPLAIN_SCENES_EVAL === "1") {
	for (const [group, items] of [questions, table, court].entries()) {
		test(
			"表示中の対象への追加質問 " + group,
			async () => {
				const output = [];
				for (const [question, want] of items) {
					const req = { question, base: 1, current: { scene: initial(group) } };
					const expected =
						typeof want === "string"
							? want
							: propose(
									JSON.stringify({
										kind: "edit",
										base: 1,
										version: 1,
										changes: Array.isArray(want) ? want : [want],
									}),
									{ base: 1, choices: [], sources: {} },
									req.current,
								);
					const calls: object[] = [];
					const before = Date.now();
					try {
						const packet = await explore(
							encodeInquiry(req),
							AbortSignal.timeout(60000),
							(_, sizes, __, trace) => calls.push({ sizes, raw: trace.raw }),
						);
						const result = resolvePacket(packet, req);
						const correct =
							typeof expected === "string"
								? "message" in result && result.message.includes(expected)
								: isDeepStrictEqual(expected, result);
						output.push({
							question,
							calls,
							ms: Date.now() - before,
							ok:
								correct && calls.length === 1 && packet.searches?.length === 0,
							wrong: !correct && "doc" in result,
						});
					} catch (e) {
						output.push({
							question,
							calls,
							ms: Date.now() - before,
							error: String(e),
						});
					}
					await Bun.write(
						"verification-reports/explain-scenes-2026-12-31/group-" +
							group +
							".json",
						JSON.stringify(output, null, 2),
					);
				}
				expect(output.filter((o) => o.error || o.wrong)).toEqual([]);
				expect(output.filter((o) => o.ok).length).toBeGreaterThanOrEqual(18);
			},
			540000,
		);
	}
}
