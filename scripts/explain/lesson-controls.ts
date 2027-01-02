import {
	latName,
	seasons,
	observe,
	elevation,
	clock,
} from "../../src/explain/models/seasons";
import {
	paths,
	place,
	places,
	pairs,
	pairName,
	routeName,
} from "../../src/explain/models/bridges";
import type { Op } from "../../src/explain/core/protocol";
import type { Model } from "./requests";

import { el, button, range, pressed, subjects } from "./controls";
const select = (id: string) => el<HTMLSelectElement>(id);
export function opening(m: Model) {
	if (m.topic !== "sky") return undefined;
	return {
		answer:
			"地軸が傾いているため、夏至のころは北半球に高い角度から日が差し、昼も長くなります。南半球では太陽が低く、昼も短いため、地面が受け取る光が少なくなります。",
		rows: [m.lat, -m.lat].map((lat) => {
			const a = observe({ ...m, lat });
			return {
				name: latName(lat),
				value: elevation(a.noon),
				day: "昼 " + clock(a.daylight).replace(":", "時間") + "分",
			};
		}),
	};
}
export function suggestions(m: Model) {
	switch (m.topic) {
		case "drive":
			return [
				m.friction === "0.8" ? "摩擦係数を0.35にして" : "摩擦係数を0.8にして",
				m.direction === "left" ? "右折して" : "左折して",
				"再生して",
			];
		case "sky":
			return [
				m.tilt ? "地軸をまっすぐに" : "傾きを23.44度に",
				m.lat >= 0 ? "南緯35度では？" : "北緯35度では？",
				m.ground ? "宇宙から見る" : "地上から見る",
				"半年後は？",
			];
		case "town":
			return m.links.length === 7
				? [
						m.selected ? "この橋を外して" : "中央の橋を外して",
						"北岸と南岸をつなぐ",
						"なぜ渡れない？",
					]
				: [
						"元の七本に戻す",
						paths(m).route.length ? "歩いてみて" : "どこから出発できる？",
					];
		case "gears":
			return [
				m.claw ? "爪を外して" : "爪を付けて",
				"再生して",
				m.number === 19 ? "999では？" : "19では？",
			];
	}
}
export function meter(id: string, n: number) {
	const b = range(id);
	b.value = String(n);
	b.style.setProperty(
		"--p",
		(100 * (Number(b.value) - Number(b.min))) /
			(Number(b.max) - Number(b.min)) +
			"%",
	);
}

export function settings(m: Model, comparing: boolean) {
	el("subject").textContent = subjects[m.topic].title;
	el("views").hidden = el("stamp").hidden = m.topic !== "sky" || comparing;
	el("sunControls").hidden = m.topic !== "sky";
	el("townControls").hidden = m.topic !== "town";
	el("gearControls").hidden = m.topic !== "gears";
	el("driveControls").hidden = m.topic !== "drive";
	el("model").style.cursor = m.topic === "town" ? "pointer" : "default";
	switch (m.topic) {
		case "drive": {
			for (const key of ["direction", "friction"] as const) {
				for (const b of el(key).querySelectorAll("button"))
					pressed(b, b.value === m[key]);
			}
			el("note").textContent =
				"MuJoCoで計算した1 kgの仮想車両です。破線はこれから通る経路、橙の線はカメラの向きです。";
			break;
		}
		case "sky": {
			pressed(button("ground"), m.ground);
			pressed(button("globe"), !m.ground);
			el("stamp").textContent =
				seasons[m.phase / 90] + "　•　" + (3 + m.phase / 30) + "月";
			Array.from(el("quarters").children).forEach((b, i) =>
				pressed(b, i * 90 === m.phase),
			);
			meter("tilt", m.tilt);
			meter("lat", m.lat);
			el("location").textContent = latName(m.lat);
			el("angle").textContent = m.tilt + "°";
			el("note").textContent = m.ground
				? "太陽高度の模式図。方角は表していません。時刻は現地の太陽時です。"
				: "北半球の季節区分・現地の太陽時。地球と太陽の大きさ、距離は模式的に表示。";
			break;
		}
		case "town": {
			select("edge").replaceChildren(
				new Option("橋を選ぶ", "none"),
				...m.links.map(
					(e) => new Option(e.id.toUpperCase() + " ・ " + e.name, e.id),
				),
			);
			select("edge").value = m.selected || "none";
			select("start").value = m.start ?? "auto";
			const added = m.links.find((e) => e.id === "h");
			if (added) select("ends").value = added.between;
			select("ends").disabled = m.links.length !== 7;
			button("remove").disabled = !m.selected || m.links.length !== 7;
			button("add").disabled = m.links.length !== 7;
			el("note").textContent =
				routeName(m) ||
				(m.links.length === 7
					? "地点の数字は接続する橋の本数。英字を選び、一本だけ外すか増やしてみましょう。"
					: "出発地点を自動にすると、可能な経路を表示します。");
			break;
		}
		case "gears": {
			range("number").value = String(m.number);
			pressed(button("clawOn"), m.claw);
			pressed(button("clawOff"), !m.claw);
			Array.from(el("samples").children).forEach((b) =>
				pressed(b, Number(b.textContent) === m.number),
			);
			el("note").textContent =
				"一の位を一目盛り進める計算機の模式図。再生位置を動かして、爪が左隣を押す瞬間を探してみましょう。";
		}
	}
}
export function wire(action: (op: Op, group?: symbol) => void) {
	for (const op of ["direction", "friction"])
		for (const b of el(op).querySelectorAll("button"))
			b.onclick = () => action({ op, value: b.value });
	for (const [i, b] of Array.from(el("quarters").children).entries())
		b.addEventListener("click", () => action({ op: "phase", value: i * 90 }));
	for (const value of ["globe", "ground"])
		button(value).onclick = () => action({ op: "view", value });
	for (const key of ["tilt", "lat"]) {
		const input = range(key);
		let group: symbol | undefined;
		input.oninput = () =>
			action({ op: key, value: Number(input.value) }, (group ??= Symbol()));
		input.onchange = () => {
			group = undefined;
		};
	}
	select("ends").replaceChildren(
		...pairs.map((p) => new Option(pairName(p), p)),
	);
	select("ends").value = "BC";
	select("start").replaceChildren(
		new Option("自動", "auto"),
		...places.map((p) => new Option(place[p], p)),
	);
	select("edge").onchange = () =>
		action({ op: "select", value: select("edge").value });
	select("start").onchange = () =>
		action({ op: "start", value: select("start").value });
	button("remove").onclick = () =>
		action({ op: "remove", value: select("edge").value });
	button("add").onclick = () =>
		action({ op: "add", value: select("ends").value });
	for (const [i, id] of ["clawOff", "clawOn"].entries())
		button(id).onclick = () => action({ op: "claw", value: i ? "on" : "off" });
	range("number").onchange = () =>
		action({ op: "number", value: range("number").valueAsNumber });
	for (const b of el("samples").children)
		b.addEventListener("click", () =>
			action({ op: "number", value: Number(b.textContent) }),
		);
}
