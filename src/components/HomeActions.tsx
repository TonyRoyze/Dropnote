import { useEffect, useMemo, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { LogIn, LoaderCircle, Plus } from 'lucide-react';
import { Button } from './ui/button';
import { Shortcut } from './Shortcut';
import { Modal } from './Modal';

type Props = { supabaseUrl?: string; supabaseKey?: string };
type Note = { id: string; content: string; created_at: string };
const localStorageKey = 'dropnote-rooms-v1';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
const readLocal = (): Record<string, Note[]> => {
	try { return JSON.parse(localStorage.getItem(localStorageKey) ?? '{}'); } catch { return {}; }
};

export default function HomeActions({ supabaseUrl = '', supabaseKey = '' }: Props) {
	const client = useMemo<SupabaseClient | null>(() => supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null, [supabaseUrl, supabaseKey]);
	const [inputCode, setInputCode] = useState('');
	const [showJoin, setShowJoin] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	const createRoom = async () => {
		if (busy) return;
		setBusy(true); setError('');
		let code = makeCode();
		if (client) {
			let created = false;
			for (let attempt = 0; attempt < 4 && !created; attempt += 1) {
				const { data, error: createError } = await client.rpc('create_room', { p_code: code });
				if (!createError && data) created = true;
				else if (createError && !createError.message.toLowerCase().includes('duplicate')) {
					setError('Could not create room. Check your Supabase setup.'); setBusy(false); return;
				} else code = makeCode();
			}
			if (!created) { setError('Could not find an unused room code. Try again.'); setBusy(false); return; }
		} else {
			const local = readLocal(); local[code] = []; localStorage.setItem(localStorageKey, JSON.stringify(local));
		}
		window.location.assign(`/room/?code=${code}`);
	};

	const openRoom = async (value: string) => {
		if (busy) return;
		setBusy(true); setError('');
		const code = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
		if (code.length !== 5) { setError('Enter a five-character room code.'); setBusy(false); return; }
		if (client) {
			const { error: openError } = await client.rpc('read_notes', { p_code: code });
			if (openError) { setError('Could not open room. Check the code and try again.'); setBusy(false); return; }
		} else if (!readLocal()[code]) {
			setError('That room is empty here. Without Supabase, rooms stay in this browser.'); setBusy(false); return;
		}
		window.location.assign(`/room/?code=${code}`);
	};

	useEffect(() => {
		const onShortcut = (event: KeyboardEvent) => {
			if (showJoin || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.repeat) return;
			if (event.key.toLowerCase() === 'j') {
				event.preventDefault();
				if (!busy) { setError(''); setShowJoin(true); }
			} else if (event.key.toLowerCase() === 'm') {
				event.preventDefault();
				void createRoom();
			}
		};
		window.addEventListener('keydown', onShortcut);
		return () => window.removeEventListener('keydown', onShortcut);
	}, [busy, showJoin]);

	return <>
		<div className="home-actions">
			<Button onClick={() => void createRoom()} disabled={busy}>
				{busy && !showJoin ? <LoaderCircle className="animate-spin" size={19}/> : <Plus size={19}/>} Create room <Shortcut action="M"/>
			</Button>
			<Button variant="outline" disabled={busy} onClick={() => { setError(''); setShowJoin(true); }}>
				<LogIn size={18}/> Join room <Shortcut action="J"/>
			</Button>
		</div>
		{error && !showJoin && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
		{showJoin && <Modal title="Join a room" busy={busy} onClose={() => { setError(''); setShowJoin(false); }}>
			<form onSubmit={event => { event.preventDefault(); void openRoom(inputCode); }}>
				<label htmlFor="room-code" className="modal-label">Enter your five-character room code.</label>
				<input id="room-code" className="room-input" autoCapitalize="characters" autoComplete="off" value={inputCode}
					onChange={event => { setError(''); setInputCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)); }}
					placeholder="K7P4M" aria-label="Room code" />
				{error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
				<Button type="submit" disabled={busy || inputCode.length !== 5} className="mt-5 h-12 w-full">
					{busy ? <LoaderCircle className="animate-spin" size={16}/> : <LogIn size={16}/>} Join room
				</Button>
			</form>
		</Modal>}
	</>;
}
