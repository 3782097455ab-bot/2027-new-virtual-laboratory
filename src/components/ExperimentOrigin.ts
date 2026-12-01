import { createContext } from 'react';
export const ExperimentOrigin = createContext<{ onComplete: () => void } | null>(null);
