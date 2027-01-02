import { createSceneryClock } from "../src/parts/climate/clock";
import { createCourse } from "../src/themes/flight/course";
import { createFlightScene } from "../src/themes/flight/scene";
import { TILE } from "../src/parts/noise";
import { reefSite, SPAN } from "../src/themes/flight/reefs";

async function crossing() {
	const canvas = document.createElement("canvas");
	document.body.append(canvas);
	const seed = 7,
		scene = createFlightScene(canvas, seed);
	try {
		scene.resize(1920, 1080, 1);
		const sky = createSceneryClock();
		sky.environment({ time: "day", season: "summer", weather: "clear" });
		const day = sky.frame(0, 0, true, false);
		const pictures: { name: string; url: string; error: number }[] = [];
		for (const land of ["ocean", "archipelago"] as const) {
			await new Promise<void>((done, fail) =>
				scene.raise(
					done,
					() => fail(new Error(land + " could not be made")),
					land,
				),
			);
			const course = createCourse(land, seed);
			const frame = (name: string) => {
				scene.draw(land, course.pose(), day, course.flown / 60, true);
				pictures.push({
					name,
					url: canvas.toDataURL("image/webp", 0.94),
					error: canvas.getContext("webgl2")!.getError(),
				});
			};
			if (land === "ocean") {
				frame("ocean");
				continue;
			}
			let next = 0;
			for (let step = 0; step < 1000 && next < 6; step++) {
				const pose = course.pose();
				const x = pose.tile[0] * TILE + pose.x,
					z = pose.tile[1] * TILE + pose.z;
				const site = reefSite(Math.round(x / SPAN), Math.round(z / SPAN));
				if (
					site.index % 3 === Math.floor(next / 2) &&
					z - site.z <= (next % 2 ? 240 : 1700)
				) {
					frame(
						["twins", "channel", "atoll", "cays", "lagoon", "pass"][next++]!,
					);
				}
				course.step(0.25);
			}
		}
		return pictures;
	} finally {
		scene.dispose();
	}
}
declare global {
	interface Window {
		crossing: typeof crossing;
	}
}
window.crossing = crossing;
