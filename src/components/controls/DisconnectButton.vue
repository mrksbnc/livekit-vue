<template>
  <button class="lk-button lk-disconnect-button" :disabled="disabled">
    <PhoneHangUpSvg class="lk-icon" />
  </button>
</template>

<script setup lang="ts">
import PhoneHangUpSvg from '@/assets/icons/phone-hang-up.svg?component';
import type { DisconnectButtonProps } from './buttons';

import { useDisconnectButton } from '@/composables';
import { computed } from 'vue';

const props = defineProps<DisconnectButtonProps>();

const disconnectButton = useDisconnectButton(props);

const disabled = computed<boolean>(() => disconnectButton.disabled.value);
</script>
