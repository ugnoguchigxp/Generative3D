/** Inspect the stage cut on the existing walk. The rehearsal uses the theatre's own renderer. */
import {
	Group,
	Mesh,
	MeshBasicMaterial,
	RingGeometry,
	Vector3,
	type Material,
	type PerspectiveCamera,
	type Scene,
} from "three";
import { castlePlan, castleSite } from "../../src/stages/japanese-castle/plan";
import { castleFloor } from "../../src/stages/japanese-castle/floor";
import {
	castleDoors,
	foreground,
} from "../../src/stages/japanese-castle/build";
import { builtGeometry } from "../../src/parts/grounds/shape";
import { initial } from "./input";

export function staging(scene: Scene, material: Material, refresh: () => void) {
	const select = document.querySelector<HTMLSelectElement>("#placement")!;
	const view = document.querySelector<HTMLSelectElement>("#framing")!;
	const slider = document.querySelector<HTMLInputElement>("#track")!;
	const open = document.querySelector<HTMLInputElement>("#openGate")!;
	const marks = document.querySelector<HTMLInputElement>("#marks")!;
	const tools = document.getElementById("stageTools")!;
	const atGate = document.getElementById("gateSettings")!;
	const onTrack = document.getElementById("followSettings")!;
	const save = document.getElementById("saveStage")!;
	const door = castleDoors(material, 0);
	const hinges = new Group();
	for (const leaf of door.moving) {
		leaf.castShadow = leaf.receiveShadow = true;
		hinges.add(leaf);
	}
	const frame = new Group(),
		spots = new Group();
	frame.add(spots);
	scene.add(hinges, frame);
	const ring = new RingGeometry(0.235, 0.29, 40).rotateX(-Math.PI / 2);
	for (const id of Object.keys(castlePlan.marks)) {
		const colour =
			id === "castle-host" || id === "castle-guest" ? 0xb95736 : 0x36726a;
		const o = new Mesh(ring, new MeshBasicMaterial({ color: colour }));
		o.name = id;
		spots.add(o);
	}
	for (const [name, shot] of Object.entries(castlePlan.shots)) {
		const choice = document.createElement("option");
		choice.value = name;
		choice.textContent = shot.means;
		view.append(choice);
	}
	const follow = document.createElement("option");
	follow.value = "follow";
	follow.textContent = "登城路を追う";
	view.append(follow);
	let last = "",
		json = "",
		file = "";
	let detail: Mesh | undefined;
	let floor: ReturnType<typeof castleFloor>;
	const changed = () => {
		last = "";
		slider.value = "0";
		refresh();
	};
	select.onchange = changed;
	view.onchange = refresh;
	marks.onchange = open.onchange = slider.oninput = refresh;
	save.onclick = () => {
		const link = document.createElement("a");
		link.href = URL.createObjectURL(
			new Blob([json], { type: "application/json" }),
		);
		link.download = file;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	};
	return {
		enabled: () => !!select.value,
		reset() {
			select.value = "";
			view.value = "wide";
			slider.value = "0";
			open.checked = false;
			marks.checked = true;
		},
		close() {
			select.options[0]!.text = "撮影場所を選ぶ";
			select.value = "";
			tools.hidden = true;
			frame.visible = false;
			door.open(1);
		},
		gate(at: readonly [number, number, number]) {
			hinges.position.set(...at);
			last = "";
		},
		show(
			camera: PerspectiveCamera,
			target: Vector3,
			values: Record<string, string | number>,
			land: Mesh[],
		) {
			select.options[0]!.text = "全景・散策に戻る";
			const place = select.value;
			const chosen = { ...values, place };
			const site = castleSite(chosen);
			const plan = castlePlan.as!(chosen);
			const name = site.style + "-" + place;
			file = name + ".json";
			json = JSON.stringify(
				{ [name]: { like: "japanese-castle", values: chosen } },
				null,
				2,
			);
			const tracking = view.value === "follow";
			tools.hidden = false;
			atGate.hidden = !site.gate;
			onTrack.hidden = !tracking;
			door.open(!site.gate || open.checked ? 1 : 0);
			spots.visible = marks.checked;
			frame.visible = true;
			if (json !== last) {
				frame.position.set(...site.at);
				frame.rotation.y = site.turn;
				floor = castleFloor(
					site,
					land.map(({ geometry: g }) => ({
						position: g.getAttribute("position").array,
						index: g.index!.array,
					})),
				);
				for (const marker of spots.children) {
					const [x, z] = plan.marks[marker.name]!.at;
					marker.position.set(x, floor(x, z) + 0.022, z);
				}
				if (detail) {
					frame.remove(detail);
					detail.geometry.dispose();
				}
				const { shape } = foreground(site, floor, initial.seed);
				detail = new Mesh(
					builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]),
					material,
				);
				detail.castShadow = detail.receiveShadow = true;
				frame.add(detail);
				last = json;
			}
			if (tracking) {
				const end = site.gate && !open.checked ? -2.6 : site.end;
				const z = 2.95 + ((end - 2.95) * slider.valueAsNumber) / 100;
				const level = (z: number) =>
					site.flight
						? site.flight.rise *
							Math.max(
								0,
								Math.min(1, (-z - site.flight.foot) / site.flight.run),
							)
						: 0;
				const side = site.gate ? 0.6 : 0.3;
				camera.position.set(side, level(z + 2.7) + 1.65, z + 2.7);
				target.set(0, level(z) + 1.13, z);
				camera.fov = 48;
			} else {
				const shot = plan.shots[view.value]!;
				camera.position.set(...shot.eye);
				target.set(...shot.to);
				camera.fov = shot.fov;
			}
			frame.localToWorld(camera.position);
			frame.localToWorld(target);
			camera.lookAt(target);
		},
	};
}
