import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, busy, onClose, children }: {
	title: string; busy: boolean; onClose: () => void; children: ReactNode;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current!;
		dialog.showModal();
		dialog.querySelector('input')?.focus();
		return () => dialog.close();
	}, []);
	return <dialog ref={ref} aria-label={title} className="modal"
		onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
		onClick={event => { if (!busy && event.target === event.currentTarget) onClose(); }}>
		<div className="p-6">
			<div className="flex items-center justify-between gap-2">
				<h2 className="text-xl font-bold tracking-tight">{title}</h2>
				<button type="button" aria-label="Close dialog" className="note-action" disabled={busy} onClick={onClose}><X /></button>
			</div>
			{children}
		</div>
	</dialog>;
}
