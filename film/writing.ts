/**
 * 字を書く人に持たせるペンと、その下の紙。手の動きは、共有の「書く」だけを使う（docs/play.md の `write` の `tripod`。
 * 親指と人さし指で軸をつまみ、中指に載せ、もう片方の手で紙のふちを押さえる）。手を自分で置いて作らない。
 */
import { Matrix4, type Object3D, Vector3 } from "three";
import { using } from "../src/acting/using";
import { lineAt } from "../src/acting/writing";
import { made } from "../scripts/play/made";
import type { PersonNow } from "../src/play";
import type { Around, PropDrawn } from "../src/player/drawn";
import { drawnBy } from "../src/props/made-drawn";

export { LINES } from "../src/acting/writing";
/** 四行を書いて手を引くまでの秒。始めと終わりの1秒ほどは、手が紙へ行って、戻る。 */
export const WRITES = 7.6;
/** 紙のまんなかの場所と、机の上の高さ。`since` は書き始めてからの秒。 */
export type Page = {
	at: readonly [number, number];
	high: number;
	yaw?: number;
	since: number;
	/** 右から左へ書く。 */
	leftward?: true;
	/** 紙のまんなかから見た、いまの筆先。縦書きのように、字の場所を作品が決める時に渡す。`since` は止めておいてよい。 */
	mark?: readonly [number, number, number];
};
const lies = ({ at: [x, z], high, yaw = 0 }: Page) => ({
	at: [x, z] as const,
	yaw,
	high,
	afloat: false,
});
const usedOn = (page: Page): NonNullable<PersonNow["use"]> => ({
	how: "write",
	grip: "tripod",
	...(page.leftward && { leftward: true }),
	...(page.mark && { mark: page.mark }),
	what: "pen",
	on: "page",
	since: page.since,
	long: WRITES,
	lies: lies(page),
});
/** いま何行目の、どこまで書けているか。字を、ペン先のあとに出すために読む。 */
export const linesBy = (page: Page) => lineAt(using(usedOn(page)).goes);

/**
 * `shaft` は、共有のペンの代わりに見せる軸。先は z = 0.1、軸は -z へ伸びる。紙の絵は、`page.at` をまんなかに、作品で置く。
 * `paper` は紙の幅と奥ゆき。空いた手が、そのふちを押さえる。
 */
export function writer(
	shaft?: Object3D,
	paper: { wide?: number; deep?: number } = {},
) {
	const pen = drawnBy(made.pen!.make)({ like: "quill", long: 0.2 });
	const sheet = drawnBy(made.letter!.make)({ says: "nothing", ...paper });
	const props: Record<string, PropDrawn> = { pen, page: sheet };
	const object = shaft ?? pen.object;
	object.matrixAutoUpdate = false;
	return {
		object,
		/** 人の姿勢に足す所。`since` が書く時間の外なら、同じ指でペンを持っている。 */
		now(page: Page): Partial<PersonNow> {
			const writes = page.since >= 0 && page.since < WRITES;
			return {
				holds: "pen",
				grip: "tripod",
				...(writes && { use: usedOn(page) }),
			};
		},
		/** 書く人の目が行く所。 */
		seen: ({ at: [x, z], high }: Page) => ({ page: new Vector3(x, high, z) }),
		around: {
			prop: (name) => props[name]!,
			lying: (name, { at: [x, z], yaw, high = 0 }) =>
				new Matrix4()
					.makeRotationY(yaw)
					.setPosition(x, high + props[name]!.lies, z),
		} satisfies Partial<Around>,
		/** 人を動かしたあとで、ペンを指のあいだへ運ぶ。 */
		held(actor: { hands(into: Matrix4): Matrix4 }) {
			object.matrix.copy(actor.hands(new Matrix4()));
			object.matrixWorldNeedsUpdate = true;
			object.visible = true;
		},
		dispose() {
			pen.dispose();
			sheet.dispose();
		},
	};
}
