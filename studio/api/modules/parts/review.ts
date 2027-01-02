import {
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { reviewedModel, reviewFile } from "../../../shared/making/prop-review";
import { reviewItem, selectedProp } from "../../../shared/schemas/prop-review";
import { HttpError } from "../../app/http-error";

export function reviewOf(root: string, data: string) {
	const listing = reviewFile(root);
	const choices = join(data, "prop-review.json");
	function items() {
		if (!existsSync(listing))
			throw new HttpError(
				404,
				"一覧がありません。bun run props:unused --review で作成できます。",
			);
		return reviewItem.array().parse(JSON.parse(readFileSync(listing, "utf8")));
	}
	function selected() {
		return existsSync(choices)
			? selectedProp.array().parse(JSON.parse(readFileSync(choices, "utf8")))
			: [];
	}
	function candidate(file: string, hash: string) {
		const item = items().find((row) => row.file === file && row.hash === hash);
		if (!item)
			throw new HttpError(
				409,
				"一覧が更新されました。ページを読み込み直してください。",
			);
		return item;
	}
	function model(file: string, hash: string) {
		const bytes = reviewedModel(file, hash, root);
		if (!bytes)
			throw new HttpError(
				409,
				"モデルが更新されました。一覧を作り直してください。",
			);
		return bytes;
	}
	return {
		open() {
			const rows = items();
			const saved = new Map(selected().map((item) => [item.file, item.hash]));
			return {
				items: rows,
				checked: rows
					.filter((item) => !item.partial && saved.get(item.file) === item.hash)
					.map((item) => item.file),
			};
		},
		preview(file: string, hash: string) {
			candidate(file, hash);
			return model(file, hash);
		},
		/** A synchronous read/modify/rename keeps simultaneous choices for different files. */
		check(file: string, hash: string, checked: boolean) {
			const item = candidate(file, hash);
			if (checked && item.partial)
				throw new HttpError(
					409,
					"使用中の小道具は別のモデルも含めて保護されています。",
				);
			const next = selected().filter((row) => row.file !== file);
			if (checked) {
				model(file, hash);
				next.push(selectedProp.parse(item));
			}
			mkdirSync(data, { recursive: true });
			const temp = choices + "." + crypto.randomUUID() + ".tmp";
			writeFileSync(temp, JSON.stringify(next, null, 2) + "\n");
			renameSync(temp, choices);
		},
	};
}
