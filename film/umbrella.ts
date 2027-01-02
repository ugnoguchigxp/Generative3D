/** 映像で開く傘。形は物の関数（src/things/umbrella.ts）のまま。原点は、にぎる所。柄が +y。 */
import * as T from "three";
import { umbrella } from "../src/things/umbrella";
import { shifting } from "./shifting";

type Asked = Omit<NonNullable<Parameters<typeof umbrella>[0]>, "open">;
type V3 = readonly [number, number, number];
const isCloth = ({ name }: { name: string }) =>
	name === "cloth" || name === "trim";

export function openingUmbrella(values: Asked = {}) {
	const whole = umbrella({ ...values, open: 1 });
	const [, grip] = whole.grips!.one!.palm;
	const heights = whole.parts
		.filter(isCloth)
		.flatMap(({ shape: { position } }) =>
			Array.from(position).filter((_, i) => i % 3 === 1),
		)
		.map((y) => y - grip);
	/** 開いた布の、にぎる所からの高さ。裾と、いちばん高い所。 */
	const [low, high] = [
		heights.reduce((a, b) => Math.min(a, b)),
		heights.reduce((a, b) => Math.max(a, b)),
	];
	const round = whole.size[0] / 2;
	const it = shifting(umbrella, { ...values, open: 0 }, grip);
	const { object } = it;
	const cloth = it.parts.filter(isCloth);
	let now = 0;
	const [spot, near] = [new T.Vector3(), new T.Vector3()];
	return {
		object,
		low,
		high,
		round,
		/** 0で、たたんだ傘。1で、開いた傘。 */
		open(u: number) {
			if (u === now) return;
			now = u;
			it.shift({ ...values, open: u });
		},
		/** 布の下の、雨の落ちない所。舞台の `standing` の `shelter` に渡す。たたんでいれば無い。 */
		shelter(): { at: V3; round: number } | undefined {
			if (!object.visible || now < 0.5) return undefined;
			object.updateMatrixWorld(true);
			const { x, y, z } = object.localToWorld(spot.set(0, low, 0));
			return { at: [x, y, z], round: round * now };
		},
		/** 布から、その玉（頭など）の表までの、いちばん近い所。0より小さければ、布が玉に入っている。 */
		clear(at: V3, ball: number) {
			object.updateMatrixWorld(true);
			let least = Infinity;
			spot.set(...at);
			for (const mesh of cloth) {
				const own = mesh.geometry.getAttribute("position");
				for (let i = 0; i < own.count; i++)
					least = Math.min(
						least,
						mesh
							.localToWorld(near.fromBufferAttribute(own, i))
							.distanceTo(spot),
					);
			}
			return least - ball;
		},
		dispose: it.dispose,
	};
}
