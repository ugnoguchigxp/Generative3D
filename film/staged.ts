/**
 * 共通の舞台（src/stages/ の部屋、通り、公園など）を、映像の一つの場所にする。人と物は作品の座標のまま置き、写す時だけ舞台の
 * 向きへまわす。カメラと札は ./strata の物をそのまま使える。舞台は、載せた物の材質に自分の光を組み込むので、ここに置いた人や
 * 物を、ほかの場所と使い回さない。
 */
import * as T from "three";
import type { Shine } from "../src/parts/shine";
import type { Hour } from "../src/play";
import type { Bulk, MakeStage, Standing } from "../src/player/drawn";
import type { companyOf } from "./company";
import type { Lens } from "./strata/set";
import type { Pen, V3, View } from "./strata/kit";

type Company<R extends string> = Awaited<ReturnType<typeof companyOf<R>>>;
type Asked = {
	name: string;
	values?: Readonly<Record<string, number | string>>;
	seed?: number;
	/** 写す空（時刻と天気）の全部。 */
	hours: readonly Hour[];
	/** この場所の原点が、舞台のどこにあり、どれだけ左へまわっているか。 */
	at?: V3;
	turn?: number;
};
export async function staged<Role extends string>(
	renderer: T.WebGLRenderer,
	make: MakeStage,
	/** ここに立つ人たち。人の出ない場所では渡さない。 */
	crew: Company<Role> | undefined,
	{ name, values, seed = 7, hours, at = [0, 0, 0], turn = 0 }: Asked,
) {
	const stage = make(renderer, { seed, name, ...(values && { values }) });
	const size = renderer.getSize(new T.Vector2());
	stage.resize(size.x, size.y, renderer.getPixelRatio());
	await stage.prepare(undefined, hours);
	// 舞台は、影を自分の時だけ作り直す設定を残す。ほかの場所の影が作られず、影を受ける物が消えるので、戻す。
	renderer.shadowMap.autoUpdate = true;
	const frame = new T.Matrix4().makeRotationY(turn).setPosition(...at);
	const spot = new T.Vector3();
	const on = (p: V3): V3 =>
		spot
			.set(...p)
			.applyMatrix4(frame)
			.toArray();
	const framed = (it: Bulk): Bulk => ({
		...it,
		from: on(it.from),
		to: on(it.to),
	});
	const laid = new Map<T.Object3D, readonly Bulk[]>();
	const roles = new Set<Role>();
	let hour = hours[0]!;
	let lamps: number | undefined;
	let shines: readonly Shine[] = [];
	return {
		stage,
		/** 物を置く。`bulks` は、足もとの陰を作るかさ。 */
		add(object: T.Object3D, bulks: readonly Bulk[] = []) {
			laid.set(object, bulks);
			stage.actors.add(object);
		},
		/** この画に立つ人。 */
		stand(who: readonly Role[]) {
			roles.clear();
			for (const role of who) {
				roles.add(role);
				stage.actors.add(crew!.person(role).actor.object);
			}
		},
		/** 空と、灯りの強さと、足す光。 */
		sky(next: Hour, lit?: number, more: readonly Shine[] = []) {
			hour = next;
			lamps = lit;
			shines = more.map((it) => ({ ...it, at: on(it.at) }));
		},
		/** 一枚を撮る。 */
		picture(c: Pen, lens: Lens, view: View, second: number, near = 0.05) {
			lens.aim(view, near);
			const people = [...roles].map((role) => crew!.person(role).actor);
			const all = [...laid.keys(), ...people.map((it) => it.object)].map(
				(object) => ({
					object,
					own: object.matrix.clone(),
					auto: object.matrixAutoUpdate,
				}),
			);
			const there: Standing[] = [
				...people.map((it) => {
					const head = it.head();
					return {
						object: it.object,
						bulks: it.bulks().map(framed),
						head: { ...head, at: on(head.at) },
					};
				}),
				...[...laid]
					.filter(([{ visible }]) => visible)
					.map(([object, bulks]) => ({ object, bulks: bulks.map(framed) })),
			];
			for (const { object, auto } of all) {
				if (auto) object.updateMatrix();
				object.matrix.premultiply(frame);
				object.matrixAutoUpdate = false;
				object.matrixWorldNeedsUpdate = true;
			}
			const { eye, to, fov } = view;
			stage.draw(
				{ eye: on(eye), to: on(to), fov, near },
				second,
				hour,
				there,
				lamps === undefined ? undefined : new Map([["lamps", lamps]]),
				shines,
			);
			c.drawImage(renderer.domElement, 0, 0, 1920, 1080);
			for (const { object, own, auto } of all) {
				object.matrix.copy(own);
				object.matrixAutoUpdate = auto;
			}
			renderer.shadowMap.autoUpdate = true;
		},
		dispose: () => stage.dispose(),
	};
}
