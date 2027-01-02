/** Asks Claude by the command line tool of that name, which is installed and logged in: no key is needed here. */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Ask, Prompt } from "./round";

/** Milliseconds after which no answer is waited for. */
const LONGEST = 300_000;

const withPicture = (
	text: string,
	{ type, data }: NonNullable<Prompt["picture"]>,
) =>
	`${JSON.stringify({
		type: "user",
		message: {
			role: "user",
			content: [
				{ type: "image", source: { type: "base64", media_type: type, data } },
				{ type: "text", text },
			],
		},
	})}\n`;

/**
 * It gets no tools, no settings and no session, and runs where there is nothing to read but what it is told. `env` is all that it is told of
 * where it runs: whoever has secrets there leaves them out.
 */
export const claude =
	(model: string, { env = process.env, longest = LONGEST } = {}): Ask =>
	async ({ system, user, schema, picture }, signal) => {
		const empty = mkdtempSync(join(tmpdir(), "write-"));
		try {
			const from = performance.now();
			// (It waits three seconds for this and no longer: from a file it has it at once, however busy this program is.)
			const told = join(empty, "told");
			writeFileSync(told, picture ? withPicture(user, picture) : user);
			const run = Bun.spawn(
				[
					"claude",
					"--print",
					"--model",
					model,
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
					// (Only so does it take a picture. It then tells all that it does, line by line, and the answer last.)
					...(picture
						? [
								"--input-format",
								"stream-json",
								"--output-format",
								"stream-json",
								"--verbose",
							]
						: ["--output-format", "json"]),
					"--json-schema",
					JSON.stringify(schema),
				],
				{
					cwd: empty,
					env,
					stdin: Bun.file(told),
					stdout: "pipe",
					stderr: "pipe",
					timeout: longest,
					// (It has nothing to put in order.)
					killSignal: "SIGKILL",
					...(signal && { signal }),
				},
			);
			const spoken = Promise.all([
				new Response(run.stdout).text(),
				new Response(run.stderr).text(),
			]);
			const code = await run.exited;
			// (What it said is not waited for then: something that it had started may still hold on to that.)
			if (signal?.aborted) throw new Error("claude was told to stop");
			if (run.signalCode)
				throw new Error(
					`claude was ended by ${run.signalCode}: it has ${longest / 1000} seconds to answer`,
				);
			const [out, wrong] = await spoken;
			if (code) throw new Error(`claude ended with ${code}: ${wrong || out}`);
			const said = JSON.parse(
				picture ? out.trimEnd().split("\n").at(-1)! : out,
			) as {
				is_error: boolean;
				result: string;
				structured_output?: unknown;
				num_turns: number;
				usage: Record<string, number>;
			};
			if (said.is_error) throw new Error(`claude: ${said.result}`);
			const { usage } = said;
			return {
				text: said.structured_output
					? JSON.stringify(said.structured_output)
					: said.result,
				seconds: (performance.now() - from) / 1000,
				tokensIn:
					usage.input_tokens! +
					usage.cache_creation_input_tokens! +
					usage.cache_read_input_tokens!,
				tokensOut: usage.output_tokens!,
				turns: said.num_turns,
			};
		} finally {
			rmSync(empty, { recursive: true });
		}
	};
