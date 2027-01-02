/**
 * 石に彫った字。平らな面に、彫った底の暗い形と、光を受けるふちの細い形を重ねて置く。まんなかが原点で、+z を向く。
 * 縦書きは `down`。行は、横書きなら上から下、縦書きなら右から左へ並ぶ。
 */
import * as T from "three";
import { meshOf, raised, solid } from "../src/algorithms/solid";
import { carved, type Setting } from "../src/algorithms/writing";
import { lettersFor } from "../src/parts/writing/load";
import { shapeOf } from "./counting/kit";

type Asked = Pick<Setting, "type" | "high"> & {
	rows: readonly string[];
	down?: boolean;
	/** 行から行まで。字の高さを1とする。 */
	apart?: number;
	/** 石の色と、彫った底の暗さ（0〜1）。 */
	stone: T.ColorRepresentation;
	dark?: number;
	/** 右から左へ書く、昔の横書き。 */
	old?: boolean;
};
export async function engraved({
	rows,
	type,
	high,
	down = false,
	apart = 1.4,
	stone,
	dark = 0.66,
	old = false,
}: Asked) {
	const letters = await lettersFor("neat", rows.join(""));
	const root = new T.Group();
	const [deep, edge] = [solid(), solid()];
	for (const [i, row] of rows.entries()) {
		const words = old ? [...row].toReversed().join("") : row;
		const off = ((rows.length - 1) / 2 - i) * high * apart;
		for (const { drawings } of carved(
			{ words, type, high, most: high * row.length * 1.4, down },
			letters,
		))
			for (const drawing of drawings)
				for (const [out, by, z] of [
					[edge, high * 0.016, 0.0004],
					[deep, 0, 0.0009],
				] as const)
					raised(
						out,
						drawing.map((ring) =>
							ring.map(([x, y]) => [
								x + (down ? off : 0) + by,
								y + (down ? 0 : off) - by,
							]),
						),
						[z, z + 0.0003],
						{ flush: true },
					);
	}
	const paint = (shape: typeof deep, by: number) => {
		const mesh = new T.Mesh(
			shapeOf(meshOf(shape)),
			new T.MeshStandardMaterial({
				color: new T.Color(stone).multiplyScalar(by),
				roughness: 0.95,
			}),
		);
		mesh.receiveShadow = true;
		root.add(mesh);
	};
	paint(edge, 1.35);
	paint(deep, 1 - dark);
	return root;
}
