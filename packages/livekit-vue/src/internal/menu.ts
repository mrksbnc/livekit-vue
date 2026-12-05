import { computeMenuPosition, wasClickOutside } from '@livekit/components-core';
import { useEventListener } from '@vueuse/core';
import { watchEffect, type Ref } from 'vue';

export interface UseMenuProps {
	/** The button that opens the menu. The menu is placed next to it. */
	readonly button: Readonly<Ref<HTMLElement | null>>;
	readonly menu: Readonly<Ref<HTMLElement | null>>;
	readonly open: Ref<boolean>;
	/**
	 * Where the menu is across its button. `end` puts the end edge of the menu on the end edge of the
	 * button, for a button at the end of its box. The button and the menu then need the same
	 * positioned parent.
	 *
	 * @default 'center'
	 */
	readonly align?: 'center' | 'end';
}

// The space between the button and the menu, and between the menu and the edge of the window.
const MENU_MARGIN = 12;
// The space for two items.
const MENU_MIN_HEIGHT = 96;

function currentDocument(): Document | undefined {
	return typeof document === 'undefined' ? undefined : document;
}

/**
 * The left of a menu whose end edge is on the end edge of its button. Where the window has no room
 * for that, the menu keeps the left that fits the window.
 */
function alignToEnd(anchor: HTMLElement, target: HTMLElement, left: number): number {
	const box = anchor.getBoundingClientRect();

	if (getComputedStyle(anchor).direction === 'rtl') {
		return box.left + target.offsetWidth > window.innerWidth - MENU_MARGIN
			? left
			: Math.max(left, anchor.offsetLeft);
	}

	return box.right - target.offsetWidth < MENU_MARGIN
		? left
		: Math.min(left, anchor.offsetLeft + anchor.offsetWidth - target.offsetWidth);
}

/** Places a menu next to its button, and closes it on Escape and on a click outside. */
export function useMenu({ button, menu, open, align = 'center' }: UseMenuProps): void {
	useEventListener(currentDocument, 'click', (event: MouseEvent) => {
		if (!open.value || menu.value === null || button.value === null) {
			return;
		}

		if (event.target instanceof Node && button.value.contains(event.target)) {
			return;
		}

		if (wasClickOutside(menu.value, event)) {
			open.value = false;
		}
	});

	useEventListener(currentDocument, 'keydown', (event: KeyboardEvent) => {
		if (!open.value || event.key !== 'Escape') {
			return;
		}

		open.value = false;

		if (menu.value?.contains(document.activeElement) === true) {
			button.value?.focus();
		}
	});

	watchEffect((onCleanup) => {
		if (!open.value || button.value === null || menu.value === null) {
			return;
		}

		const anchor = button.value;
		const target = menu.value;
		const cleanup = computeMenuPosition(anchor, target, (x, y) => {
			const { top, bottom } = anchor.getBoundingClientRect();
			const space = Math.max(top, window.innerHeight - bottom) - MENU_MARGIN;

			Object.assign(target.style, {
				left: `${align === 'end' ? alignToEnd(anchor, target, x) : x}px`,
				top: `${y}px`,
				maxHeight: `${Math.max(space, MENU_MIN_HEIGHT)}px`,
			});
		});

		onCleanup(cleanup);
	});
}
