import { effectScope, type EffectScope } from 'vue';

export interface ScopedResult<T> {
	readonly result: T;
	readonly scope: EffectScope;
}

const activeScopes = new Set<EffectScope>();

export function runInScope<T>(setup: () => T): ScopedResult<T> {
	const scope = effectScope();
	const result = scope.run(setup);

	activeScopes.add(scope);

	if (result === undefined) {
		throw new Error('The setup returned nothing');
	}

	const scoped: ScopedResult<T> = { result, scope };

	return scoped;
}

export function stopScopes(): void {
	for (const scope of activeScopes) {
		scope.stop();
	}

	activeScopes.clear();
}
