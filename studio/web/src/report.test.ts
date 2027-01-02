import { expect, it } from "bun:test";
import { ApiResponseFormatError, ApiStatusError } from "./api";
import { reportOf } from "./report";

const from = new Date("2026-12-31T07:00:00.000Z");
const to = new Date("2026-12-31T07:00:12.400Z");
const of = (error: unknown, more = {}) =>
	reportOf({
		error,
		text: "だめでした。",
		asked: "POST /api/works",
		from,
		to,
		...more,
	});

it("tells what the server knows, and by what its log knows it", () => {
	const error = new ApiStatusError(
		502,
		{ message: "だめでした。", detail: "Error: no such command" },
		"r-1",
	);
	const work = { id: "w1", revision: 3, version: 14 };
	const report = of(error, { request: "馬を見せて", work })!;
	expect(report.split("\n")).toEqual(
		expect.arrayContaining([
			"- 画面に出た文: だめでした。",
			"- 頼んだ文: 馬を見せて",
			"- 作品: w1（revision 3、version 14）",
			"- 呼んだ API: POST /api/works",
			"- 結果: HTTP 502",
			"- サーバーの記録の requestId: r-1",
			"- 失敗した時刻: 2026-12-31T07:00:12.400Z（12秒後）",
			"サーバーでの原因:",
			"Error: no such command",
		]),
	);
	expect(report).not.toContain("bun run apply");
});

it("tells where a work does not hang together, and not all of it if that is much", () => {
	const fault = { step: 2, kind: "missing", of: "e1", why: "no such person" };
	const faults = Array.from({ length: 12 }, () => fault) as never;
	const report = of(new ApiStatusError(422, { message: "", faults }))!;
	expect(report.match(/no such person/g)).toHaveLength(10);
});

it("tells of no answer what the browser says, with what led to it", () => {
	const lost = of(new TypeError("Failed to fetch"))!;
	expect(lost).toContain("HTTP の答えなし。TypeError: Failed to fetch");
	expect(lost).toContain("bun run apply");
	expect(of(new ApiResponseFormatError(new Error("says: too long")))).toContain(
		"ApiResponseFormatError: Invalid API response. ← Error: says: too long",
	);
	expect(of("gone")).toContain("HTTP の答えなし。gone");
});

it("is not made where the message says all there is", () => {
	for (const status of [404, 409, 429])
		expect(of(new ApiStatusError(status, { message: "" }))).toBeUndefined();
});

it("labels a failed module load before the API was called", () => {
	const report = of(new TypeError("Module could not be loaded"), {
		asked: undefined,
	});
	expect(report).toContain(
		"失敗した処理: 画面のモジュール読み込み（API 送信前）",
	);
	expect(report).not.toContain("POST /api/works");
});
