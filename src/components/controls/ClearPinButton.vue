<script setup lang="ts">
import { useStyleAttrs, type LkStyleProps } from '@/components/style';
import { useClearPinButton } from '@/composables/useClearPinButton';

export type ClearPinButtonComponentProps = LkStyleProps & {
  disabled?: boolean;
};

const props = withDefaults(defineProps<ClearPinButtonComponentProps>(), { disabled: undefined });

const emit = defineEmits<{ click: [] }>();

defineSlots<{ default?: () => unknown }>();

const { buttonProps } = useClearPinButton({
  get disabled() {
    return props.disabled;
  },
  onClick: () => emit('click'),
});
const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-clear-pin-button']);
</script>

<template>
  <button
    type="button"
    v-bind="styleAttrs"
    :disabled="buttonProps.disabled"
    @click="buttonProps.onClick"
  >
    <slot />
  </button>
</template>
