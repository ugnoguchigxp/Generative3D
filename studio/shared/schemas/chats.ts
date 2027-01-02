/** What the API tells the first page of the chat. (It reads nothing of what a work is made of, which takes long to load.) */
import { z } from "zod";
import { googleVoice, voiceAssignment } from "../chat-speech";

/** GET /api/works: the chats that something came of, the one changed last first. */
export const chatList = z.array(
	z.object({
		id: z.string(),
		/** Empty if nobody has called it anything. */
		title: z.string(),
		/** What was asked for first. */
		request: z.string().optional(),
		/** In ISO 8601, in UTC. */
		updatedAt: z.string(),
	}),
);
export type Chat = z.infer<typeof chatList>[number];

const clipTarget = z.string().min(1).max(160);
const number = z.int().min(1);
export const chatVoiceRequest = z.union([
	z.strictObject({ revision: number, event: clipTarget }),
	z.strictObject({ version: number, event: clipTarget }),
]);

export const chatVoiceSelection = voiceAssignment.extend({
	revision: z.int().min(1),
});
export const chatVoiceOptions = z.array(googleVoice).min(1);

export const chatEffectRequest = z.union([
	z.strictObject({ revision: number, target: clipTarget }),
	z.strictObject({ version: number, target: clipTarget }),
]);
