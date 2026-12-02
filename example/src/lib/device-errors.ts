const BLOCKED =
	'The browser blocked the camera or the microphone. Allow both in the site settings, next to the address bar, and reload the page.';
const MISSING = 'No camera or microphone was found. Connect one, or join with it turned off.';
const BUSY = 'Another app is using the camera or the microphone. Close it, and reload the page.';

/**
 * Turns a camera or microphone error of the browser into a sentence that says what to do. Chrome
 * names a closed prompt "Permission dismissed" and a refused one "Permission denied": both are a
 * `NotAllowedError`.
 */
export function describeDeviceError(cause: Error): string {
	switch (cause.name) {
		case 'NotAllowedError':
		case 'SecurityError':
			return BLOCKED;
		case 'NotFoundError':
		case 'OverconstrainedError':
			return MISSING;
		case 'NotReadableError':
		case 'AbortError':
			return BUSY;
		default:
			return /permission/iu.test(cause.message) ? BLOCKED : cause.message;
	}
}
