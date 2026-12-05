import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CSS_VARIABLE_GROUPS } from './css-variables.ts';

const SOURCE_DIRS = ['livekit-vue', 'styles'].map((name) =>
	join(import.meta.dirname, '../../packages', name, 'src'),
);

const SOURCE_FILE = /\.(?:scss|ts|vue)$/u;

function sources(): string[] {
	return SOURCE_DIRS.flatMap((dir) =>
		readdirSync(dir, { recursive: true, encoding: 'utf8' })
			.filter((path) => SOURCE_FILE.test(path) && !path.endsWith('.test.ts'))
			.map((path) => readFileSync(join(dir, path), 'utf8')),
	);
}

const NAME = /--vlk-[a-z0-9-]+/gu;

function sourceNames(): string[] {
	const names = new Set(sources().flatMap((source) => source.match(NAME) ?? []));

	return [...names].toSorted();
}

function documentedNames(): string[] {
	return CSS_VARIABLE_GROUPS.flatMap((group) => group.variables.map((variable) => variable.name));
}

describe('CSS variables page', () => {
	it('documents every --vlk- variable of the library once', () => {
		const documented = documentedNames();

		expect(documented.toSorted()).toEqual(sourceNames());
		expect(new Set(documented).size).toBe(documented.length);
	});

	it('uses unique section ids', () => {
		const ids = CSS_VARIABLE_GROUPS.map((group) => group.id);

		expect(new Set(ids).size).toBe(ids.length);
	});
});
