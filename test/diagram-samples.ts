import type { Diagram } from "../src/algorithms/diagram";

export const schedule = {
	kind: "gantt",
	title: "展示会の準備",
	columns: ["3/1", "3/2", "3/3", "3/4", "3/5", "3/6", "3/7", "3/8", "3/9"],
	rows: [
		{ id: "plan", label: "企画", bar: [1, 2] },
		{ id: "stand", label: "展示台を作る", bar: [3, 6], text: "50%" },
		{ id: "copy", label: "解説文を書く", bar: [3, 5] },
		{ id: "setup", label: "設営", bar: [7, 8] },
		{ id: "open", label: "開幕", mark: 9 },
	],
	edges: [
		{ from: "stand", to: "setup" },
		{ from: "copy", to: "setup" },
	],
} as const satisfies Diagram;

export const steps = {
	kind: "column",
	items: [
		{ kind: "triangle", layers: ["目的", "方針", "作業"] },
		{ kind: "chevrons", items: ["試作", "検証", "改善"] },
	],
} as const satisfies Diagram;
export const aspects = {
	kind: "triangle",
	vertices: ["見やすさ", "強度", "費用"],
	center: "展示台",
} as const satisfies Diagram;
export const review = {
	kind: "flow",
	direction: "LR",
	nodes: [
		{ id: "try", label: "試作" },
		{ id: "check", shape: "diamond", label: "条件を満たす？" },
		{ id: "done", label: "採用" },
	],
	edges: [
		{ from: "try", to: "check" },
		{ from: "check", to: "done", label: "はい" },
		{ from: "check", to: "try", label: "いいえ", via: "bottom" },
	],
} as const satisfies Diagram;

// Small layouts that previously gave no warning when a connector or label missed its target.
export const placements = [
	{
		kind: "flow",
		title: "左右の位置を指定した工程",
		nodes: [
			{ id: "draft", label: "下書き", at: [0.8, 0.5] },
			{ id: "review", label: "校正", at: [0.2, 0.5] },
		],
		edges: [{ from: "draft", to: "review" }],
	},
	{
		kind: "flow",
		title: "差し戻しのある申請",
		nodes: [
			{ id: "a", label: "申請" },
			{ id: "b", label: "審査", shape: "diamond" },
			{ id: "c", label: "承認" },
		],
		edges: [
			{ from: "a", to: "b" },
			{ from: "b", to: "c", label: "すべての必要書類がそろっている場合" },
			{ from: "b", to: "a", via: "bottom", label: "不足あり" },
		],
	},
	{
		kind: "gantt",
		title: "設計が終わったら組立を開始",
		columns: ["第1週", "第2週", "第3週", "第4週", "第5週", "第6週"],
		rows: [
			{ id: "a", label: "設計", bar: [1, 2] },
			{
				id: "b",
				label: "広報",
				bar: [1, 4],
				text: "原稿確認中",
				fill: "#ebd9b8",
				ink: "#2b4151",
			},
			{ id: "c", label: "組立", bar: [3, 6] },
		],
		edges: [{ from: "a", to: "c", stroke: "#833d36", line: 0.005 }],
	},
	{
		kind: "chevrons",
		title: "縦に並べた工程と説明",
		direction: "TB",
		items: [
			{ label: "調査", detail: "現場で課題を聞き取る" },
			{ label: "設計", detail: "改善の方針をまとめる" },
			{ label: "試作", detail: "紙で試作品を作る" },
		],
	},
	{
		kind: "gantt",
		title: "節目に二つの工程が合流",
		columns: ["月", "火", "水"],
		rows: [
			{ id: "A", label: "設計", bar: [1, 1] },
			{ id: "B", label: "制作", bar: [1, 2] },
			{ id: "C", label: "公開", mark: 3 },
		],
		edges: [
			{ from: "A", to: "C" },
			{ from: "B", to: "C" },
		],
	},
	{
		kind: "shape",
		title: "左下に配置した多角形と注記",
		shape: "polygon",
		points: [
			[0.05, 0.05],
			[0.3, 0.05],
			[0.05, 0.4],
		],
		label: "注記",
	},
] as const satisfies readonly Diagram[];
