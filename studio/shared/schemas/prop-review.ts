import { z } from "zod";

const identity = z.object({
	file: z.string().regex(/^[a-z0-9_-]+\.glb$/),
	hash: z.string().regex(/^[0-9a-f]{64}$/),
});
export const reviewChoice = identity.extend({ checked: z.boolean() });
export const selectedProp = identity.extend({
	prop: z.string(),
	label: z.string(),
	partial: z.boolean(),
});
const picture = z.string().startsWith("data:image/webp;base64,");
export const reviewItem = selectedProp.extend({
	triangles: z.number().int().nonnegative(),
	description: z.string(),
	episodes: z.array(z.string()).optional(),
	image: picture.optional(),
	replacement: z
		.object({ file: z.string(), image: picture.optional() })
		.optional(),
});
export const propReview = z.object({
	items: reviewItem.array(),
	checked: z.string().array(),
});
export type ReviewItem = z.infer<typeof reviewItem>;
