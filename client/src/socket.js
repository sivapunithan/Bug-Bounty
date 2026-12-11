import { useEffect, useState, useSyncExternalStore } from 'react';
import { io } from 'socket.io-client';

// websocket straight away: fewer requests through the tunnel than starting with polling
export const socket = io({ transports: ['websocket', 'polling'], tryAllTransports: true });

// Listen from the moment the socket exists. Listening only after a screen appears
// can miss the connection and the first state.
let snapshot = { players: [], phase: 'ready', elapsedMs: 0, slide: 'welcome', intro: null, ended: false, unrevealed: 0, number: 0, take: 0, total: 0, topic: '', answered: 0, question: null, results: null, picked: [], spin: null, online: false, mine: { number: 0, solved: false, ms: null, code: null }, students: [] };
const subscribers = new Set();
const update = (changes) => {
  snapshot = { ...snapshot, ...changes };
  subscribers.forEach((notify) => notify());
};
// "msLeft" is only true when the message arrives, so note when the wheel will stop.
socket.on('state', (state) => update({ ...state, spin: state.spin && { ...state.spin, endsAt: performance.now() + state.spin.msLeft } }));
socket.on('progress', update);
socket.on('mine', (mine) => update({ mine }));
socket.on('students', (students) => update({ students }));
socket.on('connect', () => update({ online: true }));
socket.on('disconnect', () => update({ online: false }));

const subscribe = (notify) => {
  subscribers.add(notify);
  return () => subscribers.delete(notify);
};

// Live game state plus connection status, shared by both screens.
export const useGame = () => useSyncExternalStore(subscribe, () => snapshot);

// Seconds the question has been open. It starts from the server's figure, so a wrong clock doesn't matter.
export function useStopwatch(state) {
  const [ms, setMs] = useState(state.elapsedMs);

  useEffect(() => {
    setMs(state.elapsedMs);
    if (state.phase !== 'open') return;
    const start = performance.now() - state.elapsedMs;
    const id = setInterval(() => setMs(performance.now() - start), 200);
    return () => clearInterval(id);
  }, [state.number, state.take, state.phase, state.elapsedMs]);

  return Math.floor(ms / 1000);
}
