import type { AgentState } from '@/types/agent.types';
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

export type UseBarAnimatorProps = {
  /** The agent state to animate. Unset highlights every bar. */
  state: MaybeRefOrGetter<AgentState | undefined>;
  /** The number of bars. */
  columns: MaybeRefOrGetter<number>;
  /** The time between two steps of the animation, in milliseconds. */
  interval: MaybeRefOrGetter<number>;
};

export type UseBarAnimator = {
  /** The indices of the bars to highlight in the current step. */
  highlightedIndices: ComputedRef<number[]>;
};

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
    default:
      return [[]];
  }
}

/** Steps through the bar highlight sequence of an agent state, for a bar visualizer. */
export function useBarAnimator(props: UseBarAnimatorProps): UseBarAnimator {
  const sequence = computed<number[][]>(() =>
    sequenceFor(toValue(props.state), toValue(props.columns)),
  );
  const index = ref<number>(0);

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
      if (typeof requestAnimationFrame === 'undefined') return;

      let startTime = performance.now();
      const animate = (time: DOMHighResTimeStamp): void => {
        if (time - startTime >= interval) {
          index.value += 1;
          startTime = time;
        }
        frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    },
    { immediate: true },
  );

  if (getCurrentScope()) {
    onScopeDispose(stop);
  }

  const highlightedIndices = computed<number[]>(
    () => sequence.value[index.value % sequence.value.length] ?? [],
  );

  return { highlightedIndices };
}
