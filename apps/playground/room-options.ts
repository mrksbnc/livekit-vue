import type { RoomOptions } from 'livekit-client';

/** Receives the quality that each tile needs, and pauses the layers of the camera that nobody uses. */
export const ROOM_OPTIONS: RoomOptions = { adaptiveStream: true, dynacast: true };
