import { computeMenuPosition, wasClickOutside } from '@livekit/components-core';
import { useEventListener } from '@vueuse/core';
import { watchEffect, type Ref } from 'vue';

export interface UseMenuProps {
	/** The button that opens the menu. The menu is placed next to it. */
	readonly button: Readonly<Ref<HTMLElement | null>>;
	readonly menu: Readonly<Ref<HTMLElement | null>>;
	readonly open: Ref<boolean>;
}

// The space between the button and the menu, and between the menu and the edge of the window.
const MENU_MARGIN = 12;
// The space for two items.
const MENU_MIN_HEIGHT = 96;

function currentDocument(): Document | undefined {
	return typeof document === 'undefined' ? undefined : document;
}

/** Places a menu next to its button, and closes it on Escape and on a click outside. */
export function useMenu({ button, menu, open }: UseMenuProps): void {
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
				left: `${x}px`,
				top: `${y}px`,
				maxHeight: `${Math.max(space, MENU_MIN_HEIGHT)}px`,
			});
		});

		onCleanup(cleanup);
	});
}
