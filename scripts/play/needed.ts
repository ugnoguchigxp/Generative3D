import type { Listed } from "./program";

/** Of a work that does not say what it needs, all of them. */
export const scriptsFor = (
	{ page, parts }: Listed,
	names: readonly string[] = Object.keys(parts),
) => [...new Set([...page, ...names.flatMap((name) => parts[name] ?? [])])];
