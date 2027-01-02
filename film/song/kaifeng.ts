/** 都・開封の水路。川は東（+x）へ流れる。水は、川の泥でにごっている。 */
import * as T from "three";
import { capital } from "../../src/algorithms/grounds/capitals";
import { createCapitalPlace } from "../../src/places/capitals/scene";
import { createCapital, marketModels } from "../../src/parts/han-market/three";
import { distances } from "../../src/parts/models/read";
import type { dike } from "./dike";
import { cargo } from "./cargo";
import { mesh, skinned, type V3 } from "../strata/kit";
import { airs, setOf } from "../strata/set";

export const LEVEL = -1.4;
/** にごった水の面。 */
export function muddy(wide: number, deep: number, second: { value: number }) {
	const it = mesh(
		new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2),
		skinned({
			color: "#a1834f",
			roughness: 0.26,
			bump: 0.07,
			uniforms: { second },
			paint: `float w=length(fwidth(p));float k=1.-smoothstep(.1,1.,w);float a=f3(vec3(p.x*.4-second*.55,p.z*1.3,second*.15));float e=n3(vec3(p.x*1.7-second*1.3,p.z*5.,3.));c*=.74+.42*a;c=mix(c,vec3(.60,.52,.37),.4*smoothstep(.66,.9,e)*k);b=(a+.4*e)*k;`,
		}),
	);
	it.castShadow = false;
	return it;
}
type District = Pick<ReturnType<typeof dike>, "scene" | "neighborhood">;
export async function kaifeng(districts: District[]) {
	const place = setOf({ ...airs.day, fog: 0.004 });
	const stock = await marketModels();
	const city = capital({ city: "kaifeng" }, 41);
	const town = await createCapitalPlace({ town: city }, stock);
	// 都と同じ材料を使い、川の断面と畑の地面は各場面のものを残す。
	const outskirts = await Promise.all(
		districts.map(async ({ scene, neighborhood }) => {
			const buildings = await createCapital(
				{ ...neighborhood, h: city.h, blockLength: 0 },
				stock,
			);
			scene.add(buildings.group);
			buildings.view(new T.Vector3(8, 2, 0), false, false);
			return buildings;
		}),
	);
	const second = { value: 0 };
	const water = muddy(420, 58, second);
	water.position.y = LEVEL;
	const boats = [cargo("#8b6d48"), cargo("#7d6b52")];
	place.scene.add(town.group, water, ...boats.map((it) => it.root));
	return {
		...place,
		boats,
		groundAt: town.groundAt,
		/** 目の場所を決めた後で、近くの家だけを細かくする。 */
		ready(eye: V3, now: number) {
			second.value = now;
			town.view(new T.Vector3(...eye), false);
		},
		dispose() {
			for (const district of outskirts) district.dispose();
			town.dispose();
			for (const pieces of Object.values(stock))
				for (const d of distances) pieces[d].dispose();
		},
	};
}
