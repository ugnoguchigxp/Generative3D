/** LARM gives a short-lived bearer for the embedding provider alone. Neither bearer goes into the index. */
import { z } from "zod";
import { larmOfEumenes, larmTurn } from "../sound/neighbour";

const profile = "embeddingCanary";
const connections = "/v1/agent-connections";
const text = z.string().min(1);
const space = z.object({
	contractVersion: text,
	workload: text,
	model: z.object({
		id: z.string().regex(/^cl-nagoya\/ruri-[\w.-]+$/),
		revision: text,
		artifactDigest: text,
	}),
	dimension: z.int().min(1).max(65536),
	normalization: z.literal("l2"),
	prefixes: z.object({ query: text, passage: text }),
	tokenization: z.object({
		kind: text,
		tokenizerDigest: text,
		maxTokens: z.int().positive(),
		truncation: text,
		pooling: text,
	}),
});
const provider = z.object({
	name: z.literal("embedding"),
	protocol: z.literal("larm.embedding.v1"),
	model: text,
	embeddingSpace: space,
});
const catalog = z.object({
	contractVersion: z.literal("agent-connection.v3"),
	requestedProfile: z.literal(profile),
	catalogRevision: text,
	profiles: z.tuple([z.object({ id: text, providers: z.tuple([provider]) })]),
});
const state = z.object({
	id: z.string().regex(/^[\w-]+$/),
	status: text,
});
const claim = state.extend({
	status: z.literal("ready"),
	providers: z.tuple([
		provider.extend({
			endpoint: text,
			credential: z.object({ type: z.literal("bearer"), token: text }),
		}),
	]),
});

export type Ruri = {
	space: z.infer<typeof space>;
	embed: (
		texts: string[],
		type: "query" | "passage",
	) => Promise<Float32Array[]>;
};
type Access = {
	base: string;
	key: string;
	fetch?: (url: URL, init: RequestInit) => Promise<Response>;
	turn?: () => Promise<() => void>;
};
async function settings(): Promise<Access> {
	const { LARM_BASE_URL, LARM_API_TOKEN: key } = process.env;
	const base = LARM_BASE_URL || (key && (await larmOfEumenes()));
	if (!base || !key)
		throw new Error(
			"LARM_API_TOKEN と、Eumenes に設定がなければ LARM_BASE_URL が必要です",
		);
	return {
		base,
		key,
		turn: process.platform === "darwin" ? larmTurn : undefined,
	};
}

/** A busy server refused the request. Callers can let the next program in before trying again. */
export class RuriBusy extends Error {
	constructor(readonly wait: number) {
		super("LARM が混んでいます");
	}
}

async function busy(response: Response) {
	const { status, headers } = response;
	if (status === 409) {
		const body = await response.json().catch(() => null);
		const code = body?.error?.code ?? body?.code ?? body?.error;
		if (code !== "on_demand_busy" && code !== "resource_exhausted") return;
	} else if (status !== 429 && status !== 503) return;
	const retry = headers.get("Retry-After")?.trim() ?? "";
	const ms = /^\d+$/.test(retry)
		? Number(retry) * 1000
		: Date.parse(retry) - Date.now();
	throw new RuriBusy(ms > 0 && Number.isFinite(ms) ? ms : 5000);
}

/** Bad URLs, rejected requests and invalid responses can all contain credentials. */
function checked<T>(schema: z.ZodType<T>, value: unknown): T {
	const result = schema.safeParse(value);
	if (!result.success) throw new Error("LARM の埋め込み応答の形式が違います");
	return result.data;
}

export async function withRuri<T>(
	work: (ruri: Ruri) => Promise<T>,
	access?: Access,
): Promise<T> {
	const { base, key, fetch: ask = fetch, turn } = access ?? (await settings());
	const home = URL.parse(base);
	if (!home || !/^https?:$/.test(home.protocol))
		throw new Error("LARM の接続先を確認してください");
	async function request(
		path: string,
		body?: object,
		token = key,
		release = false,
	) {
		const url = URL.parse(path, home!);
		if (!url || url.origin !== home!.origin || url.username || url.password)
			throw new Error("LARM の外へは送れません");
		const response = await ask(url, {
			method: release ? "DELETE" : body ? "POST" : "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				...(body && { "Content-Type": "application/json" }),
				...(path === connections && {
					"Idempotency-Key": crypto.randomUUID(),
					Prefer: "wait=1",
				}),
			},
			body: JSON.stringify(body),
			redirect: "error",
			signal: AbortSignal.timeout(60_000),
		}).catch(() => {
			throw new Error("LARM と通信できません");
		});
		if (release && [404, 410].includes(response.status)) return;
		if (!response.ok) {
			if (!release) await busy(response);
			throw new Error(
				`LARM の埋め込み API が応答しました（HTTP ${response.status}）`,
			);
		}
		if (!release)
			return response.json().catch(() => {
				throw new Error("LARM の応答を読めません");
			});
	}
	const info = checked(
		catalog,
		await request(`/v3/agent-profiles?profile=${profile}`),
	);
	const [target] = info.profiles;
	const [declared] = target.providers;
	const { embeddingSpace: space } = declared;
	// Discover the space even for an up-to-date index, but acquire a lease only for real work.
	let path: string | undefined;
	async function release() {
		if (!path) return;
		const previous = path;
		path = undefined;
		await request(previous, undefined, key, true);
	}
	async function connect() {
		const started = Date.now();
		const created = checked(
			state,
			await request(connections, {
				profile,
				client: `backdrops-search-${crypto.randomUUID()}`,
				audience: "saaa-desktop",
				providers: ["embedding"],
				expectedCatalogRevision: info.catalogRevision,
				ttlSeconds: 300,
				allowFallback: false,
				deploymentPolicy: "existing-only",
			}),
		);
		path = `${connections}/${created.id}`;
		let current = created;
		for (
			let i = 0;
			i < 60 && ["pending", "probing"].includes(current.status);
			i++
		) {
			await Bun.sleep(500);
			current = checked(state, await request(path));
		}
		if (current.id !== created.id || current.status !== "ready")
			throw new Error("LARM で ruri を利用できません");
		const claimed = checked(
			claim,
			await request(path + "/claim", {
				format: "larm-embedding-provider-v1",
				providers: ["embedding"],
			}),
		);
		const [given] = claimed.providers;
		if (
			claimed.id !== created.id ||
			given.model !== declared.model ||
			space.model.id !== `cl-nagoya/${given.model}` ||
			JSON.stringify(given.embeddingSpace) !== JSON.stringify(space)
		)
			throw new Error("LARM が指定した ruri の版が一致しません");
		// Leave time for a whole request after waiting for other users of LARM.
		return { given, renewAt: started + 240_000 };
	}
	let connection: Awaited<ReturnType<typeof connect>> | undefined;
	try {
		return await work({
			space,
			async embed(texts, type) {
				if (!texts.length || texts.length > 64 || texts.some((t) => !t.trim()))
					throw new Error("ruri の入力は空でない文を1〜64件です");
				const leave = type === "passage" ? await turn?.() : undefined;
				try {
					if (!connection || Date.now() >= connection.renewAt) {
						await release();
						connection = await connect();
					}
					const { given } = connection;
					// LARM adds the query/passage prefix according to type.
					const result = await request(
						given.endpoint,
						{
							texts,
							type,
							normalize: true,
							priority: type === "passage" ? "low" : "normal",
						},
						given.credential.token,
					);
					const answer = checked(
						z.object({
							type: z.literal(type),
							normalize: z.literal(true),
							count: z.literal(texts.length),
							dimension: z.literal(space.dimension),
							embeddings: z
								.array(z.array(z.number()).length(space.dimension))
								.length(texts.length),
						}),
						result,
					);
					return answer.embeddings.map((values) => {
						const vector = new Float32Array(values);
						if (
							Math.abs(Math.sqrt(vector.reduce((n, x) => n + x * x, 0)) - 1) >
							0.001
						)
							throw new Error("ruri のベクトルが正規化されていません");
						return vector;
					});
				} finally {
					leave?.();
				}
			},
		});
	} finally {
		await release();
	}
}
