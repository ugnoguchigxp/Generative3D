/** Sample years only. They describe invented streets, not continuous historical coverage. */
export const regions = {
	london: ["ロンドン", 1735, 1800],
	paris: ["パリ", 1600, 1750],
	vienna: ["ウィーン", 1750, 1890],
	budapest: ["ブダペスト", 1750, 1800, 1890],
	madrid: ["マドリッド", 1750, 1860],
	amsterdam: ["アムステルダム", 1630, 1720],
} as const;
export type Region = keyof typeof regions;
export type DatePlace = { region: Region; seen: number };
type Visit = {
	[K in Region]: `${K}-${Extract<(typeof regions)[K][number], number>}`;
}[Region];
export const visits = (Object.keys(regions) as Region[]).flatMap((region) =>
	regions[region].slice(1).map((year) => `${region}-${year}` as Visit),
);
export function datePlace(id: Visit): DatePlace {
	const [region, year] = id.split("-");
	return { region: region as Region, seen: Number(year) };
}
export function checkVisit({ region, seen }: DatePlace) {
	if (!Object.hasOwn(regions, region))
		throw new RangeError("region: " + Object.keys(regions).join(", "));
	if (!visits.includes(`${region}-${seen}` as Visit))
		throw new RangeError(
			region + " seen: " + regions[region].slice(1).join(", "),
		);
}
