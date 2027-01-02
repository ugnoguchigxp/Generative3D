/** 朱熹が、弟子に話す部屋。朱熹は -z の側で、こちらを向く。弟子は、机の左右。 */
import * as T from "three";
import { book, chair, openBook, table, TOP } from "./desk";
import { relic } from "../strata/shell";
import { airs, setOf } from "../strata/set";
import { chamber } from "./study";

export function school() {
	const place = setOf({
		...airs.day,
		low: "#cfd2c6",
		from: [0.55, 0.62, 0.95],
		sun: "#ffe4bd",
		power: 2.7,
		above: "#c9cdc6",
		below: "#a38e70",
		soft: 1.7,
		fog: 0,
	});
	const { scene } = place;
	const desk = table(1.36, 0.66, "#6d4c35");
	const seat = chair("#5a3b2a");
	seat.position.z = -0.62;
	const pages = openBook();
	pages.root.position.set(-0.32, TOP, -0.06);
	pages.root.rotation.y = Math.PI + 0.12;
	const pile = [0, 1, 2].map((k) => {
		const it = book("　", 0.03, ["#6f7466", "#7b6750", "#55616a"][k]);
		it.position.set(0.5, TOP + 0.032 * k, -0.12);
		it.rotation.y = 0.16 * k;
		return it;
	});
	const stone = relic();
	stone.scale.setScalar(0.86);
	// 弟子の後ろの壁。朱熹の側から見る時だけ出す。
	const behind = chamber(5.8, 7.2, 3, { x: 0.1, y: 1.6, wide: 1.8, high: 1.3 });
	behind.rotation.y = Math.PI;
	behind.position.z = -0.4;
	behind.visible = false;
	behind.traverse((it) => {
		it.castShadow = false;
	});
	const light = new T.PointLight("#ffe7c4", 2.2, 6, 1.4);
	light.position.set(0.2, 2.2, 1.6);
	scene.add(
		chamber(6, 4.8, 3, { x: 1.5, y: 1.6, wide: 1.6, high: 1.25 }),
		desk,
		seat,
		pages.root,
		...pile,
		stone,
		light,
		behind,
	);
	return { ...place, pages, stone, behind };
}
/** 暗やみの中の、本のページ一枚。 */
export function leaf() {
	const place = setOf({
		...airs.night,
		low: "#0c0f16",
		high: "#07090f",
		stars: 0,
		from: [-0.4, 0.8, 0.3],
		sun: "#ffdca8",
		power: 2.1,
		soft: 0.3,
	});
	const pages = openBook();
	place.scene.add(pages.root);
	return { ...place, pages };
}
