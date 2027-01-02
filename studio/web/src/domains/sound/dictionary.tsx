import { useState } from "react";
import { commonReadings } from "@shared/play";
import { Dialog } from "../../components/ui/dialog";
import { useEditing, useEditor } from "../editor/context";

/** The shared entries are starting points. Only the work's own entries are saved. */
export function Dictionary() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<button type="button" className="tool" onClick={() => setOpen(true)}>
				読み上げ辞書
			</button>
			<Dialog open={open} onClose={() => setOpen(false)} title="読み上げ辞書">
				{open && <Words />}
			</Dialog>
		</>
	);
}

function Words() {
	const { session } = useEditor();
	const {
		judged: { work },
	} = useEditing();
	const { dictionary = {}, ...rest } = work.sound ?? {};
	const [word, setWord] = useState("");
	const [reading, setReading] = useState("");
	const [error, setError] = useState("");
	const save = (key: string, value?: string) => {
		if (key === "__proto__" || key === "constructor") {
			setError("この表記は台本に保存できません。");
			return;
		}
		const next = { ...dictionary };
		if (value) next[key] = value;
		else delete next[key];
		const sound = Object.keys(next).length
			? { ...rest, dictionary: next }
			: rest;
		if (
			!session.edit([
				{
					op: "change",
					set: { sound: Object.keys(sound).length ? sound : null },
				},
			])
		) {
			setError(session.now().told?.text ?? "今は辞書を変更できません。");
			return;
		}
		setWord("");
		setReading("");
		setError("");
	};
	return (
		<>
			<p className="hint">
				この作品の読みを共通の読みより優先します。台詞に「読み」があるときは、その文をそのまま使います。
			</p>
			<form
				className="dictionary-entry"
				onSubmit={(event) => {
					event.preventDefault();
					save(word.trim(), reading.trim());
				}}
			>
				<label className="field">
					表記
					<input
						maxLength={120}
						value={word}
						onChange={(event) => setWord(event.target.value)}
					/>
				</label>
				<label className="field">
					読み方
					<input
						maxLength={150}
						value={reading}
						onChange={(event) => setReading(event.target.value)}
					/>
				</label>
				<button
					type="submit"
					className="tool primary"
					disabled={!word.trim() || !/[\p{L}\p{N}]/u.test(reading)}
				>
					登録
				</button>
			</form>
			{error && <p role="alert">{error}</p>}
			<ul>
				{Object.entries({ ...commonReadings, ...dictionary }).map(
					([key, value]) => {
						const own = Object.hasOwn(dictionary, key);
						return (
							<li key={key} className="dictionary-word">
								<button
									type="button"
									onClick={() => {
										setWord(key);
										setReading(value);
									}}
								>
									<strong>{key}</strong>
									<span>{value}</span>
									<small>{own ? "この作品" : "共通"}</small>
								</button>
								{own && (
									<button
										type="button"
										className="small"
										aria-label={`「${key}」を作品の辞書から削除`}
										onClick={() => save(key)}
									>
										{Object.hasOwn(commonReadings, key) ? "共通に戻す" : "削除"}
									</button>
								)}
							</li>
						);
					},
				)}
			</ul>
		</>
	);
}
