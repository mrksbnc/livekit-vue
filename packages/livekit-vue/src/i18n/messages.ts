/**
 * The text of the pre-built components, in English. Every key is one text. To translate the UI,
 * give `MessagesProvider` an object with the keys that you want to change.
 *
 * A text with a value in it has a placeholder in braces, such as `{count}`.
 */
export const defaultMessages = {
	'device.microphone': 'Microphone',
	'device.camera': 'Camera',
	'device.speaker': 'Speaker',
	'device.chooseMicrophone': 'Choose a microphone',
	'device.chooseCamera': 'Choose a camera',
	'device.chooseSpeaker': 'Choose a speaker',
	'device.inUse': '{kind}: {name}',
	'device.unnamed': '{kind} {index}',
	'device.audioInputs': 'Audio inputs',
	'device.videoInputs': 'Video inputs',

	'control.shareScreen': 'Share screen',
	'control.stopScreenShare': 'Stop screen share',
	'control.raiseHand': 'Raise hand',
	'control.lowerHand': 'Lower hand',
	'control.chat': 'Chat',
	'control.settings': 'Settings',
	'control.leave': 'Leave',
	'control.disconnect': 'Disconnect',
	'control.pin': 'Pin',
	'control.unpin': 'Unpin',
	'control.startAudio': 'Start Audio',
	'control.startVideo': 'Start Video',
	'control.allowAudio': 'Allow Audio',

	'chat.title': 'Messages',
	'chat.close': 'Close chat',
	'chat.empty': 'No messages yet',
	'chat.emptyHint':
		'Everyone in the room sees what you send. Press Enter to send, Shift+Enter for a new line.',
	'chat.message': 'Message',
	'chat.placeholder': 'Enter a message...',
	'chat.send': 'Send',
	'chat.edited': 'edited',

	'settings.title': 'Settings',

	'quality.receive': 'Video you receive',
	'quality.send': 'Video you send',
	'quality.sendDisabled': 'Turn on your camera to change this.',
	'quality.auto': 'Auto',
	'quality.high': 'High',
	'quality.medium': 'Medium',
	'quality.low': 'Low',
	'quality.fullHd': '1080p',
	'quality.hd': '720p',
	'quality.sd': '360p',

	'connection.connecting': 'Connecting',
	'connection.reconnecting': 'Reconnecting',
	'connection.disconnected': 'Disconnected',
	'connection.quality': 'Connection quality: {quality}',
	'connection.quality.excellent': 'excellent',
	'connection.quality.good': 'good',
	'connection.quality.poor': 'poor',
	'connection.quality.lost': 'lost',
	'connection.quality.unknown': 'unknown',

	'pagination.label': 'Other participants',
	'pagination.labelWithCount': '{label} ({count})',
	'pagination.previous': 'Previous page, {label}',
	'pagination.next': 'Next page, {label}',

	'participant.screenShare': "{name}'s screen",
	'participant.joined': '{name} joined',
	'participant.left': '{name} left',
	'participants.one': '{count} participant',
	'participants.other': '{count} participants',

	'raisedHands.label': 'Raised hands',
	'raisedHands.you': 'You',
	'raisedHands.raised': '{name} raised a hand',
	'raisedHand.label': 'Raised hand',

	'callDuration.label': 'Call duration',

	'prejoin.join': 'Join Room',
	'prejoin.username': 'Username',
	'prejoin.participants.none': 'No one else is here',
	'prejoin.participants.one': '{count} person is in the room',
	'prejoin.participants.other': '{count} people are in the room',

	'background.title': 'Background',
	'background.unsupported': "This browser can't apply background effects.",
	'background.blurGroup': 'Blur',
	'background.imagesGroup': 'Backgrounds',
	'background.none': 'No effect',
	'background.slightBlur': 'Slight blur',
	'background.blur': 'Blur',
	'background.yourImage': 'Your image',
	'background.upload': 'Upload image',
	'background.applying': 'Applying the effect',
} as const;

export type LkMessageKey = keyof typeof defaultMessages;

/** The values that a text can show. */
export type LkMessageValues = Readonly<Record<string, string | number>>;

/**
 * One text: a string, with its placeholders in braces, or a function that makes the string from the
 * values. Use a function for a text that a placeholder can not express, such as a language with
 * more than two plural forms.
 */
export type LkMessage = string | ((values: LkMessageValues) => string);

export type LkMessages = Readonly<Record<LkMessageKey, LkMessage>>;

/** The values of each text that has placeholders. */
export interface LkMessageValuesByKey {
	'device.inUse': { kind: string; name: string };
	'device.unnamed': { kind: string; index: number };
	'connection.quality': { quality: string };
	'pagination.labelWithCount': { label: string; count: number };
	'pagination.previous': { label: string };
	'pagination.next': { label: string };
	'participant.screenShare': { name: string };
	'participant.joined': { name: string };
	'participant.left': { name: string };
	'participants.one': { count: number };
	'participants.other': { count: number };
	'prejoin.participants.one': { count: number };
	'prejoin.participants.other': { count: number };
	'raisedHands.raised': { name: string };
}

export type LkMessageArguments<Key extends LkMessageKey> = Key extends keyof LkMessageValuesByKey
	? [values: LkMessageValuesByKey[Key]]
	: [];

const PLACEHOLDER = /\{(\w+)\}/gu;

/**
 * Whether a count takes the singular text, by the plural rule of the language of the texts. Without
 * a locale, the texts are English.
 */
export function isSingular(count: number, locale: string | undefined): boolean {
	return locale === undefined ? count === 1 : new Intl.PluralRules(locale).select(count) === 'one';
}

/** Puts the values in the placeholders of a text. A placeholder without a value stays. */
export function formatMessage(message: LkMessage, values: LkMessageValues = {}): string {
	if (typeof message === 'function') {
		return message(values);
	}

	return message.replaceAll(PLACEHOLDER, (placeholder, name: string) => {
		const value = values[name];

		return value === undefined ? placeholder : String(value);
	});
}

/**
 * The text before and after one placeholder, for a component that shows the value in an element of
 * its own, such as a name in bold. The order of the words stays that of the text.
 */
export function splitMessage(
	message: LkMessage,
	placeholder: string,
	values: LkMessageValues = {},
): [before: string, after: string] {
	// A mark that no text has, to find the place of the value in the text of a function too.
	const mark = '\u{E000}';
	const text = formatMessage(message, { ...values, [placeholder]: mark });
	const at = text.indexOf(mark);

	return at === -1 ? [text, ''] : [text.slice(0, at), text.slice(at + mark.length)];
}
