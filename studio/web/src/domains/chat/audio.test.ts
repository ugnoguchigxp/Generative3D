import { expect, it, vi } from "bun:test";
import {
	audioAt,
	audioKey,
	discardChatAudio,
	prepareChatAudio,
	takeChatAudio,
} from "./audio";

it("hands over a single audio context and closes abandoned contexts", () => {
	const resume = vi.fn().mockRejectedValue(new Error("permission denied"));
	const close = vi.fn().mockResolvedValue(undefined);
	class Context {
		resume = resume;
		close = close;
	}
	vi.stubGlobal("AudioContext", Context);
	try {
		prepareChatAudio();
		prepareChatAudio();
		expect(takeChatAudio()).toBeInstanceOf(Context);
		expect(takeChatAudio()).toBeUndefined();
		expect(resume).toHaveBeenCalledTimes(2);
		expect(close).not.toHaveBeenCalled();
		prepareChatAudio();
		discardChatAudio();
		expect(close).toHaveBeenCalledTimes(1);
	} finally {
		discardChatAudio();
		vi.unstubAllGlobals();
	}
});

it("distinguishes a version preview from the same number used as a revision", () => {
	expect(audioAt(8)).toEqual({ revision: 8 });
	expect(audioAt({ version: 8 })).toEqual({ version: 8 });
	expect(audioKey(8)).not.toBe(audioKey({ version: 8 }));
	expect(audioKey({ version: 7 })).not.toBe(audioKey({ version: 8 }));
});
