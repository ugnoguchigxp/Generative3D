import type { Scene } from "../scenario";
import { canPresent, courtSpecs, roles, seats, vacant } from "./court";

/** Manual controls and the guide see the same currently available transitions. */
export function courtOptions(s: Scene) {
	const at = (id: string) => s.nodes.find((n) => n.id === id);
	const free = vacant(s);
	const actors = s.nodes
		.filter((n) => Object.hasOwn(roles, n.id))
		.map((n) => n.id);
	const to =
		at("paper")!.values.owner === "counsel"
			? ("defendant" as const)
			: ("counsel" as const);
	return {
		roles: Object.fromEntries(
			actors.map((id) => [id, roles[id as keyof typeof roles]]),
		),
		seats,
		views: courtSpecs.courtroom.views.filter((v) =>
			v === "follow"
				? s.motion?.includes("evidence") || s.staging?.events.length
				: !v.endsWith("-guest2") || at("guest2"),
		),
		set: {
			witness: {
				pose: at("witness")!.values.pose === "standing" ? "seated" : "standing",
			},
			room: { speaker: ["none", ...actors] },
			...Object.fromEntries(
				s.nodes
					.filter((n) => n.key === "visitor")
					.map((n) => [n.id, { seat: free }]),
			),
		},
		invoke: {
			room: at("guest2")
				? undefined
				: free.map((seat) => ({ op: "fill", slot: "guest2", seat })),
			paper: [
				{ op: "give", to },
				...(canPresent(s) ? [{ op: "present" }] : []),
			] as const,
		},
	};
}
