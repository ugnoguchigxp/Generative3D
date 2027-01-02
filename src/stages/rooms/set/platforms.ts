/** The platforms that some of a set stands on (./plan.ts), as a room is furnished with them: boards on a plinth, each with its edge. */
import { createPieces } from "../../../algorithms/rooms/pieces";
import type { RoomStuff } from "../../../parts/rooms/kinds";
import type { StagePlan } from "../../../play/registered";
import type { Planned } from "../../../rooms";
import type { Furnished } from "../drawn";

/** Metres that its top is thick, and stands out over what bears it. */
const TOP = { thick: 0.035, over: 0.02 };
const woods: ReadonlySet<string> = new Set(["oak", "walnut", "cedar"]);

export function platforms(
	{ finish: { trim } }: Planned,
	levels: NonNullable<StagePlan["made"]>["levels"],
): Furnished {
	const wood: RoomStuff = woods.has(trim) ? trim : "oak";
	const out = createPieces<RoomStuff>();
	const all = levels.map(({ from, to, high }) => {
		const at = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
		const half = [(to[0] - from[0]) / 2, (to[1] - from[1]) / 2] as const;
		const [a, b] = half;
		const { thick, over } = TOP;
		out.boards(
			"platform",
			wood,
			[
				[
					[-a + over, 0, -b + over],
					[a - over, high - thick, b - over],
				],
				[
					[-a, high - thick, -b],
					[a, high, b],
				],
			],
			{ at, turn: 0 },
			0.004,
		);
		return { at, half, low: 0, high };
	});
	return { pieces: out.all, rugs: [], standing: all, tops: [] };
}
