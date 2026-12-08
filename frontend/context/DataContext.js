// One place that loads what the tab screens show, so Home, Workshops,
// Statistic and Profile stay in sync. Call refresh() when a screen comes into focus.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import { useAuth } from './AuthContext';
import { errorMessage } from '../utils/ui';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [workshops, setWorkshops] = useState([]); // upcoming, all organizers (participant view)
  const [registrations, setRegistrations] = useState([]); // participant: my registrations
  const [myWorkshops, setMyWorkshops] = useState([]); // organizer: my workshops with counts
  const [summaries, setSummaries] = useState({}); // organizer: workshopId -> attendance summary
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const again = useRef(false);

  // Forget the previous account's data on logout / account switch
  useEffect(() => {
    setWorkshops([]); setRegistrations([]); setMyWorkshops([]); setSummaries({}); setUnread(0);
    setLoading(true); setError('');
  }, [user?.id]);

  const refresh = useCallback(async () => {
    if (!user) return;
    if (busy.current) { again.current = true; return; } // run once more when the current load ends
    busy.current = true;
    try {
      const notes = axios.get(`${API_URL}/notifications`).then((r) => setUnread(r.data.unread || 0)).catch(() => {});
      if (user.role === 'organizer') {
        const res = await axios.get(`${API_URL}/workshops/my`);
        const list = res.data.data;
        setMyWorkshops(list);
        // attendance per workshop (only ones that have registrations)
        const withRegs = list.filter((w) => w.registeredCount > 0).slice(-12);
        const rows = await Promise.all(withRegs.map((w) =>
          axios.get(`${API_URL}/workshops/${w._id}/attendance-summary`).then((r) => [w._id, r.data.data]).catch(() => null)));
        setSummaries(Object.fromEntries(rows.filter(Boolean)));
      } else {
        const [all, mine] = await Promise.all([
          axios.get(`${API_URL}/workshops`, { params: { upcoming: 'true' } }),
          axios.get(`${API_URL}/workshops/my-registrations`),
        ]);
        setWorkshops(all.data.data);
        setRegistrations(mine.data.data);
      }
      await notes;
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Data load nahi hua.'));
    } finally {
      busy.current = false;
      setLoading(false);
      if (again.current) {
        again.current = false;
        refresh();
      }
    }
  }, [user]);

  return (
    <DataContext.Provider value={{ workshops, registrations, myWorkshops, summaries, unread, setUnread, loading, error, refresh }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
