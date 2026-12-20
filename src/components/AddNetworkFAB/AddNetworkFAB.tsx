import { useState } from "react";
import { FAB, Icon } from "material-react";
import { useSocialNetworks } from "@/context";
import NetworkPickerSheet from "./NetworkPickerSheet";

export default function AddNetworkFAB() {
  const [isOpen, setIsOpen] = useState(false);
  const { getAvailableNetworks } = useSocialNetworks();

  // Don't show FAB if no networks available to add
  if (getAvailableNetworks().length === 0) return null;

  return (
    <>
      <div className="fixed bottom-24 right-4 z-[1000] animate-[fab-in_450ms_cubic-bezier(0.2,0,0,1.6)_backwards]">
        <FAB variant="primary" onClick={() => setIsOpen((open) => !open)}>
          <Icon name="add" slot="icon" />
        </FAB>
      </div>

      <NetworkPickerSheet open={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
