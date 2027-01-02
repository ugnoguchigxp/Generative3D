/** @jest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "bun:test";
import { router } from "../router";

vi.mock("../domains/works/server", () => {
	throw new Error("chunk unavailable");
});

it("restores the draft and keeps it for a reload if the work module is unavailable", async () => {
	const draft = "chat-start-draft-after-reload";
	sessionStorage.setItem(draft, "馬の動き");
	vi.stubGlobal("fetch", async () => Response.json([]));
	const local = createRouter({
		routeTree: router.routeTree,
		history: createMemoryHistory({ initialEntries: ["/generative3d"] }),
	});
	const query = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	try {
		render(
			<QueryClientProvider client={query}>
				<RouterProvider router={local} />
			</QueryClientProvider>,
		);
		const first = await screen.findByLabelText("見たい場面");
		expect(first).toHaveValue("馬の動き");
		expect(sessionStorage.getItem(draft)).toBeNull();
		await userEvent.click(screen.getByRole("button", { name: "送る" }));
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"画面の部品を読み込めませんでした。",
		);
		await userEvent.click(
			screen.getByRole("button", { name: "入力を残して更新" }),
		);
		expect(sessionStorage.getItem(draft)).toBe("馬の動き");
	} finally {
		sessionStorage.removeItem(draft);
		vi.unstubAllGlobals();
	}
});
