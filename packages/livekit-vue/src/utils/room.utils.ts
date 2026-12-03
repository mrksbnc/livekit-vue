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
