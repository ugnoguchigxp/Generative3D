/** bun scripts/atlantic/page.ts — 音声が無ければ合わせてから、全作共通の再生画面にまとめる。場面と行の一覧は works/atlantic/episode.json にある。 */
import { join } from "node:path";
import { episodePage } from "../film/episode-page";
import { out } from "./voices";

if (!(await Bun.file(join(out, "mix.mp3")).exists())) await import("./mix");
await episodePage(join(import.meta.dir, "../../works/atlantic/main.json"));
