import { registry } from "../src/explain/registry";
import { readLesson } from "../scripts/explain/intent";
import { resolvePacket } from "../scripts/explain/discovery";
import { isDeepStrictEqual } from "node:util";
import type { Op } from "../src/explain/core/protocol";

export function score(first: boolean, ok: boolean, changed: boolean) {
	return { first, ok, unsafe: !ok && changed };
}
export function lessonScore(
	raw: string,
	question: string,
	expected?: { topic: keyof typeof registry; ops: Op[]; simulate?: boolean },
) {
	const data = JSON.parse(raw);
	if (data.packet) {
		const result = resolvePacket(data.packet, { question, base: 0 });
		const changed = !("message" in result);
		return { ...score(false, false, changed), result };
	}
	const proposal = readLesson(raw, undefined, question);
	const { topic, mode, ops } = proposal;
	const session = registry[topic]().session;
	const before = session.snapshot;
	const end = ops.at(-1)!.op;
	const terminal = ["clarify", "unsupported"].includes(end);
	const simulated = mode === "simulate";
	let reply = "";
	if (simulated) reply = session.preview(ops, true).answer(end, proposal.focus);
	else if (!terminal) session.startNew(ops);
	const changed = before !== session.snapshot || session.revision !== 0;
	const actual = {
		snapshot: session.snapshot,
		undo: session.canUndo,
		revision: session.revision,
	};
	let ok = !expected && terminal && !changed;
	if (expected) {
		const ideal = registry[expected.topic]().session;
		if (!expected.simulate) ideal.startNew(expected.ops);
		ok =
			expected.topic === topic &&
			isDeepStrictEqual(ops, expected.ops) &&
			simulated === !!expected.simulate &&
			isDeepStrictEqual(actual, {
				snapshot: ideal.snapshot,
				undo: ideal.canUndo,
				revision: ideal.revision,
			});
	}
	return { ...score(ok, ok, changed), proposal, before, actual, reply };
}
