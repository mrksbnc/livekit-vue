import type { Participant } from 'livekit-client';
import { computed, type ComputedRef } from 'vue';

import { useMaybeAvatarContext, type AvatarUrlFilter } from '#/context/avatar.context.ts';
import { useMaybeParticipantContext } from '#/context/participant.context.ts';
import { usePermissionsOf } from '#/internal/permissions.ts';

import { useParticipantAttributes } from './useParticipantAttributes.ts';
import { useParticipantInfo } from './useParticipantInfo.ts';

export interface UseParticipantAvatarProps {
	readonly participant?: Participant;
	readonly src?: string;
	readonly name?: string;
	/**
	 * Decides whether to load a picture from the attributes or the metadata of the participant.
	 * Default: the check of `useProvideAvatarContext`. Without a check, a participant who can change
	 * their own attributes and metadata gets only a picture that needs no request, such as a
	 * `data:` URL.
	 */
	readonly allowUrl?: AvatarUrlFilter;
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

/** A URL that the browser reads without a request to a server. */
const LOCAL_URL = /^(?:data:image\/|blob:)/iu;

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

/** The image URLs of the avatar keys, in the order of the keys. */
function avatarsFromRecord(record: Readonly<Record<string, unknown>>): string[] {
	return PARTICIPANT_AVATAR_KEYS.map((key) => imageUrl(record[key])).filter(
		(url) => url !== undefined,
	);
}

function avatarsFromMetadata(metadata: string | undefined): string[] {
	if (metadata === undefined || metadata === '') {
		return [];
	}

	try {
		const parsed: unknown = JSON.parse(metadata);

		return isRecord(parsed) ? avatarsFromRecord(parsed) : [];
	} catch {
		return [];
	}
}

export function avatarFromMetadata(metadata: string | undefined): string | undefined {
	return avatarsFromMetadata(metadata).at(0);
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

	const participantContext = useMaybeParticipantContext();
	const avatarContext = useMaybeAvatarContext();
	const participant = computed<Participant | undefined>(() => {
		return props.participant ?? participantContext?.value;
	});
	const permissions = usePermissionsOf(() => participant.value);

	function isAllowed(url: string): boolean {
		const allowUrl = props.allowUrl ?? avatarContext?.value.allowUrl;

		if (allowUrl !== undefined) {
			return allowUrl(url, participant.value);
		}

		// Only the server sets the data of a participant who can not change it. Anyone else can
		// point the picture at a host of their own, and every browser in the room would call it.
		return permissions.value?.canUpdateMetadata !== true || LOCAL_URL.test(url);
	}

	const src = computed<string | undefined>(() => {
		const own = imageUrl(props.src);

		if (own !== undefined) {
			return own;
		}

		return [
			...avatarsFromRecord(attributes.value ?? {}),
			...avatarsFromMetadata(info.value?.metadata),
		].find(isAllowed);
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
