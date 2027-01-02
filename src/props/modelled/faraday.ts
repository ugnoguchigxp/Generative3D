/**
 * A wire that goes round a magnet, and what came of it. Shapes and places in scripts/stage-props/faraday.py.
 * The current goes down the wire, and the red end of a magnet is its north: so the needles round the wire point, and the
 * wire round the magnet goes, with the clock as seen from above.
 */
import type { V } from "../../algorithms/vector";
import { faradayLines } from "./faraday-lines";
import {
	alone,
	alongPage,
	ANSWERED,
	BLOCKED,
	bound,
	CLIP,
	COILED,
	END,
	flows,
	GALLOP,
	gallops,
	GATHERS,
	GEAR,
	grows,
	HOOK,
	joined,
	KICK,
	kicked,
	LEAF,
	LEAP,
	leapt,
	LINGERS,
	LONE,
	LONG,
	MOUTH,
	named,
	NEEDLES,
	often,
	only,
	others,
	PAGE,
	pencilAt,
	PLUNGE,
	plunges,
	POST,
	RAISED,
	RING,
	ringAt,
	RINGED,
	ROUND,
	roundPage,
	ROUNDS,
	SPARKLES,
	SPARKS,
	still,
	STOOD,
	swings,
	taut,
	TIP,
	tugs,
	TURN,
	withoutRunning,
	leans,
	SLOWLY,
	slowly,
} from "./faraday-moving";
import { faradaySeen } from "./faraday-seen";
import { choices, each, from, hidden, moves, sampled } from "./karakuri";
import type { Model } from "./plans";
import type { Key } from "./playing";

export const faraday = {
	wiredance: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "磁石のまわりを回る針金",
		means:
			"A bench with a glass of something silver, in the middle of which a bar magnet stands; a wire hangs over it with its end in the silver, and beside it are a cell and an open notebook with a round drawn in it; nobody can carry it",
		...choices(
			"wiredance",
			"nothing moves and the wire to the cell is off (waits), at 1.2 seconds that is put to the cell and the wire goes round the magnet from then on (starts), or it has been going round all along (turns)",
			{
				waits: {
					lead: { about: POST, keys: [{ at: 0, turn: -34 }] },
					"wire-live": hidden,
				},
				starts: { lead: joined(POST, -34, 1.2), ...flows(1.2) },
				turns: {
					wire: hidden,
					"wire-live": {
						about: HOOK,
						keys: [
							{ at: 0, spin: 0 },
							{ at: ROUND * LONG, spin: 360 * LONG },
						],
					},
				},
			},
		),
		straight: 0.8,
		size: [3.5, 1.71, 1.37],
	},
	bindery: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "本をとじる机",
		means:
			"Where books are bound: loose sheets, a frame with threads, a cover; or a book that stands open there; nobody can carry it",
		...choices(
			"bindery",
			"five sheets come one on another by 2.4 seconds, are sewn at 3 and have their cover at 4.7 (binds), or of a book that stands open a leaf goes over from 1 to 2.2 seconds, and what comes is about electricity, with a machine of glass (opens)",
			{
				binds: bound,
				opens: {
					...only(["frame", "under", ...named("sheet", 5)], hidden),
					thread: hidden,
					cover: hidden,
					open: still,
					leaf: {
						about: LEAF,
						keys: sampled(1, 1.2, 8, (much) => ({
							spin: 174 * much * much * (3 - 2 * much),
						})),
					},
				},
			},
		),
		straight: 0.5,
		size: [3.2, 1.57, 1.01],
	},
	bottlespark: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "ガラスびんの電気の機械",
		means:
			"A bottle that a wheel turns against a cushion: from 0.6 seconds on it goes round, and a spark jumps from the one ball to the other at 6.2, and every 1.2 seconds after that till 14.6; nobody can carry it",
		plays: {
			"": {
				wheel: {
					about: [0.92, 0, 0],
					keys: [
						{ at: 0.6, spin: 0 },
						{ at: 0.6 + TURN * LONG, spin: 360 * LONG },
					],
				},
				bottle: {
					about: [-0.22, 0, 0],
					keys: [
						{ at: 0.6, spin: 0 },
						{ at: 0.6 + TURN * LONG, spin: 360 * LONG * GEAR },
					],
				},
				spark: {
					about: [-1.21, 0.72, 0.03],
					keys: SPARKS.flatMap((at): Key[] => [
						{ at: at - 0.01, seen: false },
						{ at, seen: true, size: 0.8 },
						{ at: at + 0.12, size: 1.25 },
						{ at: at + 0.24, size: 0.9 },
						{ at: at + 0.4, size: 1.3 },
						{ at: at + SPARKLES, size: 1 },
						{ at: at + SPARKLES + 0.01, seen: false },
					]),
				},
			},
		},
		straight: 0.35,
		size: [3.2, 1.46, 1.01],
	},
	drawnbook: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "立体の絵と、とじたノート",
		means:
			"A board with paper on a desk: things are drawn on it as they stand in space; or leaves with such pictures become a book; nobody can carry it",
		...choices(
			"drawnbook",
			"a square and two rounds are there at 0.8 seconds, are a box, a tube and a machine with a wheel at 2.2, and have shade at 3.6 (draws), or four leaves with writing and pictures come one by one from 0.6 to 2.8 seconds and are shut in a cover at 4.2 (binds)",
			{
				draws: {
					"lines-0": from(0.8),
					"lines-1": from(2.2),
					"lines-2": from(3.6),
					pencil: {
						keys: (
							[
								[0.2, -1.2, 0.5],
								[0.5, -0.7, 1],
								[0.8, 0.9, 0.6],
								[1.4, -0.7, 1],
								[1.8, 0.1, 1.3],
								[2.2, 1.1, 1.1],
								[2.8, -0.6, 0.6],
								[3.2, 0.2, 1],
								[3.6, 1.2, 0.9],
								[4.3, 1.25, 0.15],
							] as const
						).map(([at, x, y]) => ({ at, to: pencilAt(x, y) })),
					},
					...only(["back", "cover", ...named("leaf", 4)], hidden),
				},
				binds: {
					paper: hidden,
					...only(["pencil", ...named("lines", 3)], hidden),
					...each("leaf", 4, (k) => ({
						keys: [
							{ at: 0, to: [2.2, 0, 0.1] as V, seen: false },
							{ at: 0.6 + 0.55 * k, seen: true },
							{
								at: 1.1 + 0.55 * k,
								to: [0, 0, 0] as V,
								way: "out" as const,
							},
						],
					})),
					cover: {
						about: [-0.62, 0.92, -0.055],
						keys: [
							{ at: 0, spin: 165 },
							{ at: 3.4, spin: 165 },
							...sampled(3.4, 0.8, 6, (much) => ({
								spin: 165 * (1 - much * much * (3 - 2 * much)),
							})),
						],
					},
				},
			},
		),
		straight: 0.2,
		size: [3.4, 1.86, 0.81],
	},
	porterdoor: {
		...moves,
		label: "小窓のある大きな門",
		means:
			"A great door between columns, with a small shutter in it that comes open at 1 second; it is dark behind, nobody hands anything out, and it is shut again at 3.6; nobody can carry it",
		plays: {
			"": {
				shutter: {
					keys: [
						{ at: 1 },
						{ at: 1.25, to: [0, -0.46, 0], way: "out" },
						{ at: 3.4 },
						{ at: 3.6, to: [0, 0, 0], way: "in" },
					],
				},
			},
		},
		straight: 0.1,
		size: [3.44, 2.42, 0.58],
	},
	needlering: {
		...moves,
		version: 2,
		scale: 0.24,
		label: "針金のまわりの磁石の針",
		means:
			"A table with a wire straight up through its middle, and round that eight needles as in compasses, seen best from above; nobody can carry it",
		...choices(
			"needlering",
			"there are no needles, but arrows that tell how the wire was thought to spin like a top from 0.6 to 3.4 seconds, and when there is a current at 4.2 and a magnet on a foot is pushed near to it till 5.4 it does nothing, as a white flag on it tells, that comes at 3.6 (thought), or there is but the one in front, which points to the north till there is a current in the wire at 2 seconds, and then goes sideways to that (one), or seven more come one by one till 2.4 seconds, all to the north, and at 4 all of them go to be one round, and from 5.6 on a light goes along that (eight)",
			{
				thought: {
					live: from(4.2),
					near: {
						keys: [
							{ at: 0, to: [0.34, 0, 0], seen: false },
							{ at: 4.6, to: [0.34, 0, 0], seen: true },
							{ at: 5.4, to: [0, 0, 0], way: "out" },
						],
					},
					flag: from(3.6),
					...only(["path", "lap"], hidden),
					whirl: {
						keys: [
							{ at: 0, spin: 0, seen: false },
							{ at: 0.6, seen: true },
							{ at: 3.4, spin: 720 },
							{ at: 3.41, seen: false },
						],
					},
					...each("case", NEEDLES, () => hidden),
					...each("needle", NEEDLES, () => hidden),
				},
				one: {
					...only(["whirl", "near", "flag", "path", "lap"], hidden),
					live: from(2),
					"case-0": {
						about: ringAt(0),
						keys: [{ at: 0, size: LONE.size, to: LONE.nearer }],
					},
					"needle-0": alone(swings(0, 2)),
					...only(
						others.flatMap((k) => [`case-${k}`, `needle-${k}`]),
						hidden,
					),
				},
				eight: {
					...only(["whirl", "near", "flag"], hidden),
					path: from(5.6),
					lap: {
						keys: [
							{ at: 0, spin: 0, seen: false },
							{ at: 5.6, spin: 0, seen: true },
							{ at: 5.6 + 2.2 * LONG, spin: 360 * LONG },
						],
					},
					live: from(4),
					...each("case", NEEDLES, (k) => (k ? from(0.3 * k + 0.3) : still)),
					...each("needle", NEEDLES, (k) =>
						swings(k, 4, k ? 0.3 * k + 0.3 : 0),
					),
				},
			},
		),
		straight: 1.4,
		size: [2.32, 1.93, 2.37],
	},
	circlepage: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "まるい絵のページ",
		means:
			"A page of a notebook with a magnet drawn as it lies there, seen from above; to be looked at from straight before it; nobody can carry it",
		...choices(
			"circlepage",
			`the page lies on its back with the magnet on it and a wire that stands beside that, and from 0.8 to 2.8 seconds is raised to those who watch, who see it from above then: the wire is but a dot (stands), or from 0.8 seconds on places of a wire that stands are drawn round the ends of the magnet, one by one, each with the way it goes: four round the red end till 2.3, and four round the other from 4.4 to 5.9 (marks), or those are there and are joined to two rounds from 0.8 to 2.5 (joins), or they are drawn as at first, and are joined from ${GATHERS} seconds on (gathers), or the wire goes along the round at the red end from 0.8 seconds on, and at 4.4 stops at the magnet, that lies in its way (blocked), or the magnet stands, so that but its end is seen in the middle of one large round, and the wire goes along that from 0.8 on and never stops (runs), or it lies there at first and is stood on its end from 0.3 to 1.5 seconds, and the same comes of that (rights)`,
			{
				stands: {
					standing: hidden,
					...only([...named("mark", 8), ...named("piece", 12)], hidden),
					"runner-large": hidden,
					notebook: {
						about: [0, 0, -0.08],
						keys: [
							{ at: 0, tip: -90 },
							...sampled(
								RAISED.from,
								RAISED.till - RAISED.from,
								10,
								(much) => ({
									tip: -90 * (1 - much * much * (3 - 2 * much)),
								}),
							),
						],
					},
					lying: { with: "notebook", keys: [{ at: 0 }] },
					"runner-small": { with: "notebook", ...from(RAISED.till) },
					upright: {
						with: "notebook",
						about: [END, PAGE[1] + 0.44, 0.04],
						keys: [
							{ at: 0, size: [1, 1, RAISED.long] },
							{ at: RAISED.from + 1, size: [1, 1, RAISED.long] },
							{ at: RAISED.till, size: 1, way: "in" },
							{ at: RAISED.till + 0.01, seen: false },
						],
					},
				},
				marks: {
					...each("mark", 8, (k) => from((k < 4 ? 0.8 : 2.4) + 0.5 * k)),
					...only(named("piece", 12), hidden),
					...withoutRunning,
				},
				gathers: {
					...each("mark", 8, (k) => from((k < 4 ? 0.8 : 2.4) + 0.5 * k)),
					...each("piece", 12, (k) => from(GATHERS + 0.15 * k)),
					...withoutRunning,
				},
				joins: {
					...each("piece", 12, (k) => from(0.8 + 0.15 * k)),
					...withoutRunning,
				},
				blocked: {
					upright: hidden,
					standing: hidden,
					"runner-large": hidden,
					"runner-small": {
						about: [END, PAGE[1], 0],
						keys: [
							{ at: 0, turn: 0 },
							{ at: 0.8, turn: 0 },
							{ at: 4.4, turn: BLOCKED, way: "in" },
							{ at: 4.52, turn: BLOCKED - 9, way: "out" },
							{ at: 4.7, turn: BLOCKED },
						],
					},
				},
				runs: { ...roundPage, lying: hidden, "runner-large": alongPage(0.8) },
				rights: {
					...roundPage,
					lying: {
						about: PAGE,
						keys: [
							{ at: 0 },
							{ at: STOOD.from },
							{ at: STOOD.till, size: [0.12, 1, 1] },
							{ at: STOOD.till + 0.01, seen: false },
						],
					},
					standing: from(STOOD.till),
					"runner-large": alongPage(STOOD.till + 0.3, STOOD.till),
				},
			},
		),
		straight: 0,
		size: [3.3, 1.96, 0.13],
	},
	circlerises: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "絵から立ち上がる装置",
		means:
			"A page with a round drawn on it lies there, and that becomes a glass of quicksilver with a magnet in it and a wire over it; nobody can carry it",
		...choices(
			"circlerises",
			"from 0.8 seconds on the round goes up as the edge of a glass, at 2.2 its middle grows to a magnet that stands, silver fills it by 4.4, a post with an arm and a cell are behind it by then, and a wire, whose upper end is in a small cup of silver, hangs there still from 5.2 on (rises), or all of that is there already, and from 1.2 seconds on the lower end of the wire goes round just over the round that is drawn (turns)",
			{
				rises: {
					rim: {
						keys: [
							{ at: 0.8, to: [0, 0, 0] },
							{ at: 2, to: [0, 0.5, 0], way: "out" },
						],
					},
					wall: grows([0, 0.088, 0], 0.8, 1.2, [1, 0.01, 1]),
					stands: grows([0, 0.088, 0], 2.2, 0.9, [1, 0.01, 1]),
					quick: grows([0, 0.088, 0], 3.3, 1.1, [1, 0.01, 1]),
					...only(["wire", "cup"], {
						keys: [
							{ at: 0, to: [0, 1.3, 0], seen: false },
							{ at: 4.5, seen: true },
							{ at: 5.2, to: [0, 0, 0], way: "out" },
						],
					}),
					"wire-live": hidden,
					...only(["post", "cell"], grows([0, 0.088, 0], 3.3, 1, [1, 0.01, 1])),
				},
				turns: {
					rim: { keys: [{ at: 0, to: [0, 0.5, 0] }] },
					...flows(1.2, [0, 1.7, 0]),
				},
			},
		),
		straight: 0.95,
		size: [3, 1.76, 1.9],
	},
	horsering: {
		...moves,
		label: "馬の曲芸の広場",
		means:
			"A round of sawdust with a low fence, in which three horses go round and round with the clock, on one of which somebody stands; nobody can carry it",
		plays: {
			"": gallops((k) => ({
				about: [0, 0, 0] as V,
				keys: sampled(0, GALLOP * ROUNDS, ROUNDS * 26, (much) => ({
					spin: 360 * ROUNDS * much,
					// (Two leaps to the second.)
					to: [
						0,
						0.05 * Math.abs(Math.sin(Math.PI * (13 * ROUNDS * much + k / 3))),
						0,
					] as V,
				})),
			})),
		},
		full: true,
		size: [3.44, 1.35, 3.44],
	},
	swapcards: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "電気と磁石の札",
		means:
			"A board with a flash on the left, a magnet on the right and an arrow from the one to the other, that turns round to point the other way from 2 to 2.6 seconds; nobody can carry it",
		plays: {
			"": {
				way: {
					about: [0.02, 0.96, 0.005],
					keys: [
						{ at: 2, turn: 0 },
						{ at: 2.6, turn: -180, way: "out" },
					],
				},
			},
		},
		straight: 0,
		size: [3.4, 1.92, 0.12],
	},
	coilneedle: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "針金のつつと、動く針",
		means:
			"Wire wound to a tube, joined to a box whose needle moves when there is a current, and a bar magnet that goes into the tube; nobody can carry it",
		...choices(
			"coilneedle",
			"the magnet lies in the tube and nothing moves (lies), it is over the tube, goes in at 1.2 seconds and the needle leans to the right and comes back, and comes out at 6.4 and that leans to the left and comes back (moves), or it goes in and out all the time and the needle to and fro (often), or it goes in slowly from 1 to 3.4 seconds, lies there, comes out from 6.4 to 8.2, goes in again from 8.8 to 9.8, lies there, and is moved four times between 12.8 and 17.9, and the needle leans over for as long as it moves (slowly)",
			{
				lies: { bar: still },
				slowly: {
					bar: slowly,
					pointer: leans(
						COILED,
						SLOWLY.map(({ at, long, in: into }) => ({
							from: at,
							till: at + long,
							way: into ? 1 : -1,
						})),
					),
				},
				moves: {
					bar: plunges([
						{ at: PLUNGE.in, in: true },
						{ at: PLUNGE.out, in: false },
					]),
					pointer: kicked(COILED, [
						{ at: PLUNGE.in, way: 1 },
						{ at: PLUNGE.out, way: -1 },
					]),
				},
				often: {
					bar: plunges(often),
					pointer: {
						about: COILED,
						keys: [
							{ at: 0, turn: 0 },
							...often.flatMap(({ at, in: into }): Key[] => [
								{ at, turn: 0 },
								{ at: at + 0.18, turn: (into ? 1 : -1) * KICK, way: "out" },
								{ at: at + 0.6, turn: 0, way: "in" },
							]),
						],
					},
				},
			},
		),
		straight: 0.55,
		size: [3.2, 1.08, 1.01],
	},
	ringcoils: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "二つの針金を巻いた鉄の輪",
		means:
			"A ring of iron with a wire wound on its left and another on its right, that do not touch: a cell for the left one, and a box with a needle on the right; nobody can carry it",
		...choices(
			"ringcoils",
			"at 1.2 seconds the left wire is joined to the cell and stays so, and the needle leans over for a moment only (joins), or it has been joined all along, and as it is taken off at 1.2 seconds the needle leans to the other side for a moment (cuts)",
			{
				joins: {
					lead: joined(CLIP, 32, RING),
					...only(["live", "core-live"], from(RING)),
					pointer: kicked(RINGED, [{ at: RING, way: 1 }], LINGERS),
				},
				cuts: {
					lead: {
						about: CLIP,
						keys: [
							{ at: 0, turn: 0 },
							{ at: RING, turn: 0 },
							{ at: RING + 0.3, turn: 32, way: "out" },
						],
					},
					...only(["live", "core-live"], {
						keys: [{ at: 0 }, { at: RING, seen: false }],
					}),
					pointer: kicked(RINGED, [{ at: RING, way: -1 }], LINGERS),
				},
			},
		),
		straight: 0.45,
		size: [3.8, 1.46, 1.01],
	},
	threenotes: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "三つの場合をかいたノート",
		means:
			"A page with the ring, the wire to the cell and the needle drawn three times: joined, with the needle over to one side; the current going on, with the needle in the middle; and taken off, with the needle over to the other; to be looked at from straight before it; nobody can carry it",
		...choices(
			"threenotes",
			"the three come at 0.6, 2 and 3.4 seconds (come), or they do so, and after a question, at 7.8 seconds, a red round is put about the first and the last (asks)",
			{
				come: {
					...each("note", 3, (k) => from(0.6 + 1.4 * k)),
					rounds: hidden,
				},
				asks: {
					...each("note", 3, (k) => from(0.6 + 1.4 * k)),
					rounds: from(ANSWERED),
				},
			},
		),
		straight: 0,
		size: [3.5, 1.96, 0.12],
	},
	tuggedline: {
		...moves,
		version: 2,
		scale: 0.18,
		label: "海の中の、何か",
		means:
			"The sea cut open, with the tip of a rod, a line with a float, and something dark at the end of that; nobody can carry it",
		...choices(
			"tuggedline",
			"the line is tugged now and then, and what it is cannot be seen (tugs), or it is pulled up at 1 second, a large fish leaps out of the water, and from 2.4 on that hangs from the line and wriggles (leaps)",
			{
				tugs: {
					taut: hidden,
					line: {
						about: TIP,
						keys: [
							{ at: 0, size: 1 },
							...tugs.flatMap((at): Key[] => [
								{ at, size: 1 },
								{ at: at + 0.1, size: [1, 1.12, 1], way: "out" },
								{ at: at + 0.45, size: 1 },
							]),
						],
					},
					shade: {
						about: [0, 0.6, 0],
						keys: [
							{ at: 0, to: [0, 0, 0] },
							...tugs.flatMap((at): Key[] => [
								{ at, to: [0, 0, 0] },
								{ at: at + 0.1, to: [0.05, -0.12, 0], way: "out" },
								{ at: at + 0.5, to: [0, 0, 0] },
							]),
						],
						sways: { every: 3.1, by: 4 },
					},
					fish: hidden,
					splash: hidden,
				},
				leaps: {
					...only(["frame", "sea"], from(0)),
					line: from(0, LEAP.from),
					taut: {
						about: TIP,
						keys: [
							{ at: 0, seen: false },
							...sampled(LEAP.from, LEAP.till - LEAP.from, 14, taut),
						],
					},
					shade: from(0, LEAP.from),
					fish: {
						about: MOUTH,
						keys: [
							{ at: 0, size: LEAP.size, seen: false },
							...sampled(LEAP.from, LEAP.till - LEAP.from, 14, (much) => {
								const [x, y] = leapt(much);
								return {
									seen: true,
									to: [x - MOUTH[0], y - MOUTH[1], 0.1] as V,
									size: LEAP.size,
									// (Its head goes first, and is above once it hangs; its tail, that is so far behind that, stays over the ground.)
									turn:
										(-Math.asin(
											Math.min(
												0.998,
												Math.max(
													0,
													(y - 0.38 + 0.16 * much) / (1.38 * LEAP.size),
												),
											),
										) *
											180) /
										Math.PI,
								};
							}),
						],
						sways: { every: 0.62, by: 6 },
					},
					splash: {
						about: [-0.05, 0.92, 0],
						keys: [
							{ at: 0, seen: false, size: 0.3, to: [0.18, 0, 0] },
							{ at: 1.18, seen: true },
							{ at: 1.45, size: 1, way: "out" },
							{ at: 1.75, size: [1.15, 0.2, 1] },
							{ at: 1.75, seen: false },
							{ at: 2.2, seen: true, to: [0.35, 0, 0], size: 0.4 },
							{ at: 2.6, size: 1.1, way: "out" },
							{ at: 3, size: [1.2, 0.1, 1] },
							{ at: 3, seen: false },
						],
					},
				},
			},
		),
		straight: 0,
		size: [3.4, 1.8, 0.4],
	},
	...faradayLines,
	...faradaySeen,
} as const satisfies Record<string, Model>;
