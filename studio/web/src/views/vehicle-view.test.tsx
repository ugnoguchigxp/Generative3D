/** @jest-environment jsdom */
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "bun:test";
import { router } from "../router";
import type { Options } from "@shared/stage/simulation";

const show = vi.fn<(options: Options) => void>();
const reset = vi.fn();
const open = vi.fn(
	async (_host: HTMLElement, _vehicle: string, _signal: AbortSignal) => ({
		show,
		reset,
	}),
);
vi.mock("../domains/stage/drawn/simulation", () => ({ openSimulation: open }));
afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

function visit(path: string) {
	const local = createRouter({
		routeTree: router.routeTree,
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	render(<RouterProvider router={local} />);
	return userEvent.setup();
}
const button = (name: string) => screen.getByRole("button", { name });
function seek(value: number) {
	fireEvent.change(screen.getByRole("slider", { name: "再生位置" }), {
		target: { value },
	});
}

it("ホームから車両を選び、荷物を動かして選択画面へ戻ると3Dを解放する", async () => {
	const user = visit("/");
	await user.click(
		await screen.findByRole("link", { name: "3Dシミュレーション" }),
	);
	const link = await screen.findByRole("link", { name: "フォークリフト" });
	expect(open).not.toHaveBeenCalled();
	expect(link).toHaveAttribute("href", "/simulations/forklift");
	await user.click(link);
	await waitFor(() => expect(button("再生")).toBeEnabled());
	const signal = open.mock.calls[0]![2];
	await user.click(button("真上"));
	fireEvent.change(screen.getByRole("slider", { name: /パレット/ }), {
		target: { value: "1.3" },
	});
	await user.click(button("なし"));
	expect(screen.getByText("1.40 m")).toBeVisible();
	seek(3);
	expect(screen.getByText("46°")).toBeVisible();
	expect(show).toHaveBeenLastCalledWith(
		expect.objectContaining({
			time: 3,
			camera: "above",
			loaded: false,
			height: 1.3,
		}),
	);
	await user.click(button("初期設定に戻す"));
	expect(reset).toHaveBeenCalledTimes(1);
	expect(screen.getByText("0.15 m")).toBeVisible();
	await user.click(screen.getByRole("link", { name: "車両を選ぶ" }));
	await user.click(await screen.findByRole("link", { name: "4輪ラジコン" }));
	await waitFor(() => expect(button("再生")).toBeEnabled());
	expect(signal.aborted).toBe(true);
	await user.click(button("車載"));
	await user.click(button("0.35"));
	seek(3);
	expect(screen.getByText("左 859 mm")).toBeVisible();
	await user.click(button("右折"));
	expect(screen.getByText("右 859 mm")).toBeVisible();
	await user.click(button("直進"));
	expect(screen.getByText("1356 mm")).toBeVisible();
	let tick: FrameRequestCallback;
	vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
		tick = cb;
		return 1;
	});
	vi.stubGlobal("cancelAnimationFrame", vi.fn());
	await user.click(button("もう一度"));
	act(() => tick!(performance.now() + 200));
	await waitFor(() => expect(show.mock.lastCall![0].time).toBeLessThan(1));
	act(() => tick!(performance.now() + 4000));
	await waitFor(() => expect(button("もう一度")).toBeVisible());
});

it("3Dを読み込めなければ再生を無効にしてホームに戻れる", async () => {
	open.mockRejectedValueOnce(new Error("WebGL"));
	const user = visit("/simulations/rc-car");
	expect(await screen.findByText(/WebGL 2/)).toBeVisible();
	expect(button("再生")).toBeDisabled();
	await user.click(screen.getByRole("link", { name: "ホーム" }));
	expect(
		await screen.findByRole("navigation", { name: "機能一覧" }),
	).toBeVisible();
});
