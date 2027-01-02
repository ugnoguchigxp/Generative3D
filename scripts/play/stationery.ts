/** The script still owns the grips and the writing point. Only the visible model changes. */
import { Group } from "three";
import {
	brush,
	chopsticks,
	memo,
	nib,
	onDesk,
	openBook,
	paperStock,
	pencil,
	pointed,
	quill,
} from "../../film/tabletop";
import { stockFor } from "./stock";
import { handling } from "../../src/props/modelled";
import { models } from "../../src/props/modelled/plans";
import { reading, sheets, type Writing } from "../../film/pages";
import { floatsOf, heldOf, type Staged } from "../../src/props/made";
import { bulkOf, drawnBy } from "../../src/props/made-drawn";
import type { PropDrawn } from "../../src/player/drawn";

type Values = Readonly<Record<string, unknown>>;

const tools = {
	pencil: [pencil, 0.178],
	brush: [brush, 0.24],
	quill: [quill, 0.217],
	"fountain-pen": [nib, 0.139],
} as const;

export function stationery(name: string, make: Staged) {
	const normal = drawnBy(make);
	if (name !== "letter" && name !== "pen") return normal;
	return (asked: Values = {}): PropDrawn => {
		const file = stockFor(name, asked);
		if (!file || file === "chopsticks") return normal(asked);
		const held = heldOf(make, asked);
		const { uses, grips, middle } = held;
		const binding = asked.binding;
		const thick =
			binding === "ledger" ? 0.017 : binding === "notebook" ? 0.009 : 0.006;
		const book = file === "open-book";
		const stack = binding === "stack";
		const high =
			file === "memo" ? 0.009 : book ? thick * 0.76 : stack ? 0.0055 : 0.0005;
		const object = onDesk(async () => {
			if (file !== "open-book" && file !== "memo" && file !== "loose-sheet") {
				const [load, long] = tools[file];
				const model = await load();
				if (file === "fountain-pen")
					model.getObjectByName("cap")!.visible = false;
				const pen = pointed(model, Number(asked.long ?? 0.17), long);
				pen.position.set(...uses!.write!.at);
				return pen;
			}
			const [w, , d] = held.size;
			const paper =
				asked.stuff === "kraft"
					? "#b88554"
					: asked.stuff === "pages"
						? "#ecdbb9"
						: "#faf3e5";
			const kind: Writing =
				asked.says === "columns"
					? "columns"
					: asked.says === "words"
						? "words"
						: asked.says === "nothing"
							? "nothing"
							: "notes";
			const root = new Group();
			if (file === "memo") {
				const pad = await memo();
				pad.scale.set(w / 0.092, 1.1, d / 0.132);
				root.add(pad);
			} else if (book) {
				const ink =
					binding === "ledger" || binding === "journal"
						? binding
						: binding === "article"
							? "print"
							: "notes";
				root.add(
					reading(
						await openBook(),
						w,
						thick,
						d,
						ink,
						binding === "journal" ? "#74534a" : "#435952",
					),
				);
			} else
				root.add(
					sheets(
						await paperStock(),
						w,
						d,
						binding === "grid" ? "table" : kind,
						paper,
						stack ? 7 : 1,
					),
				);
			root.position.y = -middle;
			root.rotation.y = Math.PI;
			return root;
		});
		return {
			...object,
			uses: name === "letter" ? { show: { at: [0, high - middle, 0] } } : uses,
			grips,
			lies: middle,
			floats: floatsOf(held),
			bulks: () => [bulkOf(held)],
		};
	};
}

/** Keep the scripted floating depth and hand positions as the pair drifts and is picked up. */
export function riverChopsticks(): PropDrawn {
	const plan = models.chopsticks;
	const held = handling(plan);
	const pair = onDesk(async () => {
		const sticks = await chopsticks();
		sticks.scale.set(plan.size[0] / 0.23, plan.size[1] / 0.008, 2);
		sticks.position.y = -held.lies;
		for (const [name, side] of [
			["near", 1],
			["far", -1],
		] as const) {
			const stick = sticks.getObjectByName(name)!;
			stick.rotation.y = side * 0.021;
		}
		return sticks;
	});
	return { ...pair, ...held };
}
