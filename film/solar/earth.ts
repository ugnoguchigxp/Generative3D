import { loadModel, type Look } from "./model";

/** 地球。共通の海岸線に大気と雲を重ねる。赤道半径は1。 */
export function loadEarth(look?: Look) {
	return loadModel(
		"earth",
		new URL("../../models/solar/earth.glb", import.meta.url),
		look,
	);
}
