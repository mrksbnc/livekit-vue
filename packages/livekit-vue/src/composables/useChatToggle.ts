import { computed, type ComputedRef } from 'vue';

import { useEnsureLayoutContext } from '#/context/layout.context.ts';

export interface ChatToggleAttributes {
	readonly 'aria-pressed': string;
}

export interface UseChatToggle {
	readonly isVisible: ComputedRef<boolean>;
	readonly toggle: () => void;
	readonly show: () => void;
	readonly hide: () => void;
	readonly unreadCount: ComputedRef<number>;
	readonly attributes: ComputedRef<ChatToggleAttributes>;
}

export function useChatToggle(): UseChatToggle {
	const layoutContext = useEnsureLayoutContext();

	const isVisible = computed<boolean>(() => {
		return layoutContext.value.widget.state.value.showChat;
	});

	const unreadCount = computed<number>(() => {
		return layoutContext.value.widget.state.value.unreadMessages;
	});

	const attributes = computed<ChatToggleAttributes>(() => {
		return {
			'aria-pressed': `${isVisible.value}`,
		};
	});

	function toggle(): void {
		layoutContext.value.widget.dispatch({ msg: 'toggle_chat' });
	}

	function show(): void {
		layoutContext.value.widget.dispatch({ msg: 'show_chat' });
	}

	function hide(): void {
		layoutContext.value.widget.dispatch({ msg: 'hide_chat' });
	}

	const chatToggle: UseChatToggle = {
		isVisible,
		toggle,
		show,
		hide,
		unreadCount,
		attributes,
	};

	return chatToggle;
}
