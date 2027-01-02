import type { EdoValues, Item } from "../../src/algorithms/edo";
import { edoModels } from "../../src/places/edo/scene";

type Input = {
	seed: number;
	values: EdoValues;
	models: Record<Item["name"], string>;
	style?: string;
};

export const initial = JSON.parse(
	document.querySelector("#input")!.textContent!,
) as Input;

export function loadModels() {
	const bytes = Object.fromEntries(
		Object.entries(initial.models).map(([key, str]) => [
			key,
			Uint8Array.from(atob(str), (ch) => ch.charCodeAt(0)).buffer,
		]),
	) as Record<Item["name"], ArrayBuffer>;
	return edoModels(bytes);
}
