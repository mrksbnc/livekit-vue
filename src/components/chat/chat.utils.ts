import { createDefaultGrammar, tokenize } from '@livekit/components-core';
import { h, type VNodeChild } from 'vue';

export type MessageFormatter = (message: string) => VNodeChild;

const PROTOCOL_PATTERN = /^https?:\/\//iu;

function linkHref(type: string, content: string): string {
	if (type !== 'url') {
		return `mailto:${content}`;
	}

	if (PROTOCOL_PATTERN.test(content)) {
		return content;
	}

	return `https://${content}`;
}

export function formatChatMessageLinks(message: string): VNodeChild {
	return tokenize(message, createDefaultGrammar()).map((token) => {
		if (typeof token === 'string') {
			return token;
		}

		const content = token.content;
		const href = linkHref(token.type, content);

		return h('a', { class: 'lk-chat-link', href, target: '_blank', rel: 'noreferrer' }, content);
	});
}
