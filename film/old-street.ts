/**
 * 町家の通り。店先の戸を一枚ずつ閉めたり開けたりできる。形は src/algorithms/edo の通りと同じ。
 * 通りは x に沿い、道のまんなかが z=0。`setOf` の場所にそのまま置ける。
 */
import * as T from "three";
import { edoStreet, type EdoValues, type Shop } from "../src/algorithms/edo";
import { point } from "../src/algorithms/house/pieces";
import { edoModels, edoRow } from "../src/places/edo/scene";
import { shopSigns } from "../src/places/edo/finish";
import { clamp, ease } from "./ease";

const assets = {
	"edo-paper": new URL(
		"../src/parts/edo/assets/edo-paper.glb",
		import.meta.url,
	),
	"edo-silk": new URL("../src/parts/edo/assets/edo-silk.glb", import.meta.url),
	"edo-pail": new URL("../src/parts/edo/assets/edo-pail.glb", import.meta.url),
	"edo-bucket": new URL(
		"../src/parts/edo/assets/edo-bucket.glb",
		import.meta.url,
	),
	"edo-lantern": new URL(
		"../src/parts/edo/assets/edo-lantern.glb",
		import.meta.url,
	),
};
let loaded: ReturnType<typeof edoModels> | undefined;
async function load() {
	const names = Object.keys(assets) as (keyof typeof assets)[];
	const files = {} as Record<keyof typeof assets, ArrayBuffer>;
	await Promise.all(
		names.map(async (name) => {
			files[name] = await (await fetch(assets[name])).arrayBuffer();
		}),
	);
	return edoModels(files);
}
/** 雨戸一枚の、たての板と横の桟。 */
function board(wide: number, high: number) {
	const c = document.createElement("canvas");
	[c.width, c.height] = [128, 256];
	const g = c.getContext("2d")!;
	for (let i = 0; i < 5; i++) {
		g.fillStyle = `hsl(28 24% ${30 + ((i * 37) % 11)}%)`;
		g.fillRect(i * 25.6, 0, 25, 256);
		g.fillStyle = "rgba(30,18,10,.12)";
		for (let k = 0; k < 9; k++)
			g.fillRect(i * 25.6 + ((k * 53) % 22), (k * 71) % 190, 1.2, 66);
	}
	g.fillStyle = "#463424";
	for (const y of [6, 84, 164, 240]) g.fillRect(0, y, 128, 9);
	const map = new T.CanvasTexture(c);
	map.colorSpace = T.SRGBColorSpace;
	return {
		shape: new T.BoxGeometry(wide, high, 0.035),
		stuff: new T.MeshStandardMaterial({ map, roughness: 0.92 }),
	};
}
export async function oldStreet(asked: Partial<EdoValues> = {}, seed = 5) {
	const models = await (loaded ??= load());
	const plan = edoStreet(asked, seed);
	const signs = shopSigns();
	const row = edoRow(plan, models, signs, undefined, "both");
	while (!row.prepare()) {
		// 通りの家を、全部つくる。
	}
	const object = new T.Group();
	object.add(row.buildings);
	const WIDE = 0.92;
	const HIGH = 2.2;
	const { shape, stuff } = board(WIDE, HIGH);
	/** 店ごとの、戸の場所。`front` は店先のまんなか、`out` は道の方。 */
	const shops = plan.lots
		.filter((lot) => !lot.landmark)
		.flatMap((lot) =>
			lot.shops
				.filter((shop: Shop) => shop.trade !== "closed")
				.map((shop) => {
					const front = new T.Vector3(...point(lot.f, [shop.x, 0, 0.46]));
					const beyond = new T.Vector3(...point(lot.f, [shop.x, 0, 1.46]));
					const across = new T.Vector3(...point(lot.f, [shop.x + 1, 0, 0.46]));
					return {
						front,
						out: beyond.sub(front).normalize(),
						along: across.sub(front).normalize(),
						wide: shop.wide - 0.16,
						trade: shop.trade,
					};
				}),
		)
		.sort((a, b) => a.front.x - b.front.x);
	const leaves = shops.map((it) => {
		const many = Math.ceil(it.wide / WIDE);
		return Array.from({ length: many }, (_, i) => {
			const leaf = new T.Mesh(shape, stuff);
			leaf.castShadow = leaf.receiveShadow = true;
			leaf.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), it.out);
			object.add(leaf);
			return { leaf, i, many };
		});
	});
	return {
		object,
		shops,
		/** 店 `i` の戸が、どれだけ閉まっているか。0で開け放し、1で全部閉まる。戸は一枚ずつ左から出てくる。 */
		shut(i: number, much: number) {
			const it = shops[i]!;
			for (const { leaf, i: k, many } of leaves[i]!) {
				const u = ease(clamp(much * many - (many - 1 - k)), 0, 1);
				const home = -it.wide / 2 + WIDE / 2;
				const place = home + (k * (it.wide - WIDE)) / Math.max(1, many - 1);
				leaf.visible = u > 0;
				leaf.position
					.copy(it.front)
					.addScaledVector(it.along, home + (place - home) * u)
					.addScaledVector(it.out, 0.01 + (k % 2) * 0.04)
					.setY(HIGH / 2 + 0.03);
			}
		},
		/** 見る人の場所。遠い品物を軽い形にする。 */
		seen: (eye: T.Vector3) => row.update(eye, true),
		dispose() {
			row.dispose();
			signs.dispose();
			shape.dispose();
			stuff.map?.dispose();
			stuff.dispose();
		},
	};
}
