/** @jest-environment jsdom */
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "bun:test";
import type { Described, Model } from "@shared/made";
import { plan } from "../../../../../test/fixtures/seesaw";
import type { Room, Seen } from "./drawn/room";
import type { Maker, Making } from "./maker";
import { ModelComing, ModelControls, ModelPicture } from "./model";

const described = {
	params: {
		far: {
			label: "重りの位置",
			unit: "m",
			min: 0,
			max: 2,
			step: 0.1,
			initial: 1,
		},
		side: {
			label: "置く側",
			of: [
				{ value: 1, label: "右" },
				{ value: 2, label: "左" },
			],
			initial: 1,
		},
	},
	quantities: {
		turning: { label: "回す強さ", unit: "N·m", digits: 1 },
		none: { label: "無い量", unit: "", digits: 0 },
	},
	assumes: ["板はしならない"],
	long: 4,
} as unknown as Described;
const ready: Seen = {
	state: "ready",
	version: 1,
	described,
	model: { plan } as Model,
	values: { far: 1, side: 1 },
	playing: false,
	t: 1.5,
	read: [{ q: { turning: 98 }, caption: "つり合っています。" }],
	doubts: [],
	wrong: false,
};

function makerOf(making: Partial<Making>) {
	const state = { improving: false, ...making };
	return { now: () => state, subscribe: () => () => {} } as unknown as Maker;
}
function shown(now: Partial<Seen> = {}, making: Partial<Making> = {}) {
	const seen = { ...ready, ...now };
	const ways = {
		mount: vi.fn(() => () => {}),
		play: vi.fn(),
		stop: vi.fn(),
		to: vi.fn(),
		set: vi.fn(),
		compare: vi.fn(),
		first: vi.fn(),
		look: vi.fn(),
		say: vi.fn(),
	};
	const room = {
		...ways,
		now: () => seen,
		subscribe: () => () => {},
	} as unknown as Room;
	const maker = makerOf(making);
	const take = vi.fn();
	render(
		<>
			<ModelPicture room={room} />
			<ModelControls room={room} maker={maker} take={take} busy={false} />
		</>,
	);
	return { ...ways, take, user: userEvent.setup() };
}
const button = (name: string) => screen.getByRole("button", { name });

describe("a model that is shown", () => {
	it("is played, turned back, and set to other values", async () => {
		const { user, ...ways } = shown();
		expect(ways.mount).toHaveBeenCalledTimes(1);
		expect(
			screen.getByRole("img", { name: "つり合っています。" }),
		).toBeVisible();
		await user.click(button("動かす"));
		expect(ways.play).toHaveBeenCalled();
		await user.click(button("視点を戻す"));
		expect(ways.look).toHaveBeenCalled();
		fireEvent.change(screen.getByLabelText("時刻（秒）"), {
			target: { value: "2" },
		});
		expect(ways.to).toHaveBeenCalledWith(2);
		const far = screen.getByLabelText("重りの位置");
		expect(screen.getByText("1.0 m")).toBeVisible();
		fireEvent.change(far, { target: { value: "1.5" } });
		expect(ways.set).toHaveBeenLastCalledWith({ far: 1.5 });
		// (What is chosen by a number stays one.)
		await user.selectOptions(screen.getByLabelText("置く側"), "左");
		expect(ways.set).toHaveBeenLastCalledWith({ side: 2 });
		await user.click(button("今の値と比べる"));
		expect(ways.compare).toHaveBeenCalledWith(ready.values);
		await user.click(button("始めの値に戻す"));
		expect(ways.first).toHaveBeenCalled();
	});

	it("tells what it reckons, beside what that is compared with", async () => {
		const other = { q: { turning: 49 }, caption: "軽くなりました。" };
		const { user, compare, stop } = shown({
			playing: true,
			against: { far: 0.5, side: 1 },
			read: [other, ...ready.read],
		});
		const row = within(screen.getByRole("table", { name: "計算した量" }))
			.getAllByRole("row")
			.map((it) => it.textContent);
		expect(row).toEqual([
			"比べる相手今の値",
			"回す強さ49.0 N·m98.0 N·m",
			"無い量––",
		]);
		await user.click(button("並べるのをやめる"));
		expect(compare).toHaveBeenCalledWith(undefined);
		await user.click(button("止める"));
		expect(stop).toHaveBeenCalled();
	});

	it("says that nobody has proved it, what is doubted, and what was taken for granted", async () => {
		const { user, say, take } = shown(
			{ doubts: ["桁が違う"], why: "この値では計算できませんでした。" },
			{ improving: true, better: { of: 1, model: ready.model! } },
		);
		expect(screen.getByText(/専門家は確かめていません/)).toBeVisible();
		expect(screen.getByText("数が怪しい所：桁が違う")).toBeVisible();
		expect(screen.getByText("この値では計算できませんでした。")).toBeVisible();
		expect(screen.getByText("板はしならない")).toBeInTheDocument();
		expect(screen.getByText(/板がしなる.*条件による/)).toBeInTheDocument();
		await user.click(button("この模型は違う"));
		expect(say).toHaveBeenCalledWith(true);
		await user.click(button("見やすい版に替える"));
		expect(take).toHaveBeenCalled();
	});

	it("is told of while it is being written, as soon as it is known what it is to show", () => {
		const { rerender } = render(<ModelComing maker={makerOf({})} />);
		expect(screen.queryByRole("heading")).toBeNull();
		rerender(<ModelComing maker={makerOf({ plan })} />);
		expect(screen.getByRole("heading", { name: plan.title })).toBeVisible();
		expect(screen.getAllByRole("listitem").map((it) => it.textContent)).toEqual(
			[...plan.core, ...plan.shows],
		);
		expect(screen.getByText(/重りの位置$/)).toBeVisible();
	});

	it("waits while it is made ready, and says why it cannot be shown", () => {
		shown({ state: "opening", described: undefined });
		expect(screen.getByRole("status")).toHaveTextContent("用意しています");
		shown({ state: "failed", described: undefined, why: "動きません。" });
		expect(screen.getByText("動きません。")).toBeVisible();
	});
});
