import { describe, expect, it } from "bun:test";
import { APP_CONFIG_DEFAULTS } from "../config/appDefaults";
import { readAppEnv } from "./env";

describe("readAppEnv", () => {
	it("uses the defaults, and for what is left blank too", () => {
		for (const said of [{}, { HOST: " ", PORT: " ", DATABASE_URL: " " }])
			expect(readAppEnv(said)).toEqual({
				...APP_CONFIG_DEFAULTS,
				larm: {},
			});
	});

	it("takes what it is told", () => {
		const env = readAppEnv({
			NODE_ENV: "production",
			HOST: "::1",
			PORT: "5174",
			DATABASE_URL: "tmp/app.sqlite",
		});
		expect(env).toMatchObject({
			nodeEnv: "production",
			host: "::1",
			port: 5174,
			databaseUrl: "tmp/app.sqlite",
		});
		expect(() => readAppEnv({ PORT: "none" })).toThrow("PORT");
	});
});
