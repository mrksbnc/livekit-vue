import type { TextStreamData } from '@livekit/components-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, type EffectScope } from 'vue';

import {
	EXPRESSION_ATTRIBUTE,
	parseExpression,
	useAgentExpression,
	type UseAgentExpressionProps,
} from './useAgentExpression.ts';

const transcriptionMock = await vi.hoisted(async () => {
	const { shallowRef } = await import('vue');

	return { segments: shallowRef<TextStreamData[]>([]) };
});

vi.mock('./useTranscriptions.ts', async () => {
	const { computed } = await import('vue');

	return {
		useTranscriptions: () => ({ transcriptions: computed(() => transcriptionMock.segments.value) }),
	};
});

function segment(
	attributes?: Record<string, string>,
	identity = 'agent',
	id = 'segment-1',
): TextStreamData {
	return {
		text: 'hey',
		participantInfo: { identity },
		streamInfo: { id, attributes },
	} as unknown as TextStreamData;
}

function expressive(mood: string, expression: string, identity = 'agent'): TextStreamData {
	return segment({ [EXPRESSION_ATTRIBUTE]: JSON.stringify({ mood, expression }) }, identity);
}

let scope: EffectScope | undefined;

function mount(props?: UseAgentExpressionProps): ReturnType<typeof useAgentExpression> {
	const created = effectScope();
	scope = created;
	const result = created.run(() => useAgentExpression(props));

	if (result === undefined) {
		throw new Error('scope did not run');
	}

	return result;
}

beforeEach(() => {
	vi.useFakeTimers();
	transcriptionMock.segments.value = [];
});

afterEach(() => {
	scope?.stop();
	scope = undefined;
	vi.useRealTimers();
});

describe('parseExpression', () => {
	it('reads the mood the agent normalized', () => {
		const parsed = parseExpression(
			segment({
				[EXPRESSION_ATTRIBUTE]: '{"expression":"soft, with genuine care","mood":"empathetic"}',
			}),
		);
		expect(parsed).toEqual({ mood: 'empathetic', expression: 'soft, with genuine care' });
	});

	it('returns null when the segment carries no expression', () => {
		expect(parseExpression(segment())).toBeNull();
		expect(parseExpression(segment({ 'lk.other': 'x' }))).toBeNull();
	});

	it('survives a malformed payload', () => {
		expect(parseExpression(segment({ [EXPRESSION_ATTRIBUTE]: 'not json' }))).toBeNull();
		expect(parseExpression(segment({ [EXPRESSION_ATTRIBUTE]: '{}' }))).toBeNull();
		expect(parseExpression(segment({ [EXPRESSION_ATTRIBUTE]: '"calm"' }))).toBeNull();
	});

	it('keeps the wording when an agent publishes no mood', () => {
		const parsed = parseExpression(
			segment({ [EXPRESSION_ATTRIBUTE]: '{"expression":"cheerful"}' }),
		);
		expect(parsed).toEqual({ mood: null, expression: 'cheerful' });
	});

	it('normalizes blank wording to null', () => {
		const parsed = parseExpression(
			segment({ [EXPRESSION_ATTRIBUTE]: '{"expression":"   ","mood":"calm"}' }),
		);
		expect(parsed).toEqual({ mood: 'calm', expression: null });
	});

	it('drops a mood outside the normalized set', () => {
		const parsed = parseExpression(
			segment({ [EXPRESSION_ATTRIBUTE]: '{"expression":"wry","mood":"sardonic"}' }),
		);
		expect(parsed).toEqual({ mood: null, expression: 'wry' });
	});
});

describe('useAgentExpression', () => {
	it('settles trailer-only updates when the wording stays the same', () => {
		const expressionSegment = expressive('calm', 'steady');
		transcriptionMock.segments.value = [expressionSegment];

		const { expression } = mount();

		expect(expression.value).toEqual({ mood: 'calm', expression: 'steady' });

		expressionSegment.streamInfo.attributes = {
			[EXPRESSION_ATTRIBUTE]: '{"expression":"steady","mood":"empathetic"}',
		};
		vi.advanceTimersByTime(150);

		expect(expression.value).toEqual({ mood: 'empathetic', expression: 'steady' });
	});

	it('stops polling once the expression has had time to settle', () => {
		const expressionSegment = expressive('calm', 'steady');
		transcriptionMock.segments.value = [expressionSegment];

		const { expression } = mount();

		vi.advanceTimersByTime(150 * 20);
		expressionSegment.streamInfo.attributes = {
			[EXPRESSION_ATTRIBUTE]: '{"expression":"steady","mood":"sad"}',
		};
		vi.advanceTimersByTime(150 * 5);

		expect(expression.value.mood).toBe('calm');
	});

	it('decays the mood after the speaker takes ttlTurns more turns', async () => {
		transcriptionMock.segments.value = [expressive('happy', 'bright'), segment({}, 'agent', 's2')];

		const { expression } = mount();

		expect(expression.value.mood).toBe('happy');

		transcriptionMock.segments.value = [
			...transcriptionMock.segments.value,
			segment({}, 'agent', 's3'),
		];
		await nextTick();

		expect(expression.value).toEqual({ mood: null, expression: null });
	});

	it('ages the mood only with the expressing speaker’s own turns', async () => {
		transcriptionMock.segments.value = [expressive('happy', 'bright')];

		const { expression } = mount();

		transcriptionMock.segments.value = [
			...transcriptionMock.segments.value,
			segment({}, 'user', 'u1'),
			segment({}, 'user', 'u2'),
			segment({}, 'user', 'u3'),
		];
		await nextTick();

		expect(expression.value.mood).toBe('happy');
	});

	it('never decays when ttlTurns is 0', () => {
		transcriptionMock.segments.value = [
			expressive('curious', 'leaning in'),
			segment({}, 'agent', 's2'),
			segment({}, 'agent', 's3'),
			segment({}, 'agent', 's4'),
		];

		const { expression } = mount({ ttlTurns: 0 });

		expect(expression.value.mood).toBe('curious');
	});
});
