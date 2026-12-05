import { ParticipantAgentAttributes, type TextStreamData } from '@livekit/components-core';
import { useIntervalFn } from '@vueuse/core';
import { shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { useTranscriptions, type UseTranscriptionsProps } from './useTranscriptions.ts';

export const EXPRESSION_ATTRIBUTE = ParticipantAgentAttributes.Expression;

export const DEFAULT_MOOD_TTL_TURNS = 2;

export const AGENT_MOODS = [
	'excited',
	'happy',
	'playful',
	'curious',
	'surprised',
	'hopeful',
	'empathetic',
	'sad',
	'angry',
	'anxious',
	'calm',
] as const;

export type AgentMood = (typeof AGENT_MOODS)[number];

export interface AgentExpression {
	readonly mood: AgentMood | null;
	readonly expression: string | null;
}

export interface UseAgentExpressionProps extends UseTranscriptionsProps {
	readonly ttlTurns?: MaybeRefOrGetter<number | undefined>;
}

export interface UseAgentExpression {
	readonly expression: Readonly<ShallowRef<AgentExpression>>;
}

const EXPRESSION_SETTLE_INTERVAL_MILLISECONDS = 150;

const EXPRESSION_SETTLE_TICKS = 20;

const NO_EXPRESSION: AgentExpression = { mood: null, expression: null };

function isAgentMood(value: unknown): value is AgentMood {
	return AGENT_MOODS.some((mood) => mood === value);
}

function sameExpression(first: AgentExpression, second: AgentExpression): boolean {
	return first.mood === second.mood && first.expression === second.expression;
}

function readPayload(raw: string | undefined): object | null {
	if (raw === undefined || raw === '') {
		return null;
	}

	let parsed: unknown;

	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}

	return typeof parsed === 'object' && parsed !== null ? parsed : null;
}

export function parseExpression(segment: TextStreamData): AgentExpression | null {
	const payload = readPayload(segment.streamInfo.attributes?.[EXPRESSION_ATTRIBUTE]);

	if (payload === null) {
		return null;
	}

	const rawExpression: unknown = Reflect.get(payload, 'expression');
	const rawMood: unknown = Reflect.get(payload, 'mood');
	const expression = typeof rawExpression === 'string' ? rawExpression.trim() : '';
	const mood = isAgentMood(rawMood) ? rawMood : null;

	if (expression === '' && mood === null) {
		return null;
	}

	const result: AgentExpression = {
		mood,
		expression: expression === '' ? null : expression,
	};

	return result;
}

export function currentExpression(segments: TextStreamData[], ttlTurns: number): AgentExpression {
	const trailingIdentities: string[] = [];

	for (const segment of segments.toReversed()) {
		const parsed = parseExpression(segment);
		const speaker = segment.participantInfo.identity;

		if (parsed === null) {
			trailingIdentities.push(speaker);
			continue;
		}

		const turnsSince = trailingIdentities.filter((identity) => identity === speaker).length;

		if (ttlTurns > 0 && turnsSince >= ttlTurns) {
			return NO_EXPRESSION;
		}

		return parsed;
	}

	return NO_EXPRESSION;
}

export function useAgentExpression(props: UseAgentExpressionProps = {}): UseAgentExpression {
	const { transcriptions } = useTranscriptions(props);

	const expression = shallowRef<AgentExpression>(NO_EXPRESSION);

	let ticks = 0;

	function update(): void {
		const ttlTurns = toValue(props.ttlTurns) ?? DEFAULT_MOOD_TTL_TURNS;
		const next = currentExpression(transcriptions.value, ttlTurns);

		if (!sameExpression(next, expression.value)) {
			expression.value = next;
		}
	}

	const { pause, resume } = useIntervalFn(
		() => {
			update();
			ticks += 1;

			if (ticks >= EXPRESSION_SETTLE_TICKS) {
				pause();
			}
		},
		EXPRESSION_SETTLE_INTERVAL_MILLISECONDS,
		{ immediate: false },
	);

	watch(
		[transcriptions, (): number | undefined => toValue(props.ttlTurns)],
		() => {
			update();
			ticks = 0;
			resume();
		},
		{ immediate: true },
	);

	const agentExpression: UseAgentExpression = {
		expression,
	};

	return agentExpression;
}
