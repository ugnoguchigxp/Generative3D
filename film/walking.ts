import type { Body, Mood, PersonNow } from "../src/play";
import { onStage, stepAt, walked, type Step } from "../src/play/ways";

type Spot = PersonNow["at"];
type Pace = Pick<Body, "speed" | "quickening" | "turning">;

export type WalkMotion =
	| "straight"
	| "curve-right"
	| "curve-left"
	| "backward"
	| "right-then-straight"
	| "left-then-straight"
	| "back-and-forth";

/** Plan a walk from a standing pose, in the actor's local directions. */
export function walkMotion(
	kind: WalkMotion,
	{
		body,
		at = [0, 0],
		yaw = 0,
		from = 0,
		distance = 2.4,
		turnDegrees = 90,
		mood = "calm",
	}: {
		body: Pace;
		at?: Spot;
		yaw?: number;
		from?: number;
		/** Metres, before rounding a corner. For a round trip, one way. */
		distance?: number;
		/** For the two turns in place, measured toward the named side. */
		turnDegrees?: number;
		mood?: Mood;
	},
) {
	if (!(distance > 0 && Number.isFinite(distance)))
		throw new RangeError("歩く距離は正の有限値にしてください。");
	const start: Step = { when: from, at, yaw, gone: 0, pace: 0 };
	const way = [start];
	const last = () => way.at(-1)!;
	const turnTo = (towards: number) => {
		const here = last();
		// Keep the signed angle so the planned feet can follow even a full turn.
		const seconds = Math.abs(towards - here.yaw) / body.turning;
		way.push({ ...here, when: here.when + seconds, yaw: towards });
	};
	const go = (points: Spot[], towards: number, pace = body, looks?: number) => {
		const here = last();
		const steps = walked(
			[here.at, ...points],
			here.when,
			here.yaw,
			towards,
			pace,
			looks,
		);
		for (const step of steps.slice(1))
			way.push({ ...step, gone: step.gone + here.gone });
	};
	const forward = () => {
		const here = last();
		go([onStage(here, [0, 0, distance])], here.yaw, body, here.yaw);
	};
	const rightAngle = Math.PI / 2;
	switch (kind) {
		case "straight":
			forward();
			break;
		case "curve-right":
		case "curve-left": {
			const side = kind === "curve-right" ? -1 : 1;
			const leg = distance / 2;
			go(
				[onStage(start, [0, 0, leg]), onStage(start, [side * leg, 0, leg])],
				yaw + side * rightAngle,
			);
			break;
		}
		case "backward":
			go(
				[onStage(start, [0, 0, -distance])],
				yaw,
				{ ...body, speed: body.speed * 0.55 },
				yaw,
			);
			break;
		case "right-then-straight":
		case "left-then-straight": {
			if (!(turnDegrees > 0 && Number.isFinite(turnDegrees)))
				throw new RangeError("向き直る角度は正の有限値にしてください。");
			const side = kind === "right-then-straight" ? -1 : 1;
			turnTo(yaw + (side * turnDegrees * Math.PI) / 180);
			forward();
			break;
		}
		case "back-and-forth":
			forward();
			turnTo(yaw - Math.PI);
			go([at], last().yaw, body, last().yaw);
			turnTo(yaw);
			break;
	}
	const to = last().when;
	return {
		from,
		to,
		way,
		at(second: number): PersonNow {
			const { at, yaw, gone, pace } = stepAt(way, second);
			return second >= from && second < to
				? { at, yaw, walk: { way, gone, pace, mood } }
				: { at, yaw };
		},
	};
}
