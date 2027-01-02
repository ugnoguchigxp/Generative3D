/** Every stage that is registered comes up in the studio, under the rules of its pages. */
import { emptyWork, registered, type Work } from "../../shared/play";
import { expect, made, pictured, test } from "./studio";

for (const [name, { marks, opening }] of Object.entries(registered.stages))
	test(`the stage ${name} is seen in the studio, and in the page of a work`, async ({
		page,
	}) => {
		test.setTimeout(120_000);
		const work: Work = {
			...emptyWork(),
			title: name,
			seed: 7,
			cast: [{ id: "one", name: "花", person: { seed: 1 } }],
			scenes: [
				{
					id: "s1",
					title: "",
					stage: name,
					time: "day",
					begins: { at: { one: Object.keys(marks)[0]! } },
					beats: [
						{ id: "b1", events: [{ id: "e1", do: "wait", long: "long" }] },
					],
				},
			],
		};
		const id = await made(page, work);
		await page.goto(`/works/${id}`);
		await expect(page.locator(".picture-place")).toHaveAttribute(
			"data-state",
			"ready",
			{ timeout: 60_000 },
		);
		expect(opening).toBe("wide");
		await pictured(page, `stage-${name}`);
		await page.goto(`/works/${id}/play`);
		await expect(page.getByRole("button", { name: "止める" })).toBeVisible({
			timeout: 60_000,
		});
	});
