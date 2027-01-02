/** What went wrong, in words that can be pasted as they are to whoever is to find out why. */
import { ApiStatusError } from "./api";

type Failed = {
	error: unknown;
	/** What the page says of it. */
	text: string;
	/** The way of the API that was asked: `POST /api/works`. */
	asked?: string | undefined;
	/** What somebody wanted, in their words. */
	request?: string | undefined;
	work?: { id: string; revision: number; version: number } | undefined;
	/** When it was asked, and when that failed. */
	from: Date;
	to?: Date;
};

/** Of all that is wrong with an answer, so much is told. */
const MANY = 10;

/**
 * Nothing if the message says all there is to it: that somebody was faster, that it is not there, or that others are
 * waited for.
 */
export function reportOf({
	error,
	text,
	asked,
	request,
	work,
	from,
	to = new Date(),
}: Failed): string | undefined {
	const known = error instanceof ApiStatusError ? error : undefined;
	const { detail, faults = [] } = known?.problem ?? {};
	if (known && known.status < 500 && !faults.length) return undefined;
	const page = globalThis.location?.href;
	const seconds = Math.round((to.getTime() - from.getTime()) / 1000);
	const facts = [
		["画面に出た文", text],
		["頼んだ文", request],
		["画面", page],
		[
			"作品",
			work &&
				`${work.id}（revision ${work.revision}、version ${work.version}）`,
		],
		[
			asked ? "呼んだ API" : "失敗した処理",
			asked ?? "画面のモジュール読み込み（API 送信前）",
		],
		[
			"結果",
			known ? `HTTP ${known.status}` : `HTTP の答えなし。${chainOf(error)}`,
		],
		["サーバーの記録の requestId", known?.requestId],
		["送った時刻", from.toISOString()],
		["失敗した時刻", `${to.toISOString()}（${seconds}秒後）`],
	].flatMap(([name, said]) => (said ? [`- ${name}: ${said}`] : []));
	return [
		"Generative3D の studio でエラーが出ました。原因を調べて直してください。",
		facts.join("\n"),
		...(detail ? [`サーバーでの原因:\n${detail}`] : []),
		...(faults.length
			? [
					`作品がつながらなかった所:\n${faults
						.slice(0, MANY)
						.map(({ step, of, why, may }) =>
							JSON.stringify({ step, of, why, may }),
						)
						.join("\n")}`,
				]
			: []),
		...(known
			? []
			: [
					"サーバーの停止や入れ替え（`bun run apply`）と重なっていないかも、サーバーを動かしている端末の記録で確かめてください。",
				]),
	].join("\n\n");
}

/** An error, and what led to it. */
function chainOf(error: unknown): string {
	if (!(error instanceof Error)) return String(error);
	const said = `${error.name}: ${error.message}`;
	return error.cause === undefined ? said : `${said} ← ${chainOf(error.cause)}`;
}
