import { createContext, useContext } from 'react';
import { type ViewerDashboard } from '@/lib/viewerDashboard';

type ViewerState = {
  active: boolean; loading: boolean; error: string; dashboard: ViewerDashboard | null;
  token: string | null; start: (token: string, dashboard: ViewerDashboard) => void; exit: () => void;
};
export const ViewerContext = createContext<ViewerState>({ active: false, loading: false, error: '', dashboard: null, token: null, start: () => {}, exit: () => {} });
export const useViewerDashboard = () => useContext(ViewerContext);
