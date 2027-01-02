import { registry } from "../../src/explain/registry";
import { execFile } from "node:child_process";
import { mkdtempSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { catalogSearch } from "./search";
import { negotiate } from "./discovery";
import { parse } from "../../src/explain/core/scenario";
import { instructions } from "./prompts";
import { topics, lessonDetails, type Request } from "./requests";

export type GuideTrace = { bytes: number[]; ms: number; raw?: string };
export async function askGuide(
	input: string,
	signal: AbortSignal,
	record?: (row: GuideTrace) => void,
) {
	if (typeof input !== "string" || Buffer.byteLength(input) > 4096)
		throw new Error("request");
	const request = JSON.parse(input) as Request;
	if (
		(request?.now !== undefined && !topics.includes(request.now?.topic)) ||
		typeof request.question !== "string" ||
		request.question.length > 400
	)
		throw new Error("request");
	const selected = request.now ? [request.now.topic] : topics;
	const lessons = Object.fromEntries(
		selected.map((k) => [
			k,
			{
				commands: lessonDetails(k),
				initial: registry[k as keyof typeof registry]().session.state,
			},
		]),
	);
	const deadline = Date.now() + 60000;
	const send = async (system: string, data: string, timeout: number) => {
		const start = Date.now();
		let raw: string | undefined;
		try {
			raw = await guideCall(system, data, timeout, signal);
			if (Date.now() > deadline || Buffer.byteLength(raw) > 4096)
				throw new Error("response");
			return raw;
		} finally {
			record?.({
				bytes: [
					Buffer.byteLength(system),
					Buffer.byteLength(data),
					Buffer.byteLength(raw ?? ""),
				],
				ms: Date.now() - start,
				raw,
			});
		}
	};
	const raw = await send(
		instructions,
		JSON.stringify({ ...request, lessons }),
		60000,
	);
	const json = raw
		.trim()
		.replace(/^```(?:json)?\s*/, "")
		.replace(/\s*```$/, "");
	const parsed = parse(json, 7);
	if ("packet" in parsed) throw new Error("invalid");
	if (!("find" in parsed)) return json;
	let first = true;
	const packet = await negotiate(
		JSON.stringify({ question: request.question, base: 0 }),
		async (system, data, ms) => {
			if (first) {
				first = false;
				return json;
			}
			return send(system, data, ms);
		},
		catalogSearch(signal),
		undefined,
		deadline,
	);
	return JSON.stringify({ packet });
}
export async function guideCall(
	system: string,
	input: string,
	timeout: number,
	signal: AbortSignal,
) {
	signal.throwIfAborted();
	const dir = mkdtempSync(join(tmpdir(), "explain-"));
	try {
		const raw = await new Promise<string>((resolve, reject) => {
			const run = execFile(
				"claude",
				[
					"--safe-mode",
					"--print",
					"--model",
					"claude-fable-5-2",
					"--effort",
					"low",
					"--system-prompt",
					system,
					"--tools",
					"",
					"--setting-sources",
					"",
					"--strict-mcp-config",
					"--no-session-persistence",
				],
				{
					cwd: dir,
					signal,
					maxBuffer: 32768,
					timeout,
					killSignal: "SIGKILL",
				},
				(error, out) => (error ? reject(new Error("guide")) : resolve(out)),
			);
			run.stdin?.on("error", () => reject(new Error("input")));
			run.stdin?.end(input);
		});
		if (signal.aborted) throw new Error("cancelled");
		return raw;
	} finally {
		rmdirSync(dir);
	}
}
export function explore(
	input: string,
	signal: AbortSignal,
	record?: Parameters<typeof negotiate>[3],
) {
	return negotiate(
		input,
		(system, data, ms) => guideCall(system, data, ms, signal),
		catalogSearch(signal),
		record,
	);
}

export async function bindGuide(page: Page, url: string) {
	let current: AbortController | undefined;
	const cancel = () => {
		current?.abort();
		current = undefined;
	};
	page.on("close", cancel);
	page.on("framenavigated", (frame) => {
		if (frame === page.mainFrame() && frame.url() !== url) cancel();
	});
	for (const binding of ["askExplain", "exploreExplain"])
		await page.exposeBinding(binding, async ({ frame }, input: unknown) => {
			if (frame !== page.mainFrame() || frame.url() !== url)
				throw new Error("page");
			if (input === null) {
				cancel();
				return "";
			}
			if (
				current ||
				typeof input !== "string" ||
				Buffer.byteLength(input) > 4096
			)
				throw new Error("request");
			const owner = (current = new AbortController());
			try {
				if (binding === "exploreExplain")
					return await explore(input, owner.signal);
				return await askGuide(input, owner.signal);
			} finally {
				if (current === owner) current = undefined;
			}
		});
}
