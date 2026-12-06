import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  ApiError,
  billBuddyApi,
  clearStoredToken,
  getStoredToken,
} from './services/api';
import type { Group, User } from './types/api';
import {
  ClipPathReveal,
  hasSeenIntro,
  markIntroSeen,
} from './components/ClipPathReveal';
import { GlassBackground } from './components/GlassBackground';
import { AuthScreen } from './components/AuthScreen';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { GroupDetail } from './components/GroupDetail';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [introPending, setIntroPending] = useState<boolean>(
    () => !hasSeenIntro(),
  );

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const me = await billBuddyApi.getMe();
        if (!cancelled) {
          setUser(me);
          markIntroSeen();
          setIntroPending(false);
        }
      } catch (err) {
        if (!cancelled) {
          clearStoredToken();
          setUser(null);
          if (err instanceof ApiError && err.status === 401) {
            setAuthNotice('Your session expired. Please log in again.');
          }
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSelectedGroup(null);
    setAuthNotice(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSelectedGroup(null);
    setAuthNotice('Your session expired. Please log in again.');
  }, []);

  const handleAuthenticated = useCallback((authenticatedUser: User) => {
    markIntroSeen();
    setIntroPending(false);
    setUser(authenticatedUser);
    setAuthNotice(null);
  }, []);

  const handleGroupUpdated = useCallback((updatedGroup: Group) => {
    setSelectedGroup((prev) =>
      prev && prev.id === updatedGroup.id ? updatedGroup : prev,
    );
  }, []);

  const handleRevealComplete = useCallback(() => {
    setIntroPending(false);
  }, []);

  const shouldShowFirstVisitReveal = !bootstrapping && !user && introPending;

  return (
    <ClipPathReveal
      enabled={shouldShowFirstVisitReveal}
      onComplete={handleRevealComplete}
    >
      <div className="relative isolate min-h-screen w-full text-[#B49FCC]">
        <GlassBackground />

        {bootstrapping ? (
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6">
            <Loader2 className="h-7 w-7 animate-spin text-[#F2C14E]" />
            <p className="text-sm text-[#9C88B5]">Loading your BillBuddy workspace...</p>
          </div>
        ) : !user ? (
          <AuthScreen
            initialNotice={authNotice}
            onAuthenticated={handleAuthenticated}
          />
        ) : (
          <div className="flex min-h-screen flex-col">
            <Navbar
              user={user}
              activeGroupName={selectedGroup?.name ?? null}
              onGoHome={() => setSelectedGroup(null)}
              onLogout={handleLogout}
            />

            {selectedGroup ? (
              <GroupDetail
                initialGroup={selectedGroup}
                currentUser={user}
                onBack={() => setSelectedGroup(null)}
                onGroupUpdated={handleGroupUpdated}
                onUnauthorized={handleUnauthorized}
              />
            ) : (
              <Dashboard
                user={user}
                onSelectGroup={(group) => setSelectedGroup(group)}
                onUnauthorized={handleUnauthorized}
              />
            )}
          </div>
        )}
      </div>
    </ClipPathReveal>
  );
}
