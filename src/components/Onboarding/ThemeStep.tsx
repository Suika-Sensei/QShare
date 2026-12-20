import AppearanceCard from "@/pages/Settings/AppearanceCard";

/** Light and dark are picked on the picture above; this is the accent and
 * the surface style, the same card as in Settings */
export default function ThemeStep() {
  return (
    <div className="w-full max-w-xs">
      <AppearanceCard />
    </div>
  );
}
