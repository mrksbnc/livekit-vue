<template>
	<div class="custom-stage">
		<header class="custom-stage-header">
			<RoomName />
			<span>{{ participantCountLabel }}</span>
		</header>

		<GridLayout
			class="custom-stage-grid"
			:tracks="trackReferences"
		>
			<template #default="{ trackRef }">
				<ParticipantTile
					class="custom-tile"
					:track-ref="trackRef"
				>
					<VideoTrack
						v-if="isTrackReference(trackRef)"
						:track-ref="trackRef"
					/>
					<div
						v-else
						class="custom-tile-initials"
					>
						{{ initials(trackRef.participant.name || trackRef.participant.identity) }}
					</div>
					<footer class="custom-tile-footer">
						<ParticipantName />
						<ConnectionQualityIndicator />
					</footer>
				</ParticipantTile>
			</template>
		</GridLayout>

		<nav
			class="custom-stage-controls"
			aria-label="Room controls"
		>
			<TrackToggle :source="Track.Source.Microphone">Microphone</TrackToggle>
			<TrackToggle :source="Track.Source.Camera">Camera</TrackToggle>
			<TrackToggle :source="Track.Source.ScreenShare">Share screen</TrackToggle>
			<DisconnectButton>Leave</DisconnectButton>
		</nav>

		<RoomAudioRenderer />
		<ConnectionStateToast />
	</div>
</template>

<script setup lang="ts">
	import { isTrackReference } from '@livekit/components-core';
	import { Track } from 'livekit-client';
	import { computed } from 'vue';

	import {
		ConnectionQualityIndicator,
		ConnectionStateToast,
		DisconnectButton,
		GridLayout,
		ParticipantName,
		ParticipantTile,
		RoomAudioRenderer,
		RoomName,
		TrackToggle,
		useParticipants,
		useTracks,
		VideoTrack,
	} from '@mrksbnc/livekit-vue';

	const { trackReferences } = useTracks(
		[
			{ source: Track.Source.Camera, withPlaceholder: true },
			{ source: Track.Source.ScreenShare, withPlaceholder: false },
		],
		{ onlySubscribed: false },
	);
	const { participants } = useParticipants();

	const participantCountLabel = computed<string>(() => {
		const count = participants.value.length;

		return count === 1 ? '1 participant' : `${count} participants`;
	});

	function initials(name: string): string {
		return name
			.split(/\s+/u)
			.map((part) => part.charAt(0).toUpperCase())
			.slice(0, 2)
			.join('');
	}
</script>

<style scoped>
	.custom-stage {
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	.custom-stage-header {
		display: flex;
		justify-content: space-between;
		padding: 0.75rem 1rem;
		color: var(--vlk-fg-muted);
	}

	.custom-stage-grid {
		flex: 1;
		min-height: 0;
	}

	.custom-tile-initials {
		display: grid;
		place-items: center;
		height: 100%;
		font-size: 2.5rem;
		font-weight: 600;
		color: var(--vlk-fg-muted);
		background: var(--vlk-bg-3);
	}

	.custom-tile-footer {
		position: absolute;
		inset: auto 0.5rem 0.5rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.25rem 0.5rem;
		border-radius: var(--vlk-radius);
		background: var(--vlk-overlay-bg);
	}

	.custom-stage-controls {
		display: flex;
		gap: 0.5rem;
		justify-content: center;
		padding: 0.75rem;
	}
</style>
