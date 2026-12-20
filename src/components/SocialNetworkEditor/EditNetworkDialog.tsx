import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Dialog, Icon, OutlinedTextField, useBack } from "material-react";
import SegmentedButton from "@/components/SegmentedButton/SegmentedButton";
import { parseWifi, wifiValue } from "@/protocol/secrets";
import { useNetworkName } from "@/i18n/useNetworkName";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import {
  SocialNetworkIcon,
  getNetworkById,
} from "@/components/SocialNetworkIcon";
import { NetworkTileFace, getTileStyle } from "@/components/NetworkTile";
import { Button, RoundButton } from "@/components/ui";
import { useSocialNetworks } from "@/context";
import { readCover } from "./readCover";

const CORNER =
  "absolute border-4 border-solid border-[var(--md-sys-color-surface-container-high)]";

/** Value, own name and cover of one network */
export default function EditNetworkDialog({
  networkId,
  onClose,
}: {
  /** The network being edited, null while closed */
  networkId: string | null;
  onClose: () => void;
}) {
  const { networks, updateNetwork } = useSocialNetworks();
  const { t } = useTranslation();
  const networkName = useNetworkName();
  const isDark = useIsDarkTheme();
  const coverInput = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [title, setTitle] = useState("");
  const [cover, setCover] = useState<string | undefined>();
  const [coverError, setCoverError] = useState(false);
  // kept after closing so the header stays during the close animation
  const [shownId, setShownId] = useState<string | null>(null);

  // every opening starts from what is saved
  const [lastId, setLastId] = useState<string | null>(null);
  if (networkId !== lastId) {
    setLastId(networkId);
    if (networkId) {
      const saved = networks.find((n) => n.id === networkId);
      setShownId(networkId);
      setValue(saved?.value || getNetworkById(networkId)?.defaultValue || "");
      setTitle(saved?.title ?? "");
      setCover(saved?.cover);
      setCoverError(false);
    }
  }

  const network = shownId ? getNetworkById(shownId) : null;
  const type = network?.valueType;
  // a password is typed blind unless somebody asks to see it
  const [revealed, setRevealed] = useState(false);
  // the Wi-Fi card keeps the whole "WIFI:..." string; the fields are a view
  // of it, so nothing else in the app has to know about the two parts
  const wifi = parseWifi(value);
  const setWifi = (patch: Partial<ReturnType<typeof parseWifi>>) =>
    setValue(wifiValue({ ...wifi, ...patch }));

  // nothing to save while the field is empty: an empty network would only
  // show as "not specified" and never make it into the QR code
  const empty = value.trim() === "";

  const save = () => {
    if (!networkId || empty) return;
    // Links are stored without the scheme, urlPrefix adds https:// back
    const stored =
      getNetworkById(networkId)?.valueType === "link"
        ? value.trim().replace(/^https?:\/\//i, "")
        : value;
    updateNetwork(networkId, stored, title.trim() || undefined, cover);
    onClose();
  };

  useBack(!!networkId, onClose);

  const pickCover = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = ""; // so the same file can be picked again
    if (!file) return;
    try {
      setCover(await readCover(file));
      setCoverError(false);
    } catch {
      setCoverError(true);
    }
  };

  // Portal + z-index keep the scrim above tiles, FAB and navigation
  return createPortal(
    <div className="relative z-[2000]">
      <Dialog
        open={!!networkId}
        onClosed={onClose}
        className="fixed inset-0 m-auto w-[min(360px,calc(100%-48px))] max-w-[min(360px,calc(100%-48px))]"
      >
        {network && (
          <div
            slot="headline"
            className="flex flex-col items-center gap-3 px-6 pt-7 pb-0"
          >
            <div className="relative">
              <div
                className="relative flex size-40 items-center justify-center overflow-hidden rounded-[32px] px-2 shadow-lg"
                style={{
                  backgroundColor: getTileStyle(network.id, isDark).surface,
                }}
              >
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <NetworkTileFace
                    networkId={network.id}
                    name={title || networkName(network)}
                    isDark={isDark}
                  />
                )}
              </div>

              {network.hasCover && (
                <>
                  <RoundButton
                    icon="add_photo_alternate"
                    label={t(
                      cover ? "editor.changeCover" : "editor.chooseCover",
                    )}
                    tone="primary"
                    size="lg"
                    className={`${CORNER} -bottom-2 -right-2`}
                    onClick={() => coverInput.current?.click()}
                  />
                  {cover && (
                    <RoundButton
                      icon="close"
                      label={t("editor.removeCover")}
                      tone="dangerSoft"
                      size="md"
                      className={`${CORNER} -top-2 -right-2`}
                      onClick={() => setCover(undefined)}
                    />
                  )}
                  {/* The platform stays recognizable on top of a cover */}
                  {cover && (
                    <div
                      className={`${CORNER} pointer-events-none -bottom-2 -left-2 rounded-full bg-white`}
                    >
                      <SocialNetworkIcon
                        networkId={network.id}
                        size={18}
                        primaryColor={getTileStyle(network.id, false).glyph[0]}
                        backgroundColor="transparent"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {cover && (
              <span className="max-w-full truncate text-lg font-medium text-[var(--md-sys-color-on-surface)]">
                {title || networkName(network)}
              </span>
            )}
            {coverError && (
              <p className="m-0 text-xs text-[var(--md-sys-color-error)]">
                {t("editor.badImage")}
              </p>
            )}
          </div>
        )}
        <form
          slot="content"
          className="flex flex-col gap-4 px-6 pt-6 pb-2 [--md-outlined-text-field-container-shape:16px]"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => pickCover(event.target)}
          />
          {network?.repeatable && (
            <OutlinedTextField
              label={t("editor.name")}
              value={title}
              onInput={(event: Event) =>
                setTitle((event.target as HTMLInputElement).value)
              }
              className="w-full"
            />
          )}
          {type === "wifi" ? (
            <>
              <OutlinedTextField
                label={t("editor.ssid")}
                value={wifi.ssid}
                onInput={(event: Event) =>
                  setWifi({ ssid: (event.target as HTMLInputElement).value })
                }
                className="w-full"
              />
              <SegmentedButton
                activeId={wifi.auth === "nopass" ? "open" : "wpa"}
                onChange={(id) =>
                  setWifi({ auth: id === "open" ? "nopass" : "WPA" })
                }
                items={[
                  { id: "wpa", label: t("editor.wifiSecured") },
                  { id: "open", label: t("editor.wifiOpen") },
                ]}
              />
              {wifi.auth !== "nopass" && (
                <OutlinedTextField
                  label={t("values.secret")}
                  type={revealed ? "text" : "password"}
                  value={wifi.password}
                  onInput={(event: Event) =>
                    setWifi({
                      password: (event.target as HTMLInputElement).value,
                    })
                  }
                  className="w-full"
                >
                  <button
                    slot="trailing-icon"
                    type="button"
                    aria-label={t(revealed ? "editor.hide" : "editor.reveal")}
                    onClick={() => setRevealed(!revealed)}
                    className="flex cursor-pointer items-center border-none bg-transparent p-0 text-[var(--md-sys-color-on-surface-variant)]"
                  >
                    <Icon name={revealed ? "visibility_off" : "visibility"} />
                  </button>
                </OutlinedTextField>
              )}
            </>
          ) : (
          <OutlinedTextField
            type={type === "secret" && !revealed ? "password" : "text"}
            label={
              network?.valueType
                ? t(`values.${network.valueType}`)
                : t("editor.value")
            }
            supportingText={
              network?.urlPrefix?.startsWith("https://")
                ? network.urlPrefix.slice("https://".length) + value
                : ""
            }
            value={value}
            onInput={(event: Event) =>
              setValue((event.target as HTMLInputElement).value)
            }
            className="w-full"
          >
            {type === "secret" && (
              <button
                slot="trailing-icon"
                type="button"
                aria-label={t(revealed ? "editor.hide" : "editor.reveal")}
                onClick={() => setRevealed(!revealed)}
                className="flex cursor-pointer items-center border-none bg-transparent p-0 text-[var(--md-sys-color-on-surface-variant)]"
              >
                <Icon name={revealed ? "visibility_off" : "visibility"} />
              </button>
            )}
          </OutlinedTextField>
          )}
        </form>
        <div slot="actions" className="px-6 pt-2 pb-6">
          <Button tone="text" size="sm" className="flex-1" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button size="sm" className="flex-1" disabled={empty} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </Dialog>
    </div>,
    document.body,
  );
}
