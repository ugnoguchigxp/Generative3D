import { Pause, Play } from "lucide-react";

export function Choice<T extends string>({
	label,
	choices,
	value,
	onChange,
}: {
	label: string;
	choices: Record<T, string>;
	value: T;
	onChange(value: T): void;
}) {
	return (
		<label className="preview-choice">
			{label}
			<select
				value={value}
				onChange={(event) => onChange(event.currentTarget.value as T)}
			>
				{Object.entries<string>(choices).map(([key, name]) => (
					<option value={key} key={key}>
						{name}
					</option>
				))}
			</select>
		</label>
	);
}

export function Playback({
	paused,
	onChange,
}: {
	paused: boolean;
	onChange(paused: boolean): void;
}) {
	return (
		<button className="tool" type="button" onClick={() => onChange(!paused)}>
			{paused ? <Play className="icon" /> : <Pause className="icon" />}
			{paused ? "再生" : "一時停止"}
		</button>
	);
}
