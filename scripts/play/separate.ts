import type { Work } from "../../src/play";

/** Keep only the roles, stage and props the scene actually starts with. */
export function separate(work: Work, scene: Work["scenes"][number]): Work {
	const { begins, stage, title } = scene;
	if (begins === "as-left")
		throw new Error(`場面の始まりに配置が必要です。 ${scene.id}`);
	const present = ({ id }: { id: string }) => Object.hasOwn(begins.at, id);
	const own = work.stages?.[stage];
	return {
		format: work.format,
		seed: work.seed,
		title,
		cast: work.cast.filter(present),
		props: work.props.filter(present),
		...(own ? { stages: { [stage]: own } } : {}),
		scenes: [scene],
	};
}
