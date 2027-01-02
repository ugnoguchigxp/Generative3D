import type { Proposal } from "./core/protocol";
import { Session, type Domain } from "./core/session";
import { sky } from "./models/seasons";
import { town } from "./models/bridges";
import { gears } from "./models/gears";
import { recordedDrive } from "./models/drive";
import records from "./models/drive-records.json";
import { drawDrive } from "./views/drive";
import { skyPicture } from "./views/sky";
import { drawBridges } from "./views/bridges";
import { drawGears } from "./views/gears";
import { render, type Draw } from "./views/render";

/** Keep domain and renderer paired at registration. Each host owns its sessions and canvas. */
function entry<M extends object>(domain: Domain<M>, draw: Draw<M>) {
	return () => {
		const session = new Session(domain);
		return {
			session,
			preview(p: Proposal, initial: boolean) {
				const draft = session.preview(p.ops, initial);
				const last = p.ops.at(-1)!.op;
				return {
					reply: draft.answer(last, p.focus),
					same:
						!initial &&
						JSON.stringify(draft.snapshot) === JSON.stringify(session.snapshot),
					draw: (ctx: CanvasRenderingContext2D) =>
						render(ctx, draft, draw, ctx.canvas.width, ctx.canvas.height),
				};
			},
			save() {
				const snapshot = session.snapshot;
				const states = session.frames;
				const title = states.map(domain.context).join(" ↔ ");
				return { title, snapshot, restore: () => session.restore(snapshot) };
			},
			summaries: () => session.frames.map(domain.summary),
			describe: () =>
				session.frames
					.map((m) => domain.context(m) + "。" + domain.describe(m, "result"))
					.join(" / "),
			render: (c: CanvasRenderingContext2D, width: number, height: number) =>
				render(c, session, draw, width, height),
		};
	};
}
const runs = recordedDrive(records);
export const registry = {
	sky: entry(sky, skyPicture),
	town: entry(town, drawBridges),
	gears: entry(gears, drawGears),
	drive: entry(runs.domain, drawDrive(runs)),
} as const;
