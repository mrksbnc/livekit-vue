import type * as componentsCore from '@livekit/components-core';
import { computeMenuPosition } from '@livekit/components-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref, shallowRef } from 'vue';

import { useMenu, type UseMenuProps } from '#/internal/index.ts';

import { runInScope, stopScopes } from '../../test/scope.ts';

vi.mock('@livekit/components-core', async (importOriginal) => {
	const actual = await importOriginal<typeof componentsCore>();

	return { ...actual, computeMenuPosition: vi.fn() };
});

interface Box {
	/** The left edge in the window. */
	readonly left: number;
	/** The left edge in the positioned parent. */
	readonly offsetLeft: number;
	readonly width: number;
}

const WINDOW_WIDTH = 1024;

function createElement(tag: string, box: Box): HTMLElement {
	const element = document.createElement(tag);

	Object.defineProperties(element, {
		offsetLeft: { value: box.offsetLeft },
		offsetWidth: { value: box.width },
	});
	vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
		new DOMRect(box.left, 400, box.width, 40),
	);
	document.body.append(element);

	return element;
}

/** Opens a menu that the position helper puts at `left`, and returns the left it gets. */
function openMenu(button: Box, left: number, align?: UseMenuProps['align']): string {
	const anchor = createElement('button', button);
	const target = createElement('div', { left: 0, offsetLeft: 0, width: 288 });

	vi.mocked(computeMenuPosition).mockImplementation((_button, _menu, onUpdate) => {
		onUpdate?.(left, 100);

		return vi.fn();
	});
	runInScope(() => {
		useMenu({ button: shallowRef(anchor), menu: shallowRef(target), open: ref(true), align });

		return true;
	});

	return target.style.left;
}

describe('useMenu', () => {
	beforeEach(() => {
		vi.stubGlobal('innerWidth', WINDOW_WIDTH);
	});

	afterEach(() => {
		stopScopes();
		vi.unstubAllGlobals();
		document.body.replaceChildren();
		document.documentElement.removeAttribute('dir');
	});

	it('puts the middle of the menu on the middle of the button', () => {
		expect(openMenu({ left: 700, offsetLeft: 440, width: 40 }, 316)).toBe('316px');
	});

	it('puts the end of the menu on the end of the button', () => {
		// The button ends at 480 in its parent, and the menu is 288 wide.
		expect(openMenu({ left: 700, offsetLeft: 440, width: 40 }, 316, 'end')).toBe('192px');
	});

	it('keeps the left that fits the window when the end has no room', () => {
		// A menu that ends on the button would start 148 before the window.
		expect(openMenu({ left: 100, offsetLeft: 100, width: 40 }, 12, 'end')).toBe('12px');
	});

	it('puts the start of the menu on the start of the button in a right-to-left page', () => {
		document.documentElement.setAttribute('dir', 'rtl');

		expect(openMenu({ left: 300, offsetLeft: 8, width: 40 }, -116, 'end')).toBe('8px');
	});

	it('keeps the left that fits the window in a right-to-left page', () => {
		document.documentElement.setAttribute('dir', 'rtl');

		// A menu that starts on the button would end 64 after the window.
		expect(openMenu({ left: 800, offsetLeft: 800, width: 40 }, 724, 'end')).toBe('724px');
	});
});
