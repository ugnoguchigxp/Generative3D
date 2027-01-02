import * as T from "three";
import { art, type Craft, group, lens } from "../workshop";
import { surround } from "./frame";
import { type Finishes, hall } from "./hall";

// Centre and height of a detail, measured on the original from the top left.
type Detail = [plate: number, x: number, y: number, height: number];

/** Three framed details between the common poster's lettering and the subtitles. */
export function titleWall(
	k: Craft,
	f: Finishes,
	photos: HTMLImageElement[],
	camera: T.PerspectiveCamera,
	wall: number,
	details: [Detail, Detail, Detail],
) {
	const scene = hall(k, f, wall, 1);
	const px = 3.55 / 1080;
	const eyeX = -0.85;
	const eyeY = 2.23;
	const distance = (540 * px) / Math.tan((17 * Math.PI) / 180);
	const maps = details.map(([plate, x, y, height], i) => {
		const photo = photos[plate - 1]!;
		const w = (i === 1 ? 432 : 304) * px;
		const h = (i === 1 ? 364 : 370) * px;
		const centre = 1261 + (i - 1) * 433;
		const panel = group(scene, eyeX + (centre - 960) * px, eyeY - 114 * px);
		const ink = art(photo);
		const width = (height * w * photo.naturalHeight) / (h * photo.naturalWidth);
		const map = ink.map!;
		map.repeat.set(width, height);
		map.offset.set(x - width / 2, 1 - y - height / 2);
		k.mesh(panel, new T.PlaneGeometry(w, h), ink, 0, 0, 0);
		surround(k, f, panel, w, h, false, false);
		return map;
	});
	return {
		scene,
		aim(time: number) {
			const z = distance * (1.015 - 0.03 * (time / 5));
			camera.near = 0.02;
			lens(camera, [eyeX, eyeY, z], [eyeX, eyeY, 0], 34);
			return 0;
		},
		leave() {
			for (const map of maps) {
				map.dispose();
				map.needsUpdate = true;
			}
		},
	};
}
