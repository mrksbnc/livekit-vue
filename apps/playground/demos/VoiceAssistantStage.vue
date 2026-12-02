<template>
	<section class="voice-stage">
		<BarVisualizer
			class="voice-stage-visualizer"
			:state="state"
			:track-ref="audioTrack"
			:bar-count="5"
		/>
		<p class="voice-stage-state">
			{{ agent === undefined ? 'Waiting for an agent to join…' : state }}
		</p>
		<p
			v-if="expression.mood !== null"
			class="voice-stage-mood"
		>
			Mood: {{ expression.mood }}
		</p>

		<ol
			class="voice-stage-transcript"
			aria-live="polite"
		>
			<li
				v-for="segment in agentTranscriptions"
				:key="segment.id"
			>
				{{ segment.text }}
			</li>
		</ol>

		<VoiceAssistantControlBar>
			<button
				type="button"
				class="lk-button"
				:aria-pressed="isNoiseFilterEnabled"
				:disabled="isNoiseFilterPending"
				@click="toggleNoiseFilter"
			>
				{{ isNoiseFilterEnabled ? 'Noise filter on' : 'Noise filter off' }}
			</button>
		</VoiceAssistantControlBar>
		<p
			v-if="noiseFilterError !== undefined"
			class="demo-error"
			role="alert"
		>
			{{ noiseFilterError }}
		</p>

		<RoomAudioRenderer />
		<StartAudio label="Allow audio" />
	</section>
</template>

<script setup lang="ts">
	import { ref } from 'vue';

	import {
		BarVisualizer,
		RoomAudioRenderer,
		StartAudio,
		useAgentExpression,
		useVoiceAssistant,
		VoiceAssistantControlBar,
	} from '@mrksbnc/livekit-vue';
	import { useKrispNoiseFilter } from '@mrksbnc/livekit-vue/krisp';

	const { agent, state, audioTrack, agentTranscriptions } = useVoiceAssistant();
	const { expression } = useAgentExpression({
		participantIdentities: () => (agent.value === undefined ? [] : [agent.value.identity]),
	});
	const { setNoiseFilterEnabled, isNoiseFilterEnabled, isNoiseFilterPending } =
		useKrispNoiseFilter();

	const noiseFilterError = ref<string | undefined>();

	function toggleNoiseFilter(): void {
		noiseFilterError.value = undefined;

		setNoiseFilterEnabled(!isNoiseFilterEnabled.value).catch((error: unknown) => {
			noiseFilterError.value = error instanceof Error ? error.message : String(error);
		});
	}
</script>

<style scoped>
	.voice-stage {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		height: 100%;
		padding: 2rem 1rem 1rem;
	}

	.voice-stage-visualizer {
		width: 16rem;
		height: 10rem;
	}

	.voice-stage-state {
		margin: 0;
		color: var(--vlk-fg-muted);
		text-transform: capitalize;
	}

	.voice-stage-mood {
		margin: 0;
	}

	.voice-stage-transcript {
		flex: 1;
		width: min(40rem, 100%);
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
		line-height: var(--vlk-line-height);
	}
</style>
