import { computed, type ComputedRef } from 'vue';

export type LkSize = 'sm' | 'md' | 'lg';

export interface LkStyleProps {
	readonly size?: LkSize;
	readonly unstyled?: boolean;
}

export interface LkStyleAttrs {
	readonly class: string[];
	readonly 'data-lk-size': LkSize | undefined;
}

function isClassName(value: string | false | undefined): value is string {
	return typeof value === 'string' && value !== '';
}

export function useStyleAttrs(
	props: LkStyleProps,
	classes: () => (string | false | undefined)[],
): ComputedRef<LkStyleAttrs> {
	return computed<LkStyleAttrs>(() => {
		const attrs: LkStyleAttrs = {
			class: props.unstyled === true ? [] : classes().filter(isClassName),
			'data-lk-size': props.size,
		};

		return attrs;
	});
}
