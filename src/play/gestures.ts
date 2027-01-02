/** What people do with their hands, their head and their back alone, to be seen by others: what each says, and what it takes. */
import { BALL_MOVES } from "./ballgames";
import { BLOWS } from "./blows";

type Plan = {
	/** What it says, in a few words: whoever writes a script chooses by it. */
	means: string;
	/** Hands that have to be free for it. */
	hands: 0 | 1 | 2;
	/** Seconds that it takes; and whether it is held for as long as somebody is heard. */
	long: number;
	held?: true;
	/** It is nothing without somebody or something that it is done to. */
	needs?: true;
	/** Only whoever sits on something with their feet down does it; or, if it is not so, only whoever stands. */
	seated?: boolean;
	/** It can be done on the way somewhere. */
	walks?: true;
	/** And if they run there: the other arm goes on as it does then. */
	runs?: true;
	/** Done again to the same in the next group, it was never over: the hand stays where it is. */
	stays?: true;
};
const all = {
	bow: { means: "to greet, to thank or to beg pardon", hands: 0, long: 3 },
	wave: {
		means: "to greet from afar or to see off",
		hands: 1,
		long: 3,
		walks: true,
	},
	point: {
		means: "at whom or what is meant",
		hands: 1,
		long: 2.6,
		held: true,
		needs: true,
	},
	beckon: { means: "to call somebody nearer", hands: 1, long: 3, walks: true },
	clap: { means: "in praise or for joy", hands: 2, long: 3, walks: true },
	cheer: { means: "both arms go up, twice", hands: 2, long: 3.6 },
	jig: {
		means:
			"they dance about for joy, both arms up, from one foot to the other: done it!",
		hands: 2,
		long: 4,
		held: true,
		seated: false,
		walks: true,
	},
	pray: {
		means: "palms together: to a god or for the dead, before a meal, or to beg",
		hands: 2,
		long: 3.4,
		held: true,
	},
	think: {
		means: "a hand at the chin",
		hands: 1,
		long: 3.2,
		held: true,
		walks: true,
	},
	"shake-head": { means: "for a no", hands: 0, long: 2.2, walks: true },
	refuse: {
		means: "both hands and the head say no: not me, not that",
		hands: 1,
		long: 2.8,
		walks: true,
	},
	"thumbs-up": {
		means: "well done, or all is well",
		hands: 1,
		long: 2.6,
		walks: true,
	},
	"thumbs-down": { means: "no good", hands: 1, long: 2.6, walks: true },
	"fist-pump": {
		means: "a fist drawn in: done it!",
		hands: 1,
		long: 2.6,
		walks: true,
	},
	clench: {
		means: "a fist that shakes, with anger or regret held back",
		hands: 1,
		long: 3.2,
		held: true,
	},
	stamp: {
		means: "both feet stamp, in a temper; only of whoever stands",
		hands: 2,
		long: 3.2,
		seated: false,
	},
	despair: {
		means: "the head in both hands: all is lost",
		hands: 2,
		long: 3.6,
		held: true,
	},
	shy: {
		means: "bashful: the mouth behind both hands, turned aside",
		hands: 2,
		long: 3.6,
		held: true,
	},
	pose: {
		means: "to look smart: a hand through the hair, the other at the hip",
		hands: 1,
		long: 4.2,
		held: true,
	},
	cheek: {
		means: "a hand at the cheek: charmed, or at a loss",
		hands: 1,
		long: 3.2,
		held: true,
	},
	whisper: {
		means: "a hand beside the mouth, for a secret",
		hands: 1,
		long: 3.2,
		held: true,
		walks: true,
	},
	"call-out": {
		means: "hands round the mouth, to call somebody far off",
		hands: 1,
		long: 3.2,
		held: true,
		walks: true,
	},
	brood: {
		means:
			"as Rodin's Thinker: bent over, an elbow on a knee and the chin on that hand; only of whoever sits on a chair or an edge",
		hands: 1,
		long: 4,
		held: true,
		seated: true,
	},
	laugh: {
		means: "doubled up with laughter, holding their belly",
		hands: 1,
		long: 4,
		held: true,
	},
	weep: {
		means: "to weep, and wipe their eyes",
		hands: 1,
		long: 4.2,
		held: true,
		walks: true,
	},
	relief: {
		means: "a hand on the breast and a long breath out: thank goodness",
		hands: 1,
		long: 3.8,
	},
	myself: {
		means:
			"a palm on their own breast: I, it is me, leave it to me; or to say it from the heart",
		hands: 1,
		long: 3,
		held: true,
		walks: true,
	},
	"face-palm": {
		means:
			"a hand over the brow and eyes: not that again; when another has blundered, not when all is lost",
		hands: 1,
		long: 3.4,
		held: true,
	},
	listen: {
		means:
			"a hand behind the ear, which goes to the sound: what was that, who is there",
		hands: 1,
		long: 3.8,
		held: true,
	},
	shrug: {
		means: "both shoulders up and the palms open: who knows, not my doing",
		hands: 1,
		long: 2.6,
		walks: true,
	},
	count: {
		means: "to count on their fingers, one after the other",
		hands: 1,
		long: 3.6,
		held: true,
	},
	rap: {
		means:
			"knuckles on the table before them, again and again: to count aloud with, or to be heard; only of whoever sits at one",
		hands: 1,
		long: 3.6,
		held: true,
		seated: true,
	},
	"so-big": {
		means: "both hands go apart before them: as big as this",
		hands: 2,
		long: 3.4,
		held: true,
	},
	"own-hands": {
		means:
			"they hold both their palms up before them and look down into them: what have these hands done, what is on them",
		hands: 2,
		long: 4,
		held: true,
	},
	"trail-hand": {
		means:
			"a hand laid on what is at their side, a rail or a wall no further than an arm, and along it on the way: `to` is that thing",
		hands: 1,
		long: 4,
		held: true,
		needs: true,
		walks: true,
	},
	"hold-on": {
		means:
			"both hands closed round a rope or a shaft that goes past their left hip and off before them, a little to their right, and pulls at them or is pulled at; on the way too, also as they run: `to` is that thing",
		hands: 2,
		long: 4,
		held: true,
		needs: true,
		walks: true,
		runs: true,
		stays: true,
	},
	peer: {
		means:
			"a hand over the eyes as a peak, to look far off or all about for something",
		hands: 1,
		long: 3.6,
		held: true,
		walks: true,
	},
	"look-into": {
		means:
			"bent over what stands on the table before them, with an eye right at it: into a microscope, say; `to` is that thing",
		hands: 0,
		long: 4,
		held: true,
		needs: true,
	},
	handle: {
		means:
			"thumb and forefinger take hold of what is to be done with a thing on the table before them, and go with it as it runs: a grain is laid on scales, cards are moved. `to` is that thing, which comes open in the same group or did before; again in the next group, the hand goes on with it",
		hands: 1,
		long: 4,
		held: true,
		needs: true,
		stays: true,
	},
	hush: {
		means: "a finger at the lips: be quiet, tell nobody",
		hands: 1,
		long: 3,
		held: true,
		walks: true,
	},
	kneel: {
		means:
			"down on one knee, with both hands clasped if they are free: to beg, to swear, or to ask for a hand; they get up again",
		hands: 0,
		long: 5,
		held: true,
		seated: false,
	},
	search: {
		means: "to feel in one pocket after the other for what is not there",
		hands: 1,
		long: 5.4,
		held: true,
	},
	stretch: {
		means: "both arms high over the head, after sleep or long work",
		hands: 2,
		long: 5.4,
	},
	"raise-hand": {
		means:
			"a hand straight up beside the head, and it stays there: to ask to be heard, to be counted, or to have something stopped",
		hands: 1,
		long: 3.4,
		held: true,
		stays: true,
	},
	writhe: {
		means:
			"twists to one side and the other where they sit, a hand clapped on their own thigh, as in pain; also of whoever is `under`, and their eyes stay shut; `to` says who has hold of that hand (`hold-down`), and then it is up before them and wrenched to and fro; only of whoever sits on a chair or an edge",
		hands: 1,
		long: 4,
		held: true,
		stays: true,
		seated: true,
	},
	"hold-down": {
		means:
			"bends to whoever sits before them, and holds them by the wrist with both hands; `to` says whom, and they `writhe` with `to` the other way round",
		hands: 2,
		long: 4,
		held: true,
		stays: true,
		needs: true,
		seated: false,
	},
	tend: {
		means:
			"bends over whoever sits or lies before them, with both hands at careful work on them: an operation, a bandage; `to` says whom",
		hands: 2,
		long: 4,
		held: true,
		stays: true,
		needs: true,
		seated: false,
	},
	"tend-leg": {
		means:
			"the same at the thigh of whoever sits or lies there, from beside them; `to` says whom",
		hands: 2,
		long: 4,
		held: true,
		stays: true,
		needs: true,
		seated: false,
	},
	doze: {
		means: "to nod off, and wake with a start",
		hands: 0,
		long: 4.8,
		held: true,
	},
	"one-foot": {
		means: "to stand on one leg, the arms out; only of whoever stands",
		hands: 0,
		long: 4.2,
		held: true,
		seated: false,
	},
	jump: {
		means:
			"to leap up a little where they stand, both feet off the floor, once; only of whoever stands",
		hands: 0,
		long: 2.3,
		seated: false,
	},
	"square-up": {
		means: "ready to fight with bare fists; only of whoever stands",
		hands: 2,
		long: 3.4,
		held: true,
		seated: false,
	},
	punch: {
		means:
			"a blow with the fist, at whoever is named; whoever is hit reels, staggers or falls in the same group",
		hands: 1,
		long: BLOWS.punch.long,
		seated: false,
	},
	kick: {
		means: "a kick straight ahead, as a blow is",
		hands: 0,
		long: BLOWS.kick.long,
		seated: false,
	},
	block: {
		means: "both arms before the face, against a blow in the same group",
		hands: 2,
		long: 1.9,
		seated: false,
	},
	dodge: {
		means: "to duck aside from a blow in the same group",
		hands: 0,
		long: 1.8,
		seated: false,
	},
	pitch: {
		means:
			"baseball: from the mound, a leg up, a long step and the ball off the hand; `to` says whom it is for, who may `bat`, `bunt` or `catch-low` in the same group",
		hands: 2,
		long: BALL_MOVES.pitch.long,
		seated: false,
	},
	"pitch-side": {
		means: "baseball: `pitch`, with the arm level: from the side",
		hands: 2,
		long: BALL_MOVES["pitch-side"].long,
		seated: false,
	},
	"pitch-under": {
		means:
			"baseball: `pitch`, bent low with the hand under the shoulder: a submarine",
		hands: 2,
		long: BALL_MOVES["pitch-under"].long,
		seated: false,
	},
	"throw-ball": {
		means:
			"baseball: a throw over the shoulder with one step; `to` says whom it is for, who may `catch-ball` in the same group",
		hands: 2,
		long: BALL_MOVES["throw-ball"].long,
		seated: false,
	},
	bat: {
		means:
			"baseball: side on with the bat up, then a swing that meets the ball; the bat is there as long as this lasts; `to` says who pitches",
		hands: 2,
		long: BALL_MOVES.bat.long,
		seated: false,
	},
	"swing-miss": {
		means:
			"baseball: `bat`, but the ball goes by under it, to whoever may `catch-low`",
		hands: 2,
		long: BALL_MOVES["swing-miss"].long,
		seated: false,
	},
	bunt: {
		means:
			"baseball: the bat held level before them, and the ball let drop off it",
		hands: 2,
		long: BALL_MOVES.bunt.long,
		seated: false,
	},
	"catch-ball": {
		means: "baseball: a ball caught before the breast; `to` says who throws it",
		hands: 2,
		long: BALL_MOVES["catch-ball"].long,
		seated: false,
	},
	"scoop-ball": {
		means:
			"baseball: down to a ball that rolls along the ground, and up with it",
		hands: 2,
		long: BALL_MOVES["scoop-ball"].long,
		seated: false,
	},
	"catch-low": {
		means:
			"baseball: the catcher's squat behind the plate, and the ball caught in it",
		hands: 2,
		long: BALL_MOVES["catch-low"].long,
		held: true,
		seated: false,
	},
	"knee-catch": {
		means: "baseball: `catch-low`, with one knee on the ground",
		hands: 2,
		long: BALL_MOVES["knee-catch"].long,
		held: true,
		seated: false,
	},
	"shoot-ball": {
		means:
			"football: a run-up and a hard kick at the ball that lies three metres ahead; `to` says whom or what it is for, and a keeper may `save-ball` in the same group",
		hands: 0,
		long: BALL_MOVES["shoot-ball"].long,
		seated: false,
	},
	"long-ball": {
		means:
			"football: a high kick to somebody far off, who may `chest-trap`, `thigh-trap` or `head-ball`",
		hands: 0,
		long: BALL_MOVES["long-ball"].long,
		seated: false,
	},
	volley: {
		means: "football: a ball in the air kicked before it comes down",
		hands: 0,
		long: BALL_MOVES.volley.long,
		seated: false,
	},
	"throw-in": {
		means: "football: from the line, with both hands from behind the head",
		hands: 2,
		long: BALL_MOVES["throw-in"].long,
		seated: false,
	},
	"pass-ball": {
		means:
			"football: a short pass along the ground with the inside of the foot; `to` says whom it is for, who may `trap-ball` in the same group",
		hands: 0,
		long: BALL_MOVES["pass-ball"].long,
		seated: false,
	},
	"trap-ball": {
		means:
			"football: a ball that rolls to them stopped with the inside of the foot",
		hands: 0,
		long: BALL_MOVES["trap-ball"].long,
		seated: false,
	},
	"chest-trap": {
		means: "football: a high ball taken on the breast, and down to their feet",
		hands: 0,
		long: BALL_MOVES["chest-trap"].long,
		seated: false,
	},
	"thigh-trap": {
		means: "football: the same on a thigh",
		hands: 0,
		long: BALL_MOVES["thigh-trap"].long,
		seated: false,
	},
	"head-ball": {
		means: "football: a leap and a header",
		hands: 0,
		long: BALL_MOVES["head-ball"].long,
		seated: false,
	},
	"dive-head": {
		means:
			"football: a header in a dive, flat ahead, and up again; it takes three metres of room before them",
		hands: 0,
		long: BALL_MOVES["dive-head"].long,
		seated: false,
	},
	"catch-high": {
		means: "football: a goalkeeper leaps and has the ball over the head",
		hands: 2,
		long: BALL_MOVES["catch-high"].long,
		seated: false,
	},
	"save-ball": {
		means:
			"football: a goalkeeper's dive to their strong side with the ball held, and up again; it takes three metres of room there",
		hands: 2,
		long: BALL_MOVES["save-ball"].long,
		seated: false,
	},
	dribble: {
		means: "football: on the way, the ball at their feet; also as they run",
		hands: 0,
		long: BALL_MOVES.dribble.long,
		held: true,
		seated: false,
		walks: true,
		runs: true,
	},
	nod: {
		means:
			"for a yes, or that one has understood: the head goes down and up, twice",
		hands: 0,
		long: 2,
		walks: true,
	},
} as const satisfies Record<string, Plan>;
export type Gesture = keyof typeof all;
export const gestures = Object.keys(all) as [Gesture, ...Gesture[]];
export const GESTURES: Readonly<Record<Gesture, Plan>> = all;

/** Seconds after the last word in which a hand comes down that was held up for as long as somebody was heard. */
const LOWERS = 0.9;
/** Seconds from when knuckles go for a table to the first knock, from one to the next, and after the last. */
export const KNOCKS = { first: 0.95, every: 0.52, after: 0.95 } as const;
/** When knuckles strike a table, of whoever raps on it for so many seconds. */
export const knocksIn = (long: number) =>
	Array.from(
		{
			length: Math.max(
				0,
				Math.floor(
					(long - KNOCKS.first - KNOCKS.after) / KNOCKS.every + 1 + 1e-6,
				),
			),
		},
		(_, k) => KNOCKS.first + k * KNOCKS.every,
	);
/** Seconds that one takes that begins `quiet` seconds before nobody is heard any more; or that is done so many times. */
export function lasting(how: Gesture, quiet: number, times?: number) {
	if (how === "rap" && times !== undefined)
		return KNOCKS.first + (times - 1) * KNOCKS.every + KNOCKS.after;
	const { long, held } = GESTURES[how];
	return held ? Math.max(long, quiet + LOWERS) : long;
}
