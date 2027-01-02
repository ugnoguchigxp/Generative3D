/** @jest-environment jsdom */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "bun:test";
import { router } from "../router";

vi.mock("../domains/stage/drawn/prop-review", () => ({
	showProp: async () => {},
}));
afterEach(() => vi.unstubAllGlobals());

it("reviews only the chosen variants, with an explicit error if the selection was not saved", async () => {
	const first = {
		file: "casket-gold.glb",
		hash: "a".repeat(64),
		label: "飾り箱",
		prop: "casket",
		description: "金色の箱",
		partial: false,
		triangles: 12,
	};
	const second = {
		...first,
		file: "chopsticks.glb",
		label: "箸",
		prop: "chopsticks",
		partial: true,
		episodes: ["八つの酒樽"],
		description: "赤い箸",
		replacement: { file: "models/tabletop/chopsticks.glb" },
	};
	const sent: unknown[] = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string, init?: RequestInit) => {
			if (init?.method === "PUT") {
				sent.push(JSON.parse(String(init.body)));
				return sent.length === 1
					? new Response(null, { status: 204 })
					: Response.json(
							{ message: "一覧を更新してください" },
							{ status: 409 },
						);
			}
			if (url.endsWith(first.hash) || url.endsWith(second.hash))
				return new Response("model");
			return Response.json({ items: [first, second], checked: [] });
		}),
	);
	const local = createRouter({
		routeTree: router.routeTree,
		history: createMemoryHistory({ initialEntries: ["/parts/review"] }),
	});
	const user = userEvent.setup();
	render(
		<QueryClientProvider client={new QueryClient()}>
			<RouterProvider router={local} />
		</QueryClientProvider>,
	);
	const search = await screen.findByRole("searchbox");
	await user.click(screen.getByRole("button", { name: /チェック済み/ }));
	expect(screen.getByText("チェックしたモデルはありません。")).toBeVisible();
	await user.click(screen.getByRole("button", { name: /全件/ }));
	await user.type(search, "金色");
	expect(screen.getAllByRole("checkbox")).toHaveLength(1);
	await user.click(screen.getByRole("checkbox"));
	expect(await screen.findByText("保存済み")).toBeVisible();
	expect(sent).toEqual([{ file: first.file, hash: first.hash, checked: true }]);
	await user.clear(search);
	await user.click(screen.getByRole("button", { name: /チェック済み/ }));
	expect(screen.getByRole("checkbox")).toBeChecked();
	await user.click(screen.getByRole("checkbox"));
	expect(await screen.findByText(/未保存/)).toBeVisible();
	expect(screen.getByRole("checkbox")).toBeChecked();
	await user.click(screen.getByRole("button", { name: /使用中のため保護/ }));
	expect(screen.queryByRole("checkbox")).toBeNull();
	expect(screen.getByText("『八つの酒樽』")).toBeVisible();
	await user.click(screen.getByRole("button", { name: /箸.*3D/ }));
	const modal = within(await screen.findByRole("dialog"));
	expect(await modal.findByText(/ドラッグで回転/)).toBeVisible();
	expect(modal.getByText(second.replacement.file)).toBeVisible();
	expect(modal.queryByRole("checkbox")).toBeNull();
	expect(modal.getByText(/まとめて保護/)).toBeVisible();
	expect(sent).toHaveLength(2);
	await user.click(modal.getByRole("button", { name: "一覧に戻る" }));
	expect(screen.queryByRole("dialog")).toBeNull();
});
