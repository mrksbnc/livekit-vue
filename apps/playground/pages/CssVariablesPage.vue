<template>
	<div class="guide">
		<article class="guide-body">
			<header class="guide-header">
				<p class="site-eyebrow">Reference</p>
				<h1 class="site-display site-display-sm">CSS variables</h1>
				<p class="site-lead">
					Every <code>--vlk-</code> custom property that the stylesheet defines or reads, with its
					default and the parts of the components it styles.
				</p>
			</header>

			<section :id="OVERRIDE_SECTION">
				<h2>Override a variable</h2>
				<p>
					The stylesheet declares its variables in the <code>lk</code> cascade layer, inside
					<code>:where()</code>. Any rule of your own wins over them, whatever its specificity.
				</p>
				<p>
					<code>data-lk-theme</code> declares the theme colors again on the element that carries it.
					Set your overrides on that element or inside it, for example on
					<code>.lk-room-container</code>, the root element of <code>LiveKitRoom</code>.
				</p>
				<CodeBlock
					label="src/style.css"
					:lang="CODE_LANGUAGE.CSS"
					:code="CSS_VARIABLES_SNIPPET"
				/>
			</section>

			<section
				v-for="group in CSS_VARIABLE_GROUPS"
				:id="group.id"
				:key="group.id"
			>
				<h2>{{ group.title }}</h2>
				<p>{{ group.description }}</p>
				<dl class="css-variable-list">
					<div
						v-for="variable in group.variables"
						:key="variable.name"
						class="css-variable"
					>
						<dt>
							<code>{{ variable.name }}</code>
						</dt>
						<dd class="css-variable-description">{{ variable.description }}</dd>
						<dd class="css-variable-values">
							<span
								v-for="entry in valuesOf(group, variable)"
								:key="entry.label"
								class="css-variable-value"
							>
								<span class="css-variable-label">{{ entry.label }}</span>
								<span
									v-if="variable.color === true"
									class="css-variable-swatch"
									:data-lk-theme="entry.theme"
									:style="{ background: entry.value }"
									aria-hidden="true"
								/>
								<code>{{ entry.value }}</code>
							</span>
						</dd>
					</div>
				</dl>
			</section>
		</article>

		<nav
			class="guide-toc"
			aria-label="On this page"
		>
			<p class="site-eyebrow">On this page</p>
			<ol>
				<li
					v-for="entry in TOC"
					:key="entry.id"
				>
					<a
						:href="href(PAGE.cssVariables, entry.id)"
						:aria-current="entry.id === section ? 'location' : undefined"
					>
						{{ entry.title }}
					</a>
				</li>
			</ol>
		</nav>
	</div>
</template>

<script setup lang="ts">
	import { onMounted, watch } from 'vue';

	import CodeBlock from '../components/CodeBlock.vue';
	import {
		CSS_VARIABLE_GROUP_KIND,
		CSS_VARIABLE_GROUPS,
		type CssVariable,
		type CssVariableGroup,
	} from '../css-variables.ts';
	import { CODE_LANGUAGE } from '../highlight.ts';
	import { href, PAGE } from '../router.ts';
	import { CSS_VARIABLES_SNIPPET } from '../snippets.ts';

	interface TocEntry {
		readonly id: string;
		readonly title: string;
	}

	interface ValueEntry {
		readonly label: string;
		readonly value: string;
		readonly theme?: string;
	}

	const props = defineProps<{
		section?: string;
	}>();

	const OVERRIDE_SECTION = 'override';

	const TOC: readonly TocEntry[] = [
		{ id: OVERRIDE_SECTION, title: 'Override a variable' },
		...CSS_VARIABLE_GROUPS.map((group) => ({ id: group.id, title: group.title })),
	];

	const DEFAULT_LABEL = {
		[CSS_VARIABLE_GROUP_KIND.theme]: 'Default',
		[CSS_VARIABLE_GROUP_KIND.size]: 'md',
		[CSS_VARIABLE_GROUP_KIND.fallback]: 'Fallback',
		[CSS_VARIABLE_GROUP_KIND.runtime]: 'Initial',
	} as const;

	function valuesOf(group: CssVariableGroup, variable: CssVariable): ValueEntry[] {
		if (variable.sizes !== undefined) {
			return [
				{ label: 'sm', value: variable.sizes.sm },
				{ label: 'md', value: variable.sizes.md },
				{ label: 'lg', value: variable.sizes.lg },
			];
		}

		if (variable.light !== undefined) {
			return [
				{ label: 'Dark', value: variable.value, theme: 'dark' },
				{ label: 'Light', value: variable.light, theme: 'light' },
			];
		}

		return [{ label: DEFAULT_LABEL[group.kind], value: variable.value }];
	}

	function scrollToSection(id: string | undefined): void {
		if (id === undefined) {
			return;
		}
		document.getElementById(id)?.scrollIntoView({ block: 'start' });
	}

	onMounted(() => {
		scrollToSection(props.section);
	});

	watch(() => props.section, scrollToSection, { flush: 'post' });
</script>

<style scoped>
	.css-variable-list {
		margin: 1.5rem 0 0;
		border-top: 1px solid var(--site-line);
	}

	.css-variable {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.375rem 1.5rem;
		padding: 1rem 0;
		border-bottom: 1px solid var(--site-line);
	}

	.css-variable dt {
		grid-column: 1;
		font-size: 0.9375rem;
	}

	.css-variable dd {
		margin: 0;
	}

	.css-variable-description {
		grid-column: 1;
		color: var(--site-muted);
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.css-variable-values {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		grid-column: 2;
		grid-row: 1 / span 2;
		align-items: flex-end;
	}

	.css-variable-value {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		max-width: 18rem;
		font-size: 0.8125rem;
	}

	.css-variable-value code {
		overflow-wrap: anywhere;
		text-align: end;
	}

	.css-variable-label {
		color: var(--site-subtle);
		font-family: var(--site-mono);
		font-size: 0.6875rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.css-variable-swatch {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		border: 1px solid var(--site-line-strong);
		border-radius: 0.25rem;
	}

	@media (width < 40rem) {
		.css-variable {
			grid-template-columns: minmax(0, 1fr);
		}

		.css-variable-values {
			grid-column: 1;
			grid-row: auto;
			align-items: flex-start;
		}

		.css-variable-value code {
			text-align: start;
		}
	}
</style>
