import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

export const CODE_LANGUAGE = {
	CSS: 'css',
	SHELL: 'shellscript',
	TS: 'typescript',
	VUE: 'vue',
} as const;

export type CodeLanguage = (typeof CODE_LANGUAGE)[keyof typeof CODE_LANGUAGE];

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter(): Promise<HighlighterCore> {
	highlighter ??= createHighlighterCore({
		themes: [import('shiki/themes/github-dark.mjs'), import('shiki/themes/github-light.mjs')],
		langs: [
			import('shiki/langs/css.mjs'),
			import('shiki/langs/shellscript.mjs'),
			import('shiki/langs/typescript.mjs'),
			import('shiki/langs/vue.mjs'),
		],
		engine: createJavaScriptRegexEngine(),
	});

	return highlighter;
}

export async function highlight(code: string, lang: CodeLanguage): Promise<string> {
	const instance = await getHighlighter();

	return instance.codeToHtml(code, {
		lang,
		themes: { dark: 'github-dark', light: 'github-light' },
		defaultColor: false,
	});
}
