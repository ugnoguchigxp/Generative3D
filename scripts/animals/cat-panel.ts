import type { AskedAnimal, SettledAnimal } from "../../src/animals/asked";
import {
	catGestures,
	catGesture,
	type CatGesture,
} from "../../src/animals/cat-motion";
import {
	catBreeds,
	catControls,
	catMin,
	catDialNames,
	catMarkings,
	type CatOptions,
} from "../../src/animals/cats";
import type { MotionFrame } from "../../src/animals/motion";

export function catPanel(
	update: (patch: AskedAnimal, fit?: boolean) => void,
	view: (yaw?: number) => void,
	stand: () => void,
) {
	const panel = document.getElementById("cat-panel")!;
	const breed = document.getElementById("cat-breed") as HTMLSelectElement;
	const marking = document.getElementById("cat-marking") as HTMLSelectElement;
	const editor = document.getElementById("cat-editor")!;
	const sliders = document.getElementById("cat-dials")!;
	const eyeColour = document.getElementById("cat-iris") as HTMLInputElement;
	const noseColour = document.getElementById(
		"cat-nose-colour",
	) as HTMLInputElement;
	const seed = document.getElementById("cat-seed") as HTMLInputElement;
	let cat: CatOptions | undefined;
	let gesture: CatGesture | undefined,
		elapsed = 0,
		paused = false;
	let angle: number | undefined;
	const time = document.getElementById("cat-time") as HTMLInputElement;
	const play = document.getElementById("cat-pause")!;
	const group = document.getElementById("cat-gestures")!;
	function buttons() {
		for (const b of group.querySelectorAll("button")) {
			const active = b.value === (gesture ?? "");
			b.setAttribute("aria-pressed", String(active));
			b.classList.toggle("active", active);
		}
		time.disabled = !gesture;
		time.valueAsNumber = elapsed;
		play.textContent = paused ? "再開" : "一時停止";
	}
	function clear() {
		gesture = undefined;
		elapsed = 0;
		paused = false;
		buttons();
	}
	function edit(changes: Partial<CatOptions>, fit = false) {
		if (!cat) return;
		cat = { ...cat, ...changes };
		update({ cat }, fit);
	}
	for (const [id, item] of Object.entries(catBreeds))
		breed.add(new Option(item.label, id));
	for (const [id, label] of Object.entries(catMarkings))
		marking.add(new Option(label, id));
	breed.onchange = () => {
		const key = breed.value as CatOptions["breed"];
		clear();
		update(
			{
				cat: key ? { breed: key } : undefined,
				shoulderHeight: undefined,
				look: undefined,
				tail: undefined,
				coat: undefined,
				dials: {},
				mixAmount: 0,
				mixWith: undefined,
			},
			true,
		);
	};
	marking.onchange = () =>
		edit({ marking: marking.value as CatOptions["marking"] }, true);
	const heading = {
		forehead: "鼻筋と輪郭",
		eyeDepth: "目",
		browStripes: "毛柄と毛先",
		socks: "足先の白",
	} as const;
	for (const name of catDialNames) {
		if (name in heading) {
			const title = document.createElement("h2");
			title.textContent = heading[name as keyof typeof heading];
			sliders.appendChild(title);
		}
		const lab = document.createElement("label");
		const input = document.createElement("input");
		const title = document.createElement("span");
		const value = document.createElement("output");
		title.textContent = catControls[name];
		input.id = "cat-" + name;
		input.type = "range";
		input.min = String(catMin(name));
		input.max = "1";
		input.step = "0.01";
		input.oninput = () => {
			value.value = input.value;
			edit({ [name]: input.valueAsNumber });
		};
		lab.append(title, input, value);
		sliders.appendChild(lab);
	}
	eyeColour.oninput = () => update({ look: { eyeColour: eyeColour.value } });
	noseColour.oninput = () => update({ look: { noseColour: noseColour.value } });
	seed.onchange = () =>
		update({ seed: Math.max(0, Math.floor(seed.valueAsNumber || 0)) });
	for (const b of panel.querySelectorAll<HTMLButtonElement>("[data-yaw]")) {
		b.onclick = () => {
			angle = b.dataset.yaw === "" ? undefined : Number(b.dataset.yaw);
			view(angle);
		};
	}
	for (const [name, label] of Object.entries({ "": "静止", ...catGestures })) {
		const button = document.createElement("button");
		button.value = name;
		button.className = "chip";
		button.textContent = label;
		button.onclick = () => {
			clear();
			if (name) gesture = name as CatGesture;
			else stand();
			buttons();
		};
		group.appendChild(button);
	}
	time.oninput = () => {
		elapsed = time.valueAsNumber;
		paused = true;
		buttons();
	};
	play.onclick = () => {
		paused = !paused;
		buttons();
	};
	return {
		clear,
		sync(state: AskedAnimal, s: SettledAnimal) {
			panel.hidden = s.species !== "cat";
			cat = state.cat;
			breed.value = cat?.breed ?? "";
			editor.hidden = !s.cat;
			document.getElementById("generic-pattern")!.hidden = !!s.cat;
			if (!s.cat) {
				if (panel.hidden) angle = undefined;
				clear();
				return;
			}
			marking.value = s.cat.marking;
			eyeColour.value = s.look.eyeColour;
			noseColour.value = s.look.noseColour;
			seed.value = String(s.seed);
			for (const key of catDialNames) {
				const input = document.getElementById("cat-" + key) as HTMLInputElement;
				input.value = String(s.cat[key]);
				input.nextElementSibling!.textContent = input.value;
			}
			buttons();
		},
		refit() {
			if (angle !== undefined) view(angle);
		},
		get paused() {
			return paused;
		},
		get portrait() {
			return angle !== undefined;
		},
		frame(frame: MotionFrame, dt: number, still: boolean) {
			if (!cat) return frame;
			if (gesture && !paused) {
				elapsed = (elapsed + dt) % 3;
				time.valueAsNumber = elapsed;
			}
			const pose = still ? { rotations: {}, rootOffsetY: 0 } : frame;
			return gesture ? catGesture(pose, gesture, elapsed) : pose;
		},
	};
}
