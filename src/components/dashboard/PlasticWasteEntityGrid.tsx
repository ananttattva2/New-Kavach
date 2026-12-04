"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/dashboard/Icon";
import {
  PLASTIC_WASTE_ENTITIES,
  type PlasticWasteEntity,
  type PlasticWasteEntityTone,
} from "@/config/plastic-waste-entities";

const TONE_CLASSES: Record<PlasticWasteEntityTone, { icon: string; tag: string; check: string; action: string; actionBg: string }> = {
  sage: {
    icon: "bg-[#F1EEE5] text-[#786B4C] dark:bg-[#3A3529] dark:text-[#D7C99F]",
    tag: "bg-[#F6F3EA] text-[#786B4C] dark:bg-[#3A3529] dark:text-[#D7C99F]",
    check: "text-[#88794F] dark:text-[#D7C99F]",
    action: "text-[#786B4C] dark:text-[#D7C99F]",
    actionBg: "group-hover:bg-[#F2EFE4] dark:group-hover:bg-[#3A3529]",
  },
  green: {
    icon: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
    tag: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
    check: "text-[#4F46E5] dark:text-[#A5B4FC]",
    action: "text-[#4F46E5] dark:text-[#A5B4FC]",
    actionBg: "group-hover:bg-[#EEF2FF] dark:group-hover:bg-[#334155]",
  },
  slate: {
    icon: "bg-[#EAF0F6] text-[#5D7189] dark:bg-[#293746] dark:text-[#A9C0D8]",
    tag: "bg-[#F0F4F8] text-[#5D7189] dark:bg-[#293746] dark:text-[#A9C0D8]",
    check: "text-[#5D7189] dark:text-[#A9C0D8]",
    action: "text-[#5D7189] dark:text-[#A9C0D8]",
    actionBg: "group-hover:bg-[#EDF2F7] dark:group-hover:bg-[#293746]",
  },
  stone: {
    icon: "bg-[#ECEFF1] text-[#65717A] dark:bg-[#30383D] dark:text-[#BAC5CA]",
    tag: "bg-[#F1F3F4] text-[#65717A] dark:bg-[#30383D] dark:text-[#BAC5CA]",
    check: "text-[#65717A] dark:text-[#BAC5CA]",
    action: "text-[#65717A] dark:text-[#BAC5CA]",
    actionBg: "group-hover:bg-[#EEF1F3] dark:group-hover:bg-[#30383D]",
  },
  teal: {
    icon: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
    tag: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
    check: "text-[#4F46E5] dark:text-[#A5B4FC]",
    action: "text-[#4F46E5] dark:text-[#A5B4FC]",
    actionBg: "group-hover:bg-[#EEF2FF] dark:group-hover:bg-[#334155]",
  },
  mauve: {
    icon: "bg-[#F0ECEE] text-[#806B76] dark:bg-[#3B3036] dark:text-[#D0B7C2]",
    tag: "bg-[#F6F2F4] text-[#806B76] dark:bg-[#3B3036] dark:text-[#D0B7C2]",
    check: "text-[#806B76] dark:text-[#D0B7C2]",
    action: "text-[#806B76] dark:text-[#D0B7C2]",
    actionBg: "group-hover:bg-[#F3EDF0] dark:group-hover:bg-[#3B3036]",
  },
};

export default function PlasticWasteEntityGrid() {
  const router = useRouter();
  const [selectedEntity, setSelectedEntity] = useState<PlasticWasteEntity | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedEntity) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const getFocusableElements = () => Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? [],
    );
    getFocusableElements()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedEntity(null);
        return;
      }
      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements();
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [selectedEntity]);

  function activateEntity(entity: PlasticWasteEntity) {
    if (entity.id === "pibo") {
      router.push("/dashboard/plastic-waste/add-client/pibo");
      return;
    }
    setSelectedEntity(entity);
  }

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {PLASTIC_WASTE_ENTITIES.map((entity) => {
          const tone = TONE_CLASSES[entity.tone];
          return (
            <article
              key={entity.id}
              role={entity.id === "pibo" ? "link" : "button"}
              tabIndex={0}
              aria-label={`${entity.id === "pibo" ? "Open" : "Select"} ${entity.label} registration`}
              aria-haspopup={entity.id === "pibo" ? undefined : "dialog"}
              onClick={() => activateEntity(entity)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  activateEntity(entity);
                }
              }}
              data-tone={entity.tone}
              className="kj-focus-ring kavach-entity-card group relative flex min-h-[286px] cursor-pointer flex-col overflow-hidden rounded-xl border bg-white p-5 shadow-[0_8px_24px_rgba(23,43,36,0.045)] outline-none transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(23,43,36,0.09)] focus-visible:-translate-y-1 focus-visible:shadow-[0_14px_30px_rgba(23,43,36,0.09)] dark:bg-[#171c2c] sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone.icon}`}>
                  <Icon name={entity.icon} className="h-5 w-5" />
                </span>
                <span className={`mt-1 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ${tone.tag}`}>
                  {entity.tag}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-[#1E293B] dark:text-[#EEF2FF]">
                {entity.label}
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#64748B] dark:text-[#94A3B8]">
                {entity.description}
              </p>

              <ul className="mt-3 mb-4 space-y-1.5">
                {entity.roles.map((role) => (
                  <li key={role} className="flex items-center gap-2 text-[11px] leading-4 text-[#64748B] dark:text-[#94A3B8]">
                    <Icon name="check-circle" className={`h-3 w-3 shrink-0 ${tone.check}`} />
                    <span>{role}</span>
                  </li>
                ))}
              </ul>

              <div className={`mt-auto flex w-full items-center justify-between pt-3.5 text-left text-[10px] font-bold uppercase tracking-[0.035em] transition-colors ${tone.action}`}>
                <span>Continue Registration</span>
                <span className={`flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F6F4] transition-colors ${tone.action} ${tone.actionBg}`}>
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {selectedEntity && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/35 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) setSelectedEntity(null);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="entity-selection-title"
            tabIndex={-1}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl outline-none dark:bg-[#1E293B]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">
                  Entity type selected
                </p>
                <h2 id="entity-selection-title" className="mt-2 text-xl font-bold text-[#1E293B] dark:text-[#EEF2FF]">
                  {selectedEntity.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntity(null)}
                aria-label="Close"
                data-dialog-close
                className="kj-focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EEF2FF] dark:text-[#94A3B8] dark:hover:bg-[#1E293B]"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#64748B] dark:text-[#94A3B8]">
              The registration form for this entity type will be available in a later step.
            </p>
            <button
              type="button"
              onClick={() => setSelectedEntity(null)}
              className="kj-focus-ring mt-6 w-full rounded-xl bg-[#4f46e5] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#4338CA]"
            >
              Back to entity types
            </button>
          </div>
        </div>
      )}
    </>
  );
}
