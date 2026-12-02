import { useEventListener } from '@vueuse/core';
import { ref, toValue, type MaybeRefOrGetter } from 'vue';

export interface UseSwipeOptions {
	readonly minSwipeDistance?: number;
	readonly onLeftSwipe?: () => void;
	readonly onRightSwipe?: () => void;
}

export interface UseSwipeProps {
	readonly element: MaybeRefOrGetter<HTMLElement | null | undefined>;
	readonly options: UseSwipeOptions;
}

export interface UseSwipe {
	readonly onTouchStart: (event: TouchEvent) => void;
	readonly onTouchMove: (event: TouchEvent) => void;
	readonly onTouchEnd: () => void;
}

const DEFAULT_MIN_SWIPE_DISTANCE = 50;

function getClientX(event: TouchEvent): number | null {
	return event.targetTouches[0]?.clientX ?? null;
}

export function useSwipe(props: UseSwipeProps): UseSwipe {
	const touchEnd = ref<number | null>(null);
	const touchStart = ref<number | null>(null);
	const minSwipeDistance = props.options.minSwipeDistance ?? DEFAULT_MIN_SWIPE_DISTANCE;

	function onTouchStart(event: TouchEvent): void {
		touchEnd.value = null;
		touchStart.value = getClientX(event);
	}

	function onTouchMove(event: TouchEvent): void {
		touchEnd.value = getClientX(event);
	}

	function onTouchEnd(): void {
		if (
			touchStart.value === null ||
			touchEnd.value === null ||
			touchStart.value === 0 ||
			touchEnd.value === 0
		) {
			return;
		}

		const distance = touchStart.value - touchEnd.value;

		if (distance > minSwipeDistance) {
			props.options.onLeftSwipe?.();
		}

		if (distance < -minSwipeDistance) {
			props.options.onRightSwipe?.();
		}
	}

	function getElement(): HTMLElement | null | undefined {
		return toValue(props.element);
	}

	useEventListener(getElement, 'touchstart', onTouchStart, { passive: true });
	useEventListener(getElement, 'touchmove', onTouchMove, { passive: true });
	useEventListener(getElement, 'touchend', onTouchEnd, { passive: true });

	const result: UseSwipe = {
		onTouchStart,
		onTouchMove,
		onTouchEnd,
	};

	return result;
}
