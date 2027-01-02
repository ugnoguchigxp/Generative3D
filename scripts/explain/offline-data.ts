import type { Key } from "../../src/explain/core/catalog";
import { calculation } from "./calculation";
import { localPacket, type Inquiry, type Packet } from "./discovery";

export function localBuilder(inquiry: Inquiry) {
	const choices: Key[] = [];
	const pack = (p: object) =>
		localPacket(
			{
				raw: JSON.stringify({ version: 1, ...p }),
				choices,
			},
			inquiry,
		);
	const missing = (...fields: string[]) =>
		pack({ kind: "clarify", reason: "missing-input", fields });

	function node(k: Key, id: string, props: object = {}) {
		if (!choices.includes(k)) choices.push(k);
		return { id, choice: "c" + (choices.indexOf(k) + 1), ...props };
	}
	const show = (...ids: string[]) => ({ show: ids, focus: "reason" });
	const compose = (
		nodes: { id: string }[],
		steps = [show(...nodes.map((n) => n.id))],
		both = false,
	) => pack({ kind: "compose", nodes, steps, ...(both && { compare: true }) });
	return { pack, missing, node, show, compose };
}

// Keep the data grammar in the initial bundle so a table needs no further downloads.
export function dataPacket(inquiry: Inquiry): Packet | undefined {
	const request = calculation(inquiry.question);
	if (!request) return;
	const { missing, node, show, compose } = localBuilder(inquiry);
	if (request.kind === "missing") return missing(...request.fields);
	if (request.kind === "table") {
		const { table: tab, bars } = request;
		return compose(
			[
				node("delta", "data"),
				...(tab ? [node("table", "table", { from: "data" })] : []),
				...(bars ? [node("bars", "bars", { from: "data" })] : []),
			],
			[show(...(tab ? ["table"] : []), ...(bars ? ["bars"] : []))],
		);
	}
	if (request.kind === "graph")
		return compose(
			[node("route", "route"), node("network", "map", { from: "route" })],
			[show("map")],
		);

	const { teeth, others } = request;
	const nodes = [
		node("ratio", "drive", { values: { teeth, others } }),
		node("table", "table", { from: "drive" }),
	];
	const steps = [show("table")];
	if ([teeth, others].every((v) => v >= 10 && v <= 48)) {
		nodes.push(node("pair", "pair", { from: "drive" }));
		steps.push(show("pair"));
		if (request.showPairFirst) steps.reverse();
	}
	return compose(nodes, steps);
}

export async function localAnswer(inquiry: Inquiry) {
	return dataPacket(inquiry) ?? (await import("./offline")).objects(inquiry);
}
