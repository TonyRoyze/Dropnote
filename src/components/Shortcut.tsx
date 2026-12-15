import { useEffect, useState } from 'react';
import { Kbd } from './ui/kbd';

export function Shortcut({ action }: { action: string }) {
	const [modifier, setModifier] = useState('');
	useEffect(() => setModifier(/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'), []);
	return <Kbd aria-hidden="true" className="shortcut">{modifier} {action}</Kbd>;
}
