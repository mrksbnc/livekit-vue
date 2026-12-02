export function roomOptionsStringifyReplacer(key: string, value: unknown): unknown {
	if (key === 'processor' && typeof value === 'object' && value !== null && 'name' in value) {
		return value.name;
	}

	if (key === 'e2ee' && value !== undefined && value !== null && value !== false) {
		return 'e2ee-enabled';
	}

	return value;
}
