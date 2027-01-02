/**
 * How somebody stands at a time, in turns of their bones: all from what the scene says of that time alone. Nothing of
 * the picture before is remembered; what is kept is what follows from a way or a lift as a whole.
 */
import { Matrix4, Quaternion, Vector3 } from "three";
import {
	archery,
	atMouth,
	BITE,
	chores,
	dresses,
	pockets,
	headOf,
	type PersonNow,
} from "../play";
import type { Around, Hold, PropDrawn } from "../player";
import { gathersAt } from "../player/spells";
import { archerFeet, atBow, targetOf } from "./archery";
import { supported } from "./arming";
import { arm, between as betweenHand, handAt, laid, onTheWay } from "./arms";
import { BALL_MOVES, isBallMove } from "../play/ballgames";
import {
	away,
	flown,
	held as hasBall,
	type Played,
	type Playing,
	watches,
} from "./ballgames";
import { type Built, rootAt } from "./built";
import {
	behind,
	bladedFeet,
	isBladed,
	shieldedFeet,
	twoHanded,
	uprightOf,
	wound,
} from "./blades";
import { braced, castNow, castWith } from "./casting";
import { onRoad, roadAhead, shaken, steering } from "./driving";
import { foldedBy, lounged } from "./lounging";
import { choreOn, rubbing, turnedIn, washing, wipedBy } from "./chores";
import { atItsFoot, bentToAsk, bentToFeed, headUp } from "./asking";
import { digging, planned, type Plan as Digging, shovelIn } from "./digging";
import { adrift, dangling, drifting } from "./drifting";
import { type Dressing, dressings, inReach, nods, onItsWay } from "./dressing";
import { expressionTime, feeling, manner, painedBy, underBy } from "./feeling";
import {
	bows,
	footed,
	gestured,
	gesturing,
	handFor,
	leaned,
	turnsBy,
} from "./gestures";
import {
	covered,
	evened,
	type Flat,
	lowest,
	lyingFlat,
	overBy,
	sprawled,
	stiff,
	tippedBack,
	toppled,
	upward,
} from "./flat";
import { chestTurned, type Gaze, looked } from "./gaze";
import { type Footing, going, within } from "./going";
import {
	helped,
	mouthOf,
	nearer,
	steppedUp,
	workedOn,
	wristOf,
	worksOn,
} from "./hands-on";
import {
	handed,
	type Handing,
	leant,
	meeting,
	mirrored,
	offering,
	ROUND,
	taking,
	KNEES,
	thereOf,
} from "./handing";
import { kept } from "./kept";
import { groundOn } from "./keys";
import { stood } from "./legs";
import { mounted } from "./riding";
import {
	carried,
	type Carrying,
	carrying,
	crouched,
	type Doing,
	doing,
	gripped,
	held,
	HOLDING,
	leaning,
	type Lifting,
	lifting,
	wideOf,
	REACHING,
	touched,
} from "./lifting";
import { borneBy, stirring, telling, told, weighed } from "./manners";
import { type Side, sides, type Stance } from "../people";
import { nodded, type Other, pairing, pairNow } from "./pairs";
import { pocketing } from "./pocketing";
import { offTable, reaching } from "./reaching";
import { rocking } from "./rocking";
import {
	bentTo,
	comesOn,
	kneed,
	resting,
	shrunk,
	sitting,
	tipped,
} from "./sitting";
import { handOf, leftHand, rolled } from "./single";
import { largeness } from "./small";
import { fallen, jolted, slid, startled, thrown } from "./startling";
import { gesture, listening, nodding, talking, thinking } from "./talking";
import { farAt } from "./trunk";
import { tumbling } from "./tumbling";
import { about, Bones, both, clamp, eased, mix, span, X, Y, Z } from "./turns";
import {
	shownBy,
	sipping,
	type Tool,
	topOf,
	usedAt,
	type Using,
	using,
	working,
} from "./using";
import { steadyPage, written } from "./writing";
import type { Fit } from "./wearing";

export type Acted = {
	stance: Stance;
	lids?: number;
	/** Where their own frame is on the stage. */
	root: Matrix4;
	/** Where on the stage what they hold is, if they hold anything. */
	holds?: Matrix4;
	/** Which feet are on the ground. */
	down: Record<Side, boolean>;
	/** The same stance as bones; and how they stand when they have bowed as far as they do to whoever dresses them. */
	bones: Bones;
	bowed?: Bones;
	/** The ball and the bat of whoever plays with them, in their own frame. */
	plays?: Played;
};
const unfitted = (): Fit => {
	throw new RangeError("nobody has fitted that to them");
};
type ActingState = {
	built: Built;
	footing: ReturnType<typeof going>["footing"];
	posture: ReturnType<typeof going>["posture"];
	lifts: WeakMap<object, Map<string, Lifting>>;
	carries: WeakMap<object, Carrying>;
	leans: WeakMap<object, Map<string, number>>;
	paths: WeakMap<object, Map<string, Digging>>;
	falls: Map<string, Flat>;
	singles: WeakMap<Hold, Hold>;
	sitter: ReturnType<typeof sitting>;
	joins: ReturnType<typeof pairing>;
	tumbles: ReturnType<typeof tumbling>;
	rocks: ReturnType<typeof rocking>;
	pocketed: ReturnType<typeof pocketing>;
	bow: ReturnType<typeof dressings>["bow"];
	bowing: ReturnType<typeof dressings>["bends"];
	does: ReturnType<typeof dressings>["does"];
};

/** `fits`: how a thing sits that they have on. */
export function acting(
	built: Built,
	fits: (thing: PropDrawn) => Fit = unfitted,
) {
	const { footing, posture } = going(built);
	const { bow, bends: bowing, does } = dressings(built, fits);
	const state: ActingState = {
		built,
		footing,
		posture,
		lifts: new WeakMap(),
		carries: new WeakMap(),
		leans: new WeakMap(),
		paths: new WeakMap(),
		falls: new Map(),
		singles: new WeakMap(),
		sitter: sitting(built),
		joins: pairing(built),
		tumbles: tumbling(built),
		rocks: rocking(built),
		pocketed: pocketing(built),
		bow,
		bowing,
		does,
	};
	return (now: PersonNow, second: number, around: Around): Acted =>
		runAct(state, now, second, around);
}

function runAct(
	state: ActingState,
	now: PersonNow,
	second: number,
	around: Around,
): Acted {
	const { startle: _, rises: __, sits: ___, ...rest } = now;
	const self = (part: Partial<PersonNow>) =>
		runAct(state, { ...rest, ...part }, second, around);
	const tumbled = state.tumbles(now, self, around);
	if (tumbled) return tumbled;
	const on = state.footing(now, second, around);
	const [x, z] = now.at;
	const root = rootAt(new Vector3(x, on.ground + state.built.lift, z), on.yaw);
	if (now.afloat) root.multiply(adrift(now.afloat, state.built));
	const back = root.clone().invert();
	const inp = prepareInputs(state, now, second, around, root, back);
	const base = poseUpperBase(state, inp, now, second, around, on, root, back);
	const stance = poseStanceAndFeet(
		state,
		inp,
		base,
		now,
		around,
		on,
		root,
		back,
	);
	const g = buildGazeAndNod(
		state,
		inp,
		base,
		stance,
		now,
		second,
		around,
		on,
		back,
	);
	const holds = poseHeldAndArms(
		state,
		inp,
		base,
		stance,
		g,
		now,
		second,
		around,
		on,
		root,
		back,
	);
	return {
		stance: base.bones.stance(),
		...(g.listens && { lids: g.listens.lids }),
		root,
		...(holds && { holds }),
		down: {
			left: !now.rides && stance.feet.left.down,
			right: !now.rides && stance.feet.right.down,
		},
		bones: base.bones,
		...(inp.shows?.game && {
			plays: thrownOf(inp.shows.game, base, stance, now, self, state.built),
		}),
		...(stance.bowed && { bowed: stance.bowed.bones }),
	};
}

function prepareInputs(
	state: ActingState,
	now: PersonNow,
	second: number,
	around: Around,
	root: Matrix4,
	back: Matrix4,
) {
	const { built } = state;
	const dressed = now.use && dresses(now.use.how);
	const pocketing = now.use && pockets(now.use.how);
	// (What they get on or off, or out of a pocket, has ways of its own.)
	const what =
		(dressed || pocketing) && now.use!.what === now.holds
			? undefined
			: (now.hands?.what ?? now.lift?.what ?? now.holds);
	const grips = what === undefined ? undefined : gripsOf(what, now, around);
	const turned = now.hands
		? now.hands.turned
		: now.turned || now.lift?.lies.turned;
	/** They have it in one hand: the left one, if it has been handed over. */
	const lone = !!grips && handOf(grips.at) !== undefined;
	// What is the wrong way round for them is held in numbers as if it were not, and turned at the end.
	const wrong = !lone && turned;
	const holdable =
		grips && (turned ? (lone ? leftHand : mirrored)(grips.at) : grips.at);
	const one = lone ? handOf(holdable!) : undefined;
	/** What has no weight one hand gets, and the other comes to it then if it takes both. */
	const light =
		holdable &&
		(now.lift?.act === "pickUp" || now.lift?.act === "putDown") &&
		(one !== undefined || holdable.tilt !== undefined)
			? (one ?? "right")
			: undefined;
	const got = light && !one ? only(state, holdable!, light) : holdable;
	// (Who sits has the longer way to it, down and up again: they take their time.)
	const act =
		now.lift &&
		doing(
			now.lift,
			!!light && !now.sits,
			built.seed,
			lone ? 0 : holdable?.weight,
		);
	const hand = now.hands && handed(now.hands);
	/** With the hand that is free, if it is something that stands there that they do something with. */
	const work =
		dressed || pocketing || !now.use || now.use.what === now.holds
			? undefined
			: workOf(state, now, one, root, around);
	const use =
		work || dressed || pocketing ? undefined : now.use && using(now.use);
	const dress = dressed
		? state.does(now, {
				back,
				around,
				free: one && (one === "left" ? "right" : "left"),
				groundAt: groundOn(root, around),
			})
		: undefined;
	const small = pocketing ? smallOf(now, around) : undefined;
	const pocket = small && state.pocketed(now.use!, small.grips, small.object);
	const casts = now.cast && castNow(now.cast);
	const free: Side | undefined = one && (one === "left" ? "right" : "left");
	const shows =
		now.gesture &&
		gesturing(
			now.gesture,
			lone || !now.holds ? 0 : 1,
			handFor(now.gesture, free, built.seed),
			struckBy(now, back, around),
			gameOf(built, now, back, around),
		);
	const seenBy = (name: string) => around.seen(name).clone().applyMatrix4(back);
	if (shows?.how === "look-into")
		shows.lens = around.eyepiece?.(shows.to!)?.applyMatrix4(back);
	if (shows?.how === "handle") {
		const works = around.handled?.(shows.to!);
		if (works) shows.works = { ...works, at: works.at.applyMatrix4(back) };
	}
	if (shows?.to !== undefined) shows.size = around.size?.(shows.to) ?? 1;
	if (shows?.how === "hold-on" && shows.to !== undefined) {
		shows.pulls = seenBy(shows.to);
		const pole = around.shaft?.(shows.to);
		if (pole) {
			// Close on approach, hold until the last quarter second, then
			// open the fingers and blend straight into the recoil.
			shows.much =
				eased(shows.since, 0, 0.36) * clamp((shows.long - shows.since) / 0.24);
			shows.shaft = {
				head: pole.head.clone().applyMatrix4(back),
				butt: pole.butt.clone().applyMatrix4(back),
				diameter: pole.diameter,
			};
		}
	}
	// (Who has hold of their wrist reckons where it is by the same.)
	if (shows?.how === "writhe" && shows.to !== undefined) {
		const { at, eyes } = headOf(now, built.eyes);
		const from = new Vector3(at[0], around.groundAt(...at) + eyes, at[1]);
		const { x, z } = around.seen(shows.to);
		shows.pulls = wristOf(
			from,
			now.yaw,
			second,
			[x, z],
			underBy(now.feels),
		).applyMatrix4(back);
	}
	const pair = now.together && pairNow(now.together);
	const other = pair && otherOf(pair.with, now, around);
	/** How much of the way they carry it, as against reaching for it. */
	const full = act
		? act.up
		: hand
			? hand.full
			: dress?.thing || pocket
				? (pocket?.carries ?? carriedBy(dress!, now))
				: now.holds
					? 1
					: 0;
	/** How much of it they feel: what one hand has is no weight. */
	const load = lone ? 0 : (pocket?.load ?? full);
	const busy =
		act?.busy ??
		hand?.busy ??
		dress?.busy ??
		pocket?.busy ??
		work?.use.looks ??
		pair?.much ??
		(use && !one ? 1 : Math.max(load, casts?.raised ?? 0, shows?.much ?? 0));
	return {
		what,
		grips,
		turned,
		lone,
		wrong,
		holdable,
		one,
		light,
		got,
		act,
		hand,
		work,
		use,
		dress,
		small,
		pocket,
		casts,
		free,
		shows,
		pair,
		other,
		full,
		load,
		busy,
	};
}

type Inputs = ReturnType<typeof prepareInputs>;

function poseUpperBase(
	state: ActingState,
	inp: Inputs,
	now: PersonNow,
	second: number,
	around: Around,
	on: Footing,
	root: Matrix4,
	back: Matrix4,
) {
	const { built } = state;
	const { what, wrong, holdable, one, act, hand, use, casts, free, shows } =
		inp;
	const { load, busy } = inp;
	const bones = state.posture(second, on.walks, load);
	const level = bones.turn("head");
	const { manners, sits } = now;
	const stirs =
		manners &&
		stirring(built.seed, second, (1 - busy) * (1 - (on.walks?.goes ?? 0)));
	const stand = sits ? 1 - eased(sits.how, 0, 0.5) : 1;
	const stanceWeight = stirs
		? stand * (manners.weight * (1 - (on.walks?.goes ?? 0)) + stirs.sway)
		: 0;
	// (Bent to a thing, or to somebody, they do not speak with the hand that is free either.)
	const stoops = use && (now.use!.lies || atMouth(now.use!.how));
	const taken = stoops ? Math.max(busy, use.looks) : busy;
	const says = talking(now.says, built.seed, taken, second, free);
	// (Whoever lies there tells nothing with their hands.)
	const tells =
		says && now.startle?.how !== "flat" && telling(manners?.tells, built.seed);
	const thought =
		shows?.how === "think"
			? shows
			: tells && tells.how === "think" && manners?.tells;
	const pending =
		thought && !around.still && !now.sits?.wheel && !now.startle
			? thinking(thought, built.seed)
			: undefined;
	// A thinking hand needs a supporting hip. Shift before solving the
	// feet and arms, leaving a planted foot and a held prop in place.
	const lean =
		pending && !what
			? (shows?.much ?? (tells ? tells.much : 0)) * manner(built.seed).tilt
			: 0;
	const shift = lean * 0.32 + (tells ? tells.shift * (1 - taken) : 0);
	const weight =
		stanceWeight +
		stand *
			(1 - (on.walks?.goes ?? 0)) *
			Math.max(0, 1 - Math.abs(stanceWeight)) *
			shift;
	weighed(bones, weight);
	if (lean) bones.add("spine_2", about(Z, -4 * lean));
	if (tells)
		bones.add(
			"spine_2",
			about(Y, tells.turn * (1 - taken)).multiply(
				about(X, tells.fore * (1 - taken)),
			),
		);
	if (says) {
		const [left, round, fore] = says.chest;
		bones.add(
			"spine_2",
			about(Y, round).multiply(about(Z, -left)).multiply(about(X, fore)),
		);
	}
	const felt = feeling(now.feels, second, busy, built.seed);
	if (felt) {
		bones.add("spine_2", felt.chest);
		for (const { side, g } of sides)
			bones.add(`${side}_shoulder`, felt.shoulder(g));
	}
	const arms = sides.map(
		({ side }) => [side, bones.turn(`${side}_arm`)] as const,
	);
	// Free arms hang down, however far the back is bent.
	const hang = () => {
		for (const [side, turn] of arms) bones.face(`${side}_arm`, turn);
	};
	if (load)
		leaning(bones, load, built.seed, act?.up, holdable?.weight, built.arm);
	/** Whoever keeps their feet does all of it by these. */
	const rocked = state.rocks(now, around);
	const start = rocked ? undefined : now.startle && startled(now.startle);
	const jolt = start && jolted(bones, start);
	if (jolt) hang();
	/** The hand that they cast with, if the other has something in it. */
	const casting = free || "right";
	if (casts) {
		braced(bones, casts, casting);
		hang();
	}

	const flat =
		now.startle?.how === "flat"
			? { ...flatOf(state, now, root, around), over: overBy(now.startle) }
			: undefined;
	const groundBy = (z: number) => {
		const at = new Vector3(0, 0, z).applyMatrix4(root);
		return around.groundAt(at.x, at.z) - root.elements[13]!;
	};
	const lies =
		now.lift && around.lying(now.lift.what, now.lift.lies).premultiply(back);
	if (lies && wrong) lies.multiply(ROUND);
	const hangs = !!holdable?.hangs;
	/** How far what has a handle is turned in their hand: all of the way where it lies for the other hand, or is given. */
	const rolls = !hangs
		? 0
		: act
			? inp.turned
				? 1 - eased(act.up, 0.1, 0.8)
				: 0
			: hand?.gives
				? eased(hand.way, 0.1, 0.9)
				: 0;
	// (What they got from somebody face to face is the right way up for others as it is.)
	const shown =
		!one &&
		now.use?.how === "show" &&
		around.prop(now.use.what).uses?.show?.showAngle === undefined;
	const rounds = use && shown && !wrong ? use.much : 0;
	if (lies && hangs && inp.turned) lies.multiply(rolled(holdable!, 1).invert());
	return {
		bones,
		level,
		stirs,
		stand,
		taken,
		says,
		tells,
		pending,
		weight,
		felt,
		hang,
		rocked,
		start,
		jolt,
		casting,
		flat,
		groundBy,
		lies,
		rolls,
		shown,
		rounds,
	};
}

type UpperBase = ReturnType<typeof poseUpperBase>;

function poseStanceAndFeet(
	state: ActingState,
	inp: Inputs,
	base: UpperBase,
	now: PersonNow,
	around: Around,
	on: Footing,
	root: Matrix4,
	back: Matrix4,
) {
	const { built, sitter, joins } = state;
	const { grips, wrong, holdable, one, light, got, act, hand, work, use } = inp;
	const { dress, shows, pair, other, busy } = inp;
	const { bones, hang, rocked, start, flat, groundBy, lies } = base;
	const { manners, sits } = now;
	/** Where the two have it when it changes hands, as it is held, and as they would stand without reaching. */
	let meet: Matrix4 | undefined;
	let standing: Bones | undefined;
	let bent = { deep: 0, pitch: 0, open: 0 };
	let joined: ReturnType<typeof joins> | undefined;
	let tips: Quaternion | undefined;
	/** The leg that is before, as they get something from the ground. */
	let knee: Side | undefined;
	let { feet } = on;
	const bowed =
		now.dressed &&
		state.bow(
			now,
			around,
			back,
			both((side) => within(on.feet[side], root)),
			now.holds !== undefined && one !== "right",
		);
	const meets = () => {
		const to = meeting(built, now, around);
		// (They face each other, but for somebody who sits: between those two it is turned as if they did.)
		const other = around.seen(now.hands!.with);
		const own = headOf(now, 0).at;
		const turn = now.hands!.before
			? Math.atan2(other.x - own[0], other.z - own[1]) - now.yaw
			: 0;
		const middle = to.applyMatrix4(back);
		const there = thereOf(holdable!, middle);
		return turn ? turnedAt(there, middle, turn) : there;
	};
	/** As they are before they lean or bend to anything. */
	const stands = () => {
		const own = new Bones(built, bones.stance());
		own.hips.y -= on.sunk ?? 0;
		stood(own, built, feet, bent);
		return own;
	};
	const tool =
		use && holdable ? toolOf(built, now, holdable, around, back) : undefined;
	const grounds = groundOn(root, around);
	const where = `${now.at} ${now.yaw}`;
	const digs = (own: Tool, hole: Vector3) => {
		const shovel = shovelIn(own, wrong);
		const all = kept(
			state.paths,
			now.use!.lies!,
			() => new Map<string, Digging>(),
		);
		const key = `${where} ${shovel.low}`;
		const stood = both((side) => within(on.feet[side], root));
		const path = all.get(key) ?? planned(built, shovel, hole, stood, grounds);
		all.set(key, path);
		return digging(built, now.use!, shovel, hole, path);
	};
	const digger = now.use?.how === "dig" && tool?.on && digs(tool, tool.on);
	const seat = sits && sitter.seated(bones, sits, grounds, where);
	const steers = sits?.wheel && steering(sits, around, grounds);
	if (sits && seat) {
		const limp = underBy(now.feels);
		if ((manners?.rests || limp) && sits.kind !== "floor")
			lounged(bones, built, seat, sits, manners?.rests, 1 - busy, limp);
		if (sits.wheel?.road) shaken(bones, sits.wheel.road);
		({ feet, bent } = seat);
		hang();
		/** Bends them to a thing from the hips up, as far as it takes. */
		const goes = (part: number, grips: Hold, to: Matrix4) => {
			const much = sitter.much(sits, grips, to, grounds, where);
			const at = new Vector3().setFromMatrixPosition(to);
			const round = sitter.round(bones, at);
			const pitch = bentTo(bones, part, much, round, comesOn(sits));
			bent = { ...bent, pitch: bent.pitch + pitch };
			hang();
		};
		if (steers) goes(steers.bends, steers.at, steers.place);
		if (shows) {
			const { pitch } = bows(bones, built, shows, true);
			bent = { ...bent, pitch: bent.pitch + pitch };
			hang();
		}
		if (start) {
			shrunk(bones, start.back);
			hang();
		}
		if (act && lies && holdable) {
			standing = stands();
			const part =
				now.lift?.act === "pickUp"
					? span(act.when, 0, 1) * (1 - span(act.when, 1, 2))
					: act.back;
			goes(part, got!, lies);
		} else if (hand && holdable) {
			meet = meets();
			standing = stands();
			const taken = now.hands!.act === "take" ? taking(holdable, 0) : holdable;
			goes(hand.lean, taken, meet);
		} else if (use && tool?.on) {
			standing = stands();
			const bend = now.use!.grip === "tripod" ? 0.82 : 1;
			goes(
				use.bends.back * bend,
				tool.grips,
				working(tool, now.use!.how, tool.on),
			);
		}
	} else if (act && lies && holdable && now.lift) {
		const plan = planOf(
			state,
			now,
			grips!.further,
			got!,
			wrong,
			root,
			around,
			light,
		);
		feet = plan.feet(act);
		const much = plan.much(new Vector3().setFromMatrixPosition(lies).y);
		bent = crouched(
			bones,
			built,
			{ back: act.back * plan.back, knees: act.knees * plan.knees },
			much,
			plan.ahead(act.when, much),
		);
		plan.rolls(bones, act.back);
		hang();
		knee = plan.front;
	} else {
		feet = both((side) => within(on.feet[side], root));
		if (now.afloat) feet = dangling(feet, built, now.afloat);
		if (shows) {
			const stands = 1 - (on.walks?.goes ?? 0);
			bent = bows(bones, built, shows, false, stands);
			feet = footed(feet, built, shows, grounds, stands);
			if (worksOn(shows.how) && shows.to !== undefined) {
				const to = workedOn(
					around,
					shows.to,
					shows.how,
					undefined,
					now.at,
				).applyMatrix4(back);
				const legs = shows.how === "tend-leg";
				const wrist = shows.how === "hold-down";
				const by = legs ? "legs" : wrist ? "wrist" : "hands";
				const far = nearer(to, by, built);
				const much = shows.much * stands;
				feet = steppedUp(feet, built, "right", far, much, grounds);
				// (A back alone does not bring hands down to a leg, nor a tall one to the wrist of somebody short.)
				const low = clamp((0.62 * built.eyes - to.y) / 0.4, 0, 0.6);
				const bends = { back: 0, knees: legs ? 0.5 : wrist ? low : 0 };
				const down = crouched(bones, built, bends, much, 0.85 * far * much);
				bent = { ...down, pitch: bent.pitch };
			}
			hang();
		}
		if (now.asks && !shows) {
			bent = bentToAsk(bones, now.asks);
			hang();
		}
		if (now.feeds && !shows) {
			bent = bentToFeed(bones, built, now.feeds);
			hang();
		}
		if (pair) {
			joined = joins(bones, pair, other!, feet);
			({ bent, feet } = joined);
			hang();
		}
		if (on.walks?.low) {
			bent = crouched(bones, built, on.walks.gait.low!, on.walks.low, 0);
			hang();
		}
		if (start) {
			bent = fallen(bones, built, start, groundBy);
			feet = slid(feet, built, start);
			hang();
		}
		if (rocked) {
			bent = rocked.bends(bones);
			feet = rocked.feet(feet, root);
			hang();
		}
		if (flat) {
			feet = evened(feet, built, flat.over);
			stiff(bones, flat, flat.over);
		}
		if (bowed) {
			bent = state.bowing(bones, bowed);
			hang();
		}
		if (now.use && use && isBladed(now.use.how)) {
			const blade = { ...now.use, how: now.use.how, side: one ?? "right" };
			feet = bladedFeet(feet, built, blade, grounds);
			wound(bones, blade.side, blade.how, use);
			hang();
		}
		if (now.use?.how === "guard") {
			const { since, long } = now.use;
			feet = shieldedFeet(
				feet,
				built,
				{ since, long, side: one ?? "right" },
				grounds,
			);
		}
		if (now.use && archery(now.use.how)) {
			const { how, since } = now.use;
			const own = { how, since, side: one ?? ("right" as const) };
			feet = archerFeet(feet, built, own, grounds);
		}
		if (hand && holdable) {
			meet = meets();
			const taken = now.hands!.act === "take" ? taking(holdable, 0) : holdable;
			// (By its grips: a thing of the same name may be of another size by now.)
			const own = kept(state.leans, holdable, () => new Map<string, number>());
			const key = `${now.hands!.act} ${meet.elements
				.slice(12)
				.map((it) => it.toFixed(4))}`;
			const much = own.get(key) ?? leant(built, taken, meet, feet);
			if (own.size > 32) own.clear();
			own.set(key, much);
			standing = stands();
			const part = { knees: KNEES * hand.lean, back: hand.lean };
			bent = crouched(bones, built, part, much, 0);
			hang();
		}
		const near =
			dress?.near ??
			work ??
			(use && tool?.on && !digger && strokeOf(state, now, tool, root, around));
		if (near) {
			const { plan, high } = near;
			const { bends } = (dress ?? work?.use ?? use)!;
			if (use || dress) standing = stands();
			feet = plan.feet(bends);
			const much = plan.much(high);
			const part = { back: bends.back, knees: bends.knees * plan.knees };
			bent = crouched(bones, built, part, much, plan.ahead(bends.when, much));
			if (dress) tips = dress.sways(bones);
			hang();
		} else if (digger) {
			standing = stands();
			feet = digger.feet(feet, grounds);
			bent = digger.bends(bones);
			hang();
		} else if (use && now.use && atMouth(now.use.how) && one && tool?.to) {
			const far = nearer(tool.to, "pincers", built);
			// Keep the step fixed relative to the chair. Only the arms
			// should follow the patient's head as it turns or tips back.
			const lips = now.use.on && around.mouth?.(now.use.on);
			if (lips) tool.to.copy(lips).applyMatrix4(back);
			feet = steppedUp(feet, built, one, far, use.much, grounds);
			bent = crouched(bones, built, use.bends, 1, 0.85 * far * use.much);
			hang();
		} else if (use?.bends.knees) {
			// (Nothing lies there: they only make themselves smaller behind what they hold.)
			bent = crouched(bones, built, use.bends, 1, 0);
			hang();
		}
	}
	bones.hips.y -= on.sunk ?? 0;
	stood(bones, built, feet, bent);
	if (seat) tipped(bones, seat);
	// (The other hand is on their knee meanwhile.)
	if (light && knee && knee !== light) kneed(bones, built, knee, act!);
	return {
		meet,
		standing,
		joined,
		tips,
		feet,
		bowed,
		tool,
		grounds,
		digger,
		seat,
		steers,
	};
}

type StanceState = ReturnType<typeof poseStanceAndFeet>;

function buildGazeAndNod(
	state: ActingState,
	inp: Inputs,
	base: UpperBase,
	stance: StanceState,
	now: PersonNow,
	second: number,
	around: Around,
	on: Footing,
	back: Matrix4,
) {
	const { built } = state;
	const { holdable, one, act, hand, work, use, dress, pocket, casts, shows } =
		inp;
	const { pair, load, busy } = inp;
	const { bones, stirs, stand, says, tells, pending, weight, felt, jolt } =
		base;
	const { flat, lies } = base;
	const { meet, tips, bowed, tool, grounds, seat, steers } = stance;
	const { manners, sits } = now;
	const gaze = gazeOf(
		built,
		now,
		act,
		hand,
		lies ?? meet,
		on,
		around,
		back,
		dress,
	);
	if (pending) gaze.glance = pending;
	if (use && tool?.on && now.use!.on === undefined) gaze.work!.at = tool.on;
	if (use && now.use && archery(now.use.how))
		gaze.work!.at =
			now.use.how === "shoot"
				? targetOf(one ?? "right", built.eyes)
				: new Vector3(0, 0.6 * built.eyes, 0.6);
	if (pocket) gaze.work = { at: pocket.at(bones), much: pocket.looks };
	if (bowed) gaze.work = { at: bowed.at, much: bowed.part };
	if (casts)
		gaze.work = { at: castAt(built, now, around, back), much: casts.looks };
	if (shows) {
		const { to, looks, down, sees, much } = shows;
		// (They look at it for as long as their hand is there, and not till the end of the gesture.)
		if (sees) gaze.work = { at: sees, much: much * (shows.works?.much ?? 1) };
		else if (down) gaze.work = { at: new Vector3(0, 0, 1.1), much: down };
		else if (to !== undefined)
			gaze.work = {
				at: around.seen(to).clone().applyMatrix4(back),
				much: looks,
			};
	}
	if (shows?.game)
		gaze.work = { at: watches(shows.game, built), much: shows.much };
	if (now.asks && !shows) gaze.work = atItsFoot(now.asks, back);
	if (sits?.wheel?.road && !gaze.work)
		gaze.work = {
			at: roadAhead(built.eyes),
			much: onRoad(sits.wheel.road, second),
		};
	if (pair) {
		// (Who hugs looks past them.)
		const at = around.seen(pair.with).clone().applyMatrix4(back);
		if (pair.how === "hug") at.add(new Vector3(0.3, -0.25, 1.2));
		// (And who spells at their hands.)
		if (pair.how === "hand-spelling" && pair.leads)
			at.multiplyScalar(0.5).setY(0.7 * built.eyes);
		gaze.work = { at, much: pair.much };
	}
	if (flat)
		Object.assign(gaze, {
			ahead: upward,
			work: {
				at: new Vector3(0, bones.at("head").y, 50),
				much: eased(now.startle!.since, 0, 0.5),
			},
		});
	if (holdable && !inp.lone && !use && (act || now.holds))
		gaze.thing = { at: gaze.own, wide: wideOf(holdable) };
	// (Only somebody with free hands may turn their breast to look: what they hold goes with it.)
	chestTurned(
		bones,
		gaze,
		act
			? 1 - act.reach
			: hand
				? 1 - hand.busy
				: 1 -
					Math.max(
						load,
						pair?.much ?? 0,
						shows?.game ? shows.much : 0,
						pocket?.busy ?? 0,
						dress?.reach ?? (use ?? work?.use)?.much ?? 0,
					),
	);
	if (manners) {
		const arms = manners.arms.map((it) => ({ ...it, much: it.much * stand }));
		borneBy(
			bones,
			built,
			{ arms, weight },
			tells ? tells.fore * (1 - base.taken) : 0,
		);
	}
	// (Out of how they stood, and back to that.)
	if (now.afloat)
		drifting(
			bones,
			built,
			now.afloat,
			sides
				.map(({ side }) => side)
				.filter((it) => !holdable || it === inp.free),
		);
	const thighs = seat && resting(bones, built, seat, grounds);
	/** Where the hands of whoever sits are as they have nothing to do. */
	const lap = thighs && { ...thighs, ...steers?.lay(bones, built) };
	const folded = seat && foldedBy(manners?.rests, 1 - busy);
	if (folded)
		borneBy(bones, built, {
			arms: [{ how: "folded", much: folded * seat.lap }],
			weight: 0,
		});
	/** How far their elbows hang down: who sits has a lap before them, and somebody beside them. */
	const low = seat ? 0.9 : 0.25;
	const nod = says?.nod.clone() ?? new Quaternion();
	const listens =
		!around.still && !gaze.work && !gaze.rests && listening(now, built.seed);
	if (listens) nod.multiply(listens.nod);
	if (tells) nod.multiply(tells.nod);
	if (stirs) nod.multiply(stirs.nod);
	// (Nobody nods in their sleep.)
	if (now.nods !== undefined && !gaze.rests) nod.multiply(nodding(now.nods));
	if (now.asks && !shows) nod.multiply(headUp(now.asks));
	if (felt) nod.multiply(felt.nod);
	if (jolt) nod.multiply(jolt);
	// (With their eyes on the ground before them, but for what they look at.)
	if (on.walks?.gait.down)
		nod.multiply(
			about(X, on.walks.pace * on.walks.gait.down * (now.looks ? 0.4 : 1)),
		);
	if (shows) nod.multiply(shows.nod);
	if (pair) nod.multiply(nodded(pair));
	if (tips) nod.premultiply(tips);
	if (use) nod.multiply(sipping(now.use, use));
	if (dress?.thing)
		nod.multiply(nods(dress, around.prop(now.use!.what).wears!.on));
	if (flat) nod.multiply(tippedBack(flat.head * flat.over));
	return { gaze, lap, low, nod, listens };
}

type GazeState = ReturnType<typeof buildGazeAndNod>;

function poseHeldAndArms(
	state: ActingState,
	inp: Inputs,
	base: UpperBase,
	stance: StanceState,
	g: GazeState,
	now: PersonNow,
	second: number,
	around: Around,
	on: Footing,
	root: Matrix4,
	back: Matrix4,
) {
	const { built, carries } = state;
	const { what, grips, wrong, holdable, one, light, act, hand, work, use } =
		inp;
	const { dress, small, pocket, casts, free, shows, full, load } = inp;
	const { bones, level, taken, says, tells, rocked, start, casting } = base;
	const { flat, groundBy, lies, rolls, shown, rounds } = base;
	const { meet, standing, joined, bowed, tool, digger, seat } = stance;
	const { gaze, lap, low, nod } = g;
	const { manners, sits } = now;
	let holds: Matrix4 | undefined;
	if (holdable && what !== undefined) {
		const carry = grips!.carried
			? kept(carries, holdable, () =>
					carrying(built, holdable, uprightOf(around.prop(what), holdable)),
				)
			: undefined;
		const reach = act ? act.reach : hand ? hand.reach : 1;
		const goes = { act, lies, hand, meet, standing, walks: on.walks };
		const manner = hand
			? offering(carry!.aside, hand.lean, low)
			: use
				? {
						...mannerIn(now.use!.how, carry!.aside, use.much, low),
						// (Their shoulders go after a shovel that they lean on.)
						...(digger && { protract: PRESSES * use.much }),
					}
				: mannerOf(carry?.aside, full, low);
		// (A sheet lies on flat fingers, and so does a board that is shown: bent ones would come up through them.)
		if (!one && holdable.tilt !== undefined) manner.curl = 0;
		else if (
			use &&
			one &&
			now.use?.how === "show" &&
			holdable[one]!.into[1] > 0.9
		)
			manner.curl *= 1 - eased(use.much, 0, 0.35);
		// (Bent to what is to be cut or struck, they have it at the end of the same arm as when they stand.)
		const from = (use && standing) || bones;
		let place = placed(built, from, holdable, carry, goes);
		if (use && tool) {
			if (standing && one) {
				const arm = `${one}_arm`;
				const down = bones.at(arm).sub(standing.at(arm));
				place.premultiply(new Matrix4().setPosition(down));
			}
			// (What comes to their head comes to where that is: so they turn it first.)
			gaze.held?.(place);
			looked(bones, built, gaze, level, nod);
			place = digger
				? digger.place(bones, place)
				: usedAt(bones, tool, now.use!.how, use, place, level, manner);
		}
		const at =
			now.hands?.act === "take"
				? taking(holdable, hand!.slid)
				: !use
					? holdable
					: shown
						? shownBy(holdable, use.much, rounds)
						: digger
							? digger.grips(holdable, bones, place)
							: now.use!.how === "stir"
								? turnedIn(holdable, tool!.used, use.much)
								: one
									? holdable
									: rubbing(holdable, use);
		// (Whoever has given it lets go of it where the two had it, wherever the other takes it.)
		const touching = now.hands?.act === "give" && !now.holds ? meet! : place;
		for (const { side, grip } of gripped(at)) {
			const to = touched(grip, touching, hand?.off ?? act?.off);
			// Both hands taking a thing from above open on approach and as they lift away.
			const how =
				!one && act?.off && grip.about !== undefined && grip.into[1] < 0
					? { ...manner, curl: manner.curl * (1 - eased(act.off, 0, 0.055)) }
					: manner;
			// (The other hand comes to what is light only as it is up before them; from a lap it has a way to go.)
			const own =
				!light || side === light
					? reach
					: lap
						? eased(act!.up, 0.2, 1)
						: eased(act!.up, 0.35, 0.95);
			if (lap && own < 1) {
				const way = onTheWay(lap[side], to, how, own);
				if (own > 0) laid(bones, arm(bones, built, side, ...way).turns, 1);
				continue;
			}
			const { turns } = arm(bones, built, side, to, how);
			laid(bones, turns, own);
		}
		const there = now.lift?.lies ?? now.use?.lies;
		// (Of what takes both hands to carry, but is light, one lays it down.)
		const idle = one
			? free
			: sides.find(({ side }) => light && side !== light)?.side;
		if ((act || use) && idle && !lap && there?.clears)
			offTable(bones, idle, there, root);
		if (use && one && tool?.on && now.use?.grip === "tripod") {
			// The timetable supplies a point for a bare table. A letter has its own orientation
			// and a flat centre lower than the raised edges of its bounding box.
			const { on, lies, what } = now.use;
			const sheet =
				on && lies ? around.lying(on, lies).premultiply(back) : new Matrix4();
			const paper = on && lies ? around.prop(on) : undefined;
			const surface = paper?.uses?.show?.at;
			const centre = surface
				? new Vector3(...surface).applyMatrix4(sheet)
				: tool.on.clone();
			if (on === undefined) centre.y -= around.prop(what).lies;
			sheet.setPosition(centre);
			const edge = free && paper?.grips[free];
			if (free && surface && edge)
				steadyPage(bones, built, free, sheet, Math.abs(edge.palm[0]), use.much);
			place = written(
				bones,
				built,
				one,
				tool.used,
				{
					use,
					manner,
					sheet,
					on: tool.on,
					...(now.use.leftward && { leftward: true }),
					...(now.use.mark && { mark: now.use.mark }),
				},
				now.grip === "tripod" ? undefined : place,
			);
		} else if (one && now.grip === "tripod" && !use && !act && !hand) {
			const pen = around.prop(what).uses?.write;
			if (pen) place = written(bones, built, one, pen);
		}
		if (now.use?.how === "cut" && free)
			steadied(built, bones, now, use!, free, around, back);
		if (now.use && use && one && free && isBladed(now.use.how))
			twoHanded(bones, built, free, holdable[one]!, place, use.much);
		if (now.use && archery(now.use.how) && free && tool?.draws) {
			const own = { ...now.use, how: now.use.how };
			const grip = holdable[one!]!;
			atBow(bones, built, free, own, use!, grip, tool.draws, place);
		}
		if (now.use?.how === "aim" && free)
			supported(bones, built, free, use!.much, tool!.to);
		if (now.use && atMouth(now.use.how) && free && one) {
			const treats = now.use.how === "treat" && tool?.to;
			const palm = new Vector3(...holdable[one]!.palm).applyMatrix4(place);
			helped(bones, built, free, use!.much, treats || palm, !!treats);
		}
		if (now.holds || hand || (act && act.up > 0)) gaze.held?.(place);
		holds = root.clone().multiply(place);
		if (wrong) holds.multiply(ROUND);
		if (rolls) holds.multiply(rolled(holdable, rolls));
		if (rounds) holds.multiply(new Matrix4().makeRotationY(Math.PI * rounds));
	}
	if (pocket && small) {
		const carry = kept(carries, small.grips, () =>
			carrying(built, small.grips),
		);
		const place = pocket.lay(bones, {
			carried: placed(built, bones, small.grips, carry, {
				act: undefined,
				lies: undefined,
				hand: undefined,
				meet: undefined,
				standing: undefined,
				walks: on.walks,
			}),
			manner: mannerOf(carry.aside, 1, low),
			lap: lap || undefined,
			has: now.holds !== undefined,
		});
		if (place) {
			const at = new Vector3().setFromMatrixPosition(place);
			gaze.work!.at.lerp(at, pocket.out);
			gaze.held?.(place);
			holds = root.clone().multiply(place);
			if (small.wrong) holds.multiply(ROUND);
		}
	}
	if (dress) {
		// (Their own head first: what they do is done at it.)
		if (dress.self) {
			gaze.round = 28;
			looked(bones, built, gaze, level, nod);
		}
		dress.offers?.(bones);
		if (dress.thing) {
			const place = dressedBy(state, bones, standing, dress, now, on.walks);
			if (now.holds) holds = root.clone().multiply(place);
		} else dress.lay(bones);
	}
	work?.lay(bones);
	bowed?.offers?.(bones);
	if (casts) castWith(bones, built, casts, casting);
	joined?.lay(bones);
	// Lift clear of the shaft first, settling into the ordinary flinch as
	// the last of the grip fades. Use this as the pose beneath the grip.
	if (start && !load && shows?.shaft) {
		const hands = start.hands * (1 + 0.43 * eased(shows.much, 0, 0.31));
		thrown(bones, built, { ...start, hands }, groundBy);
	}
	if (shows) {
		const to =
			shows.to === undefined
				? undefined
				: workedOn(around, shows.to, shows.how, second, now.at).applyMatrix4(
						back,
					);
		const hand = handFor(shows, free, built.seed, to);
		// (Their head first, if it is there that their hands go.)
		if (shows.atHead) {
			nod.multiply(leaned(shows, hand));
			gaze.round = turnsBy(shows);
			looked(bones, built, gaze, level, nod);
		}
		// (Who sits has their hands on their thighs as they bow.)
		if (!load && !(seat && shows.how === "bow"))
			gestured(bones, built, shows, {
				hand,
				both: !one && !sits?.wheel?.road,
				to,
				lap: lap || undefined,
			});
	}
	// (Whoever has let go of the thing, or not yet gone for it, may speak with their hands meanwhile.)
	const spoken = (much: number) => much * mix(1, 0.6, on.walks?.goes ?? 0);
	if (tells && says)
		told(bones, built, tells, {
			talk: says,
			much: spoken(tells.much * (1 - taken)),
			at: now.looks && around.seen(now.looks.at).clone().applyMatrix4(back),
			// (Whoever drives keeps the other on the wheel.)
			alone: !!free || !!sits?.wheel?.road,
		});
	else if (says && says.much > 0 && !manners)
		laid(bones, gesture(bones, built, says), spoken(says.much));

	// (What they hold they hold on to.)
	if (start && !load && !shows?.shaft)
		thrown(bones, built, start, groundBy, full && free ? [free] : undefined);
	if (rocked && !load) rocked.lays(bones, full && free ? [free] : undefined);
	if (flat) {
		covered(bones, built, flat.over);
		sprawled(bones, built, now.startle!, lowest(bones, built));
	}

	if (now.rides) mounted(bones, built, now.rides);
	looked(bones, built, gaze, level, nod);
	if (flat) {
		const over = toppled(bones, built, flat, flat.over, groundBy);
		holds?.premultiply(root.clone().multiply(over).multiply(back));
		root.multiply(over);
	}
	return holds;
}

/** The same with one hand alone. */
function only(state: ActingState, grips: Hold, side: Side): Hold {
	const known = state.singles.get(grips);
	if (known) return known;
	const { left, right, ...rest } = grips;
	const own = { ...rest, [side]: side === "left" ? left! : right! };
	state.singles.set(grips, own);
	return own;
}
/** What goes into a pocket, for the hands that have it. */
function smallOf(now: PersonNow, around: Around) {
	const { grips, object } = around.prop(now.use!.what);
	// (It is no longer in their hands as they let go of it in there.)
	const turned = now.turned || now.use!.turned;
	const lone = handOf(grips) !== undefined;
	return {
		object,
		grips: turned ? (lone ? leftHand : mirrored)(grips) : grips,
		wrong: !!turned && !lone,
	};
}
/** What a game needs to know of who plays it, and of whom they play with. */
function gameOf(
	{ plays }: Built,
	{ gesture, walk }: PersonNow,
	back: Matrix4,
	around: Around,
) {
	if (!gesture || !isBallMove(gesture.how)) return undefined;
	const { to, rally } = gesture;
	const { meets, ...rest } = rally ?? {};
	const at = to === undefined ? undefined : around.seen(to).clone();
	if (at) {
		// (Before whom it is for, and as high as they meet it: with nobody who does, at their breast.)
		const [left, high, near] = meets ?? [
			0,
			at.y - around.groundAt(at.x, at.z) - 0.35,
			0.3,
		];
		at.y = around.groundAt(at.x, at.z) + high;
		at.applyMatrix4(back);
		const far = Math.hypot(at.x, at.z) || 1;
		const [x, z] = [at.x / far, at.z / far];
		at.add(new Vector3(z * left - x * near, 0, -x * left - z * near));
	}
	return {
		plays,
		...(at && { to: at }),
		...rest,
		...(walk && { gone: walk.gone, pace: walk.pace }),
	};
}
/** Where a ball is that they play with, and their bat: what is on its way goes by where they meet it. */
function thrownOf(
	game: Playing,
	{ bones }: UpperBase,
	{ feet, grounds }: StanceState,
	{ gesture }: PersonNow,
	self: (part: Partial<PersonNow>) => Acted,
	built: Built,
): Played {
	const own = hasBall(bones, built, feet, game, grounds);
	if (game.lost) return { wide: game.wide };
	if (!away(game)) return own;
	const { strikes } = BALL_MOVES[game.how];
	const then = self({ gesture: { ...gesture!, since: strikes } });
	const met = then.plays!.ball!.at;
	const ball = flown(game, met, grounds);
	const { wide } = game;
	return { wide, ...(own.bat && { bat: own.bat }), ...(ball && { ball }) };
}
/** Where somebody is whom a blow is for, in their own frame, and how far it is to them; less, if they have their arms before them. */
function struckBy(
	{ gesture, use, yaw }: PersonNow,
	back: Matrix4,
	around: Around,
) {
	const blade = use && isBladed(use.how);
	const blow = gesture?.blow ?? use?.blow ?? (blade && "hits");
	const who = gesture?.to ?? use?.on;
	if (!blow || who === undefined) return undefined;
	const { trunk, face, eyes, shoulders } = around.stature(who);
	const at = around.seen(who).clone().applyMatrix4(back);
	/** From which side it comes: 0 from before them. (Their arm hangs there, if it is not.) */
	const round = yaw + Math.PI - around.facing(who);
	const arm = 0.08 * Math.abs(Math.sin(round));
	/** Metres from where they stand to the front of them, so high in the frame of whoever strikes. */
	const front = (high: number) => {
		const own = high - at.y + eyes;
		if (blow === "met" && own > shoulders - BELOW)
			return ARMS * around.reach(who);
		const body =
			trunk.middle * Math.cos(round) +
			farAt(trunk, Math.min(own, shoulders), round) +
			arm;
		return own < shoulders ? body : Math.max(face, body);
	};
	return { at, front, blow };
}
/** Whom they face, as they stand there. */
function otherOf(who: string, { at }: PersonNow, around: Around): Other {
	const { x, z } = around.seen(who);
	const up = around.groundAt(x, z) - around.groundAt(...at);
	return {
		...around.stature(who),
		far: Math.hypot(x - at[0], z - at[1]),
		up,
	};
}
/** How they come to lie where they fall, once for each place. */
function flatOf(
	state: ActingState,
	now: PersonNow,
	root: Matrix4,
	around: Around,
) {
	const ground = groundOn(root, around);
	const key = [...now.at, now.yaw, ground(0, -1)].join();
	const lies =
		state.falls.get(key) ??
		lyingFlat(state.built, standingFeet(state, now, around, root), (z) =>
			ground(0, z),
		);
	if (state.falls.size > 32) state.falls.clear();
	state.falls.set(key, lies);
	return lies;
}
function standingFeet(
	state: ActingState,
	now: PersonNow,
	around: Around,
	root: Matrix4,
) {
	const { feet } = state.footing({ at: now.at, yaw: now.yaw }, 0, around);
	return both((side) => within(feet[side], root));
}
/** What they look at as they cast: whom or what it is for, or what they hold up. */
function castAt(
	built: Built,
	{ cast }: PersonNow,
	around: Around,
	back: Matrix4,
) {
	if (cast!.on !== undefined)
		return around.seen(cast!.on).clone().applyMatrix4(back);
	const { up, ahead } = gathersAt(cast!, built.eyes);
	return new Vector3(0, up - built.lift, ahead);
}
/** How much of the weight of what they get on or off is in their hands. */
function carriedBy({ way, how }: Dressing, { holds }: PersonNow) {
	return holds === undefined ? 0 : how === "take-off" ? way : 1 - way;
}
/** Hands on what they get on or off, wherever it is; says where, as it is drawn. */
function dressedBy(
	state: ActingState,
	bones: Bones,
	standing: Bones | undefined,
	dress: Dressing,
	{ holds }: PersonNow,
	walks: Footing["walks"],
) {
	const { built, carries } = state;
	const { self, reach, off } = dress;
	const { grips, carries: base, goal, drawn, over } = dress.thing!;
	const to = goal(bones);
	const carry = kept(carries, base, () => carrying(built, base));
	const way = dress.how === "take-off" ? 1 - dress.way : dress.way;
	const manner = {
		...mannerOf(mix(carry.aside, over ? (self ? 108 : 58) : 46, way), 1),
		firm: 1 - 0.5 * way,
		low: mix(0.25, over ? (self ? 0.65 : 0.1) : 0.4, way),
	};
	let place = to;
	if (holds !== undefined) {
		const own = placed(built, standing ?? bones, base, carry, {
			act: undefined,
			lies: undefined,
			hand: undefined,
			meet: undefined,
			standing: undefined,
			walks,
		});
		const goes = onItsWay(own, to, way, { over, self });
		place = inReach(bones, built, grips, goes, manner);
	}
	for (const { side, grip } of gripped(grips)) {
		const target = touched(grip, place, off);
		if (reach < 1) {
			const hand = handAt(bones, built, side);
			const way = betweenHand(
				hand,
				{ ...target, along: target.along ?? hand.along! },
				reach,
			);
			const arc = Math.sin(Math.PI * reach);
			const g = side === "left" ? 1 : -1;
			way.palm.z += (over ? 0.22 : 0.12) * arc;
			way.palm.x += g * (over ? 0.14 : 0.06) * arc;
			const { turns } = arm(bones, built, side, way, manner);
			laid(bones, turns, eased(reach, 0, 0.12));
		} else {
			const { turns } = arm(bones, built, side, target, manner);
			laid(bones, turns, 1);
		}
	}
	return place.clone().multiply(drawn);
}

/**
 * Where hands go on the thing that they are about. `carried`: it may be in their hands; what is opened stays where
 * it is, and its grips go with it, to `further` when they let go of it.
 */
function gripsOf(
	what: string,
	{ lift }: PersonNow,
	around: Around,
): { at: Hold; carried: boolean; further?: { from: Hold; to: Hold } } {
	const { grips, opens } = around.prop(what);
	if (lift?.act !== "open" && lift?.act !== "reach")
		return { at: grips, carried: true };
	if (!opens) throw new RangeError(`${what} does not open`);
	// (Hands that are never on it do not go with it.)
	if (lift.act === "reach") return { at: opens.grips(0), carried: false };
	return {
		at: opens.grips(lift.open ?? 0),
		further: { from: opens.grips(0), to: opens.grips(MOSTLY) },
		carried: false,
	};
}

/** What they use as it is now, and the top of what lies there for it. */
function toolOf(
	built: Built,
	now: PersonNow,
	grips: Hold,
	around: Around,
	back: Matrix4,
): Tool | undefined {
	const { what, how, on, lies, much = 0 } = now.use!;
	const { uses, draws } = around.prop(what);
	const used = uses?.[how === "toast" ? "drink" : how];
	if (!used) throw new RangeError(`${what} is not there to ${how}`);
	const own = {
		built,
		grips: how === "stir" ? turnedIn(grips, used, 1) : grips,
		used,
		tail: behind(around.prop(what), grips),
		larger: largeness(around.prop(what)),
		...(draws && { draws }),
		...(how === "eat" && { bite: Math.round(much / BITE) - 1 }),
	};
	if (!lies)
		return on === undefined
			? own
			: {
					...own,
					to: (atMouth(how)
						? mouthOf(around, on)
						: around.seen(on).clone()
					).applyMatrix4(back),
					other: struckBy(now, back, around),
				};
	const there = around.lying(on ?? what, lies).premultiply(back);
	// (With nothing there, it is done where the thing itself would lie.)
	if (on === undefined)
		return { ...own, on: new Vector3(...used.at).applyMatrix4(there) };
	const prop = around.prop(on);
	// (What is dug has no top: it is where the ground is.)
	const at = chores(how)
		? choreOn(how, prop, () => topOf(prop))
		: how === "dig"
			? ([0, 0, 0] as const)
			: ([0, how === "pour" ? prop.fills!.brim : topOf(prop), 0] as const);
	return {
		...own,
		on: new Vector3(...at).applyMatrix4(there),
		...(how === "wipe" && { wide: wipedBy(prop.grips) }),
	};
}
/** The hand that works something where it stands, or both that are washed there. */
function workOf(
	state: ActingState,
	{ use, at, yaw }: PersonNow,
	holding: Side | undefined,
	root: Matrix4,
	around: Around,
) {
	const { what, lies } = use!;
	const there = around.lying(what, lies!).premultiply(root.clone().invert());
	const all = kept(state.lifts, lies!, () => new Map<string, Lifting>());
	const own = {
		groundAt: groundOn(root, around),
		planned(name: string, make: () => Lifting) {
			const key = `${name} ${at.join()} ${yaw}`;
			const plan = all.get(key) ?? make();
			all.set(key, plan);
			return plan;
		},
	};
	return use!.how === "wash"
		? washing(state.built, using(use!), use!, there, around, own)
		: reaching(state.built, use!, there, around, { ...own, holding });
}
/** How they get down to what they cut or strike, once for all of it: as to something that they lift where the tool is. */
function strokeOf(
	state: ActingState,
	now: PersonNow,
	tool: Tool,
	root: Matrix4,
	around: Around,
) {
	const { lies, on, how, what } = now.use!;
	const all = kept(state.lifts, lies!, () => new Map<string, Lifting>());
	const at = new Vector3();
	const turn = new Quaternion();
	working(tool, how, tool.on!).decompose(at, turn, new Vector3());
	const key = `use ${now.at.join()} ${now.yaw} ${handOf(tool.grips)} ${at
		.toArray()
		.map((it) => it.toFixed(3))}`;
	const { thick = 0 } = around.prop(on ?? what).grips;
	/** A river, that is: no higher than they stand. */
	const squats = how === "wash" && on === undefined;
	/** What stands on the floor, and is a desk of its own: they do it as at a table. */
	const desk = chores(how) && tool.on!.y > DESK;
	const raised = ((lies!.high ?? lies!.top) !== undefined || desk) && !squats;
	const plan =
		all.get(key) ??
		lifting(
			state.built,
			at.z,
			turn,
			// (Their feet stay before what lies there.)
			{ ...tool.grips, thick: Math.max(0.05, at.z - tool.on!.z + thick) },
			groundOn(root, around),
			{
				raised,
				over: true,
				closed: !!lies!.closed || (raised && !!lies!.clears),
				aside: at.x,
				squats,
				...((how === "pour" || (raised && chores(how))) && { leans: true }),
			},
		);
	all.set(key, plan);
	return { plan, high: at.y };
}
/** The hand that has no knife holds what is cut, if it gets there. */
function steadied(
	built: Built,
	bones: Bones,
	{ use: { on, lies } = {} as never }: PersonNow,
	{ much }: Using,
	side: Side,
	around: Around,
	back: Matrix4,
) {
	const grips = around.prop(on!).grips;
	const grip = (lies!.turned ? mirrored(grips) : grips)[side];
	if (!grip || handOf(grips)) return;
	const there = around.lying(on!, lies!).premultiply(back);
	if (lies!.turned) there.multiply(ROUND);
	const to = touched(grip, there, 0.1 * (1 - eased(much, 0.6, 1)));
	const { turns, far } = arm(bones, built, side, to, REACHING);
	laid(bones, turns, eased(much, 0.4, 1) * (1 - eased(far, 0.94, 1.12)));
}

/** What one lift is planned as, once for all of it. */
function planOf(
	state: ActingState,
	now: PersonNow,
	further: ReturnType<typeof gripsOf>["further"],
	grips: Hold,
	wrong: boolean | undefined,
	root: Matrix4,
	around: Around,
	light?: Side,
) {
	const { lies } = now.lift!;
	const all = kept(state.lifts, lies, () => new Map<string, Lifting>());
	const key = `${now.at.join()} ${now.yaw}`;
	const made = all.get(key);
	if (made) return made;
	const [x, z] = now.at;
	const [from, to] = further
		? [further.from, further.to].map((it) => (wrong ? mirrored(it) : it))
		: [grips];
	const raised =
		lies.high !== undefined || !!around.prop(lies.in ?? now.lift!.what).raised;
	const there = around.lying(now.lift!.what, lies);
	const low = there.elements[13]! - root.elements[13]!;
	const plan = lifting(
		state.built,
		Math.hypot(lies.at[0] - x, lies.at[1] - z),
		new Quaternion().setFromAxisAngle(
			Y,
			lies.yaw - now.yaw + (wrong ? Math.PI : 0),
		),
		from!,
		groundOn(root, around),
		{
			further: to,
			// (Whoever stands before a table leans over it: their knees would be in it, if they went down.)
			closed: !!lies.closed || (raised && !!lies.clears),
			raised,
			...(!raised &&
				!lies.closed &&
				(light || (from!.left && from!.right)) && { low }),
			...(!raised && !lies.closed && light && { light }),
		},
	);
	all.set(key, plan);
	return plan;
}

/** Where the thing is, in their own frame. */
function placed(
	built: Built,
	bones: Bones,
	grips: Hold,
	carry: Carrying | undefined,
	goes: {
		act: Doing | undefined;
		lies: Matrix4 | undefined;
		hand: Handing | undefined;
		meet: Matrix4 | undefined;
		standing: Bones | undefined;
		walks: Footing["walks"];
	},
): Matrix4 {
	const { act, lies, hand, meet, walks } = goes;
	if (act && lies && !act.up) return lies;
	if (act && lies && goes.standing) {
		// (Who sits leans far over to it: were it to go by their breast as that is then, it would go up first.)
		const own = placed(built, goes.standing, grips, carry, {
			...goes,
			act: undefined,
			lies: undefined,
		});
		return between(lies, own, act.up);
	}
	if (hand && meet) {
		// It goes from the breast of whoever gives it, and comes to that of whoever takes it.
		// (As they would carry it upright: were it to sink with their breast, it would dip on the way.)
		const own = placed(built, goes.standing!, grips, carry, {
			...goes,
			act: undefined,
			lies: undefined,
			hand: undefined,
		});
		return hand.gives
			? between(own, meet, hand.way)
			: between(meet, own, hand.way);
	}
	const { middle, turn } = carried(bones, built, carry!, act ? act.up : 1);
	// Up a slope their knees come higher, and what they carry goes over them.
	// (Not as they turn where they stand: there the steps are as short.)
	if (walks) middle.y += 0.09 * eased(walks.pace, 0.2, 0.5) * (walks.quick - 1);
	return upright(built, bones, grips, carry!, middle, turn, act, lies);
}

/** Where the thing is that they carry, or are coming up or going down with. */
function upright(
	built: Built,
	bones: Bones,
	grips: Hold,
	carry: Carrying,
	middle: Vector3,
	turn: Quaternion,
	act: Doing | undefined,
	lies: Matrix4 | undefined,
) {
	const { up } = act ?? { up: 1 };
	const [from, was] = [middle.clone(), turn.clone()];
	lies?.decompose(from, was, new Vector3());
	// It hangs from their arms at first, and comes to the body as the back straightens.
	const at = new Vector3(
		mix(from.x, middle.x, up),
		mix(from.y, middle.y, up),
		mix(from.z, middle.z, up ** 1.25),
	);
	return held(
		bones,
		built,
		grips,
		carry.thick,
		at,
		was.slerp(turn, up),
		mannerOf(carry.aside, up),
		eased(up, 0, 0.45),
	);
}

/** From how arms go down to a thing to how they carry it. */
function mannerOf(aside: number | undefined, up: number, low?: number) {
	return {
		aside: mix(REACHING.aside, aside ?? REACHING.aside, up),
		curl: 1,
		along: REACHING.along.clone().lerp(HOLDING.along, up).normalize(),
		firm: up,
		...(low !== undefined && { low }),
	};
}
/** From how they carry a thing to how the arm is that uses it: a wrist gives, where the hand would have to go far round. */
function mannerIn(
	how: NonNullable<PersonNow["use"]>["how"],
	aside: number,
	much: number,
	hangs: number,
) {
	const [to, gives, low] = {
		drink: [40, 0.3, 1.3],
		// (With the elbow before them: at the ear a hand is right over the shoulder.)
		call: [125, 0.4, 1],
		peep: [58, 0.35, 1],
		breathe: [58, 0.35, 1],
		blow: [58, 0.35, 1],
		pull: [50, 0.2, 0.8],
		treat: [50, 0.2, 0.8],
		show: [34, 0, 0.25],
		cut: [34, 0.5, 0.25],
		swing: [44, 0.4, 0.25],
		pour: [58, 0.35, -0.2],
		aim: [52, 0.1, 0.9],
		toast: [48, 0.2, 0.7],
		bend: [44, 0.1, 0.4],
		string: [44, 0.1, 0.4],
		shoot: [70, 0, 0.5],
		guard: [66, 0.2, 0.7],
		eat: [36, 0.35, 1.1],
		wipe: [62, 0.45, -0.1],
		// Keep the elbow to the side when the hand reaches across to the cup.
		stir: [90, 0.5, 0.25],
		plunge: [70, 0.4, 0.3],
		wash: [46, 0.3, 0.25],
		write: [70, 0.5, 0.2],
		mend: [64, 0.4, 0.1],
		ready: [40, 0.35, 0.8],
		slash: [58, 0.35, 0.4],
		parry: [70, 0.3, 0.3],
		dig: [60, 0.1, 0.4],
	}[how as "drink"] as [number, number, number];
	const shows = how === "show";
	return {
		...mannerOf(mix(aside, to, much), 1),
		// (Flat behind a sheet, or their tips would go through it.)
		curl: shows ? mix(1, 0.2, much) : 1,
		firm: shows ? eased(much, 0, 0.35) : 1 - gives * much,
		low: mix(hangs, low, much),
	};
}

function gazeOf(
	built: Built,
	{ looks, holds, lift, hands, use, feels }: PersonNow,
	act: Doing | undefined,
	hand: Handing | undefined,
	about_: Matrix4 | undefined,
	{ walks, yaw }: Footing,
	around: Around,
	back: Matrix4,
	dress: Dressing | undefined,
): Gaze & { own: Vector3; held?: (place: Matrix4) => void } {
	const own = hands?.what ?? lift?.what ?? holds;
	// (With their eyes shut they look at nobody.)
	const rests = Math.max(underBy(feels), painedBy(feels));
	const middle = new Vector3();
	const there = (name: string) => around.seen(name).clone().applyMatrix4(back);
	const at = (place: Matrix4) => {
		middle.setFromMatrixPosition(place);
		// (Before and after they have to do with it each sees it where the others do, and goes over softly.)
		if (hand) middle.lerp(there(own!), hand.away);
	};
	if (about_) at(about_);
	// What is in their own hands is where their hands are, and that is known only when they are there.
	const seen = (name: string | undefined) =>
		name === undefined ? undefined : name === own ? middle : there(name);
	// Who walks looks where they go, a little before they turn there, and at the ground some way ahead.
	const soon = walks ? (walks.goes * (walks.soon - yaw) * 180) / Math.PI : 0;
	const work = act
		? { at: middle, much: act.looks * 0.94 }
		: hand
			? { at: middle, much: hand.looks }
			: dress
				? {
						// (Nobody sees their own neck: they look before them.)
						at: dress.at ?? new Vector3(0, 0.96 * built.eyes, 3),
						much: dress.looks * 0.94,
					}
				: use &&
					!pockets(use.how) && {
						// (Straight before them, if it is done to nothing that lies there.)
						at:
							use.on !== undefined
								? there(use.on)
								: use.lies
									? there(use.what)
									: new Vector3(0, 0.9 * built.eyes, 3),
						much: using(use).looks * 0.94,
					};
	return {
		ahead: {
			left: clamp(soon * 1.1, -50, 50),
			down: walks ? 1 + 6 * walks.pace : 1,
			far: 3,
		},
		...(looks?.before !== undefined && { before: seen(looks.before)! }),
		...(looks && { at: seen(looks.at)! }),
		how:
			looks && feels
				? mix(
						looks.how,
						expressionTime({ ...feels, how: looks.how }, built.seed, true),
						Math.sin(Math.PI * feels.how) ** 2,
					)
				: (looks?.how ?? 0),
		...(work && { work }),
		...(rests && { rests }),
		own: middle,
		held: at,
	};
}
/** How far before whoever keeps a blow off with both arms these are, of how far they reach; and metres that they are below their shoulders. */
const ARMS = 0.58;
const BELOW = 0.25;
/** Metres from their feet up from which what they write or wipe on is a desk of its own. */
const DESK = 0.6;
/** Degrees that shoulders go forward which lean on a shovel. */
const PRESSES = 14;
/** How far open it is that the arms are to be able to follow: they let go a little before. */
const MOSTLY = 0.6;
/** The same turned about a place, by so many radians to the left. */
const turnedAt = (there: Matrix4, at: Vector3, turn: number) =>
	new Matrix4()
		.setPosition(at)
		.multiply(new Matrix4().makeRotationY(turn))
		.multiply(new Matrix4().setPosition(at.clone().negate()))
		.multiply(there);
/** So much of the way from where one thing is, and how it is turned, to where another is. */
function between(a: Matrix4, b: Matrix4, t: number) {
	const [from, to] = [new Vector3(), new Vector3()];
	const [was, will] = [new Quaternion(), new Quaternion()];
	const one = new Vector3();
	a.decompose(from, was, one);
	b.decompose(to, will, one);
	return new Matrix4().compose(
		from.lerp(to, t),
		was.slerp(will, t),
		new Vector3(1, 1, 1),
	);
}
