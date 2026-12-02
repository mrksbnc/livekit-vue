export interface ConnectionDetails {
	serverUrl: string;
	token: string;
}

async function getJson(path: string, params: Record<string, string>): Promise<unknown> {
	const response = await fetch(`${path}?${new URLSearchParams(params).toString()}`);
	const body: unknown = await response.json();

	if (!response.ok) {
		const message = isRecord(body) && typeof body.error === 'string' ? body.error : '';

		throw new Error(message || `${path} answered ${response.status}.`);
	}

	return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isConnectionDetails(value: unknown): value is ConnectionDetails {
	return isRecord(value) && typeof value.serverUrl === 'string' && typeof value.token === 'string';
}

/** Asks the server of the example for a token that lets `name` join `room`. */
export async function fetchConnectionDetails(
	room: string,
	name: string,
): Promise<ConnectionDetails> {
	const body = await getJson('/api/token', { room, name });

	if (!isConnectionDetails(body)) {
		throw new Error('/api/token answered without a server URL and a token.');
	}

	return body;
}

/** Lists the names of the participants already in `room`. */
export async function fetchParticipants(room: string): Promise<string[]> {
	const body = await getJson('/api/participants', { room });
	const participants = isRecord(body) && Array.isArray(body.participants) ? body.participants : [];

	return participants.filter((name): name is string => typeof name === 'string');
}

/** Tells whether the server of the example has the credentials to sign a token. */
export async function fetchConfigured(): Promise<boolean> {
	const body = await getJson('/api/status', {});

	return isRecord(body) && body.configured === true;
}
