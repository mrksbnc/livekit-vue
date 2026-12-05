import { computed, type ComputedRef } from 'vue';

import { useEnsureLayoutContext } from '#/context/layout.context.ts';

export interface SettingsToggleAttributes {
	readonly 'aria-pressed': string;
}

export interface UseSettingsToggle {
	readonly isVisible: ComputedRef<boolean>;
	readonly toggle: () => void;
	readonly attributes: ComputedRef<SettingsToggleAttributes>;
}

export function useSettingsToggle(): UseSettingsToggle {
	const layoutContext = useEnsureLayoutContext();

	const isVisible = computed<boolean>(() => {
		return layoutContext.value.widget.state.value.showSettings === true;
	});

	const attributes = computed<SettingsToggleAttributes>(() => {
		return {
			'aria-pressed': `${isVisible.value}`,
		};
	});

	function toggle(): void {
		layoutContext.value.widget.dispatch({ msg: 'toggle_settings' });
	}

	const result: UseSettingsToggle = {
		isVisible,
		toggle,
		attributes,
	};

	return result;
}
