import { check } from "../core/protocol";
import { findNode, type Scene } from "../core/scenario";
import { roles, seats, visitorCount } from "../core/templates/court";
import { paper } from "./court";
export function courtDescription(s: Scene, target: string) {
	if (target === "room.gallery")
		return (
			"傍聴席は柵の後ろに2列あり、傍聴人が" +
			visitorCount(s) +
			"人います。後列左側には法廷警備員も座っています。"
		);
	const who = roles[target as keyof typeof roles];
	const k = target.startsWith("room.") ? target.slice(5) : "";
	const seat = seats[k as keyof typeof seats];
	check(
		(seat && Object.hasOwn(seats, k)) ||
			(who && Object.hasOwn(roles, target)) ||
			target === "paper",
	);
	const n = findNode(s, seat ? "room" : target);
	if (target === "paper") return paper(s);
	if (n.key === "visitor")
		return who + "は" + seats[n.values.seat as "A" | "B" | "C"] + "にいます。";
	if (seat && k.length === 1) {
		const guest = s.nodes.find((x) => x.values.seat === k);
		return (
			seat +
			"は" +
			(guest
				? roles[guest.id as "guest1" | "guest2"] + "の席です。"
				: "空席です。")
		);
	}
	const at: Record<string, string> = {
		judge: "法壇の中央",
		associates: "法壇の裁判長の両隣",
		lay: "法壇の左右に3人ずつ",
		clerk: "法壇の前、証言台との間",
		prosecutor: "傍聴席から見て左側",
		counsel: "傍聴席から見て右側",
		defendant: "弁護人の隣",
		witness: "法壇の正面、両当事者席の間",
		guard: "傍聴席の後列左側",
	};
	return (
		(seat ?? who) +
		"は" +
		at[seat ? k.slice(0, -4) : target] +
		(seat ? "にあります。" : "にいます。") +
		(target === "witness"
			? n.values.pose === "standing"
				? "起立中です。"
				: "着席中です。"
			: "")
	);
}
