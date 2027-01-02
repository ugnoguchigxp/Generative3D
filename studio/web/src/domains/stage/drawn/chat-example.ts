import { check, emptyWork, registered } from "@shared/play";
import { openHost } from "./host";

/** A silent, read-only example built from the same parts as a chat scene. */
export function openChatExample() {
	const judged = check(
		{
			...emptyWork("海辺の星見台"),
			stages: {
				terrace: {
					name: "海辺の星見台",
					like: "seaside-town",
					values: { trees: "none", tables: 0, planters: 0, sunset: "ahead" },
				},
			},
			props: [{ id: "scope", name: "望遠鏡", prop: "telescope" }],
			scenes: [
				{
					id: "stargazing",
					title: "海辺の星見台",
					stage: "terrace",
					time: "evening",
					seen: "as-film",
					begins: { at: { scope: "bench" } },
					beats: [
						{
							id: "overlook",
							events: [
								{ id: "approach", do: "shot", shot: "at-the-bench" },
								{ id: "look1", do: "wait", long: "long" },
							],
						},
						{
							id: "shore",
							events: [
								{
									id: "pull",
									do: "shot",
									on: "scope",
									size: "far",
									how: "pull-out",
									height: "low",
								},
								{ id: "look2", do: "wait", long: "long" },
							],
						},
					],
				},
			],
		},
		registered,
	);
	if (!judged.work || judged.faults.length)
		throw new Error(judged.faults.map(({ why }) => why).join("\n"));
	const host = openHost();
	host.put({ ...judged, work: judged.work });
	return host;
}
