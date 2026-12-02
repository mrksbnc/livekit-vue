interface PrismLanguages {
	readonly [language: string]: unknown;
	extend(id: string, redefinition: Record<string, unknown>): Record<string, unknown>;
	insertBefore(inside: string, before: string, insert: Record<string, unknown>): void;
}

interface Prism {
	readonly languages: PrismLanguages & { vue?: Record<string, unknown> };
}

function embedded(tag: string, grammar: unknown, language: string): Record<string, unknown> {
	return {
		pattern: new RegExp(`(<${tag}\\b[^>]*>)[\\s\\S]*?(?=<\\/${tag}>)`, 'iu'),
		lookbehind: true,
		greedy: true,
		inside: grammar,
		alias: `language-${language}`,
	};
}

export function vue(prism: Prism): void {
	const { languages } = prism;

	languages.vue = languages.extend('markup', {});
	languages.insertBefore('vue', 'tag', {
		script: embedded('script', languages.typescript, 'typescript'),
		style: embedded('style', languages.css, 'css'),
	});
}

vue.displayName = 'vue';
const aliases: string[] = [];

vue.aliases = aliases;
