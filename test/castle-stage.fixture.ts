import players from "../scripts/play/tales/eight-barrels.json";
/** Blocking for a rehearsal with the regular player. */
export function castleRehearsal(style: string, place: string) {
	const wait = { do: "wait", long: "long" };
	const walk = { do: "walk", who: "visitor", to: "castle-inner" };
	const move = (how: string) => ({
		do: "use",
		who: "guard",
		what: "castle-gate",
		how,
	});
	const acts = [
		[
			{ do: "look", who: "guard", at: "visitor" },
			{ do: "look", who: "visitor", at: "guard" },
		],
		[wait],
		...(place === "gate"
			? [[{ do: "walk", who: "guard", to: "castle-watch" }], [move("open")]]
			: []),
		[walk],
		...(place === "gate" ? [[move("close")]] : []),
		[wait],
	];
	return {
		format: 2,
		title: "登城の動線確認",
		seed: 7,
		stages: {
			here: {
				name: "登城路",
				like: "japanese-castle",
				values: { style, place },
			},
		},
		cast: [
			{
				id: "guard",
				name: "番人",
				person: players.cast.find((a) => a.id === "susanoo")!.person,
			},
			{
				id: "visitor",
				name: "使者",
				person: players.cast.find((a) => a.id === "kushinada")!.person,
			},
		],
		props: [],
		scenes: [
			{
				id: "pass",
				title: "登城",
				stage: "here",
				time: "day",
				begins: { at: { guard: "castle-host", visitor: "castle-guest" } },
				beats: acts.map((list, i) => ({
					id: "beat" + i,
					events: list.map((it, j) => ({ id: "act" + i + "-" + j, ...it })),
				})),
			},
		],
	};
}
