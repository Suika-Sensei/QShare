import type { ReactNode } from "react";
import {
  AccountArt,
  ContactsArt,
  LanguageArt,
  NetworkArt,
  ScanArt,
  ShopsArt,
  SecurityArt,
  ShareArt,
  ThemeArt,
  WelcomeArt,
} from "./art";
import LanguageStep from "./LanguageStep";
import ThemeStep from "./ThemeStep";
import SecurityStep from "./SecurityStep";

export interface OnboardingSlide {
  /** Translation keys: onboarding.<id>.title and .text */
  id: string;
  /** The picture above the words */
  Art?: () => ReactNode;
  /** A setting the slide lets you make right away */
  Control?: () => ReactNode;
}

export const SLIDES: OnboardingSlide[] = [
  { id: "welcome", Art: WelcomeArt },
  { id: "language", Art: LanguageArt, Control: LanguageStep },
  { id: "theme", Art: ThemeArt, Control: ThemeStep },
  { id: "account", Art: AccountArt },
  { id: "network", Art: NetworkArt },
  { id: "share", Art: ShareArt },
  { id: "scan", Art: ScanArt },
  { id: "contacts", Art: ContactsArt },
  { id: "shops", Art: ShopsArt },
  { id: "security", Art: SecurityArt, Control: SecurityStep },
];
