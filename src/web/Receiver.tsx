import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemeSelector } from "@/components/ThemeSelector";
import ContactActions from "@/components/ContactList/ContactActions";
import ContactList from "@/components/ContactList";
import {
  SocialNetworkIcon,
  getNetworkById,
} from "@/components/SocialNetworkIcon";
import { decodeShare } from "@/protocol/qshareProtocol";
import { shareSites } from "@/protocol/shareOrigin";
import { readContacts } from "@/protocol/readContacts";
import { linkOf } from "@/protocol/linkOf";
import { useMD3Colors } from "@/theme/colors";
import { QRCode } from "@/components/QRCode";
import { SharedProfile } from "@/components/SharedProfile";
import { toast } from "@/hooks/toast";
import { Button, EmptyState, LanguageSwitch, Notice } from "@/components/ui";
import { useTilt } from "@/hooks/useTilt";

/** How many network icons the bottom of the card shows */
const MAX_ICONS = 5;

/**
 * The page people see after scanning a QShare code with an ordinary camera:
 * all the contacts, no app needed
 */
export default function Receiver({ href }: { href: string }) {
  const { t } = useTranslation();
  const result = useMemo(() => decodeShare(href, shareSites()), [href]);
  // Bumped to drop the card again
  const [drops, setDrops] = useState(0);

  const contacts = useMemo(
    () =>
      result?.kind === "ok"
        ? (readContacts(JSON.stringify(result.entries)) ?? [])
        : [],
    [result],
  );

  // The same names as inside the app: translated ones, and own titles kept
  const displayName = ({ id, name }: { id: string; name: string }) => {
    const config = getNetworkById(id);
    if (!config) {
      return name === "Unknown network" ? t("scan.unknownNetwork") : name;
    }
    return name === config.name
      ? t(`network.${id}`, { defaultValue: name })
      : name;
  };

  const notice =
    result?.kind === "newer"
      ? t("receiver.newer")
      : result?.kind === "ok" && result.partial
        ? t("scan.partial")
        : null;

  const copyAll = () => {
    const text = contacts
      .map((c) => `${displayName(c)}: ${linkOf(c.id, c.value) || c.value}`)
      .join("\n");
    navigator.clipboard.writeText(text).then(() => toast(t("common.copied")));
  };

  const Color = useMD3Colors();
  const dots = { color: Color.primary, type: "rounded" as const };
  const squares = { color: Color.primary, type: "extra-rounded" as const };
  const cornerDots = { color: Color.primary, type: "dot" as const };
  const background = { color: Color.primaryContainer };
  const shown = contacts.slice(0, MAX_ICONS);

  // The card tilts towards the pointer, like a real one held in the hand
  const tilt = useTilt(12, 14);

  const hasContacts = result?.kind === "ok" && contacts.length > 0;

  return (
    <div className="relative h-full overflow-x-hidden overflow-y-auto bg-[var(--md-sys-color-background)] text-[var(--md-sys-color-on-background)]">
      {/* Soft glow and dots behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(60rem 40rem at 50% -10%, color-mix(in srgb, var(--md-sys-color-primary) 22%, transparent), transparent 70%), radial-gradient(color-mix(in srgb, var(--md-sys-color-on-background) 9%, transparent) 1px, transparent 1.5px) 0 0 / 22px 22px",
        }}
      />

      <div className="relative mx-auto flex min-h-full w-full max-w-5xl flex-col gap-6 px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        <header className="flex items-center gap-3">
          <img src="/icon.svg" alt="" className="h-9 w-9 object-contain" />
          <h1 className="m-0 flex-1 text-xl font-medium tracking-wide">
            QShare
          </h1>
          <ThemeSelector />
        </header>

        {notice && <Notice>{notice}</Notice>}

        {hasContacts ? (
          <main className="flex flex-1 flex-col items-center gap-8 lg:flex-row lg:items-center lg:justify-center lg:gap-16">
            {/* The card. Tapping it drops it again */}
            <div className="relative w-[min(86vw,360px)] shrink-0 lg:w-[380px]">
              <div
                aria-hidden="true"
                key={`shadow-${drops}`}
                className="absolute inset-x-6 -bottom-5 h-10 animate-[bcard-shadow_1.7s_both] rounded-[50%] bg-black/50 blur-xl"
              />
              <div
                key={drops}
                className="animate-[bcard-drop_1.7s_both] will-change-transform"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={t("receiver.title")}
                  onClick={() => setDrops((n) => n + 1)}
                  onKeyDown={(e) => e.key === "Enter" && setDrops((n) => n + 1)}
                  {...tilt}
                  className="relative cursor-pointer rounded-[28px] bg-(--md-sys-color-primary-container) p-5 text-(--md-sys-color-on-primary-container) shadow-lg outline-none transition-transform duration-200 ease-out"
                  style={{
                    transform:
                      "perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))",
                  }}
                >
                  <div className="relative flex flex-col gap-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src="/icon.svg"
                        alt=""
                        className="h-8 w-8 object-contain"
                      />
                      <span className="flex-1 text-sm font-medium tracking-wide">
                        QShare
                      </span>
                      <span className="rounded-full bg-(--md-sys-color-primary) px-3 py-1 text-xs font-medium text-(--md-sys-color-on-primary)">
                        {contacts.length}
                      </span>
                    </div>

                    <div className="aspect-square w-full [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full">
                      {/* drawn large and scaled down by CSS, so the modules stay even */}
                      <QRCode
                        data={href}
                        width={1000}
                        height={1000}
                        dotsOptions={dots}
                        cornersSquareOptions={squares}
                        cornersDotOptions={cornerDots}
                        backgroundOptions={background}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] leading-tight opacity-80">
                        {t("receiver.title")}
                      </span>
                      <div className="flex shrink-0 items-center">
                        {shown.map((contact, i) => (
                          <span
                            key={i}
                            className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-solid border-(--md-sys-color-primary-container) bg-(--md-sys-color-primary) text-(--md-sys-color-on-primary) first:ml-0"
                          >
                            {getNetworkById(contact.id) && (
                              <SocialNetworkIcon
                                networkId={contact.id}
                                size={16}
                              />
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* What is on the card: appears once it has landed */}
            <div className="flex w-full max-w-md flex-col gap-3 lg:max-w-lg">
              <SharedProfile
                profile={result?.kind === "ok" ? result.profile : undefined}
              />
              <ContactActions
                contacts={contacts}
                displayName={displayName}
                author={result?.kind === "ok" ? result.profile : undefined}
              />
              <ContactList
                key={drops}
                contacts={contacts}
                displayName={displayName}
                delay={1300}
              />
              <Button
                icon="content_copy"
                onClick={copyAll}
                className="mt-1 self-center px-6"
              >
                {t("share.copyAll")}
              </Button>
            </div>
          </main>
        ) : (
          result?.kind !== "newer" && (
            <EmptyState compact icon="link_off" title={t("receiver.empty")} />
          )
        )}

        <LanguageSwitch className="mt-auto self-center" />
      </div>
    </div>
  );
}
