import type { ReactNode } from "react";

export function ChatArtifact({
	title,
	actions,
	children,
}: {
	title?: string;
	actions?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="chat-scene" aria-labelledby="chat-artifact">
			<header className="chat-artifact-heading">
				<h2 id="chat-artifact">アーティファクト</h2>
				{title && <p title={title}>{title}</p>}
				{actions && <div className="chat-artifact-actions">{actions}</div>}
			</header>
			{children}
		</section>
	);
}
