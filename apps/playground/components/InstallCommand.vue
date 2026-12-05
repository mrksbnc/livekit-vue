<template>
	<CodeBlock
		:code="command"
		:lang="CODE_LANGUAGE.SHELL"
	>
		<template #header>
			<div
				class="install-tabs"
				role="tablist"
				aria-label="Package manager"
				@keydown="onKeydown"
			>
				<button
					v-for="info in PACKAGE_MANAGERS"
					:key="info.id"
					:ref="(element) => setTab(info.id, element)"
					type="button"
					role="tab"
					class="install-tab"
					:aria-selected="info.id === manager"
					:tabindex="info.id === manager ? 0 : -1"
					@click="manager = info.id"
				>
					<PackageManagerIcon :manager="info.id" />
					{{ info.id }}
				</button>
			</div>
		</template>
	</CodeBlock>
</template>

<script setup lang="ts">
	import { useLocalStorage } from '@vueuse/core';
	import { computed, type ComponentPublicInstance } from 'vue';

	import { CODE_LANGUAGE } from '../highlight.ts';
	import {
		installCommand,
		isPackageManager,
		PACKAGE_MANAGER,
		PACKAGE_MANAGERS,
		type PackageManager,
	} from '../package-managers.ts';
	import CodeBlock from './CodeBlock.vue';
	import PackageManagerIcon from './PackageManagerIcon.vue';

	const props = defineProps<{
		packages: string;
	}>();

	const stored = useLocalStorage<string>('lk-site-package-manager', PACKAGE_MANAGER.PNPM);

	const manager = computed<PackageManager>({
		get: () => (isPackageManager(stored.value) ? stored.value : PACKAGE_MANAGER.PNPM),
		set: (value) => {
			stored.value = value;
		},
	});

	const command = computed<string>(() => installCommand(manager.value, props.packages));

	const tabs = new Map<PackageManager, HTMLElement>();

	function setTab(id: PackageManager, element: Element | ComponentPublicInstance | null): void {
		if (element instanceof HTMLElement) {
			tabs.set(id, element);
		} else {
			tabs.delete(id);
		}
	}

	function onKeydown(event: KeyboardEvent): void {
		const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

		if (step === undefined) {
			return;
		}

		event.preventDefault();
		const index = PACKAGE_MANAGERS.findIndex((info) => info.id === manager.value);
		const count = PACKAGE_MANAGERS.length;
		const next = PACKAGE_MANAGERS[(index + step + count) % count];

		if (next !== undefined) {
			manager.value = next.id;
			tabs.get(next.id)?.focus();
		}
	}
</script>

<style scoped>
	.install-tabs {
		display: flex;
		gap: 0.25rem;
		padding-right: 4rem;
		overflow-x: auto;
	}

	.install-tab {
		display: inline-flex;
		align-items: center;
		gap: 0.4375rem;
		padding: 0.25rem 0.625rem;
		border: 1px solid transparent;
		border-radius: calc(var(--site-radius) - 0.125rem);
		background: none;
		color: var(--site-muted);
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
		transition:
			color var(--site-transition),
			background-color var(--site-transition);
	}

	.install-tab:hover {
		color: var(--site-fg);
	}

	.install-tab[aria-selected='true'] {
		border-color: var(--site-line-strong);
		background: var(--site-bg);
		color: var(--site-fg);
	}

	.install-tab:focus-visible {
		outline: 2px solid var(--site-focus);
		outline-offset: 1px;
	}
</style>
