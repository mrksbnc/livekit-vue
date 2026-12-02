const DEFAULT_PREFIX = /^default\s*-\s*/iu;

/** The name of a device without the `Default - ` prefix that Chrome adds, or `undefined`. */
export function deviceName(label: string | undefined): string | undefined {
	const name = label?.replace(DEFAULT_PREFIX, '').trim();

	return name === undefined || name === '' ? undefined : name;
}

/**
 * The name of the device with `deviceId` in `devices`. The id `default`, or none, names the first
 * device when the browser lists no `default` device.
 */
export function deviceNameById(
	devices: readonly MediaDeviceInfo[],
	deviceId: string | undefined,
): string | undefined {
	const isDefault = deviceId === undefined || deviceId === '' || deviceId === 'default';
	const device =
		devices.find((info) => info.deviceId === deviceId) ?? (isDefault ? devices[0] : undefined);

	return deviceName(device?.label);
}
