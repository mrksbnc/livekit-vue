import { log } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { getCurrentScope, onScopeDispose } from 'vue';

import { getAudioOutputState } from '#/composables/useAudioOutput.ts';

export interface UseChime {
	readonly play: () => void;
}

interface SelectableOutput {
	setSinkId: (deviceId: string) => Promise<void>;
}

const NOTES = [
	{ frequency: 660, start: 0 },
	{ frequency: 880, start: 0.12 },
] as const;
/** In seconds. */
const NOTE_DURATION = 0.3;
/** Quiet enough to not cover a voice. */
const VOLUME = 0.06;
/** A browser can hold the sound back until the next click. The chime is then too late to play. */
const MAX_DELAY = 500;

function canSelectOutput(context: AudioContext): context is AudioContext & SelectableOutput {
	return 'setSinkId' in context && typeof context.setSinkId === 'function';
}

function playNote(context: AudioContext, frequency: number, start: number): void {
	const oscillator = context.createOscillator();
	const gain = context.createGain();

	oscillator.frequency.value = frequency;
	gain.gain.setValueAtTime(0, start);
	gain.gain.linearRampToValueAtTime(VOLUME, start + 0.01);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + NOTE_DURATION);
	oscillator.connect(gain).connect(context.destination);
	oscillator.start(start);
	oscillator.stop(start + NOTE_DURATION);
}

async function selectOutput(context: AudioContext, deviceId: string): Promise<void> {
	if (canSelectOutput(context)) {
		await context.setSinkId(deviceId === 'default' ? '' : deviceId);
	}
}

/**
 * A short sound on the speaker of the call. It is silent while the audio of the call is muted.
 */
export function useChime(room: () => Room): UseChime {
	let context: AudioContext | undefined;

	async function playNow(): Promise<void> {
		if (typeof AudioContext === 'undefined' || !getAudioOutputState(room()).value) {
			return;
		}

		context ??= new AudioContext();

		const current = context;
		const requestedAt = performance.now();
		const deviceId = room().getActiveDevice('audiooutput');

		if (deviceId !== undefined) {
			await selectOutput(current, deviceId);
		}

		await current.resume();

		if (current.state !== 'running' || performance.now() - requestedAt > MAX_DELAY) {
			return;
		}

		for (const { frequency, start } of NOTES) {
			playNote(current, frequency, current.currentTime + start);
		}
	}

	function play(): void {
		playNow().catch((error: unknown) => {
			log.warn('Failed to play the sound:', error);
		});
	}

	if (getCurrentScope() !== undefined) {
		onScopeDispose(() => {
			context?.close().catch(() => undefined);
		});
	}

	const result: UseChime = {
		play,
	};

	return result;
}
