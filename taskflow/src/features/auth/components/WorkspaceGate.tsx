import { RetryNotice } from "./RetryNotice"
import { IdentityContext } from "../../../shared/hooks/useIdentity"
import { Header } from "../../../shared/components/Header"
import { useWorkspaceSession } from "../hooks/useWorkspaceSession"
import { AccountControl } from "./AccountControl"
import type { GateProps } from "./WorkspaceGate.props"
export function WorkspaceGate({
  children,
  pending,
  navigation,
  heading,
}: GateProps) {
  const {
    registrationComplete,
    seconds,
    view,
    failed,
    refresh,
    mask,
    masked,
    panel,
    isCurrent,
  } = useWorkspaceSession()
  return (
    <>
      <Header>
        <div className="flex items-center gap-2 max-sm:order-last max-sm:w-full">
          {navigation}
        </div>
        {view &&
          (!masked || view.state !== "registered") &&
          (!failed || view.state === "signed_out") && (
            <AccountControl
              key={view.state === "signed_out" ? "out" : view.contextId}
              view={view}
              refresh={refresh}
              mask={mask}
            />
          )}
      </Header>
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-10 sm:py-16">
        {heading}
        {failed && view?.state === "signed_out" ? (
          <div className="issue-panel">
            <RetryNotice seconds={seconds} />
            <button disabled={seconds > 0} onClick={() => void refresh(true)}>
              Retry
            </button>
          </div>
        ) : failed ? (
          <div role="alert" className="issue-panel">
            Workspace unavailable. Allow cookies and browser storage, then try
            again. <button onClick={() => void refresh()}>Retry</button>
          </div>
        ) : !view ? (
          pending
        ) : view.state === "signed_out" ? (
          <div className="issue-panel">
            <p>
              {view.reason === "invalid"
                ? "Registration may have completed. Sign in to restore access."
                : "Signed out"}
            </p>
            <button className="mt-4" onClick={() => void refresh(true)}>
              Start empty workspace
            </button>
          </div>
        ) : (
          <IdentityContext.Provider
            value={{
              userId: view.userId,
              contextId: view.contextId,
              isCurrent,
            }}
            key={view.userId}
          >
            <fieldset
              ref={panel}
              disabled={masked}
              hidden={masked}
              className="min-w-0"
            >
              {registrationComplete && (
                <output className="mb-4 block text-sm text-indigo-800">
                  Registration complete. Your workspace is linked.
                </output>
              )}
              {children}
            </fieldset>
          </IdentityContext.Provider>
        )}
      </main>
    </>
  )
}
