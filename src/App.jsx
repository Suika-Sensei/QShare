import { useEffect } from "react";
import { NavigationController } from "@/components";
import { SocialNetworksProvider } from "@/context";
import useWidgetSync from "@/hooks/useWidgetSync";
import useRoutes from "@/hooks/useRoutes";
import { LockScreen } from "@/components/AppLock";
import { lockNow, useLockEnabled, useLocked } from "@/hooks/useAppLock";
import { Onboarding } from "@/components/Onboarding";
import { useOnboardingPending } from "@/hooks/useOnboarding";

/** Inside the provider: needs the networks */
function WidgetSync() {
  useWidgetSync();
  return null;
}

/** Only once the app itself is on screen: there is no tab to open behind
 * the lock screen or the welcome tour */
function Routes() {
  useRoutes();
  return null;
}

/** Re-locks a couple of minutes after the app was last out of sight */
function useBackgroundLock(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    let timer;
    const onVisibility = () => {
      if (document.hidden) timer = window.setTimeout(lockNow, 2 * 60_000);
      else clearTimeout(timer);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
    };
  }, [enabled]);
}

function App() {
  const locked = useLocked();
  const onboarding = useOnboardingPending();
  useBackgroundLock(useLockEnabled());

  // Nothing that reads somebody's data mounts before the PIN is entered
  if (locked) return <LockScreen />;
  // the welcome tour lets you add your first network, so it needs them too
  if (onboarding)
    return (
      <SocialNetworksProvider>
        <Onboarding />
      </SocialNetworksProvider>
    );

  return (
    <SocialNetworksProvider>
      <WidgetSync />
      <Routes />
      <NavigationController />
    </SocialNetworksProvider>
  );
}

export default App;
