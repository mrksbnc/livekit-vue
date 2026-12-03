export interface Person {
	readonly name: string;
	/** A portrait as a data URL. Some people have none, so that their avatar shows the initials. */
	readonly avatar: string | undefined;
}

const NAMES = [
	'Ada Lovelace',
	'Alan Turing',
	'Grace Hopper',
	'Edsger Dijkstra',
	'Katherine Johnson',
	'Donald Knuth',
	'Barbara Liskov',
	'Tony Hoare',
	'Margaret Hamilton',
	'John Backus',
	'Frances Allen',
	'Niklaus Wirth',
	'Radia Perlman',
	'Claude Shannon',
	'Hedy Lamarr',
	'Dennis Ritchie',
	'Shafi Goldwasser',
	'Ken Thompson',
	'Adele Goldberg',
	'Vint Cerf',
	'Karen Jones',
	'Alonzo Church',
	'Lynn Conway',
	'John McCarthy',
	'Mary Keller',
	'Robin Milner',
	'Jean Bartik',
	'Leslie Lamport',
	'Evelyn Boyd',
	'Kurt Godel',
	'Annie Easley',
	'Peter Naur',
	'Joan Clarke',
	'Manuel Blum',
	'Ida Rhodes',
	'Andrew Yao',
] as const;

const PORTRAIT_COLORS = [
	{ wall: '#f2c4a0', skin: '#7a4b2a', shirt: '#2f5d8a' },
	{ wall: '#b9d6c2', skin: '#c98f6b', shirt: '#5a3e7a' },
	{ wall: '#c9cfe8', skin: '#e3b591', shirt: '#8a3b3b' },
	{ wall: '#e8dcb0', skin: '#5b3822', shirt: '#2f6f5e' },
] as const;

/** Every third person has a portrait. */
const PORTRAIT_INTERVAL = 3;

export function portrait(index: number): string {
	const { wall, skin, shirt } =
		PORTRAIT_COLORS[index % PORTRAIT_COLORS.length] ?? PORTRAIT_COLORS[0];
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${wall}"/><circle cx="32" cy="26" r="12" fill="${skin}"/><path d="M12 64c2-14 10-20 20-20s18 6 20 20z" fill="${shirt}"/></svg>`;

	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function person(index: number): Person {
	const result: Person = {
		name: NAMES[index % NAMES.length] ?? NAMES[0],
		avatar:
			index % PORTRAIT_INTERVAL === 0 ? portrait(Math.floor(index / PORTRAIT_INTERVAL)) : undefined,
	};

	return result;
}
