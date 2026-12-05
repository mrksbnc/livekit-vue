import { describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';

import { useSwipe } from '#/composables/useSwipe.ts';

import { runInScope } from '../../test/scope.ts';

function touch(clientX: number | undefined): TouchEvent {
	const targetTouches = clientX === undefined ? [] : [{ clientX }];

	return { targetTouches } as unknown as TouchEvent;
}

describe('useSwipe', () => {
	it('calls onLeftSwipe when the finger moves left further than the distance', () => {
		const onLeftSwipe = vi.fn();
		const onRightSwipe = vi.fn();
		const { result } = runInScope(() =>
			useSwipe({ element: null, options: { onLeftSwipe, onRightSwipe } }),
		);

		result.onTouchStart(touch(200));
		result.onTouchMove(touch(100));
		result.onTouchEnd();

		expect(onLeftSwipe).toHaveBeenCalledTimes(1);
		expect(onRightSwipe).not.toHaveBeenCalled();
	});

	it('calls onRightSwipe when the finger moves right further than the distance', () => {
		const onRightSwipe = vi.fn();
		const { result } = runInScope(() => useSwipe({ element: null, options: { onRightSwipe } }));

		result.onTouchStart(touch(100));
		result.onTouchMove(touch(200));
		result.onTouchEnd();

		expect(onRightSwipe).toHaveBeenCalledTimes(1);
	});

	it('ignores a move shorter than the minimum distance', () => {
		const onLeftSwipe = vi.fn();
		const { result } = runInScope(() =>
			useSwipe({ element: null, options: { minSwipeDistance: 120, onLeftSwipe } }),
		);

		result.onTouchStart(touch(200));
		result.onTouchMove(touch(100));
		result.onTouchEnd();

		expect(onLeftSwipe).not.toHaveBeenCalled();
	});

	it('ignores a tap and a touch without coordinates', () => {
		const onLeftSwipe = vi.fn();
		const { result } = runInScope(() => useSwipe({ element: null, options: { onLeftSwipe } }));

		result.onTouchStart(touch(200));
		result.onTouchEnd();
		result.onTouchStart(touch(undefined));
		result.onTouchMove(touch(10));
		result.onTouchEnd();

		expect(onLeftSwipe).not.toHaveBeenCalled();
	});

	it('listens to the touch events of the element', async () => {
		const onLeftSwipe = vi.fn();
		const element = shallowRef<HTMLElement | null>(null);

		runInScope(() => useSwipe({ element, options: { onLeftSwipe } }));

		const target = document.createElement('div');

		element.value = target;
		await nextTick();

		const start = new Event('touchstart');
		const move = new Event('touchmove');

		Object.defineProperty(start, 'targetTouches', { value: [{ clientX: 300 }] });
		Object.defineProperty(move, 'targetTouches', { value: [{ clientX: 100 }] });

		target.dispatchEvent(start);
		target.dispatchEvent(move);
		target.dispatchEvent(new Event('touchend'));

		expect(onLeftSwipe).toHaveBeenCalledTimes(1);
	});
});
