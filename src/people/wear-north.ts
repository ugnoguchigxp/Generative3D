/** What is put onto the clothes of the north: a narrow belt with what hangs from it, straps, brooches and beads. */
import { ribbon } from "./wear-attach";
import { add, cross, type Fit, sub, unit, type V3 } from "./wear-body";
import { belt } from "./wear-legs";
import { charts, type Cloth, type Patch } from "./wear-mesh";
import { wool } from "./wear-north-lines";
import type { Torso } from "./wear-torso";

/** A low oval dome that looks along \`face\`, so far across and so high; \`up\` is its longer way. */
function dome(
	cloth: Cloth,
	at: V3,
	face: V3,
	[aside, tall, high]: V3,
	patch: Patch,
) {
	const across = unit(cross([0, 1, 0], face));
	const up = unit(cross(face, across));
	const rows = [
		[1, -0.15],
		[1, 0.3],
		[0.72, 0.78],
		[0.3, 1],
	].map(([r, off]) => {
		const row = Array.from({ length: 12 }, (_, k) => {
			const a = (k / 12) * Math.PI * 2;
			return cloth.plain(
				add(
					add(
						add(at, across, Math.cos(a) * aside * r!),
						up,
						Math.sin(a) * tall * r!,
					),
					face,
					high * off!,
				),
				patch,
				"torso",
			);
		});
		row.push(row[0]!);
		return row;
	});
	const top = cloth.plain(add(at, face, high * 1.06), patch, "torso");
	rows.push(rows[0]!.map(() => top));
	const inside = add(at, face, -high);
	for (let i = 0; i + 1 < rows.length; i++)
		cloth.band(rows[i]!, rows[i + 1]!, inside);
}
/** A bead with eight sides. */
function bead(cloth: Cloth, at: V3, r: number, patch: Patch) {
	const spot = (way: V3) => cloth.plain(add(at, way, r), patch, "torso");
	const round = [
		[1, 0, 0],
		[0, 0, 1],
		[-1, 0, 0],
		[0, 0, -1],
	].map((way) => spot(way as V3));
	round.push(round[0]!);
	for (const y of [1, -1]) {
		const tip = spot([0, y, 0]);
		cloth.band(
			round,
			round.map(() => tip),
			at,
		);
	}
	for (const v of round) cloth.line[v] = 0.5;
}

type Place = Torso["at"];
/** How deep the belt is. */
const DEEP = 0.026;
/** A belt with a small buckle; its end hangs from there, and maybe a knife in its sheath and a pouch. */
export function girdled(
	cloth: Cloth,
	at: Place,
	waist: number,
	laden: boolean,
) {
	const top = waist + DEEP / 2 - 0.004;
	belt(cloth, at, top, {
		chart: charts.body,
		patch: "dark",
		deep: DEEP - 0.004,
		out: 0.0085,
	});
	/** Down from the belt, not following the body in again. */
	const down = (turn: number, from: number, to: number, out: number) => {
		const face: V3 = unit([Math.sin(turn), 0, Math.cos(turn)]);
		let far = -9;
		const path = [0, 0.3, 0.65, 1].map((t): V3 => {
			const p = at(turn, waist + from + (to - from) * t, out);
			const own = p[0] * face[0] + p[2] * face[2];
			far = Math.max(own, far - 0.004);
			return add(p, face, far - own);
		});
		return { face, path };
	};
	const plate = (turn: number, half: V3, out: number, patch: Patch) => {
		const rows = [-1, 1].map((g) =>
			[1, -1].map((h) =>
				cloth.plain(
					at(turn + g * half[0], waist + h * half[1], out),
					patch,
					"torso",
				),
			),
		);
		cloth.band(rows[0]!, rows[1]!, [0, at(turn, waist)[1], 0]);
	};
	plate(0, [0.125, 0.0175, 0], 0.0118, "metal");
	plate(0.012, [0.066, 0.009, 0], 0.0132, "dark");
	plate(0.02, [0.088, 0.0026, 0], 0.0146, "metal");
	const end = down(0.24, 0.004, -0.15, 0.0125);
	ribbon(cloth, end.path, 0.021, end.face, { patch: "dark" });
	const tip = end.path.at(-1)!;
	ribbon(
		cloth,
		[add(tip, [0, 0.016, 0]), add(tip, [0, -0.006, 0])].map((p) =>
			add(p, end.face, 0.002),
		),
		0.024,
		end.face,
		{ patch: "metal" },
	);
	if (!laden) return;
	const sheath = down(-0.92, -0.012, -0.185, 0.017);
	ribbon(cloth, sheath.path, 0.034, sheath.face, { patch: "dark" });
	const hilt = down(-0.92, 0.052, -0.03, 0.02);
	ribbon(cloth, hilt.path, 0.018, hilt.face, { patch: "trim" });
	const pouch = down(0.86, -0.02, -0.075, 0.012);
	dome(cloth, pouch.path.at(-1)!, pouch.face, [0.036, 0.042, 0.022], "dark");
	bead(cloth, add(pouch.path[2]!, pouch.face, 0.022), 0.007, "metal");
}

/** The straps of a dress that hangs from the shoulders, the two brooches that hold them, and beads between those. */
export function hungByStraps(cloth: Cloth, fit: Fit, body: Torso) {
	const at = 0.084 * fit.broad;
	const off = 0.006;
	const brooches = [1, -1].map((g) => {
		const x = g * at;
		const front = [wool.front - 0.012, 1.345, 1.395].map((rest) =>
			body.front(x, fit.y(rest), off),
		);
		const back = [1.395, 1.34, wool.back - 0.012].map((rest) =>
			body.back(x, fit.y(rest), 0.009),
		);
		const [from, to] = [front.at(-1)!, back[0]!];
		const over = [0.14, 0.32, 0.5, 0.68, 0.86].flatMap((t): V3[] => {
			const z = from[2] + (to[2] - from[2]) * t;
			const y = body.above(x, z);
			return y === undefined ? [] : [[x, Math.max(y + 0.0095, from[1]), z]];
		});
		const path = [...front, ...over, ...back];
		const faces = path.map((p, i): V3 => {
			const way = unit(sub(path[i + 1] ?? p, path[i - 1] ?? p));
			return unit(cross([1, 0, 0], way));
		});
		ribbon(cloth, path, 0.021, faces, { patch: "main" });
		const face = unit([g * 0.26, 0.12, 1]);
		const seat = body.front(x, fit.y(wool.front + 0.006), off + 0.002);
		dome(cloth, seat, face, [0.023, 0.033, 0.0125], "metal");
		return seat;
	}) as [V3, V3];
	const count = 13;
	for (let k = 1; k < count; k++) {
		const t = k / count;
		const x = brooches[0][0] + (brooches[1][0] - brooches[0][0]) * t;
		const y = brooches[0][1] - 0.014 - 0.034 * Math.sin(Math.PI * t) ** 0.8;
		const p = body.front(x, y, 0.0095);
		bead(cloth, p, k % 3 ? 0.0062 : 0.0078, k % 3 ? "trim" : "metal");
	}
}
