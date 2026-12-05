import { computed, type Ref } from 'vue';

import { useEnsureLayoutContext } from '#/context/layout.context.ts';

export interface ClearPinButtonProps {
	readonly className?: string;
	readonly disabled?: boolean;
	readonly onClick?: () => void;
}

export interface ClearPinButtonAttributes {
	readonly disabled: boolean;
	readonly onClick: () => void;
}

export interface UseClearPinButton {
	readonly buttonProps: Ref<ClearPinButtonAttributes>;
}

export function useClearPinButton(props: ClearPinButtonProps = {}): UseClearPinButton {
	const layoutContext = useEnsureLayoutContext();

	function handleClick(): void {
		layoutContext.value.pin.dispatch({ msg: 'clear_pin' });
		props.onClick?.();
	}

	const buttonProps = computed<ClearPinButtonAttributes>(() => {
		const isDisabled = layoutContext.value.pin.state.value.length === 0 || props.disabled === true;

		return {
			disabled: isDisabled,
			onClick: handleClick,
		};
	});

	const clearPinButton: UseClearPinButton = {
		buttonProps,
	};

	return clearPinButton;
}
