/** @jest-environment jsdom */
/** What an animal does by itself: what is asked for with each of its acts, and what is forgotten with the last one. */
import { screen } from "@testing-library/react";
import type { Work } from "@shared/play";
import { expect, it } from "bun:test";
import { opened } from "../../test/editor";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = (name: string) => screen.getByLabelText(name);
const choices = (name: string) =>
	Array.from((field(name) as HTMLSelectElement).options, ({ text }) => text);

const stable = {
	format: 2,
	title: "馬",
	seed: 1,
	cast: [{ id: "ann", name: "アン", person: { seed: 1 } }],
	props: [
		{ id: "horse", name: "馬", prop: "horse" },
		{ id: "carrot", name: "にんじん", prop: "carrot" },
	],
	scenes: [
		{
			id: "s",
			title: "場面",
			stage: "apartment-court",
			time: "day",
			begins: { at: { ann: "by-the-horse", horse: "ring", carrot: "ann" } },
			beats: [
				{
					id: "b",
					events: [{ id: "e", do: "act", what: "horse", how: "tap" }],
				},
			],
		},
	],
} as unknown as Work;

it("an animal is asked a number by somebody whose sign it may see, and forgets both with another act", async () => {
	const { user, now } = await opened(stable);
	const did = () => now().work.scenes[0]!.beats[0]!.events[0]!;
	const act = { id: "e", do: "act", what: "horse" } as const;
	expect(now().faults).toEqual([]);
	await user.click(document.getElementById("card-e")!);
	expect(choices("だれが")).toEqual(["馬"]);
	await user.selectOptions(field("だれが"), "馬");
	expect(did()).toEqual({ ...act, how: "tap" });

	await user.selectOptions(field("何回"), "5回");
	expect(screen.queryByLabelText("聞く人の、無意識の動き")).toBeNull();
	await user.selectOptions(field("だれに聞かれて"), "アン");
	const sign = field("聞く人の、無意識の動き") as HTMLSelectElement;
	await user.selectOptions(sign, sign.options[1]!);
	expect(did()).toEqual({
		...act,
		how: "tap",
		times: 5,
		asks: "ann",
		sign: "plain",
	});
	expect(now().faults).toEqual([]);

	// It nods as often, but nobody asks for that.
	await user.selectOptions(field("どうする"), "nod");
	expect(did()).toEqual({ ...act, how: "nod", times: 5 });
	await user.selectOptions(field("何回"), "おまかせ");
	expect(did()).toEqual({ ...act, how: "nod" });

	// Without anybody who asks there is no sign either.
	await user.selectOptions(field("どうする"), "tap");
	await user.selectOptions(field("だれに聞かれて"), "アン");
	await user.selectOptions(field("だれに聞かれて"), "なし");
	expect(did()).toEqual({ ...act, how: "tap" });
	expect(now().faults).toEqual([]);
});

it("an animal goes to a mark, looks at somebody or something, and is fed only by whoever has something to eat", async () => {
	const { user, now } = await opened(stable);
	const did = () => now().work.scenes[0]!.beats[0]!.events[0]!;
	const act = { id: "e", do: "act", what: "horse" } as const;
	await user.click(document.getElementById("card-e")!);

	// It is sent to somewhere else than where it stands.
	await user.selectOptions(field("どうする"), "walk");
	const { to } = did() as { to: string };
	expect(to).not.toBe("ring");
	const marks = field("どこへ") as HTMLSelectElement;
	const other = [...marks.options].find(
		({ value }) => value !== to && value !== "ring",
	)!;
	await user.selectOptions(marks, other);
	expect(did()).toEqual({ ...act, how: "walk", to: other.value });

	await user.selectOptions(field("どうする"), "look");
	expect(did()).toEqual({ ...act, how: "look", at: "ann" });
	expect(choices("だれに・何に")).toEqual(["なし", "アン", "にんじん"]);
	await user.selectOptions(field("だれに・何に"), "にんじん");
	expect(did()).toEqual({ ...act, how: "look", at: "carrot" });
	await user.selectOptions(field("だれに・何に"), "なし");
	expect(did()).toEqual({ ...act, how: "look" });

	await user.selectOptions(field("どうする"), "eat");
	expect(choices("だれに・何に")).toEqual(["なし", "アン"]);
	expect(did()).toEqual({ ...act, how: "eat", at: "ann" });
	expect(now().faults).toEqual([]);
});

it("a scene told as a film is goes back to a shot of the stage, with nothing left of how somebody was taken", async () => {
	const { user, now } = await opened(stable);
	const last = () => {
		const { id: _, ...event } = now()
			.work.scenes[0]!.beats.at(-1)!
			.events.at(-1)!;
		return event;
	};
	await user.click(button(/1\. 場面/));
	await user.selectOptions(field("見せ方"), "映画のように撮る");
	await user.click(document.getElementById("card-e")!);
	await user.click(button("見る場所"));
	await user.selectOptions(field("だれを・何を"), "アン");
	await user.selectOptions(field("高さ"), "見上げて");
	await user.click(field("画面を揺らす"));
	expect(last()).toMatchObject({ on: "ann", height: "low", shakes: true });
	await user.selectOptions(field("だれを・何を"), "舞台の見る場所から");
	const [first, second] = (field("見る場所") as HTMLSelectElement).options;
	expect(last()).toEqual({ do: "shot", shot: first!.value } as never);
	await user.selectOptions(field("見る場所"), second!);
	expect(last()).toEqual({ do: "shot", shot: second!.value } as never);
	expect(now().faults).toEqual([]);
});
