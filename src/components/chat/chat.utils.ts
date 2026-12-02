import { createDefaultGrammar, tokenize } from '@livekit/components-core';
import { h, type VNodeChild } from 'vue';

/** Turns a chat message into what `ChatEntry` renders as its body. */
export type MessageFormatter = (message: string) => VNodeChild;

/**
 * Renders URLs and email addresses in a message as links that open in a new tab. Pass it as the
 * `messageFormatter` of `ChatEntry` or `Chat`.
 */
export function formatChatMessageLinks(message: string): VNodeChild {
  return tokenize(message, createDefaultGrammar()).map((token) => {
    if (typeof token === 'string') {
      return token;
    }
    const content = token.content.toString();
    const href =
      token.type === 'url'
        ? /^https?:\/\//i.test(content)
          ? content
          : `https://${content}`
        : `mailto:${content}`;
    return h('a', { class: 'lk-chat-link', href, target: '_blank', rel: 'noreferrer' }, content);
  });
}
