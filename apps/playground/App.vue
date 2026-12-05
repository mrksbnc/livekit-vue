<template>
	<SiteHeader :page="page" />
	<HomePage v-if="page === PAGE.home" />
	<GettingStartedPage
		v-else-if="page === PAGE.gettingStarted"
		:section="section"
	/>
	<CssVariablesPage
		v-else-if="page === PAGE.cssVariables"
		:section="section"
	/>
	<PlaygroundPage
		v-else
		:demo-id="section"
	/>
</template>

<script setup lang="ts">
	import { watch } from 'vue';

	import { trackPage } from './analytics.ts';
	import SiteHeader from './components/SiteHeader.vue';
	import CssVariablesPage from './pages/CssVariablesPage.vue';
	import GettingStartedPage from './pages/GettingStartedPage.vue';
	import HomePage from './pages/HomePage.vue';
	import PlaygroundPage from './pages/PlaygroundPage.vue';
	import { PAGE, useSiteRoute } from './router.ts';

	const { page, section } = useSiteRoute();

	watch(page, () => {
		window.scrollTo({ top: 0 });
	});

	watch(
		[page, section],
		([current, currentSection]) => {
			trackPage(current, currentSection);
		},
		{ immediate: true },
	);
</script>
