<template>
	<slot />
</template>

<script setup lang="ts">
	import { watch } from 'vue';

	import type { UseSession } from '#/composables/useSession.ts';
	import { useProvideRoomContext } from '#/context/room.context.ts';
	import { useProvideSessionContext } from '#/context/session.context.ts';

	interface SessionProviderProps {
		session: UseSession;
	}

	const props = defineProps<SessionProviderProps>();

	defineSlots<{ default?: () => unknown }>();

	const sessionContext = useProvideSessionContext(props.session);
	const roomContext = useProvideRoomContext(props.session.room);

	watch(
		() => props.session,
		(session) => {
			sessionContext.value = session;
			roomContext.value = session.room;
		},
	);
</script>
