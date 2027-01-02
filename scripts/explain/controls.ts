export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as T;
export const button = (id: string) => el<HTMLButtonElement>(id);
export const range = (id: string) => el<HTMLInputElement>(id);
export const pressed = (b: Element, v: boolean) =>
	b.setAttribute("aria-pressed", String(v));

export const subjects = {
	drive: {
		title: "4輪ラジコンの走行",
		q: "4輪ラジコンを直進させると、どこまで進む？",
	},
	sky: { title: "地軸と季節", q: "北半球が夏のとき、南半球が冬なのはなぜ？" },
	town: { title: "七つの橋", q: "七つの橋を、一度ずつ全部渡れる？" },
	gears: {
		title: "歯車と繰り上がり",
		q: "999 に 1 を足すと、どうして全部の歯車が動くの？",
	},
};
