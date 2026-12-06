import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  FolderPlus,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { ApiError, billBuddyApi } from '../services/api';
import type { Group, User } from '../types/api';
import { formatDate, getInitials } from '../utils/format';

interface DashboardProps {
  user: User;
  onSelectGroup: (group: Group) => void;
  onUnauthorized: () => void;
}

export function Dashboard({
  user,
  onSelectGroup,
  onUnauthorized,
}: DashboardProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newGroupName, setNewGroupName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await billBuddyApi.getGroups();
      setGroups(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load your groups.',
      );
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void fetchGroups();
  }, [fetchGroups]);

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      setCreateError('Enter a name for your new group.');
      return;
    }

    setCreating(true);
    try {
      const created = await billBuddyApi.createGroup(trimmed);
      setGroups((prev) => [created, ...prev]);
      setNewGroupName('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setCreateError(
        err instanceof Error ? err.message : 'Could not create group.',
      );
    } finally {
      setCreating(false);
    }
  };

  const filteredGroups = groups.filter((group) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const inName = group.name.toLowerCase().includes(q);
    const inMembers = group.members?.some(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
    return inName || inMembers;
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#8874A1]">
            Welcome, {user.name}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#B49FCC] sm:text-4xl">
            Your Expense <span className="text-[#F2C14E]">Groups</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#8874A1]">
            <span className="font-mono tabular-nums">
              {groups.length} {groups.length === 1 ? 'group' : 'groups'}
            </span>
            <span aria-hidden="true">·</span>
            <span>All balances tracked in Indian Rupees (₹)</span>
          </div>
        </div>

        {groups.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8874A1]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter groups or members"
              aria-label="Filter groups or members"
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
        )}
      </div>

      {/* Create New Group Glass Bar */}
      <section
        aria-labelledby="create-group-heading"
        className="glass-panel mt-7 rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2
              id="create-group-heading"
              className="font-display text-lg font-semibold text-[#B49FCC]"
            >
              Create New Group
            </h2>
            <p className="mt-0.5 text-sm text-[#9C88B5]">
              Start a shared ledger for a trip, apartment, or weekend dinner.
            </p>
          </div>

          <form
            onSubmit={handleCreateGroup}
            className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:min-w-[440px]"
          >
            <input
              ref={inputRef}
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="e.g. Goa Trip, Flat 402, Office Lunch"
              aria-label="New group name"
              className="glass-input flex-1 rounded-xl px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F2C14E] px-5 py-2.5 text-sm font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <FolderPlus className="h-4 w-4" />
                  <span>Create Group</span>
                </>
              )}
            </button>
          </form>
        </div>

        {createError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#E295A8]/35 bg-[#E295A8]/10 px-4 py-2.5 text-sm text-[#F5C6D2]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E295A8]" />
            <span>{createError}</span>
          </div>
        )}
      </section>

      {/* Groups Section */}
      <section aria-label="Groups list" className="mt-8">
        {loadError && (
          <div
            role="alert"
            className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl border-[#E295A8]/35 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3 text-sm text-[#F5C6D2]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E295A8]" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchGroups()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C6B9D6]/25 px-3.5 py-2 text-xs font-medium text-[#EAE3F2] transition-colors hover:border-[#F2C14E] hover:text-[#F2C14E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {loading && !loadError && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="glass-panel h-44 animate-pulse rounded-2xl p-6"
              >
                <div className="h-5 w-2/3 rounded bg-[#6B5B7B]/35" />
                <div className="mt-3 h-3.5 w-1/2 rounded bg-[#6B5B7B]/25" />
                <div className="mt-8 h-px w-full bg-[#C6B9D6]/10" />
                <div className="mt-4 h-3.5 w-4/5 rounded bg-[#6B5B7B]/25" />
              </div>
            ))}
          </div>
        )}

        {!loading && !loadError && groups.length === 0 && (
          <div className="glass-panel rounded-2xl px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#8A76A3]/25 bg-[#6B5B7B]/25 text-[#B49FCC]">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#B49FCC]">
              No groups yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#9C88B5]">
              Create your first group above to add friends by email, log shared
              expenses in ₹, and see simplified balances automatically.
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F2C14E] px-5 py-2.5 text-sm font-semibold text-[#141417] transition-colors hover:bg-[#F7D174] cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Create First Group</span>
            </button>
          </div>
        )}

        {!loading &&
          !loadError &&
          groups.length > 0 &&
          filteredGroups.length === 0 && (
            <div className="glass-panel rounded-2xl px-6 py-10 text-center">
              <p className="text-sm text-[#9C88B5]">
                No groups matched &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 text-sm font-medium text-[#F2C14E] hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          )}

        {!loading && !loadError && filteredGroups.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredGroups.map((group) => {
              const members = group.members || [];
              const memberNames = members.map((m) => m.name);
              const displayedNames =
                memberNames.length <= 4
                  ? memberNames.join(', ')
                  : `${memberNames.slice(0, 3).join(', ')} +${memberNames.length - 3} more`;

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onSelectGroup(group)}
                  className="glass-panel glass-panel-hover group flex flex-col justify-between rounded-2xl p-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C14E] cursor-pointer"
                >
                  <div className="w-full">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-semibold text-[#B49FCC] transition-colors group-hover:text-[#F2C14E]">
                        {group.name}
                      </h3>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#8874A1] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F2C14E]" />
                    </div>

                    <div className="mt-2 flex items-center gap-2 text-xs text-[#8874A1]">
                      <span className="font-mono tabular-nums">
                        {members.length}{' '}
                        {members.length === 1 ? 'member' : 'members'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Created {formatDate(group.createdAt)}</span>
                    </div>
                  </div>

                  <div className="mt-6 w-full border-t border-[#8A76A3]/16 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2 shrink-0">
                        {members.slice(0, 4).map((member) => (
                          <span
                            key={member.id}
                            title={member.name}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#161618] bg-[#6B5B7B]/65 font-display text-[11px] font-semibold text-[#C4B2DC]"
                          >
                            {getInitials(member.name)}
                          </span>
                        ))}
                      </div>
                      <p className="min-w-0 truncate text-xs text-[#A28EBB]">
                        {displayedNames || 'Only you'}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
