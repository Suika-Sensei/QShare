import { useTranslation } from "react-i18next";
import { lazy, useEffect, useState } from "react";
import Home from "@/pages/Home";
import { NAVIGATE_EVENT, takePendingTab } from "@/hooks/navigate";
import NavigationBottomBar from "./NavigationBottomBar";
import { Icon, useBack } from "material-react";

// loaded when first opened
const Contacts = lazy(() => import("@/pages/Contacts"));
const Account = lazy(() => import("@/pages/Account"));
const Settings = lazy(() => import("@/pages/Settings"));

const NAV_ITEMS = [
  {
    id: "home",
    label: "nav.home",
    icon: <Icon name="home" />,
    iconActive: <Icon name="home" filled />,
    iconInactive: <Icon name="home" />,
    href: "/",
    screen: Home,
  },
  {
    id: "contacts",
    label: "nav.contacts",
    icon: <Icon name="contacts" />,
    iconActive: <Icon name="contacts" filled />,
    iconInactive: <Icon name="contacts" />,
    href: "/contacts",
    screen: Contacts,
  },
  {
    id: "account",
    label: "nav.account",
    icon: <Icon name="person" />,
    iconActive: <Icon name="person" filled />,
    iconInactive: <Icon name="person" />,
    href: "/account",
    screen: Account,
  },
  {
    id: "settings",
    label: "nav.settings",
    icon: <Icon name="settings" />,
    iconActive: <Icon name="settings" filled />,
    iconInactive: <Icon name="settings" />,
    href: "/settings",
    screen: Settings,
  },
];

export default function NavigationController() {
  const [activeTab, setActiveTab] = useState(0);
  const { t } = useTranslation();
  // back from the other tabs leads home
  useBack(activeTab !== 0, () => setActiveTab(0));
  // labels above are translation keys
  const items = NAV_ITEMS.map((item) => ({ ...item, label: t(item.label) }));

  // screens can ask for another tab, see hooks/navigate.ts
  useEffect(() => {
    const open = (id: string | null) => {
      const index = NAV_ITEMS.findIndex((item) => item.id === id);
      if (index !== -1) setActiveTab(index);
    };
    // one asked for before this was on screen, see hooks/navigate.ts
    open(takePendingTab());
    const go = (event: Event) => {
      takePendingTab();
      open((event as CustomEvent<string>).detail);
    };
    window.addEventListener(NAVIGATE_EVENT, go);
    return () => window.removeEventListener(NAVIGATE_EVENT, go);
  }, []);

  const handleTabChange = (id: string) => {
    // Find item index by id
    const newIndex = NAV_ITEMS.findIndex((item) => item.id === id);
    if (newIndex !== -1) {
      setActiveTab(newIndex);
    }
  };

  return (
    <NavigationBottomBar
      items={items}
      activeId={activeTab}
      onChange={handleTabChange}
    />
  );
}
