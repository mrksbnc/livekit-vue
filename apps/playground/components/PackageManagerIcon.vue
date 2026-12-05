<template>
	<svg
		class="package-manager-icon"
		aria-hidden="true"
		focusable="false"
		viewBox="0 0 16 16"
		width="14"
		height="14"
	>
		<template v-if="manager === PACKAGE_MANAGER.NPM">
			<rect
				width="16"
				height="16"
				rx="2"
				fill="#cb3837"
			/>
			<path
				d="M4 4h8v8h-2V6H8v6H4z"
				fill="#fff"
			/>
		</template>
		<template v-else-if="manager === PACKAGE_MANAGER.PNPM">
			<rect
				v-for="square in PNPM_SQUARES"
				:key="`${square.x}-${square.y}`"
				:x="square.x"
				:y="square.y"
				width="4.6"
				height="4.6"
				:fill="square.fill"
			/>
		</template>
		<template v-else-if="manager === PACKAGE_MANAGER.YARN">
			<circle
				cx="8"
				cy="8"
				r="8"
				fill="#2c8ebb"
			/>
			<path
				d="m5.25 4.5 2.75 4 2.75-4M8 8.5v3.5"
				fill="none"
				stroke="#fff"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</template>
		<template v-else>
			<ellipse
				cx="8"
				cy="8.75"
				rx="7"
				ry="5.75"
				fill="#fbf0df"
				stroke="#3b2f26"
			/>
			<circle
				cx="5.75"
				cy="8.25"
				r="0.9"
				fill="#3b2f26"
			/>
			<circle
				cx="10.25"
				cy="8.25"
				r="0.9"
				fill="#3b2f26"
			/>
			<path
				d="M7 9.75q1 .9 2 0"
				fill="none"
				stroke="#3b2f26"
				stroke-width="0.8"
				stroke-linecap="round"
			/>
		</template>
	</svg>
</template>

<script setup lang="ts">
	import { PACKAGE_MANAGER, type PackageManager } from '../package-managers.ts';

	interface PnpmSquare {
		readonly x: number;
		readonly y: number;
		readonly fill: string;
	}

	defineProps<{
		manager: PackageManager;
	}>();

	const YELLOW = '#f9ad00';
	const GREY = '#7a7a7a';

	const PNPM_SQUARES: readonly PnpmSquare[] = [
		{ x: 0, y: 0, fill: YELLOW },
		{ x: 5.7, y: 0, fill: YELLOW },
		{ x: 11.4, y: 0, fill: YELLOW },
		{ x: 5.7, y: 5.7, fill: GREY },
		{ x: 11.4, y: 5.7, fill: YELLOW },
		{ x: 0, y: 11.4, fill: GREY },
		{ x: 5.7, y: 11.4, fill: GREY },
		{ x: 11.4, y: 11.4, fill: GREY },
	];
</script>

<style scoped>
	.package-manager-icon {
		flex: none;
	}
</style>
