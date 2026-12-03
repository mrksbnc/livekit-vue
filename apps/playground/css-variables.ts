export interface SizeValues {
	readonly sm: string;
	readonly md: string;
	readonly lg: string;
}

export interface CssVariable {
	readonly name: string;
	readonly value: string;
	readonly light?: string;
	readonly sizes?: SizeValues;
	readonly color?: boolean;
	readonly description: string;
}

export interface CssVariableGroup {
	readonly id: string;
	readonly title: string;
	readonly description: string;
	readonly kind: CssVariableGroupKind;
	readonly variables: readonly CssVariable[];
}

export const CSS_VARIABLE_GROUP_KIND = {
	theme: 'theme',
	size: 'size',
	fallback: 'fallback',
	runtime: 'runtime',
} as const;

export type CssVariableGroupKind =
	(typeof CSS_VARIABLE_GROUP_KIND)[keyof typeof CSS_VARIABLE_GROUP_KIND];

const SURFACES: CssVariableGroup = {
	id: 'surfaces-and-text',
	title: 'Surfaces and text',
	description:
		'The background steps from the room background up to the lightest surface. The light theme replaces each of them.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-bg',
			value: '#0a0a0a',
			light: '#fafaf9',
			color: true,
			description: 'Background of the room, the prejoin screen, toasts and the settings dialog.',
		},
		{
			name: '--vlk-bg-2',
			value: '#141414',
			light: '#fff',
			color: true,
			description: 'Participant tiles, the chat panel and device menus.',
		},
		{
			name: '--vlk-bg-3',
			value: '#1c1c1c',
			light: '#f3f3f1',
			color: true,
			description: 'The chat message field.',
		},
		{
			name: '--vlk-bg-4',
			value: '#262626',
			light: '#eaeae7',
			color: true,
			description:
				'Chat bubbles of other participants and the hover state of the chat close button.',
		},
		{
			name: '--vlk-bg-5',
			value: '#333',
			light: '#dcdcd8',
			color: true,
			description: 'The default of --vlk-control-active-hover-bg.',
		},
		{
			name: '--vlk-fg',
			value: '#ededed',
			light: '#171717',
			color: true,
			description: 'Text and icons, and the highlighted bars of the audio visualizer.',
		},
		{
			name: '--vlk-fg-muted',
			value: '#a1a1a1',
			light: '#525252',
			color: true,
			description: 'Secondary text, such as chat timestamps.',
		},
		{
			name: '--vlk-fg-subtle',
			value: '#8a8a8a',
			light: '#6e6e6e',
			color: true,
			description: 'Placeholders, menu headings and the chat header.',
		},
		{
			name: '--vlk-border-color',
			value: 'rgb(255 255 255 / 0.08)',
			light: 'rgb(0 0 0 / 0.08)',
			color: true,
			description: 'Hairlines of the chat, tiles, toasts and menu separators.',
		},
		{
			name: '--vlk-border-strong',
			value: 'rgb(255 255 255 / 0.16)',
			light: 'rgb(0 0 0 / 0.16)',
			color: true,
			description: 'Outline of buttons, form fields and menus.',
		},
		{
			name: '--vlk-overlay-bg',
			value: 'rgb(0 0 0 / 0.6)',
			light: 'rgb(250 250 249 / 0.7)',
			color: true,
			description: 'Defined for your own overlays. The components do not read it.',
		},
	],
};

const ACCENT: CssVariableGroup = {
	id: 'accent-and-danger',
	title: 'Accent and danger',
	description: 'Both themes use the same accent and danger colors.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-accent-bg',
			value: '#ededed',
			light: '#171717',
			color: true,
			description:
				'Primary buttons, active chat, settings and screen share toggles, your own chat bubbles and the unread badge.',
		},
		{
			name: '--vlk-accent-fg',
			value: '#0a0a0a',
			light: '#fafaf9',
			color: true,
			description: 'Text and icons on the accent color.',
		},
		{
			name: '--vlk-accent-hover-bg',
			value: '#d4d4d4',
			light: '#383838',
			color: true,
			description: 'Hover state of accent buttons.',
		},
		{
			name: '--vlk-danger-bg',
			value: '#d13438',
			light: '#ce2c31',
			color: true,
			description: 'The background of the leave button.',
		},
		{
			name: '--vlk-danger-fg',
			value: '#fff',
			color: true,
			description: 'Text and icons on the danger color.',
		},
		{
			name: '--vlk-danger-hover-bg',
			value: '#c62a2f',
			light: '#b8262b',
			color: true,
			description: 'Hover state of the leave button.',
		},
		{
			name: '--vlk-danger-text',
			value: '#e5484d',
			light: '#ce2c31',
			color: true,
			description: 'The muted indicator, and the muted microphone and camera controls.',
		},
		{
			name: '--vlk-success',
			value: '#46a758',
			light: '#2b9a66',
			color: true,
			description: 'Defined for your own components. The components do not read it.',
		},
		{
			name: '--vlk-warning',
			value: '#ffb224',
			light: '#ab6400',
			color: true,
			description: 'Defined for your own components. The components do not read it.',
		},
	],
};

const CONTROLS: CssVariableGroup = {
	id: 'controls',
	title: 'Controls',
	description:
		'Buttons read these instead of the surface colors. They default to the surface steps of the current theme.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-control-bg',
			value: 'transparent',
			color: true,
			description: 'Background of buttons and background effect options.',
		},
		{
			name: '--vlk-control-fg',
			value: 'var(--vlk-fg)',
			color: true,
			description: 'Text and icons of buttons and the control bar.',
		},
		{
			name: '--vlk-control-hover-bg',
			value: 'var(--vlk-bg-3)',
			color: true,
			description: 'Hover state of buttons.',
		},
		{
			name: '--vlk-control-active-bg',
			value: 'var(--vlk-bg-4)',
			color: true,
			description: 'Pressed and enabled buttons, and the selected device in a device list.',
		},
		{
			name: '--vlk-control-active-hover-bg',
			value: 'var(--vlk-bg-5)',
			color: true,
			description: 'Hover state of pressed buttons.',
		},
	],
};

const STATUS: CssVariableGroup = {
	id: 'status',
	title: 'Status',
	description: 'Colors that show the state of a participant or of the keyboard focus.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-connection-excellent',
			value: '#46a758',
			light: '#2b9a66',
			color: true,
			description: 'Connection quality indicator at excellent quality.',
		},
		{
			name: '--vlk-connection-good',
			value: '#ffb224',
			light: '#ab6400',
			color: true,
			description: 'Connection quality indicator at good quality.',
		},
		{
			name: '--vlk-connection-poor',
			value: '#e5484d',
			light: '#dc3e42',
			color: true,
			description: 'Connection quality indicator at poor quality.',
		},
		{
			name: '--vlk-speaking-color',
			value: '#ededed',
			light: '#171717',
			color: true,
			description: 'The ring around the tile of a participant who is speaking.',
		},
		{
			name: '--vlk-focus-ring',
			value: '#8ab4f8',
			light: '#0b57d0',
			color: true,
			description: 'Keyboard focus outline of buttons and form fields.',
		},
		{
			name: '--vlk-tile-badge-bg',
			value: 'rgb(10 10 10 / 0.6)',
			light: 'rgb(255 255 255 / 0.85)',
			color: true,
			description: 'Background of the name badge and the focus button on a tile.',
		},
		{
			name: '--vlk-tile-badge-fg',
			value: '#ededed',
			light: '#171717',
			color: true,
			description: 'Text and icon color of the name badge and the focus button on a tile.',
		},
		{
			name: '--vlk-avatar-tone',
			value: '65% 72%',
			light: '55% 42%',
			description:
				'Saturation and lightness of the avatar ring and initials. Each participant adds its own hue.',
		},
	],
};

const TYPE_AND_MOTION: CssVariableGroup = {
	id: 'type-and-motion',
	title: 'Type, shadow and motion',
	description: 'The root element of each component sets the font. Popovers share the shadow.',
	kind: CSS_VARIABLE_GROUP_KIND.theme,
	variables: [
		{
			name: '--vlk-font-family',
			value:
				"system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji'",
			description: 'Font of every component.',
		},
		{
			name: '--vlk-font-mono',
			value: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
			description: 'Font of menu headings and the chat header.',
		},
		{
			name: '--vlk-line-height',
			value: '1.5',
			description: 'Line height of every component.',
		},
		{
			name: '--vlk-shadow',
			value: '0 0.5rem 2rem rgb(0 0 0 / 0.5)',
			light: '0 1px 2px rgb(0 0 0 / 0.04), 0 0.5rem 1.5rem rgb(0 0 0 / 0.08)',
			description: 'Shadow of menus, toasts and the settings dialog.',
		},
		{
			name: '--vlk-transition',
			value: '150ms ease',
			description: 'Duration and easing of color changes on hover and press.',
		},
	],
};

const SIZES: CssVariableGroup = {
	id: 'size',
	title: 'Size',
	description:
		'The size prop or data-lk-size sets these to the sm, md or lg scale. md is the default.',
	kind: CSS_VARIABLE_GROUP_KIND.size,
	variables: [
		{
			name: '--vlk-font-size',
			value: '0.875rem',
			sizes: { sm: '0.8125rem', md: '0.875rem', lg: '1rem' },
			description: 'Body text and button labels.',
		},
		{
			name: '--vlk-font-size-sm',
			value: '0.8125rem',
			sizes: { sm: '0.75rem', md: '0.8125rem', lg: '0.875rem' },
			description: 'Participant names and tile metadata.',
		},
		{
			name: '--vlk-control-height',
			value: '2.5rem',
			sizes: { sm: '2rem', md: '2.5rem', lg: '2.75rem' },
			description: 'Minimum height of buttons and form fields.',
		},
		{
			name: '--vlk-control-padding-x',
			value: '0.875rem',
			sizes: { sm: '0.625rem', md: '0.875rem', lg: '1.125rem' },
			description: 'Horizontal padding of buttons and form fields.',
		},
		{
			name: '--vlk-icon-size',
			value: '1rem',
			sizes: { sm: '0.875rem', md: '1rem', lg: '1.125rem' },
			description: 'Width and height of icons.',
		},
		{
			name: '--vlk-gap',
			value: '0.5rem',
			sizes: { sm: '0.375rem', md: '0.5rem', lg: '0.625rem' },
			description: 'Space between items, and the default of --vlk-grid-gap.',
		},
		{
			name: '--vlk-padding',
			value: '0.75rem',
			sizes: { sm: '0.5rem', md: '0.75rem', lg: '1rem' },
			description: 'Padding of the chat, toasts and the agent control bar.',
		},
		{
			name: '--vlk-radius',
			value: '0.375rem',
			sizes: { sm: '0.25rem', md: '0.375rem', lg: '0.5rem' },
			description: 'Corner radius of buttons, form fields, menus, toasts and dialogs.',
		},
	],
};

const LAYOUT: CssVariableGroup = {
	id: 'layout-and-tiles',
	title: 'Layout and tiles',
	description:
		'The stylesheet does not define these. Each rule reads them with a fallback, so set them only to change the default.',
	kind: CSS_VARIABLE_GROUP_KIND.fallback,
	variables: [
		{
			name: '--vlk-control-bar-height',
			value: '69px',
			description:
				'Height of the agent control bar, and height kept free below a chat or the notices outside of a conference.',
		},
		{
			name: '--vlk-control-bar-radius',
			value: 'var(--vlk-radius)',
			description: 'Corner radius of the control bar buttons.',
		},
		{
			name: '--vlk-safe-area-top',
			value: '0px',
			description:
				'Space that a conference, the toast and a standalone chat keep free at the top of the screen, for example for the notch of a phone.',
		},
		{
			name: '--vlk-safe-area-right',
			value: '0px',
			description:
				'Space that a conference and a standalone chat keep free at the right of the screen.',
		},
		{
			name: '--vlk-safe-area-bottom',
			value: '0px',
			description:
				'Space that a conference and a standalone chat keep free at the bottom of the screen.',
		},
		{
			name: '--vlk-safe-area-left',
			value: '0px',
			description:
				'Space that a conference and a standalone chat keep free at the left of the screen.',
		},
		{
			name: '--vlk-grid-gap',
			value: 'var(--vlk-gap)',
			description: 'Space between and around the tiles of the grid and focus layouts.',
		},
		{
			name: '--vlk-tile-aspect-ratio',
			value: 'not set',
			description: 'Aspect ratio of the tiles of the grid. Without it, the tiles fill the grid.',
		},
		{
			name: '--vlk-tile-radius',
			value: '0.625rem',
			description: 'Corner radius of participant tiles, their video and their placeholder.',
		},
		{
			name: '--vlk-avatar-size',
			value: 'min(5rem, 45cqmin)',
			description:
				'Width and height of the avatar on a tile without video. It shrinks only on tiles too short to fit it.',
		},
		{
			name: '--vlk-avatar-bg',
			value:
				'color-mix(in srgb, hsl(var(--vlk-avatar-hue, 210) var(--vlk-avatar-tone)) 14%, transparent)',
			description: 'Backdrop of the avatar: a faint tint of the participant color.',
		},
		{
			name: '--vlk-avatar-fg',
			value: 'hsl(var(--vlk-avatar-hue, 210) var(--vlk-avatar-tone))',
			description:
				'Color of the initials and of the avatar ring. Each participant gets its own hue.',
		},
		{
			name: '--vlk-speaking-indicator-width',
			value: '2.5px',
			description:
				'Width of the speaking ring. Unlike the others, .lk-participant-tile sets this one.',
		},
	],
};

const AUDIO_BARS: CssVariableGroup = {
	id: 'audio-bars',
	title: 'Audio bars',
	description:
		'The bar visualizer of audio tiles and voice assistants reads these with a fallback. Audio tiles set the gap and width to 0.5rem; the agent control bar sets them to 2px and 4px.',
	kind: CSS_VARIABLE_GROUP_KIND.fallback,
	variables: [
		{
			name: '--vlk-bar-gap',
			value: '1.5rem',
			description: 'Space between the bars, at most 4% of the container or the screen.',
		},
		{
			name: '--vlk-bar-width',
			value: '0.75rem',
			description: 'Width of each bar, at most 2% of the container or the screen.',
		},
		{
			name: '--vlk-bar-radius',
			value: '2rem',
			description: 'Corner radius of each bar.',
		},
		{
			name: '--vlk-bar-bg',
			value: 'rgb(136 136 136 / 20%)',
			color: true,
			description: 'Color of a bar at rest.',
		},
		{
			name: '--vlk-bar-highlight-bg',
			value: 'var(--vlk-fg)',
			color: true,
			description: 'Color of a highlighted bar, and of every bar while the agent speaks.',
		},
	],
};

const RUNTIME: CssVariableGroup = {
	id: 'set-by-components',
	title: 'Set by components',
	description:
		'The components write these inline as the layout changes. Read them in your own styles, but do not set them.',
	kind: CSS_VARIABLE_GROUP_KIND.runtime,
	variables: [
		{
			name: '--vlk-col-count',
			value: '1',
			description: 'Column count of the grid layout, from the grid that fits the container.',
		},
		{
			name: '--vlk-row-count',
			value: '1',
			description: 'Row count of the grid layout.',
		},
		{
			name: '--vlk-avatar-hue',
			value: 'set by ParticipantAvatar',
			description:
				'A hue from 0 to 359, derived from the name of the participant, so that a name keeps one color.',
		},
		{
			name: '--vlk-max-visible-tiles',
			value: 'set by CarouselLayout',
			description: 'Number of tiles the carousel fits along its axis. Each tile takes that share.',
		},
	],
};

export const CSS_VARIABLE_GROUPS: readonly CssVariableGroup[] = [
	SURFACES,
	ACCENT,
	CONTROLS,
	STATUS,
	TYPE_AND_MOTION,
	SIZES,
	LAYOUT,
	AUDIO_BARS,
	RUNTIME,
];
