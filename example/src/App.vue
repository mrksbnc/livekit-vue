<template>
	<div class="app">
		<AppSidebar />
		<main class="app-main">
			<RouterView v-slot="{ Component, route }">
				<component
					:is="Component"
					:key="route.path"
				/>
			</RouterView>
		</main>
	</div>
</template>

<script setup lang="ts">
	import AppSidebar from './components/AppSidebar.vue';
</script>

<style scoped>
	.app {
		display: grid;
		grid-template-columns: 15rem minmax(0, 1fr);
		block-size: 100dvh;
	}

	.app-main {
		display: flex;
		flex-direction: column;
		min-block-size: 0;
		overflow-y: auto;
	}

	@media (width <= 720px) {
		.app {
			grid-template-rows: auto minmax(0, 1fr);
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
