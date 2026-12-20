import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { createStore, type KeyValueStore } from "@/platform";
import { getAllNetworks, getNetworkById } from "@/components/SocialNetworkIcon";
import {
  forgetOn,
  getActive,
  isOn,
  setOn,
  useProfiles,
} from "@/hooks/useProfiles";

interface NetworkValue {
  id: string;
  value: string;
  enabled: boolean;
  /** Custom name, used by repeatable networks */
  title?: string;
  /** Local cover image (data URL), never put into the QR code */
  cover?: string;
  /** Shown at the very top of the lists */
  pinned?: boolean;
}

/** A shop card is only ever pinned, never handed over in a code */
const sharable = (id: string) => !getNetworkById(id)?.pinOnly;


interface SocialNetworksContextType {
  /** `enabled` is that of the active profile */
  networks: NetworkValue[];
  /** As stored, for work over all profiles */
  saved: NetworkValue[];
  loading: boolean;
  updateNetwork: (
    id: string,
    value: string,
    title?: string,
    cover?: string
  ) => void;
  toggleNetwork: (id: string) => void;
  /** Switches several networks on or off at once */
  setEnabled: (ids: string[], enabled: boolean) => void;
  togglePin: (id: string) => void;
  getNetworkValue: (id: string) => string;
  isNetworkEnabled: (id: string) => boolean;
  addNetwork: (id: string) => void;
  removeNetwork: (id: string) => void;
  getAvailableNetworks: () => string[];
  resetToDefault: () => Promise<void>;
  /** Debug builds only: replaces the whole list with random data */
  fillWithRandomData: () => Promise<void>;
  pendingEditId: string | null;
  clearPendingEdit: () => void;
}

const STORAGE_KEY = "networks";

const SocialNetworksContext = createContext<SocialNetworksContextType | null>(
  null
);

function getDefaultNetworks(): NetworkValue[] {
  // Nothing at all: the welcome screens ask for the first network, and an
  // empty phone card in everybody's list was only ever in the way
  return [];
}

export function SocialNetworksProvider({ children }: { children: ReactNode }) {
  const [networks, setNetworks] = useState<NetworkValue[]>(getDefaultNetworks);
  const [loading, setLoading] = useState(true);
  const [pendingEditId, setPendingEditId] = useState<string | null>(null);
  const storeRef = useRef<KeyValueStore | null>(null);

  const profile = getActive(useProfiles());
  // what the screens see: switched on or off by the active profile
  const view = networks.map((n) => ({
    ...n,
    enabled: sharable(n.id) && isOn(profile, n),
  }));

  /** Switches in the active profile only */
  const setEnabled = (ids: string[], enabled: boolean) => {
    const on = new Set(view.filter((n) => n.enabled).map((n) => n.id));
    ids.forEach((id) =>
      enabled && sharable(id) ? on.add(id) : on.delete(id),
    );
    setOn(profile.id, [...on]);
  };

  // Initialize store and load data
  useEffect(() => {
    const initStore = async () => {
      storeRef.current = createStore("social-networks.json");
      const saved = await storeRef.current.get<NetworkValue[]>(STORAGE_KEY);
      if (saved && Array.isArray(saved)) {
        setNetworks(saved);
      }
      setLoading(false);
    };
    // a broken file must not leave the app loading for ever; nothing is
    // written over it, `loading` stays true
    initStore().catch(console.error);
  }, []);

  // Save when networks change
  useEffect(() => {
    if (!loading && storeRef.current) {
      storeRef.current.set(STORAGE_KEY, networks);
      storeRef.current.save();
    }
  }, [networks, loading]);

  const updateNetwork = (
    id: string,
    value: string,
    title?: string,
    cover?: string
  ) => {
    setNetworks((prev) =>
      prev.map((n) => (n.id === id ? { ...n, value, title, cover } : n))
    );
  };

  const toggleNetwork = (id: string) => {
    const network = view.find((n) => n.id === id);
    if (network && sharable(id)) setEnabled([id], !network.enabled);
  };

  const togglePin = (id: string) => {
    setNetworks((prev) =>
      prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
    );
  };

  const getNetworkValue = (id: string) => {
    return networks.find((n) => n.id === id)?.value || "";
  };

  const isNetworkEnabled = (id: string) => {
    return view.find((n) => n.id === id)?.enabled || false;
  };

  const addNetwork = (id: string) => {
    // Only repeatable networks can be added more than once
    const repeatable = getAllNetworks().find((n) => n.id === id)?.repeatable;
    if (!repeatable && networks.some((n) => n.id === id)) return;
    const instanceId = repeatable ? `${id}#${Date.now().toString(36)}` : id;

    const networkConfig = getAllNetworks().find((n) => n.id === id);
    if (networkConfig) {
      setNetworks((prev) => [
        ...prev,
        {
          id: instanceId,
          value: networkConfig.defaultValue || "",
          enabled: true,
        },
      ]);
      if (profile.on) setOn(profile.id, [...profile.on, instanceId]);
      // Set ID to auto-open edit dialog
      setPendingEditId(instanceId);
    }
  };

  const clearPendingEdit = () => {
    setPendingEditId(null);
  };

  const removeNetwork = (id: string) => {
    setNetworks((prev) => prev.filter((n) => n.id !== id));
  };

  const getAvailableNetworks = () => {
    const addedIds = networks.map((n) => n.id);
    return getAllNetworks()
      .filter((n) => n.repeatable || !addedIds.includes(n.id))
      .map((n) => n.id);
  };

  const resetToDefault = async () => {
    const defaultNetworks = getDefaultNetworks();
    setNetworks(defaultNetworks);
    if (storeRef.current) {
      await storeRef.current.clear();
      await storeRef.current.save();
    }
  };

  const fillWithRandomData = async () => {
    if (!__DEBUG__) return;
    // Loaded on demand, so faker stays out of release bundles
    const { generateRandomNetworks } = await import("./randomNetworks");
    setNetworks(generateRandomNetworks());
    forgetOn();
  };

  return (
    <SocialNetworksContext.Provider
      value={{
        networks: view,
        saved: networks,
        loading,
        updateNetwork,
        toggleNetwork,
        setEnabled,
        togglePin,
        getNetworkValue,
        isNetworkEnabled,
        addNetwork,
        removeNetwork,
        getAvailableNetworks,
        resetToDefault,
        fillWithRandomData,
        pendingEditId,
        clearPendingEdit,
      }}
    >
      {children}
    </SocialNetworksContext.Provider>
  );
}

export function useSocialNetworks() {
  const context = useContext(SocialNetworksContext);
  if (!context) {
    throw new Error(
      "useSocialNetworks must be used within SocialNetworksProvider"
    );
  }
  return context;
}
