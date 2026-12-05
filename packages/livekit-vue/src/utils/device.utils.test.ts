import { describe, expect, it } from 'vitest';

import { deviceName, deviceNameById } from './device.utils.ts';

function device(deviceId: string, label: string): MediaDeviceInfo {
	return { deviceId, label, kind: 'audiooutput', groupId: '', toJSON: () => ({}) };
}

describe('deviceName', () => {
	it('drops the default prefix', () => {
		expect(deviceName('Default - MacBook Pro Speakers (Built-in)')).toBe(
			'MacBook Pro Speakers (Built-in)',
		);
		expect(deviceName('USB Headset')).toBe('USB Headset');
	});

	it('has no name for an empty label', () => {
		expect(deviceName('')).toBeUndefined();
		expect(deviceName(undefined)).toBeUndefined();
	});
});

describe('deviceNameById', () => {
	const devices = [device('a', 'Speakers'), device('b', 'Headset')];

	it('finds the device by its id', () => {
		expect(deviceNameById(devices, 'b')).toBe('Headset');
	});

	it('names the first device for the default id', () => {
		expect(deviceNameById(devices, 'default')).toBe('Speakers');
		expect(deviceNameById(devices, undefined)).toBe('Speakers');
	});

	it('has no name for an unknown id', () => {
		expect(deviceNameById(devices, 'gone')).toBeUndefined();
	});
});
