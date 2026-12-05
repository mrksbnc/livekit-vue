import { log, roomInfoObserver } from '@livekit/components-core';
import type { Room } from 'livekit-client';
import { ref, watchEffect, type Ref } from 'vue';

import { useEnsureRoomContext } from '#/context/room.context.ts';

export interface UseRoomInfoProps {
	readonly room?: Room;
}

export interface RoomInfo {
	readonly name: string;
	readonly metadata: string | undefined;
}

export interface UseRoomInfo {
	readonly info: Ref<RoomInfo>;
}

export function useRoomInfo(props: UseRoomInfoProps = {}): UseRoomInfo {
	const room = useEnsureRoomContext(props.room);

	const info = ref<RoomInfo>({
		name: room.value.name,
		metadata: room.value.metadata,
	});

	watchEffect((onCleanup) => {
		const subscription = roomInfoObserver(room.value).subscribe({
			next: (roomInfo) => {
				info.value = roomInfo;
			},
			error: (error: unknown) => {
				log.error('Error in room info observer:', error);
			},
		});

		onCleanup(() => {
			subscription.unsubscribe();
		});
	});

	const result: UseRoomInfo = {
		info,
	};

	return result;
}
