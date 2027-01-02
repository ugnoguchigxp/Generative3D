import { expect, it, vi } from "bun:test";
import { sample } from "./play";
import { openPreview } from "./making";

const preview = vi.hoisted(() => vi.fn());
vi.mock("../../scripts/play/theater", () => ({ openPreview: preview }));

it("passes the browser page and timeout to the theater preview", async () => {
	const page = {} as Parameters<typeof openPreview>[0];
	await openPreview(page, "/example", sample, 2500);
	expect(preview).toHaveBeenCalledExactlyOnceWith(
		page,
		"/example",
		sample,
		2500,
	);
});
