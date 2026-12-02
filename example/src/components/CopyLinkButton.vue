<template>
	<button
		class="lk-button"
		type="button"
		@click="copy"
	>
		{{ copied ? 'Link copied' : 'Copy link' }}
	</button>
</template>

<script setup lang="ts">
	import { onBeforeUnmount, ref } from 'vue';

	const copied = ref<boolean>(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function copy(): void {
		navigator.clipboard
			.writeText(window.location.href)
			.then(() => {
				copied.value = true;
				clearTimeout(timer);
				timer = setTimeout(() => (copied.value = false), 2000);
			})
			.catch(() => (copied.value = false));
	}

	onBeforeUnmount(() => clearTimeout(timer));
</script>
