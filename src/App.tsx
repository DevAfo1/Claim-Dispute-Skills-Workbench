import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bookmark,
  FileStack,
  FlaskConical,
  FolderGit2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Play,
  X,
} from 'lucide-react';
import { DeadlinesView } from './components/DeadlinesView';
import { PipelineView, type PipelineDraftState } from './components/PipelineView';
import { RepoView } from './components/RepoView';
import { SavedDisputesView } from './components/SavedDisputesView';
import { TestHarnessView } from './components/TestHarnessView';
import { EOB_FIXTURES } from './data/fixtures';
import { runTestHarness } from './dispute/harness';
import type { AppealLevel, DenialCategory, HarnessRunResult } from './dispute/types';
import {
  deleteDisputeRecord,
  ensureUserProfile,
  listUserDisputes,
  saveNewDispute,
  updateDisputeRecord,
  updateDisputeStatus,
  type SavedDisputeRecord,
} from './lib/disputeStore';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import type { DisputeStatus } from './lib/validation';

type RouteId = 'pipeline' | 'saved' | 'deadlines' | 'tests' | 'repo';

const STORAGE_KEY = 'claim_dispute_workbench_draft_v1';

function fixtureToDraft(fixtureId: string): PipelineDraftState {
  const fx = EOB_FIXTURES.find((f) => f.id === fixtureId) ?? EOB_FIXTURES[0];
  return {
    fixtureId: fx.id,
    eobText: fx.eob_text,
    payerName: fx.payer,
    patientName: fx.patient_name,
    providerName: fx.provider_name,
    stateCode: fx.state,
    appealLevel: fx.appeal_level,
    denialDateOverride: '',
    additionalEvidence: '',
  };
}

function loadInitialDraft(): PipelineDraftState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fixtureToDraft(EOB_FIXTURES[0].id);
    const parsed = JSON.parse(raw) as Partial<PipelineDraftState>;
    if (typeof parsed.eobText === 'string' && typeof parsed.stateCode === 'string') {
      return {
        ...fixtureToDraft(EOB_FIXTURES[0].id),
        ...parsed,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return fixtureToDraft(EOB_FIXTURES[0].id);
}

const NAV_ITEMS: Array<{ id: RouteId; label: string; icon: typeof FileStack }> = [
  { id: 'pipeline', label: 'Dispute Pipeline', icon: FileStack },
  { id: 'saved', label: 'Saved Disputes', icon: Bookmark },
  { id: 'deadlines', label: 'State Deadlines', icon: MapPin },
  { id: 'tests', label: 'Test Harness', icon: FlaskConical },
  { id: 'repo', label: 'Repository', icon: FolderGit2 },
];

const ROUTE_TITLES: Record<RouteId, string> = {
  pipeline: 'Dispute Pipeline',
  saved: 'Saved Disputes',
  deadlines: 'State Deadlines',
  tests: 'Test Harness',
  repo: 'Repository',
};

export default function App() {
  const [activeRoute, setActiveRoute] = useState<RouteId>('pipeline');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draft, setDraft] = useState<PipelineDraftState>(() => loadInitialDraft());
  const [harnessResult, setHarnessResult] = useState<HarnessRunResult>(() => runTestHarness());

  // Firebase Auth & Firestore state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [savedDisputes, setSavedDisputes] = useState<SavedDisputeRecord[]>([]);
  const [disputesLoading, setDisputesLoading] = useState(false);
  const [disputesError, setDisputesError] = useState<string | null>(null);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [activeSavedTitle, setActiveSavedTitle] = useState<string | null>(null);
  const [activeSavedStatus, setActiveSavedStatus] = useState<DisputeStatus>('draft');
  const [savingDispute, setSavingDispute] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage write errors
    }
  }, [draft]);

  const refreshDisputes = useCallback(async (uid: string) => {
    setDisputesLoading(true);
    setDisputesError(null);
    try {
      const rows = await listUserDisputes(uid);
      setSavedDisputes(rows);
    } catch (err) {
      setDisputesError(
        err instanceof Error ? err.message : 'Could not load saved disputes.',
      );
    } finally {
      setDisputesLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && currentUser.emailVerified) {
        void ensureUserProfile(currentUser)
          .then(() => refreshDisputes(currentUser.uid))
          .catch((err) => {
            setDisputesError(
              err instanceof Error ? err.message : 'Could not initialize account profile.',
            );
          });
      } else {
        setSavedDisputes([]);
        setActiveSavedId(null);
        setActiveSavedTitle(null);
      }
    });
    return unsubscribe;
  }, [refreshDisputes]);

  async function handleSignIn() {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthNotice(
        err instanceof Error ? err.message : 'Google sign-in could not be completed.',
      );
    }
  }

  async function handleSignOut() {
    setAuthNotice(null);
    await signOutUser();
    setActiveSavedId(null);
    setActiveSavedTitle(null);
    setActiveSavedStatus('draft');
  }

  function handleSelectFixture(fixtureId: string) {
    setActiveSavedId(null);
    setActiveSavedTitle(null);
    setActiveSavedStatus('draft');
    setSaveFeedback(null);
    setDraft(fixtureToDraft(fixtureId));
  }

  function handleRunTests() {
    setHarnessResult(runTestHarness());
    setActiveRoute('tests');
    setMobileMenuOpen(false);
  }

  function handleUseState(stateCode: string) {
    setDraft((prev) => ({ ...prev, stateCode }));
    setActiveRoute('pipeline');
  }

  async function handleSaveDispute(payload: {
    title: string;
    claimId: string;
    payerName: string;
    patientName: string;
    providerName: string;
    stateCode: string;
    appealLevel: AppealLevel;
    denialDateOverride: string;
    primaryReason: DenialCategory;
    carcCodes: string[];
    appealable: boolean;
    deadlineDate: string;
    eobText: string;
    additionalEvidence: string;
    letterMarkdown: string;
  }) {
    if (!user) {
      await handleSignIn();
      return;
    }
    setSavingDispute(true);
    setSaveFeedback(null);
    setDisputesError(null);
    try {
      if (activeSavedId && activeSavedStatus !== 'archived') {
        await updateDisputeRecord(activeSavedId, {
          ...payload,
          status: activeSavedStatus,
        });
        setSaveFeedback('Updated');
      } else {
        const newId = await saveNewDispute({
          ...payload,
          status: 'draft',
        });
        setActiveSavedId(newId);
        setActiveSavedTitle(payload.title);
        setActiveSavedStatus('draft');
        setSaveFeedback('Saved');
      }
      await refreshDisputes(user.uid);
      window.setTimeout(() => setSaveFeedback(null), 2400);
    } catch (err) {
      setDisputesError(err instanceof Error ? err.message : 'Failed to save dispute.');
      setSaveFeedback('Save failed');
    } finally {
      setSavingDispute(false);
    }
  }

  function handleLoadDispute(record: SavedDisputeRecord) {
    setActiveSavedId(record.id);
    setActiveSavedTitle(record.title);
    setActiveSavedStatus(record.status);
    setSaveFeedback(null);
    setDraft({
      fixtureId: 'custom',
      eobText: record.eobText,
      payerName: record.payerName,
      patientName: record.patientName,
      providerName: record.providerName,
      stateCode: record.stateCode,
      appealLevel: record.appealLevel,
      denialDateOverride: record.denialDateOverride,
      additionalEvidence: record.additionalEvidence,
    });
    setActiveRoute('pipeline');
  }

  async function handleChangeDisputeStatus(id: string, status: DisputeStatus) {
    if (!user) return;
    setDisputesError(null);
    await updateDisputeStatus(id, status);
    if (activeSavedId === id) {
      setActiveSavedStatus(status);
    }
    await refreshDisputes(user.uid);
  }

  async function handleDeleteDispute(id: string) {
    if (!user) return;
    setDisputesError(null);
    await deleteDisputeRecord(id);
    if (activeSavedId === id) {
      setActiveSavedId(null);
      setActiveSavedTitle(null);
      setActiveSavedStatus('draft');
    }
    await refreshDisputes(user.uid);
  }

  function renderNavList(onSelect?: () => void) {
    return (
      <nav aria-label="Workspace sections" className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveRoute(item.id);
                onSelect?.();
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.id === 'saved' && user && (
                <span className="ml-auto text-xs font-mono tabular-nums text-slate-400">
                  {savedDisputes.length}
                </span>
              )}
              {item.id === 'deadlines' && (
                <span className="ml-auto text-xs font-mono tabular-nums text-slate-400">51</span>
              )}
              {item.id === 'tests' && (
                <span
                  className={`ml-auto text-xs font-mono tabular-nums ${
                    harnessResult.failed === 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {harnessResult.passed}/{harnessResult.total}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  function renderAccountBlock() {
    if (!authReady) {
      return (
        <div className="text-xs text-slate-500">Checking account...</div>
      );
    }

    if (user) {
      return (
        <div className="space-y-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-900 truncate">
              {user.displayName || 'Signed in'}
            </div>
            <div className="text-xs text-slate-500 truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => void handleSignIn()}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
          Sign in with Google
        </button>
        {authNotice && (
          <p className="text-xs text-red-700 leading-snug">{authNotice}</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:shrink-0 bg-white border-r border-slate-200 px-3 py-4 justify-between">
        <div className="space-y-6">
          <div className="px-3">
            <div className="text-sm font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              Claim Dispute Skills
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Deterministic toolkit · MIT
            </div>
          </div>

          {renderNavList()}
        </div>

        <div className="border-t border-slate-200 pt-3 px-3 space-y-3">
          {renderAccountBlock()}
          <p className="text-xs leading-relaxed text-slate-500">
            Informational drafts only. Not legal or medical advice.
          </p>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 w-64 max-w-[85vw] bg-white border-r border-slate-200 p-4 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <div className="text-sm font-semibold text-slate-900">Claim Dispute Skills</div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {renderNavList(() => setMobileMenuOpen(false))}
            </div>
            <div className="border-t border-slate-200 pt-3 px-2 space-y-2">
              {renderAccountBlock()}
              <p className="text-xs text-slate-500">
                Informational drafts only — not legal or medical advice.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="hidden sm:inline text-slate-500">Skills Workbench</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </div>
          </div>

          {activeRoute !== 'tests' ? (
            <button
              type="button"
              onClick={handleRunTests}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Run Test Suite
            </button>
          ) : (
            <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium whitespace-nowrap shrink-0">
              {harnessResult.passed}/{harnessResult.total} passing
            </span>
          )}
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeRoute === 'pipeline' && (
            <PipelineView
              draft={draft}
              onChangeDraft={setDraft}
              onSelectFixture={handleSelectFixture}
              onSaveDispute={handleSaveDispute}
              saving={savingDispute}
              saveFeedback={saveFeedback}
              activeSavedTitle={activeSavedTitle}
              isSignedIn={Boolean(user)}
            />
          )}
          {activeRoute === 'saved' && (
            <SavedDisputesView
              user={user}
              authReady={authReady}
              disputes={savedDisputes}
              loading={disputesLoading}
              error={disputesError}
              onSignIn={() => void handleSignIn()}
              onRefresh={() => {
                if (user) void refreshDisputes(user.uid);
              }}
              onLoadDispute={handleLoadDispute}
              onChangeStatus={handleChangeDisputeStatus}
              onDelete={handleDeleteDispute}
              onGoToPipeline={() => setActiveRoute('pipeline')}
            />
          )}
          {activeRoute === 'deadlines' && <DeadlinesView onUseState={handleUseState} />}
          {activeRoute === 'tests' && (
            <TestHarnessView harnessResult={harnessResult} onRunTests={handleRunTests} />
          )}
          {activeRoute === 'repo' && <RepoView />}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-3 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span>insurance-claim-dispute-skills · Deterministic schema & deadline reference</span>
          <span>This is an informational draft tool, not legal or medical advice.</span>
        </footer>
      </div>
    </div>
  );
}
