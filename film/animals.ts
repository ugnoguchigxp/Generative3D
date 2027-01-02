/** Loads and caches the packed quadruped bank (`animals.bin`). Mirrors `film/people.ts`. */
import { type AnimalBank, readAnimalBank } from "../src/animals/model";

let cachedBank: Promise<AnimalBank> | null = null;

export function loadAnimalBank(): Promise<AnimalBank> {
	if (!cachedBank) {
		cachedBank = (async () => {
			const res = await fetch(
				new URL("../src/animals/assets/animals.bin", import.meta.url),
			);
			if (!res.ok) throw new Error("動物のデータを読み込めません。");
			return readAnimalBank(new Uint8Array(await res.arrayBuffer()));
		})();
	}
	return cachedBank;
}
