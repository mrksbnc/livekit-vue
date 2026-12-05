export function roomOptionsStringifyReplacer(key: string, value: unknown): unknown {
	if (key === 'processor' && typeof value === 'object' && value !== null && 'name' in value) {
		return value.name;
	}

	if (
		(key === 'e2ee' || key === 'encryption') &&
		value !== undefined &&
		value !== null &&
		value !== false
	) {
		return `${key}-enabled`;
	}

	return value;
}

function decodeTokenPayload(token: string): unknown {
	const payload = token.split('.')[1] ?? '';
	const base64 = payload.replaceAll('-', '+').replaceAll('_', '/');
	const bytes = Uint8Array.from(atob(base64), (char) => char.codePointAt(0) ?? 0);

	return JSON.parse(new TextDecoder().decode(bytes));
}

function readField(value: unknown, key: string): unknown {
	return typeof value === 'object' && value !== null && key in value
		? Reflect.get(value, key)
		: undefined;
}

/**
 * Names the room and the participant that a token is for. Two tokens with the same session are for
 * the same connection, so a new one, such as a refreshed one, needs no new connection. A token
 * that can not be read is its own session.
 */
export function getTokenSession(token: string | undefined): string {
	if (token === undefined || token === '') {
		return '';
	}

	try {
		const payload = decodeTokenPayload(token);
		const identity = readField(payload, 'sub');
		const room = readField(readField(payload, 'video'), 'room');

		return typeof identity === 'string' && typeof room === 'string'
			? JSON.stringify([room, identity])
			: token;
	} catch {
		return token;
	}
}
