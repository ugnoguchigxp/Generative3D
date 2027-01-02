import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "bun:test";
import { ensureEnvFile } from "./bootstrap";

const tempRoots: string[] = [];

function makeTempRoot(): string {
	const tempRoot = fs.mkdtempSync(
		path.join(os.tmpdir(), "theater-studio-boot-"),
	);
	tempRoots.push(tempRoot);
	return tempRoot;
}

afterEach(() => {
	for (const tempRoot of tempRoots.splice(0)) {
		fs.rmSync(tempRoot, { recursive: true, force: true });
	}
});

describe("bootstrap env setup", () => {
	it("creates .env from the example and returns its database path", () => {
		const tempRoot = makeTempRoot();
		fs.writeFileSync(
			path.join(tempRoot, ".env.example"),
			"NODE_ENV=development\nDATABASE_URL=data/sqlite.db\n",
		);

		expect(ensureEnvFile(tempRoot)).toBe("data/sqlite.db");
		expect(fs.existsSync(path.join(tempRoot, ".env"))).toBe(true);
	});

	it("needs no example: what is not said has a default", () => {
		const tempRoot = makeTempRoot();

		expect(ensureEnvFile(tempRoot)).toBe("data/sqlite.db");
		const file = path.join(tempRoot, ".env");
		expect(fs.readFileSync(file, "utf8")).toBe("");
		expect(fs.statSync(file).mode & 0o777).toBe(0o600);
	});

	it("preserves an existing local database path", () => {
		const tempRoot = makeTempRoot();
		fs.writeFileSync(
			path.join(tempRoot, ".env.example"),
			"DATABASE_URL=data/sqlite.db\n",
		);
		fs.writeFileSync(
			path.join(tempRoot, ".env"),
			'DATABASE_URL="data/custom.sqlite"\n',
		);

		expect(ensureEnvFile(tempRoot)).toBe("data/custom.sqlite");
	});

	it("uses the SQLite default when DATABASE_URL is absent", () => {
		const tempRoot = makeTempRoot();
		fs.writeFileSync(
			path.join(tempRoot, ".env.example"),
			"NODE_ENV=development\n",
		);

		expect(ensureEnvFile(tempRoot)).toBe("data/sqlite.db");
	});

	it("leaves what is there as it is, in a file that only its owner may read", () => {
		const tempRoot = makeTempRoot();
		const file = path.join(tempRoot, ".env");
		const before = "# mine\nPORT=5174\nDATABASE_URL=data/own.db";
		fs.writeFileSync(file, before, { mode: 0o644 });

		expect(ensureEnvFile(tempRoot)).toBe("data/own.db");
		expect(fs.readFileSync(file, "utf8")).toBe(before);
		expect(fs.statSync(file).mode & 0o777).toBe(0o600);
	});
});
