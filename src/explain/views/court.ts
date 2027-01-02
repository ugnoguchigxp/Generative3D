import { findNode, type Scene } from "../core/scenario";
import { fixedVisitors, roles, seats } from "../core/templates/court";
import { schedule, shotAt, startFrame, raiseSeconds } from "../core/staging";

export function paper(s: Scene) {
	const owner = findNode(s, "paper").values.owner as "counsel" | "defendant";
	return "書類は" + roles[owner] + "が持っています。";
}
// Seconds from the start. The two-handed "show" action finishes lifting the page at 1.1 s.
const reveal = raiseSeconds;
export const evidence = {
	duration: 7,
	reveal,
	witness: reveal + 1,
	prosecutor: reveal + 2,
	judge: reveal + 3,
};
export function evidenceAt(p: number) {
	const t = p * evidence.duration;
	if (t < evidence.reveal + 0.4)
		return { role: "counsel", caption: "弁護人が証拠の書類を突きつける" };
	if (t < evidence.prosecutor - 0.16)
		return {
			role: "witness",
			caption:
				t < evidence.witness ? "証人が書類を見つめる" : "証人が思わずのけぞる",
		};
	if (t < evidence.judge - 0.16)
		return { role: "prosecutor", caption: "検察官が息をのむ" };
	if (t < evidence.judge + 0.85)
		return { role: "judge", caption: "裁判長も驚き、法廷がざわめく" };
	return { role: "witness", caption: "証人は激しく首を振り、顔を覆う" };
}
export function courtSummary(s: Scene, p = s.progress) {
	const plan = s.staging;
	const stage = plan?.stage === "frontier" ? "西部の町での公開裁判です。" : "";
	if (plan?.events.length) {
		const { times, frames } = schedule(plan);
		const act = {
			show: "証拠を掲げる",
			look: "視線を移す",
			shake: "首を振る",
			cover: "顔を覆う",
			flinch: "身をすくめる",
			back: "のけぞる",
			surprised: "驚く",
			grave: "表情を引き締める",
			troubled: "困惑する",
		};
		const beats = plan.events
			.map(([id, key], i) => ({
				t: startFrame(key, times[i + 1]!),
				id,
				key,
				label: (id === "extras" ? "傍聴人たち" : roles[id]) + "が" + act[key],
			}))
			.sort((a, b) => a.t - b.t);
		const role = shotAt(plan, p).shot[0];
		const focus = s.nodes[0]!.view === "follow" ? role : undefined;
		const current = beats.filter(
			(e) =>
				e.t <= p * frames && (!focus || focus === "room" || e.id === focus),
		);
		const gestures = beats.filter(
			(e) => !["look", "grave", "surprised", "troubled"].includes(e.key),
		);
		const last = current.at(-1);
		const now =
			current.findLast((e) => e.t === last?.t && gestures.includes(e)) ?? last;
		const summary =
			now?.label ?? (focus && focus !== "room" ? roles[focus] : "全景");
		const actions = beats.filter(
			(e) => gestures.includes(e) || !gestures.some((g) => g.id === e.id),
		);
		return {
			summary,
			text: stage + actions.map((e) => e.label).join("。") + "。",
		};
	}
	if (s.motion?.includes("evidence"))
		return {
			summary: evidenceAt(p).caption,
			text:
				stage +
				"弁護人が証拠を突きつけると、1秒後に証人がのけぞります。検察官と裁判長も驚き、証人は首を振って顔を覆います。",
		};
	const speaker = roles[s.nodes[0]!.values.speaker as keyof typeof roles];
	const pose =
		findNode(s, "witness").values.pose === "standing" ? "起立" : "着席";
	const guests = s.nodes
		.filter((n) => n.key === "visitor")
		.map((n) => n.values.seat);
	const occupied = guests.join("・");
	const total = "傍聴人" + (fixedVisitors + guests.length) + "人";
	const [kind, id] = s.nodes[0]!.view!.split("-");
	const target =
		roles[id as keyof typeof roles] ?? seats[id as keyof typeof seats];
	const camera =
		kind === "gallery"
			? "傍聴席全体"
			: kind === "above"
				? "俯瞰"
				: kind === "wide"
					? "全景"
					: target + (kind === "from" ? "から" : "に寄る");
	const summary =
		camera +
		"　証人 " +
		pose +
		"　傍聴席 " +
		occupied +
		"　" +
		total +
		(speaker ? "　発言 " + speaker : "");
	return {
		summary,
		text:
			(stage || "裁判員裁判の法廷の模式図です。") +
			"法壇に裁判官3人と裁判員6人が並びます。" +
			"証人は法壇の正面で" +
			pose +
			"しています。青い制服の法廷警備員が後列左側に座っています。" +
			total +
			"のうち席を移せるのは" +
			occupied +
			"です。" +
			(speaker ? speaker + "を発言者として示しています。" : "") +
			paper(s),
	};
}
