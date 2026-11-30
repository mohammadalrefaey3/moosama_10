const initialState = {
  currentStep: 1,
  year: '',
  track: '',
  username: '',
  password: '',
  subjectId: '',
  loginUrl: '',
  targetUrl: '',
  maxSteps: 50,
  skipOverlays: true,
  runState: 'idle'
};

let state = { ...initialState };
const listeners = new Set();

export function getState() {
  return { ...state };
}

export function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(getState()));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
