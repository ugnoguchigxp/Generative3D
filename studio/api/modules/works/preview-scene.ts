import { isDeepStrictEqual } from "node:util";
import { separate } from "../../../shared/making";
import { check, registered, type Work } from "../../../shared/play";

export function previewScene(work: Work, scene: Work["scenes"][number]): Work {
	if (scene.begins === "as-left") return work;
	const clip = separate(work, scene);
	const isolated = check(clip, registered);
	if (!isolated.work || isolated.faults.length) return work;
	const original = check(work, registered);
	const before =
		original.work && original.scenes.find(({ id }) => id === scene.id);
	// A scene can look independent while inheriting a prop state or an outfit.
	return before?.opening && isDeepStrictEqual(before, isolated.scenes[0])
		? clip
		: work;
}
