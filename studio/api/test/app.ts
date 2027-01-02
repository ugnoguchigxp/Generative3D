/** The whole app for a test, with a database of its own; no port is opened. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Ask } from "../../shared/making";
import { readAppEnv } from "../app/env";
import { createApp } from "../app/hono";
import { APP_CONFIG_DEFAULTS } from "../config/appDefaults";
import { createSqliteDbRuntime } from "../db";
import type { Speak } from "../modules/sounds/voices";
import type { ChatSpeech } from "../modules/sounds/chat-speech";
import type { ChatEffects } from "../modules/sounds/chat-effects";
import { runSqliteMigrations } from "../db/migrate-sqlite";

export const site = `http://localhost:${APP_CONFIG_DEFAULTS.port}`;

/** `ask` stands for the model: without it nobody writes. `speak` stands for LARM: without it nobody speaks. */
export async function openApp(
	more: Record<string, string> = {},
	ask: Ask = async () => {
		throw new Error("nobody is asked in this test");
	},
	speak?: Speak,
	chatSpeech?: (folder: string) => ChatSpeech,
	chatEffects?: (folder: string) => ChatEffects,
) {
	const folder = mkdtempSync(join(tmpdir(), "studio-api-"));
	const databaseUrl = join(folder, "studio.sqlite");
	const env = readAppEnv({
		NODE_ENV: "test",
		DATABASE_URL: databaseUrl,
		...more,
	});
	await runSqliteMigrations(env);
	const dbRuntime = createSqliteDbRuntime(env);
	const stopping = new AbortController();
	const app = createApp({
		env,
		dbRuntime,
		ask,
		stopping,
		...(speak && { speak }),
		...(chatSpeech && { chatSpeech: chatSpeech(folder) }),
		...(chatEffects && { chatEffects: chatEffects(folder) }),
	});
	return {
		folder,
		databaseUrl,
		dbRuntime,
		stopping,
		request: async (path: string, init?: RequestInit) =>
			app.request(new URL(path, site).href, init),
		close: async () => {
			await dbRuntime.close();
			rmSync(folder, { recursive: true, force: true });
		},
	};
}
