import { block, post, solid } from "../algorithms/solid";
import { clamp, type V } from "../algorithms/vector";
import { partsOf } from "./kit/soft";
import { type Colour, colours, kinds, sizeFor, usual } from "./kit/hung";
import { type Face, thing } from "./kit/thing";

/** Metres from the floor to the top of the posts, over what hangs between them. */
const OVER = 0.06;
/** How thick cloth and paper are drawn: no eye sees it, but a line round it does. */
const [CLOTH, PAPER] = [0.008, 0.004];

export const hanging = thing({
	means:
		"Cloth or paper that hangs before people with words on it: the short curtain over the door of a shop or a bath in Japan, a scroll for an alcove, a poster, the strips of paper on which an inn says what there is to eat, or a long banner",
	values: {
		kind: {
			means:
				"which of them: noren (a slit curtain on a pole), scroll (a tall picture of writing between two rods), poster (one sheet), strips (one sheet for each line of its words) or banner (a long one across)",
			usual: "noren",
			of: kinds,
		},
		words: {
			means:
				"what is written on it, in ink or white; \\n begins a new line, and of strips a new strip; nothing, if it is plain",
			usual: "",
			longest: 80,
		},
		colour: {
			means: "what colour it is, or as is usual for its kind",
			usual: "as-usual",
			of: ["as-usual", ...(Object.keys(colours) as Colour[])],
		},
		wide: {
			means: "how wide all of it is; 0 for what is usual for its kind",
			usual: 0,
			least: 0,
			most: 4,
		},
		long: {
			means: "how far it hangs down; 0 for what is usual",
			usual: 0,
			least: 0,
			most: 1.8,
		},
		hangs: {
			means:
				"where it hangs: on a wall, or between two posts of its own, as out of doors",
			usual: "wall",
			of: ["wall", "posts"],
		},
	},
	make(asked, chance) {
		const { kind, words, hangs } = asked;
		const { wide, high } = sizeFor(kind, asked);
		const name =
			asked.colour === "as-usual" ? usual[kind].colour : asked.colour;
		const [stuff, ink] = colours[name];
		const [cloth, mount, rods, posts] = [solid(), solid(), solid(), solid()];
		const low = hangs === "posts" ? usual[kind].top - high : 0;
		const top = low + high;
		const half = wide / 2;
		const faces: Face[] = [];
		const lines = words.split("\n").filter((it) => it.trim());
		/** One sheet, and what is written on it. */
		const sheet = (
			[left, right]: readonly [number, number],
			[foot, head]: readonly [number, number],
			far: number,
			text: string,
			runs: "rows" | "columns",
			thick = PAPER,
		) => {
			block(cloth, [left, foot, far], [right, head, far + thick], 0);
			if (!text.trim()) return;
			const [w, h] = [(right - left) * 0.86, (head - foot) * 0.88];
			const all = text.split("\n");
			const most = Math.max(...all.map((it) => [...it].length));
			const [along, across] = runs === "rows" ? [w, h] : [h, w];
			// (As large as it may be.)
			const size = clamp(
				Math.min(along / most / 1.08, across / all.length / 1.25),
				0.02,
				0.8,
			);
			const at: V = [(left + right) / 2, (foot + head) / 2, far + thick];
			faces.push({
				at,
				up: [0, 1, 0],
				out: [0, 0, 1],
				wide: w,
				high: h,
				with: "pen",
				ink,
				mark: "ink-red",
				wiped: 0,
				text: {
					words: text,
					size,
					hand: "neat",
					slant: 0,
					runs,
					from: "middle",
					broad: 0.008,
					seed: Math.floor(chance() * 2 ** 31),
				},
			});
		};
		const rod = (y: number, from: number, to: number, thick: number) =>
			post(rods, [from, y, 0], [to, y, 0], [thick, thick], { sides: 8 });
		if (kind === "noren") {
			rod(top - 0.015, -half - 0.08, half + 0.08, 0.026);
			const signs = [...words.replaceAll(/\s/g, "")];
			// (A sign for each of its panels if they go into few, as on a real one; all in one line across it else.)
			const many = clamp(
				signs.length > 1 && signs.length < 6
					? signs.length
					: Math.round(wide / 0.36),
				2,
				8,
			);
			const each = wide / many;
			for (let i = 0; i < many; i++) {
				const left = -half + i * each;
				const text =
					signs.length === many
						? signs[i]!
						: signs.length === 1 && i === Math.floor(many / 2)
							? signs[0]!
							: "";
				sheet(
					[left + 0.006, left + each - 0.006],
					[low, top - 0.03],
					(i % 2) * 0.012 - 0.01,
					text,
					"columns",
					CLOTH,
				);
			}
			if (signs.length > many)
				sheet(
					[-half + 0.01, half - 0.01],
					[low + high * 0.25, top - 0.06],
					0.012,
					signs.join(""),
					"rows",
					CLOTH,
				);
		} else if (kind === "scroll") {
			block(mount, [-half, low + 0.02, -0.004], [half, top - 0.02, 0], 0);
			sheet(
				[-half * 0.78, half * 0.78],
				[low + high * 0.16, top - high * 0.2],
				0.001,
				lines.join("\n"),
				"columns",
			);
			rod(low + 0.016, -half - 0.03, half + 0.03, 0.032);
			rod(top - 0.016, -half - 0.01, half + 0.01, 0.02);
		} else if (kind === "strips") {
			const all = lines.length ? lines : ["", "", "", ""];
			const many = Math.min(all.length, 9);
			const each = Math.min(wide / many, high * 0.36);
			const from = (-each * many) / 2;
			for (let i = 0; i < many; i++)
				sheet(
					// (The first of them is on the right, as one reads them.)
					[
						from + (many - 1 - i) * each + each * 0.08,
						from + (many - i) * each - each * 0.08,
					],
					[low + (i ? chance() * 0.02 : 0), top - chance() * 0.01],
					0,
					all[i]!,
					"columns",
				);
		} else {
			const long = Math.max(1, ...lines.map((it) => [...it].length));
			sheet(
				[-half, half],
				[low, top],
				0,
				lines.join("\n"),
				// (A few signs on a sheet that is high go down it: they are larger so.)
				Math.min(wide / long, high / lines.length) <
					Math.min(high / long, wide / lines.length)
					? "columns"
					: "rows",
				kind === "banner" ? CLOTH : PAPER,
			);
			if (kind === "banner")
				for (const g of [-1, 1])
					block(
						rods,
						[g * half - 0.012, low, -0.008],
						[g * half + 0.012, top, 0.004],
						0.002,
					);
		}
		if (hangs === "posts") {
			for (const g of [-1, 1]) {
				const x = g * (half + 0.1);
				post(posts, [x, 0, -0.03], [x, top + OVER, -0.03], [0.055, 0.05], {
					sides: 10,
				});
				block(posts, [x - 0.03, 0, -0.26], [x + 0.03, 0.05, 0.2], 0.004);
			}
			post(
				posts,
				[-half - 0.13, top + 0.01, -0.03],
				[half + 0.13, top + 0.01, -0.03],
				[0.035, 0.035],
				{ sides: 8 },
			);
		}
		return {
			parts: partsOf([
				["cloth", stuff, cloth],
				["mount", "wool-green", mount],
				["rods", "walnut", rods],
				["posts", "beech", posts],
			]),
			faces,
		};
	},
});
