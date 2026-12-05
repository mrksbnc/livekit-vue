import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

import { FocusLayoutContainer } from '#/components/index.ts';

const size = vi.hoisted(() => ({ width: 0, height: 0 }));

vi.mock('@vueuse/core', async (importOriginal) => {
	const actual = await importOriginal<Record<string, unknown>>();
	const { ref } = await import('vue');

	return {
		...actual,
		useElementSize: () => ({
			width: ref(size.width),
			height: ref(size.height),
			stop: () => undefined,
		}),
	};
});

describe('FocusLayoutContainer', () => {
	it.each([
		{ device: 'a page without a size', width: 0, height: 0, orientation: 'horizontal' },
		{ device: 'a desktop', width: 1440, height: 631, orientation: 'horizontal' },
		{ device: 'a landscape phone', width: 568, height: 224, orientation: 'horizontal' },
		{ device: 'a landscape tablet', width: 1024, height: 672, orientation: 'horizontal' },
		{ device: 'a portrait tablet', width: 768, height: 928, orientation: 'vertical' },
		{ device: 'a phone', width: 390, height: 568, orientation: 'vertical' },
		{ device: 'a small panel', width: 360, height: 240, orientation: 'vertical' },
	])('is $orientation on $device', ({ width, height, orientation }) => {
		size.width = width;
		size.height = height;

		const wrapper = mount(FocusLayoutContainer);

		expect(wrapper.attributes('data-lk-orientation')).toBe(orientation);
	});
});
