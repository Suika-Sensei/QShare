import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { toast } from "@/hooks/toast";
import { openLink } from "@/platform";
import type { Contact } from "@/protocol/readContacts";
import { CATEGORIES, getNetworkById } from "@/components/SocialNetworkIcon";
import { BrandGlyph, brandOf } from "@/components/SocialNetworkIcon/brand";
import { RoundButton } from "@/components/ui";

interface Props {
  contacts: Contact[];
  displayName: (contact: Contact) => string;
  /** Wait before the rows come in, ms */
  delay?: number;
}

/** Somebody else's contacts, grouped the same way as "My Networks" */
export default function ContactList({
  contacts,
  displayName,
  delay = 0,
}: Props) {
  const { t } = useTranslation();

  const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(() => toast(t("common.copied")));

  const fullValue = ({ urlPrefix, value }: Contact) =>
    urlPrefix === "https://" && value ? urlPrefix + value : value;

  // networks of a newer app version have no category: they go last
  const groups = [...CATEGORIES.map(([id]) => id), undefined]
    .map((category) => ({
      category,
      items: contacts.filter(
        (contact) => getNetworkById(contact.id)?.category === category,
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-3">
      {groups.map(({ category, items }, groupIndex) => (
        <section
          key={category ?? "other"}
          className="animate-[card-rise_400ms_cubic-bezier(0.2,0,0,1.2)_backwards]"
          style={{ animationDelay: `${delay + groupIndex * 60}ms` }}
        >
          {category && (
            <h4 className="m-0 mb-1.5 px-3 text-xs font-medium text-[var(--md-sys-color-primary)]">
              {t(`categories.${category}`)}
            </h4>
          )}
          <ul className="m-0 flex list-none flex-col gap-0.5 overflow-hidden rounded-3xl p-0">
            {items.map((contact, index) => {
              const link = contact.urlPrefix && contact.value;
              return (
                <li
                  key={index}
                  className="flex items-center bg-[var(--md-sys-color-surface-container-high)]"
                >
                  {/* the whole row opens the link, or copies a plain value */}
                  <button
                    type="button"
                    disabled={!contact.value}
                    onClick={() =>
                      link
                        ? openLink(contact.urlPrefix + contact.value).catch(
                            () => toast(t("scan.openFailed")),
                          )
                        : copy(contact.value)
                    }
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-none bg-transparent py-2.5 pl-3 pr-1 text-left transition-colors active:bg-[var(--md-sys-color-surface-container-highest)]"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-medium text-(--md-sys-color-on-primary)"
                      style={{ background: brandOf(contact.id).fill }}
                    >
                      {getNetworkById(contact.id) ? (
                        <BrandGlyph
                          id={contact.id}
                          color={brandOf(contact.id).glyph}
                          stroke={brandOf(contact.id).stroke}
                        />
                      ) : (
                        displayName(contact).charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-[var(--md-sys-color-on-surface)]">
                        {displayName(contact)}
                      </span>
                      <span className="truncate text-[13px] text-[var(--md-sys-color-on-surface-variant)]">
                        {fullValue(contact) || t("scan.notProvided")}
                      </span>
                    </span>
                    {link && (
                      <Icon
                        name="arrow_outward"
                        size={20}
                        className="shrink-0 text-[var(--md-sys-color-primary)]"
                      />
                    )}
                  </button>
                  {contact.value && (
                    <RoundButton
                      icon="content_copy"
                      label={t("scan.copy")}
                      size="lg"
                      className="mr-1"
                      onClick={() => copy(fullValue(contact))}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
