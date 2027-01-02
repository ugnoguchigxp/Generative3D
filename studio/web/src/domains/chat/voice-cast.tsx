import {
	assignChatVoices,
	chatVoiceChoices,
	chatVoiceLabel,
	defaultChatVoices,
	type VoiceAssignment,
} from "@shared/chat-speech";
import { namesIn } from "@shared/play";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useEditing, useEditor } from "../editor/context";
import { chatVoiceOptionsOf } from "../works/server";

export function VoiceCast() {
	const { session } = useEditor();
	const { saved, doing } = useEditing();
	const [open, show] = useState(false);
	const [issue, tell] = useState<string>();
	const options = useQuery({
		queryKey: ["chat-voices", saved.id],
		queryFn: ({ signal }) => chatVoiceOptionsOf(saved.id, signal),
		enabled: open,
		staleTime: 30_000,
	});
	const cast = useMemo(
		() => saved.voiceCast ?? assignChatVoices(saved.work),
		[saved.voiceCast, saved.work],
	);
	const names = namesIn(saved.work);
	const nameOf = (role: VoiceAssignment["role"]) =>
		role === null ? "ナレーター" : names(role);
	const occupied = new Map(cast.map(({ role, voice }) => [voice, role]));
	const voices = options.data ?? defaultChatVoices;
	const rows = useMemo(
		() => (open ? chatVoiceChoices(saved.work, cast, voices) : []),
		[open, saved.work, cast, voices],
	);
	return (
		<details
			className="chat-voice-cast"
			onToggle={(event) => show(event.currentTarget.open)}
		>
			<summary>声の配役</summary>
			{open && (
				<div className="chat-voice-roles">
					{rows.map(({ role, voice, options, suggested }) => (
						<label key={role ?? ""}>
							<span>{nameOf(role)}</span>
							<select
								value={voice ?? ""}
								disabled={doing !== "nothing"}
								onChange={async (event) => {
									tell(undefined);
									tell(
										await session.selectVoice(role, event.currentTarget.value),
									);
								}}
							>
								{!voice && (
									<option value="" disabled>
										未設定（字幕のみ）
									</option>
								)}
								{voice && !voices.includes(voice) && (
									<option value={voice} disabled>
										{chatVoiceLabel(voice)}
									</option>
								)}
								{options.map((choice) => {
									const other = occupied.get(choice);
									const used = other !== undefined && other !== role;
									return (
										<option key={choice} value={choice} disabled={used}>
											{chatVoiceLabel(choice)}
											{choice === suggested && choice !== voice
												? " おすすめ"
												: ""}
											{used ? `（${nameOf(other)}が使用中）` : ""}
										</option>
									);
								})}
							</select>
						</label>
					))}
					{issue && (
						<p className="state" role="alert">
							{issue}
						</p>
					)}
				</div>
			)}
		</details>
	);
}
