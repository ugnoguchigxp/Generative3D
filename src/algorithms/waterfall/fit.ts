import type { Place, WaterfallForm } from "./kinds";
import { rounded } from "./line";

/** What of a waterfall one may ask for in metres, and in cubic metres a second. */
export type Size = { wide: number; high: number; flow: number };

/** How large one is: `wide` along all that water comes down from, its springs too. */
export function sizeOf({ lip, high, flow, springs }: WaterfallForm): Size {
	const [left, right] = springs?.over ?? [0, 0];
	return {
		wide: rounded(lip, Infinity).at(-1)!.u + left + right,
		high,
		flow: flow + (springs?.flow ?? 0),
	};
}

/**
 * The same waterfall as wide, as high and with as much water as is asked for: each alone, so that the same water over a wider
 * lip is thinner. Its rock stays what it is: more of it, and not larger blocks, unless the wall is much higher.
 */
export function fitted(
	form: WaterfallForm,
	asked: Partial<Size>,
): WaterfallForm {
	const now = sizeOf(form);
	const [wide, high, much] = [
		(asked.wide ?? now.wide) / now.wide,
		(asked.high ?? now.high) / now.high,
		(asked.flow ?? now.flow) / now.flow,
	];
	if (wide === 1 && high === 1 && much === 1) return form;
	const lip = form.lip.map(([x, z]): Place => [x * wide, z * wide]);
	/** A bank goes along with the end of the lip that it begins at, and makes room for what spreads further beyond that, or comes out of it. */
	const moved = (bank: readonly Place[], end: 0 | -1) => {
		const [a, b, other] = [
			form.lip.at(end)!,
			lip.at(end)!,
			lip.at(end ? 0 : -1)!,
		];
		const long = Math.hypot(b[0] - other[0], b[1] - other[1]) || 1;
		const more = 0.5 * form.fan * form.high * Math.max(0, wide - 1);
		const by = (n: 0 | 1) => b[n] - a[n] + ((b[n] - other[n]) / long) * more;
		const longer = form.springs ? Math.max(1, wide) : 1;
		return bank.map(([x, z]): Place => [
			a[0] + (x - a[0]) * longer + by(0),
			a[1] + (z - a[1]) * longer + by(1),
		]);
	};
	const blocks = Math.sqrt(high);
	const { ledges, notches, rock, ragged, springs, river, gathers } = form;
	const raised = Math.min(1, high);
	return {
		...form,
		lip,
		banks: [moved(form.banks[0], 0), moved(form.banks[1], -1)],
		high: form.high * high,
		rise: form.rise * high,
		flow: form.flow * much,
		// (What it is wider by at its foot goes along with how wide it is.)
		fan: (form.fan * wide) / high,
		ragged: [ragged[0] * raised, ragged[1] * Math.min(1, Math.sqrt(wide))],
		notches: notches.map(
			([at, broad, deep]) => [at, broad * wide, deep * raised] as const,
		),
		ledges: ledges.map(
			([drop, out, slide]) => [drop * high, out * high, slide] as const,
		),
		...(gathers && {
			gathers: gathers.map(({ from, to, into }) => ({
				from: from * high,
				to: to * high,
				into,
			})),
		}),
		...(springs && {
			springs: {
				below: springs.below * high,
				flow: springs.flow * much,
				over: [springs.over[0] * wide, springs.over[1] * wide],
				ragged: [springs.ragged[0] * raised, springs.ragged[1]],
			},
		}),
		rock: {
			cap: rock.cap * high,
			under: rock.under * high,
			block: [rock.block[0] * blocks, rock.block[1] * blocks],
			push: rock.push * blocks,
		},
		talus: form.talus * high,
		river: [river[0] * Math.max(1, Math.sqrt(wide)), river[1], river[2]],
		pool: form.pool * Math.max(1, wide, high),
		fine: form.fine * Math.sqrt(wide),
	};
}
