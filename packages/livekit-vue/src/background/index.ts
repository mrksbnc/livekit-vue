export { default as BackgroundEffectSelect } from './BackgroundEffectSelect.vue';
export type {
	BackgroundEffectGroupHeadingSlotProps,
	BackgroundEffectOptionSlotProps,
	BackgroundEffectSelectProps,
	BackgroundImage,
} from './BackgroundEffectSelect.vue';
export {
	BACKGROUND_EFFECT_GROUP,
	BACKGROUND_EFFECT_MODE,
	BACKGROUND_PROCESSOR_NAME,
	DEFAULT_BLUR_RADIUS,
	LIGHT_BLUR_RADIUS,
	useBackgroundEffect,
	type BackgroundEffect,
	type BackgroundEffectBlur,
	type BackgroundEffectGroup,
	type BackgroundEffectImage,
	type BackgroundEffectNone,
	type BackgroundEffectProcessorOptions,
	type UseBackgroundEffect,
	type UseBackgroundEffectProps,
} from '#/composables/useBackgroundEffect.ts';
