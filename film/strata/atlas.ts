/** 北へ長くつづく山なみと、東の平野と、海。上から見た、立体の地図。x が東、-z が北。 */
import * as T from "three";
import { mesh, rough, skinned, soft, type V3, woven } from "./kit";
import { airs, setOf } from "./set";
import { mix } from "../ease";

const [WIDE, HIGH] = [30, 20];
const rangeAt = (z: number) => -6.4 - 0.16 * z + 0.9 * Math.sin(z * 0.42);
const coastAt = (z: number) =>
	9.2 + 1.1 * Math.sin(z * 0.5 + 1) + 0.6 * Math.sin(z * 1.3);
function heightAt(x: number, z: number) {
	const d = x - rangeAt(z);
	const steep = soft(1.9, -0.6, d);
	const ridge = 1 - Math.abs(2 * rough(x * 0.9, z * 0.62) - 1);
	const west = 1 - 0.5 * soft(-2, -9, d);
	return (
		2.1 * steep * west * (0.3 + 0.85 * ridge ** 1.6) +
		0.05 * rough(x, z) -
		0.3 * soft(-0.3, 0.8, x - coastAt(z))
	);
}
/** 山なみの東のふちの、北への位置 z での場所。 */
export const onRange = (z: number): V3 => {
	const x = rangeAt(z) + 1.05;
	return [x, heightAt(x, z), z];
};
export function atlas() {
	const place = setOf({ ...airs.void, from: [0.75, 0.55, 0.35] });
	place.scene.add(
		mesh(
			woven(260, 180, (u, v) => {
				const [x, z] = [
					mix(-WIDE / 2, WIDE / 2, u),
					mix(HIGH / 2, -HIGH / 2, v),
				];
				return [x, heightAt(x, z), z];
			}),
			skinned({
				color: "#ffffff",
				bump: 0.06,
				side: T.DoubleSide,
				paint: `float g=f3(p*1.1);float d=f3(p*6.);vec3 plain=mix(vec3(.45,.40,.225),vec3(.36,.37,.20),g)*(.8+.4*d);vec3 rock=mix(vec3(.30,.31,.19),vec3(.44,.35,.25),smoothstep(.3,1.5,p.y))*(.62+.7*d);c=mix(plain,rock,smoothstep(.12,.42,p.y));c=mix(c,vec3(.58,.50,.36),smoothstep(-.02,-.1,p.y));
float river=abs(p.z+1.4+.9*sin(p.x*.6)+.3*sin(p.x*1.7));c=mix(c,vec3(.50,.375,.19),(1.-smoothstep(.05,.09,river))*smoothstep(.3,.1,p.y));b=g+d;`,
			}),
		),
	);
	const sea = new T.Mesh(
		new T.PlaneGeometry(WIDE, HIGH).rotateX(-Math.PI / 2).translate(0, -0.1, 0),
		skinned({
			color: "#47788c",
			roughness: 0.3,
			bump: 0.02,
			paint: `float g=f3(p*1.6);c*=.8+.4*g;b=g;`,
		}),
	);
	place.scene.add(sea);
	return place;
}
