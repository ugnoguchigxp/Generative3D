import { describe, expect, it } from "bun:test";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";

describe("database schema", () => {
	it("has works and their versions, which go with them", () => {
		expect(Object.keys(schema).sort()).toEqual([
			"requests",
			"versions",
			"views",
			"works",
		]);
		const [key, ...others] = getTableConfig(schema.versions).foreignKeys;
		expect(others).toEqual([]);
		expect(key!.onDelete).toBe("cascade");
		expect(key!.reference().foreignTable).toBe(schema.works);
	});

	it("keeps what was asked for when its work goes", () => {
		const [key] = getTableConfig(schema.requests).foreignKeys;
		expect(key!.onDelete).toBe("set null");
		expect(key!.reference().foreignTable).toBe(schema.works);
	});

	it("deletes a saved view with its work", () => {
		const [key] = getTableConfig(schema.views).foreignKeys;
		expect(key!.onDelete).toBe("cascade");
		expect(key!.reference().foreignTable).toBe(schema.works);
	});
});
