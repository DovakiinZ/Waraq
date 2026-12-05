import { useSyncExternalStore } from 'react';

/**
 * Low-data mode: pictures and videos in a lesson are not downloaded until the
 * student taps them. Built for slow or metered connections.
 *
 * A UI preference, not account data, so it lives in localStorage like the
 * theme (`ayman-academy-theme`). When the student has never chosen, it follows
 * the browser's own Data Saver signal (`navigator.connection.saveData`).
 */
const STORAGE_KEY = 'ayman-academy-low-data';
const listeners = new Set<() => void>();

function read(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored !== null) return stored === 'on';
    } catch {
        // Private mode: fall through to the browser signal.
    }
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return connection?.saveData === true;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
}

export function setLowData(on: boolean) {
    try {
        window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
    } catch {
        // Nothing to persist to; the toggle still works for this page view.
    }
    listeners.forEach((l) => l());
}

export function useLowData() {
    const lowData = useSyncExternalStore(subscribe, read, () => false);
    return { lowData, setLowData, toggleLowData: () => setLowData(!lowData) };
}
