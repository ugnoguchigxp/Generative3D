import { Link } from "@tanstack/react-router";
import { PanelLeft } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sessions } from "./sessions";

export function ChatLayout({
	current,
	revision,
	conversation,
	artifact,
}: {
	current?: string;
	revision?: number;
	conversation: ReactNode;
	artifact: ReactNode;
}) {
	const [showSessions, setShowSessions] = useState(false);
	return (
		<main className="chat">
			<header className="chat-top">
				<Link to="/" aria-label="ホーム" title="ホーム">
					Generative3D
				</Link>
				<h1>chat</h1>
				<button
					type="button"
					className="chat-sessions-toggle"
					aria-expanded={showSessions}
					aria-controls="chat-sessions"
					onClick={() => setShowSessions(!showSessions)}
				>
					<PanelLeft className="icon" aria-hidden="true" />
					セッション一覧
				</button>
			</header>
			<aside
				id="chat-sessions"
				data-open={showSessions}
				className="chat-sessions"
			>
				<Sessions
					current={current}
					revision={revision}
					onPick={() => setShowSessions(false)}
				/>
			</aside>
			{conversation}
			{artifact}
		</main>
	);
}
