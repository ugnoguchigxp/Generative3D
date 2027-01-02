/** The hall side is pushed. Inside the room one pulls the knob of the same leaf. */
import { door } from "../things/door";
import { thing } from "../things/kit/thing";

const { kind, wide, high, stuff } = door.values;
export const roomDoor = thing({
	means: "A single door pushed open from the hall or pulled open from inside",
	values: {
		kind: { ...kind, of: ["panelled", "flush", "plank"] },
		wide,
		high,
		stuff,
	},
	make(asked) {
		const { parts, joints } = door(asked);
		const hinge = joints![0]!;
		const radius = asked.kind === "plank" ? 0.015 : 0.025;
		return {
			parts: parts.map((part) =>
				part.on === hinge.name ? { ...part, on: "door" } : part,
			),
			joints: [{ ...hinge, name: "door" }],
			works: {
				on: "door",
				palm: [0.19, 1.2, -0.04],
				into: [0, 0, 1],
				along: [0, 1, 0],
				pull: {
					palm: [-hinge.at[0] - 0.06 - radius, 0.98, 0.055],
					into: [1, 0, 0],
					along: [0, -0.6, -0.8],
					about: 2 * radius,
				},
			},
		};
	},
});
