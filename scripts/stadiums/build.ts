/** The page on which grounds or halls are tried out, in one file that opens without a server. */
import { join } from "node:path";

export const stadiumPage = () => pageIn(import.meta.dir);
/** Put together from page.ts and page.html in a folder. */
export async function pageIn(folder: string) {
	const [built, text, style] = await Promise.all([
		Bun.build({
			entrypoints: [join(folder, "page.ts")],
			target: "browser",
			minify: true,
		}),
		Bun.file(join(folder, "page.html")).text(),
		Bun.file(join(import.meta.dir, "../trying/page.css")).text(),
	]);
	const all: Record<string, string> = {
		"/*style*/": style,
		"/*code*/": (await built.outputs[0]!.text()).replaceAll(
			"</script",
			"<\\/script",
		),
	};
	return text.replace(/\/\*\w+\*\//g, (sign) => all[sign] ?? sign);
}
