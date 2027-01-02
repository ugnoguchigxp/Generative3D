/** The ways of the API to the models of a chat. */
import type { Plan, View } from "@shared/made";
import type {
	keepFor,
	lookFor,
	mendFor,
	planFor,
	redrawFor,
	writeFor,
} from "@shared/schemas/made";
import { looked, planned, redrawn, writtenCode } from "@shared/schemas/made";
import { openWork, type OpenWork } from "@shared/schemas/works";
import type { z } from "zod";
import { checkStatus, client, read } from "../../api";

type Sent<T extends z.ZodType> = z.input<T>;
export type MadeServer = {
	plan(asked: Sent<typeof planFor>, signal: AbortSignal): Promise<Plan>;
	write(
		asked: Sent<typeof writeFor>,
		signal: AbortSignal,
	): Promise<{ code: string }>;
	mend(
		asked: Sent<typeof mendFor>,
		signal: AbortSignal,
	): Promise<{ code: string }>;
	look(
		asked: Sent<typeof lookFor>,
		signal: AbortSignal,
	): Promise<z.infer<typeof looked>>;
	redraw(
		asked: Sent<typeof redrawFor>,
		signal: AbortSignal,
	): Promise<{ drawing: string }>;
	keep(kept: Sent<typeof keepFor>): Promise<OpenWork>;
	view(view: View): Promise<void>;
};

const one = client.works[":id"].made;

export function madeServerOf(id: string): MadeServer {
	const param = { id };
	return {
		plan: async (json, signal) =>
			read(
				await one.plan.$post({ param, json }, { init: { signal } }),
				planned,
			),
		write: async (json, signal) =>
			read(
				await one.write.$post({ param, json }, { init: { signal } }),
				writtenCode,
			),
		mend: async (json, signal) =>
			read(
				await one.mend.$post({ param, json }, { init: { signal } }),
				writtenCode,
			),
		look: async (json, signal) =>
			read(await one.look.$post({ param, json }, { init: { signal } }), looked),
		redraw: async (json, signal) =>
			read(
				await one.redraw.$post({ param, json }, { init: { signal } }),
				redrawn,
			),
		keep: async (json) => read(await one.keep.$post({ param, json }), openWork),
		view: async (json) => checkStatus(await one.view.$put({ param, json })),
	};
}
