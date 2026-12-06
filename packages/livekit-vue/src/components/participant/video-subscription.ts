import type { RemoteTrackPublication } from 'livekit-client';

/** How long a track stays subscribed after its video left the view or was removed. */
export const SUBSCRIPTION_KEEP_MILLISECONDS = 3000;

/**
 * The videos that show a publication, each with whether it needs the track now. The videos of
 * one publication decide together: the track is unsubscribed only when none of them needs it.
 */
const videos = new WeakMap<RemoteTrackPublication, Map<symbol, boolean>>();

/** The publications that a video unsubscribed, and that no video subscribed again since. */
const unsubscribed = new WeakSet<RemoteTrackPublication>();

function videosOf(publication: RemoteTrackPublication): Map<symbol, boolean> {
	let needs = videos.get(publication);

	if (needs === undefined) {
		needs = new Map();
		videos.set(publication, needs);
	}

	return needs;
}

function isNeeded(publication: RemoteTrackPublication): boolean {
	return [...videosOf(publication).values()].includes(true);
}

function unsubscribe(publication: RemoteTrackPublication): void {
	publication.setSubscribed(false);
	unsubscribed.add(publication);
}

/** Subscribes the track for a video that needs it. */
export function subscribeTrack(publication: RemoteTrackPublication): void {
	unsubscribed.delete(publication);
	publication.setSubscribed(true);
}

/**
 * Whether a video unsubscribed the track. A video that does not manage the subscription
 * subscribes only such a track again, and leaves every other one as it is.
 */
export function isUnsubscribedByVideo(publication: RemoteTrackPublication): boolean {
	return unsubscribed.has(publication);
}

/** Records that the video needs the track. */
export function holdTrack(publication: RemoteTrackPublication, video: symbol): void {
	videosOf(publication).set(video, true);
}

/** Records that the video needs the track no more, and unsubscribes a track that no video needs. */
export function releaseTrack(publication: RemoteTrackPublication, video: symbol): void {
	videosOf(publication).set(video, false);

	if (!isNeeded(publication)) {
		unsubscribe(publication);
	}
}

/**
 * Removes a video that is unmounted, or that shows another track now. `managesSubscription` says
 * whether the track is unsubscribed when the video was the last one that showed it.
 */
export function removeVideo(
	publication: RemoteTrackPublication,
	video: symbol,
	managesSubscription: boolean,
): void {
	const needs = videosOf(publication);

	needs.delete(video);

	if (managesSubscription) {
		// The same time as for a video that leaves the view. Another video can take the track
		// over in it, such as the tile of the layout that the app switches to.
		setTimeout(() => {
			if (!isNeeded(publication) && !unsubscribed.has(publication)) {
				unsubscribe(publication);
			}
		}, SUBSCRIPTION_KEEP_MILLISECONDS);

		return;
	}

	// A video that manages the subscription and left the view waited for this one.
	if (needs.size > 0 && !isNeeded(publication) && !unsubscribed.has(publication)) {
		unsubscribe(publication);
	}
}
