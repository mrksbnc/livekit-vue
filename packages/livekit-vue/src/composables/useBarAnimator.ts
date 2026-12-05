import {
	computed,
	getCurrentScope,
	onScopeDispose,
	ref,
	toValue,
	watch,
	type ComputedRef,
	type MaybeRefOrGetter,
} from 'vue';

import type { AgentState } from '#/types/agent.types.ts';

export interface UseBarAnimatorProps {
	readonly state: MaybeRefOrGetter<AgentState | undefined>;
	readonly columns: MaybeRefOrGetter<number>;
	readonly interval: MaybeRefOrGetter<number>;
}

export interface UseBarAnimator {
	readonly highlightedIndices: ComputedRef<number[]>;
}

function connectingSequence(columns: number): number[][] {
	return Array.from({ length: columns }, (_, x) => [x, columns - 1 - x]);
}

function listeningSequence(columns: number): number[][] {
	return [[Math.floor(columns / 2)], [-1]];
}

function sequenceFor(state: AgentState | undefined, columns: number): number[][] {
	switch (state) {
		case 'thinking':
		case 'listening':
			return listeningSequence(columns);
		case 'connecting':
		case 'initializing':
			return connectingSequence(columns);
		case undefined:
		case 'speaking':
			return [Array.from({ length: columns }, (_, idx) => idx)];
		case 'disconnected':
		case 'failed':
		case 'idle':
		case 'pre-connect-buffering':
			break;
	}

	return [[]];
}

export function useBarAnimator(props: UseBarAnimatorProps): UseBarAnimator {
	const index = ref<number>(0);

	const sequence = computed<number[][]>(() => {
		return sequenceFor(toValue(props.state), toValue(props.columns));
	});

	const highlightedIndices = computed<number[]>(() => {
		return sequence.value[index.value % sequence.value.length] ?? [];
	});

	let frame: number | null = null;

	function stop(): void {
		if (frame !== null && typeof cancelAnimationFrame !== 'undefined') {
			cancelAnimationFrame(frame);
		}

		frame = null;
	}

	watch(
		[sequence, () => toValue(props.interval)],
		([, interval]) => {
			stop();
			index.value = 0;

			if (typeof requestAnimationFrame === 'undefined') {
				return;
			}

			let startTime = performance.now();

			function animate(time: DOMHighResTimeStamp): void {
				if (time - startTime >= interval) {
					index.value += 1;
					startTime = time;
				}

				frame = requestAnimationFrame(animate);
			}

			frame = requestAnimationFrame(animate);
		},
		{ immediate: true },
	);

	if (getCurrentScope() !== undefined) {
		onScopeDispose(stop);
	}

	const barAnimator: UseBarAnimator = {
		highlightedIndices,
	};

	return barAnimator;
}
