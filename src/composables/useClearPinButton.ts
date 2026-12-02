import { useEnsureLayoutContext } from '@/context/layout.context';
import { computed, type Ref } from 'vue';

export type ClearPinButtonProps = {
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
};

export type UseClearPinButton = {
  buttonProps: Ref<{
    disabled: boolean;
    onClick: () => void;
  }>;
};

export function useClearPinButton(props: ClearPinButtonProps = {}): UseClearPinButton {
  const layoutContext = useEnsureLayoutContext();

  const buttonProps = computed<{ disabled: boolean; onClick: () => void }>(() => {
    const pin = layoutContext.value.pin;
    const isDisabled = !pin.state.value.length || props.disabled || false;

    const handleClick = (): void => {
      pin.dispatch({ msg: 'clear_pin' });
      props.onClick?.();
    };

    return {
      disabled: isDisabled,
      onClick: handleClick,
    };
  });

  return {
    buttonProps,
  };
}
