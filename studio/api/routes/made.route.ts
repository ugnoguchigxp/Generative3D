/** Models that an AI makes for a question of the chat, and the cage in which the page runs them. */
import { Hono } from "hono";
import { cagePage, cagePath, cagePolicy } from "../../shared/making";
import {
	keepFor,
	lookFor,
	mendFor,
	planFor,
	redrawFor,
	writeFor,
} from "../../shared/schemas/made";
import { viewForm } from "../../../scripts/made/forms";
import { patient } from "../middleware/patient";
import type { ModelMaker } from "../modules/works/maker";
import type { Works } from "../modules/works/works";
import { sent, unread } from "./sent";

/** What is asked of a work under /made. */
export function createMadeRoute(works: Works, maker: ModelMaker) {
	const route = new Hono()
		.post("/:id/made/plan", patient, sent(planFor), async (c) =>
			c.json(
				await maker.plan(
					c.req.param("id"),
					c.req.valid("json"),
					c.req.raw.signal,
				),
			),
		)
		.post("/:id/made/write", patient, sent(writeFor), async (c) =>
			c.json(
				await maker.write(
					c.req.param("id"),
					c.req.valid("json"),
					c.req.raw.signal,
				),
			),
		)
		.post("/:id/made/mend", patient, sent(mendFor), async (c) =>
			c.json(
				await maker.mend(
					c.req.param("id"),
					c.req.valid("json"),
					c.req.raw.signal,
				),
			),
		)
		.post("/:id/made/look", patient, sent(lookFor), async (c) =>
			c.json(await maker.look(c.req.valid("json"), c.req.raw.signal)),
		)
		.post("/:id/made/redraw", patient, sent(redrawFor), async (c) =>
			c.json(await maker.redraw(c.req.valid("json"), c.req.raw.signal)),
		)
		.post("/:id/made/keep", sent(keepFor), async (c) =>
			c.json(await maker.keep(c.req.param("id"), c.req.valid("json"))),
		)
		.put("/:id/made/view", sent(viewForm), async (c) => {
			await works.keepView(c.req.param("id"), c.req.valid("json"));
			return c.body(null, 204);
		});
	route.onError(unread);
	return route;
}

/** Its headers are its own: it may run what it is sent, and do nothing else. */
export const isCage = (path: string) => path === cagePath;
export const createCageRoute = () =>
	new Hono().get(cagePath, (c) =>
		c.html(cagePage, 200, {
			"Content-Security-Policy": cagePolicy,
			"Cache-Control": "no-cache",
		}),
	);
