import { Hono } from "hono";
import { reviewChoice } from "../../shared/schemas/prop-review";
import { reviewOf } from "../modules/parts/review";
import { sent } from "./sent";

export function createPropReviewRoute(root: string, data: string) {
	const review = reviewOf(root, data);
	return new Hono()
		.get("/", (c) => {
			c.header("Cache-Control", "no-store");
			return c.json(review.open());
		})
		.get("/:file/:hash", (c) => {
			const { file, hash } = c.req.param();
			return c.body(review.preview(file, hash), 200, {
				"Content-Type": "model/gltf-binary",
				"Cache-Control": "no-store",
			});
		})
		.put("/", sent(reviewChoice), (c) => {
			const { file, hash, checked } = c.req.valid("json");
			review.check(file, hash, checked);
			return c.body(null, 204);
		});
}
