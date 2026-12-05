import type { Participant } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useParticipantAttributes } from './useParticipantAttributes';
import { useParticipantInfo } from './useParticipantInfo';

export interface UseParticipantAvatarProps {
	readonly participant?: Participant;
	readonly src?: string;
	readonly name?: string;
}

export interface UseParticipantAvatar {
	readonly src: ComputedRef<string | undefined>;
	readonly initials: ComputedRef<string>;
	readonly hue: ComputedRef<number>;
	/** Whether the participant has no identity yet, as the local one before the room connects. */
	readonly isPending: ComputedRef<boolean>;
}

export const PARTICIPANT_AVATAR_KEYS = ['avatar', 'avatarUrl', 'avatar_url', 'picture'] as const;

const IMAGE_URL = /^(?:https?:\/\/|\/|data:image\/|blob:)/iu;

const WORD_SEPARATOR = /[\s._-]+/u;

const HUE_STEPS = 360;

const FNV_OFFSET = 0x81_1c_9d_c5;

const FNV_PRIME = 0x01_00_01_93;

function imageUrl(value: unknown): string | undefined {
	if (typeof value !== 'string') {
		return undefined;
	}

	const url = value.trim();

	return IMAGE_URL.test(url) ? url : undefined;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function avatarFromRecord(record: Readonly<Record<string, unknown>>): string | undefined {
	for (const key of PARTICIPANT_AVATAR_KEYS) {
		const url = imageUrl(record[key]);

		if (url !== undefined) {
			return url;
		}
	}

	return undefined;
}

export function avatarFromMetadata(metadata: string | undefined): string | undefined {
	if (metadata === undefined || metadata === '') {
		return undefined;
	}

	try {
		const parsed: unknown = JSON.parse(metadata);

		return isRecord(parsed) ? avatarFromRecord(parsed) : undefined;
	} catch {
		return undefined;
	}
}

function firstLetter(word: string | undefined): string {
	return word === undefined ? '' : (Array.from(word).at(0) ?? '');
}

export function getInitials(name: string): string {
	const local = name.trim().split('@').at(0) ?? '';
	const words = local.split(WORD_SEPARATOR).filter((word) => word !== '');
	const last = words.length > 1 ? words.at(-1) : undefined;

	return `${firstLetter(words.at(0))}${firstLetter(last)}`.toLocaleUpperCase();
}

/** Spreads the hash over all its bits, so that names such as "user-1" and "user-2" differ a lot. */
function mix(hash: number): number {
	let mixed = hash;

	mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85_eb_ca_6b);
	mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2_b2_ae_35);

	return (mixed ^ (mixed >>> 16)) >>> 0;
}

/** The hue of the avatar, from 0 to 359. A name always gets the same one. */
export function avatarHue(name: string): number {
	let hash = FNV_OFFSET;

	for (const char of name.trim().toLowerCase()) {
		hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), FNV_PRIME);
	}

	return mix(hash) % HUE_STEPS;
}

export function useParticipantAvatar(props: UseParticipantAvatarProps = {}): UseParticipantAvatar {
	const { info } = useParticipantInfo({
		get participant() {
			return props.participant;
		},
	});
	const { attributes } = useParticipantAttributes({
		get participant() {
			return props.participant;
		},
	});

	const src = computed<string | undefined>(() => {
		return (
			imageUrl(props.src) ??
			avatarFromRecord(attributes.value ?? {}) ??
			avatarFromMetadata(info.value?.metadata)
		);
	});

	const displayName = computed<string>(() => {
		const candidates = [props.name, info.value?.name, info.value?.identity];

		return candidates.find((candidate) => candidate !== undefined && candidate.trim() !== '') ?? '';
	});

	const initials = computed<string>(() => getInitials(displayName.value));

	const hue = computed<number>(() => avatarHue(displayName.value));

	const isPending = computed<boolean>(() => {
		return props.name === undefined && info.value !== undefined && info.value.identity === '';
	});

	const result: UseParticipantAvatar = {
		src,
		initials,
		hue,
		isPending,
	};

	return result;
}
