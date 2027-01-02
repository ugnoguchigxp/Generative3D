/** The room that a work asks for (./plan.ts), drawn, with what people act at in it. */
import type { MakeStage } from "../../player/drawn";
import { chosenOutside, outsideValues } from "../../algorithms/outside";
import { mended } from "../../algorithms/values";
import { roomDrawn } from "./drawn";
import { furnish } from "./furnish";
import { rugValues } from "./floors";
import { planRoom, roomAsked } from "../../rooms";
import { roomFor } from "./plan";
import { highAt } from "./set/plan";
import { platforms } from "./set/platforms";

export const createRoom: MakeStage = (renderer, asked) => {
	const view = chosenOutside(mended(outsideValues, asked.values ?? {}));
	const made = asked.plan?.made;
	if (made) {
		const { values, levels } = made;
		const planned = planRoom(roomAsked(values));
		return roomDrawn(planned, asked.plan!, {
			furnished: platforms(planned, levels),
			view,
			...(levels.length && { floorAt: (x, z) => highAt(levels, [x, z]) }),
		})(renderer, asked);
	}
	const { planned, stage, placed } = roomFor(asked.values);
	return roomDrawn(planned, stage, {
		furnished: furnish(planned, placed, {
			...mended(rugValues, asked.values ?? {}),
			style: asked.values?.style,
		}),
		view,
		// (Candles go by the hour.)
		toggled: !!stage.fixtures?.light,
	})(renderer, asked);
};
