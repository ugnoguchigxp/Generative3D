/**
 * What is played in a hall and how much room it takes, as the sports' own rules have it (docs/gyms.md says which number is
 * from where), and how many courts of it go into a floor. Metres; `size` is across and along, lines and all.
 */
import { within } from "../stadium/ring";
import type { P } from "../stadium/ring";
import type { GymAsked, Use } from "./values";

export type Level = GymAsked["level"];
/** What stays free beside a court and behind it, and between it and the next one, side by side and end to end. */
export type Room = {
	side: number;
	end: number;
	beside: number;
	behind: number;
	/** How high it has to be over it. */
	high: number;
};
type Rule = {
	size: (level: Level) => readonly [across: number, along: number];
	room: Record<Level, Room>;
	/** One of these is all that there ever is, such as a rink. */
	single?: true;
};
const room = (
	side: number,
	end: number,
	beside: number,
	behind: number,
	high: number,
): Room => ({ side, end, beside, behind, high });
const always = (across: number, along: number) => () =>
	[across, along] as const;

/** Table tennis: a table, and the space that is one's own round it. */
export const TABLE = { wide: 1.525, long: 2.74, high: 0.76 };
/** Trampolines stand in twos; each with its mats is so wide and so long. */
export const BED = { wide: 3.05, long: 11, apart: 2 };
export const RINK = { long: 60, corner: 8.5 };
export type Court = Exclude<Use, "bare" | "space" | "gymnastics">;
export const rules: Record<Court, Rule> = {
	basketball: {
		size: always(15.1, 28.1),
		room: {
			everyday: room(1.95, 1.95, 3, 4, 7),
			national: room(2.95, 2.95, 5, 6, 7),
			world: room(3.7, 3.7, 7.4, 7.4, 14),
		},
	},
	threes: {
		size: always(15.1, 11.1),
		room: {
			everyday: room(1, 1, 2, 2, 7),
			national: room(1.5, 2, 3, 3, 7),
			world: room(1.5, 2, 3, 3, 7),
		},
	},
	volleyball: {
		size: always(9, 18),
		room: {
			everyday: room(3, 3, 7, 8, 7),
			national: room(5, 6.5, 10, 13, 7),
			world: room(5, 6.5, 10, 13, 12.5),
		},
	},
	badminton: {
		size: always(6.1, 13.4),
		room: {
			everyday: room(1.5, 2, 1.5, 2, 6.1),
			national: room(2, 2, 2, 4, 9),
			world: room(2, 2, 4, 4, 12),
		},
	},
	tabletennis: {
		size: always(TABLE.wide, TABLE.long),
		room: {
			everyday: room(1.99, 3.63, 3.98, 7.26, 4),
			national: room(2.74, 5.63, 5.48, 11.26, 5),
			world: room(2.74, 5.63, 5.48, 11.26, 5),
		},
	},
	handball: {
		size: always(20, 40),
		room: {
			everyday: room(1, 2, 2, 4, 7),
			national: room(3.5, 5, 10, 7, 7),
			world: room(4, 5, 10, 10, 10),
		},
	},
	futsal: {
		size: always(20, 40),
		room: {
			everyday: room(1, 1, 2, 2, 7),
			national: room(2, 2, 4, 4, 7),
			world: room(3, 3, 6, 6, 7),
		},
	},
	tennis: {
		size: always(10.97, 23.77),
		room: {
			everyday: room(3.05, 5.48, 3.66, 10.96, 9),
			national: room(3.66, 6.4, 7.32, 12.8, 9),
			world: room(3.66, 6.4, 7.32, 12.8, 9),
		},
	},
	takraw: {
		size: always(6.1, 13.4),
		room: {
			everyday: room(3, 3, 3, 3, 8),
			national: room(3, 3, 6, 6, 8),
			world: room(3, 3, 6, 6, 8),
		},
	},
	dodgeball: {
		size: always(7, 14),
		room: {
			everyday: room(1.5, 3, 3, 6, 5),
			national: room(3, 3, 6, 6, 5),
			world: room(3, 3, 6, 6, 5),
		},
	},
	goalball: {
		size: always(9, 18),
		room: {
			everyday: room(3, 3, 6, 6, 5),
			national: room(6, 6, 12, 12, 5),
			world: room(6, 6, 12, 12, 5),
		},
	},
	boccia: {
		size: always(6.08, 12.58),
		room: {
			everyday: room(1, 1, 1, 2, 5),
			national: room(2, 2, 2, 4, 5),
			world: room(2, 2, 2, 4, 5),
		},
	},
	rhythmic: {
		size: always(14, 14),
		room: {
			everyday: room(1, 1, 2, 2, 8),
			national: room(2, 2, 4, 4, 10),
			world: room(2, 2, 4, 4, 10),
		},
	},
	trampoline: {
		size: always(2 * BED.wide + BED.apart, BED.long),
		room: {
			everyday: room(2, 1.5, 3, 3, 8),
			national: room(3.45, 2, 4, 4, 10),
			world: room(3.45, 2, 4, 4, 10),
		},
	},
	judo: {
		size: (level) => (level === "everyday" ? [8, 8] : [10, 10]),
		room: {
			everyday: room(3, 3, 3, 3, 4.5),
			national: room(4, 4, 4, 4, 4.5),
			world: room(4, 4, 4, 4, 4.5),
		},
	},
	kendo: {
		size: (level) => (level === "everyday" ? [9, 9] : [11, 11]),
		room: {
			everyday: room(1.5, 1.5, 1.5, 1.5, 4.5),
			national: room(1.5, 1.5, 3, 3, 4.5),
			world: room(1.5, 1.5, 3, 3, 4.5),
		},
	},
	karate: {
		size: always(8, 8),
		room: {
			everyday: room(1.5, 1.5, 1.5, 1.5, 4.5),
			national: room(2, 2, 2, 2, 4.5),
			world: room(2, 2, 2, 2, 4.5),
		},
	},
	taekwondo: {
		size: always(8, 8),
		room: {
			everyday: room(1, 1, 2, 2, 4.5),
			national: room(2, 2, 4, 4, 4.5),
			world: room(2, 2, 4, 4, 4.5),
		},
	},
	wrestling: {
		size: always(12, 12),
		room: {
			everyday: room(0.5, 0.5, 1, 1, 4.5),
			national: room(1, 1, 1, 1, 4.5),
			world: room(1, 1, 1, 1, 4.5),
		},
	},
	fencing: {
		size: always(1.5, 14),
		room: {
			everyday: room(1.5, 2, 2.5, 3, 4.5),
			national: room(3, 3, 5, 5, 4.5),
			world: room(3, 3, 5, 5, 4.5),
		},
	},
	boxing: {
		size: always(7.8, 7.8),
		room: {
			everyday: room(1, 1, 2, 2, 4.5),
			national: room(2, 2, 4, 4, 4.5),
			world: room(2, 2, 4, 4, 4.5),
		},
	},
	weightlifting: {
		size: always(4, 4),
		room: {
			everyday: room(1, 1, 1, 2, 4),
			national: room(3, 3, 6, 6, 4),
			world: room(3, 3, 6, 6, 4),
		},
	},
	icehockey: {
		size: always(30, RINK.long),
		room: {
			everyday: room(0.3, 0.3, 1, 1, 5),
			national: room(0.3, 0.3, 1, 1, 5),
			world: room(0.3, 0.3, 1, 1, 5),
		},
		single: true,
	},
	skating: {
		size: always(30, RINK.long),
		room: {
			everyday: room(0.3, 0.3, 1, 1, 5),
			national: room(0.3, 0.3, 1, 1, 5),
			world: room(0.3, 0.3, 1, 1, 5),
		},
		single: true,
	},
};
export const isCourt = (use: Use): use is Court => use in rules;

/** Where a court lies: its middle, and whether its length goes along the hall (z) or across it. */
export type Lying = { x: number; z: number; across: boolean };
export type Laid = {
	courts: Lying[];
	size: readonly [across: number, along: number];
	room: Room;
};
/** So many go side by side into a length, with what has to be free at its ends and between two. */
const many = (long: number, one: number, edge: number, between: number) =>
	Math.max(0, Math.floor((long - 2 * edge + between) / (one + between) + 1e-6));

/**
 * As many courts as go into a floor, in rows: the way in which there are more of them, or along the hall if that is the
 * same. Of a floor without corners only those count that lie within it.
 */
export function laid(
	use: Court,
	level: Level,
	{ x0, x1, z0, z1, shape }: Free,
	{ most = Infinity, lie = "auto" as GymAsked["lie"] } = {},
): Laid {
	const rule = rules[use];
	let size = rule.size(level);
	const own = rule.room[level];
	const [wide, long] = [x1 - x0, z1 - z0];
	// A rink is as wide as it can be, but no less than 26 m.
	if (rule.single)
		size = [Math.min(30, Math.max(26, wide - 2 * own.side)), size[1]];
	const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
	const tried = ([false, true] as const)
		.filter((across) => lie === "auto" || across === (lie === "across"))
		.map((across) => {
			const [a, b] = across ? [long, wide] : [wide, long];
			const cells = [
				many(a, size[0], own.side, own.beside),
				many(b, size[1], own.end, own.behind),
			] as [number, number];
			if (rule.single) cells.fill(Math.min(1, cells[0] * cells[1]));
			return { across, courts: placed(cells, across) };
		});
	function placed([n, m]: readonly [number, number], across: boolean) {
		// No more rows than are wanted, and those as full as they can be.
		if (n * m > most) {
			n = Math.min(n, most);
			m = Math.min(m, Math.ceil(most / n));
		}
		const out: Lying[] = [];
		for (let j = 0; j < m; j++) {
			const here = Math.min(n, most - j * n);
			for (let i = 0; i < here; i++) {
				const u = (i - (here - 1) / 2) * (size[0] + own.beside);
				const v = (j - (m - 1) / 2) * (size[1] + own.behind);
				const at = across
					? { x: cx + v, z: cz + u, across }
					: { x: cx + u, z: cz + v, across };
				if (fits(at)) out.push(at);
			}
		}
		return out;
	}
	function fits({ x, z, across }: Lying) {
		const [a, b] = [
			size[0] / 2 + own.side - 0.02,
			size[1] / 2 + own.end - 0.02,
		];
		const [w, l] = across ? [b, a] : [a, b];
		return [
			[w, l],
			[-w, l],
			[w, -l],
			[-w, -l],
		].every(([p, q]) => within(shape, [x + p!, z + q!]));
	}
	const best = tried.reduce((one, two) =>
		two.courts.length > one.courts.length ? two : one,
	);
	return { courts: best.courts, size, room: own };
}
/** What is left of the floor for play, and the shape that all of it has to lie in. */
export type Free = {
	x0: number;
	x1: number;
	z0: number;
	z1: number;
	shape: readonly P[];
};
