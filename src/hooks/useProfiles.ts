import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";
import { lockReady } from "@/hooks/useAppLock";
import type { Profile } from "./useProfile";

/**
 * Several profiles: "Personal", "Work", "Payment"... Each one has its own
 * set of checked networks and its own Account data. The values of the
 * networks themselves (the phone number) are shared.
 */
export type ProfileKind = "normal" | "payment";

export interface ProfileEntry {
  id: string;
  name: string;
  /** Material symbol */
  icon: string;
  kind: ProfileKind;
  /** Networks switched on in this profile; absent: as saved in the list */
  on?: string[];
  account: Profile;
}

export interface ProfilesState {
  activeId: string;
  list: ProfileEntry[];
}

export const PROFILE_ICONS = [
  "person",
  "work",
  "favorite",
  "home",
  "school",
  "groups",
  "sports_esports",
  "flight",
  "storefront",
  "payments",
];

export const EMPTY_ACCOUNT: Profile = {
  name: "",
  photo: "",
  banner: "",
  age: "",
  role: "",
  company: "",
  city: "",
  about: "",
};

export const MAIN_ID = "main";
const STATE_KEY = "state";
const store = createStore("profiles.json");
// before 1.0 of profiles the account lived in its own file
const legacy = createStore("account.json");

const initial = (): ProfilesState => ({
  activeId: MAIN_ID,
  list: [
    {
      id: MAIN_ID,
      name: "",
      icon: "person",
      kind: "normal",
      account: EMPTY_ACCOUNT,
    },
  ],
});

let state: ProfilesState = initial();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// Loaded once. What happened before it finished is replayed on top of it
let loaded = false;
const early: ((s: ProfilesState) => ProfilesState)[] = [];

function save() {
  store.set(STATE_KEY, state).then(() => store.save());
}

/** All changes go through here */
function change(fn: (s: ProfilesState) => ProfilesState) {
  if (!loaded) early.push(fn);
  state = fn(state);
  emit();
  if (loaded) save();
}

lockReady.then(() =>
  Promise.all([
    store.get<ProfilesState>(STATE_KEY),
    legacy.get<Partial<Profile>>("profile"),
  ]),
).then(([saved, old]) => {
  let base: ProfilesState;
  if (saved && Array.isArray(saved.list) && saved.list.length) {
    base = {
      activeId: saved.list.some((p) => p.id === saved.activeId)
        ? saved.activeId
        : saved.list[0].id,
      list: saved.list.map((p) => ({
        ...p,
        account: { ...EMPTY_ACCOUNT, ...p.account },
      })),
    };
  } else {
    // first start with profiles: the old account becomes the first profile
    base = initial();
    base.list[0].account = { ...EMPTY_ACCOUNT, ...old };
  }
  state = early.reduce((s, fn) => fn(s), base);
  loaded = true;
  emit();
  save();
});

export const getActive = (s: ProfilesState = state) =>
  s.list.find((p) => p.id === s.activeId) ?? s.list[0];

const update = (id: string, patch: Partial<ProfileEntry>) =>
  change((s) => ({
    ...s,
    list: s.list.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  }));

export function setActiveProfile(id: string) {
  change((s) => (s.list.some((p) => p.id === id) ? { ...s, activeId: id } : s));
}

export function updateAccount(patch: Partial<Profile>) {
  change((s) => ({
    ...s,
    list: s.list.map((p) =>
      p.id === s.activeId ? { ...p, account: { ...p.account, ...patch } } : p,
    ),
  }));
}

export const isOn = (
  profile: ProfileEntry,
  network: { id: string; enabled: boolean },
) => (profile.on ? profile.on.includes(network.id) : network.enabled);

export function setOn(id: string, on: string[] | undefined) {
  update(id, { on });
}

/** After the list is replaced as a whole */
export function forgetOn() {
  change((s) => ({ ...s, list: s.list.map((p) => ({ ...p, on: undefined })) }));
}

export function renameProfile(id: string, name: string, icon?: string) {
  update(id, icon ? { name, icon } : { name });
}

/** Adds a profile and makes it the active one. Returns its id */
export function createProfile(
  kind: ProfileKind,
  name: string,
): string {
  const id = `p${Date.now().toString(36)}`;
  change((s) => ({
    activeId: id,
    list: [
      ...s.list,
      {
        id,
        name,
        icon: kind === "payment" ? "payments" : "person",
        kind,
        account: EMPTY_ACCOUNT,
      },
    ],
  }));
  return id;
}

export function deleteProfile(id: string) {
  change((s) => {
    if (s.list.length < 2) return s;
    const list = s.list.filter((p) => p.id !== id);
    return { activeId: s.activeId === id ? list[0].id : s.activeId, list };
  });
}

/** For the tests and the random fill: wipes everything */
export function resetProfiles() {
  change(() => initial());
}

export function useProfiles(): ProfilesState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}
