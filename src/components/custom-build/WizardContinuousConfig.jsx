import { useEffect, useMemo, useState } from "react";
import { fieldClass } from "../auth/Field.jsx";
import { choiceSwatchCss } from "../../data/choiceSwatch.js";
import {
  CONFIG_GROUP_TARGET_ID,
  continuousConfigSections,
  firstIncompleteGroupKey,
} from "../../data/wizardContinuous.js";
import { applyLiveConfigSelection, buildLiveConfigGroups, liveSelectionKeepsGroupOpen } from "../../data/wizardLiveConfig.js";
import {
  isCustomScale,
  isValidCustomScaleValue,
  isValidFretCountSelection,
} from "../../data/wizardScaleAttributes.js";
import ChoiceButton from "./ChoiceButton.jsx";
import CustomScaleLengthField from "./CustomScaleLengthField.jsx";
import { CHOICE_IMAGE_GRID, ChoiceImageCard } from "./ChoiceImageGrid.jsx";
import ChoiceSwatch from "./ChoiceSwatch.jsx";

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`size-4 shrink-0 text-gold transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path fill="currentColor" d="M5.2 7.4a.9.9 0 0 1 1.27-.05L10 10.7l3.53-3.35a.9.9 0 0 1 1.22 1.32l-4.14 3.93a.9.9 0 0 1-1.22 0L5.25 8.67a.9.9 0 0 1-.05-1.27Z" />
    </svg>
  );
}

function OptionGrid({ group, onSelect, t }) {
  const hasImage = group.items?.some((item) => item.image);
  const inferNameSwatch =
    group.key === "finishColor"
    || group.key === "hardwareFinish"
    || group.key === "bodyFinishColor"
    || group.key === "topFinishColor"
    || group.key === "neckFinishColor"
    || group.key === "fretboardFinishColor";
  const swatchOf = (item) => (inferNameSwatch ? choiceSwatchCss(item) : choiceSwatchCss({ swatch: item.swatch }));
  const hasSwatch = group.items?.some((item) => swatchOf(item));
  return (
    <div className={hasImage ? CHOICE_IMAGE_GRID : "flex flex-wrap gap-2"}>
      {group.items.map((item) => {
        const selectItem = () => {
          if (!group.selectable) return;
          const value = item.value == null || item.value === "" ? item.id : item.value;
          if (value == null || value === "" || typeof value === "object") return;
          onSelect(group.selectKey, value);
        };
        if (hasImage) {
          return (
            <ChoiceImageCard
              key={item.id}
              selected={item.selected}
              onSelect={selectItem}
              label={item.label}
              image={item.image}
              emptyLabel={t("customBuild.step2.noImage")}
            />
          );
        }
        return (
          <ChoiceButton
            key={item.id}
            selected={item.selected}
            onSelect={selectItem}
            label={item.label}
            selectedFill
            className="flex min-w-0 max-w-full flex-col overflow-visible p-0 px-3 py-2 text-[11px] uppercase tracking-[0.12em]"
          >
            {hasSwatch ? (
              <span className="flex items-center gap-2">
                <ChoiceSwatch
                  option={inferNameSwatch ? item : { swatch: item.swatch }}
                  className="size-7 shrink-0 border border-white/20"
                />
                {item.label}
              </span>
            ) : (
              item.label
            )}
          </ChoiceButton>
        );
      })}
    </div>
  );
}

function GroupExtras({ group, builder, t }) {
  const selections = builder.selections || {};
  const showCustomScale = group.key === "scale" && isCustomScale(builder.scale);

  if (showCustomScale) {
    return (
      <CustomScaleLengthField
        value={selections.customScaleValue || ""}
        onChange={(next) => builder.setCustomScaleValue(next)}
        t={t}
        forceError={Boolean(builder.stepThreeAttempted)}
        autoFocus
      />
    );
  }
  if (group.key === "fretCount") {
    const valid = isValidFretCountSelection(selections.fretCount);
    return (
      <label className="block">
        <input
          id="fret-count"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={selections.fretCount ?? ""}
          onChange={(event) => builder.selectFretCount(event.target.value)}
          className={valid ? fieldClass : fieldClass.replace("border-white/10", "border-gold")}
          aria-label={t("customBuild.step3.fretCountLabel")}
          aria-invalid={!valid}
        />
        <span className="mt-2 block text-[10px] font-normal normal-case tracking-normal text-muted">
          {t("customBuild.step3.fretCountInputHelp")}
        </span>
        {valid ? null : (
          <span className="mt-2 block text-xs text-gold" role="alert">
            {t("customBuild.step3.fretCountError")}
          </span>
        )}
      </label>
    );
  }
  if (group.key === "customColor") {
    return (
      <textarea
        id="custom-color-note"
        value={selections.customColorNote || ""}
        onChange={(event) => builder.setCustomColorNote(event.target.value)}
        maxLength={builder.customColorMax}
        rows={3}
        className={`${fieldClass} resize-y`}
        placeholder={t("customBuild.step5.customColorPlaceholder")}
      />
    );
  }
  if (group.key === "specialRequests") {
    return (
      <textarea
        id="special-requests"
        value={selections.specialRequests || ""}
        onChange={(event) => builder.setSpecialRequests(event.target.value)}
        maxLength={builder.specialRequestMax}
        rows={4}
        className={`${fieldClass} resize-y`}
        placeholder={t("customBuild.step5.requestsPlaceholder")}
      />
    );
  }
  return null;
}

function ConfigAccordion({ group, expanded, invalid, onToggle, onCollapse, builder, t }) {
  const panelId = `wizard-config-panel-${group.key}`;
  const targetId = CONFIG_GROUP_TARGET_ID[group.key] || `wizard-config-${group.key}`;
  return (
    <div
      id={targetId}
      tabIndex={-1}
      className={`scroll-mt-[14.75rem] border-b border-white/10 last:border-b-0 lg:scroll-mt-36 ${invalid ? "ring-1 ring-gold/70" : ""}`}
    >
      <button
        type="button"
        className="flex w-full items-start justify-between gap-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-[0.16em] text-muted">{group.label}</span>
          {group.filled ? (
            <span className="mt-1 block text-sm text-ivory">{group.value}</span>
          ) : null}
        </span>
        <span className="mt-1" title={expanded ? t("customBuild.summary.collapse") : t("customBuild.summary.expand")}>
          <Chevron open={expanded} />
        </span>
      </button>
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className={`min-h-0 ${expanded ? "overflow-visible" : "overflow-hidden pointer-events-none"}`} aria-hidden={!expanded}>
          <div className="pb-4">
            {group.items?.length && group.selectable ? (
              <OptionGrid
                group={group}
                onSelect={(selectKey, value) => {
                  const applied = applyLiveConfigSelection(builder, selectKey, value);
                  if (!applied) return;
                  if (liveSelectionKeepsGroupOpen(selectKey, value, builder)) return;
                  onCollapse?.();
                  const node = document.getElementById(targetId);
                  if (node) node.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
                t={t}
              />
            ) : null}
            <GroupExtras group={group} builder={builder} t={t} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WizardContinuousConfig({ builder, t, language }) {
  const allGroups = useMemo(() => buildLiveConfigGroups(builder, t, language), [builder, t, language]);
  const sections = useMemo(
    () => continuousConfigSections(allGroups, builder.steps || []),
    [allGroups, builder.steps],
  );
  const groups = useMemo(
    () => sections.filter((section) => section.type === "group").map((section) => section.group),
    [sections],
  );
  const [expanded, setExpanded] = useState(() => new Set());

  const missingKeys = useMemo(() => {
    const keys = new Set();
    if (builder.stepTwoAttempted) {
      (builder.stepTwoMissing || []).forEach((item) => keys.add(item.key));
    }
    if (builder.stepThreeAttempted) {
      (builder.stepThreeMissing || []).forEach((item) => keys.add(item.key));
    }
    return keys;
  }, [builder.stepTwoAttempted, builder.stepTwoMissing, builder.stepThreeAttempted, builder.stepThreeMissing]);

  const incompleteKey = firstIncompleteGroupKey(builder);

  const customScaleIncomplete = isCustomScale(builder.scale)
    && !isValidCustomScaleValue(builder.selections?.customScaleValue);

  useEffect(() => {
    setExpanded((current) => {
      if (current.size) return current;
      const first = incompleteKey || groups[0]?.key;
      return first ? new Set([first]) : current;
    });
  }, [groups, incompleteKey]);

  useEffect(() => {
    if (!customScaleIncomplete) return;
    setExpanded((current) => {
      if (current.has("scale")) return current;
      const next = new Set(current);
      next.add("scale");
      return next;
    });
  }, [customScaleIncomplete]);

  function toggle(key) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        if (key === "scale" && customScaleIncomplete) return previous;
        next.delete(key);
      } else next.add(key);
      return next;
    });
  }

  function collapseGroup(key) {
    if (key === "scale" && customScaleIncomplete) return;
    setExpanded((previous) => {
      if (!previous.has(key)) return previous;
      const next = new Set(previous);
      next.delete(key);
      return next;
    });
  }

  const fieldInvalid = (group) => {
    const selectKey = group.selectKey;
    return Boolean(selectKey && missingKeys.has(selectKey));
  };

  return (
    <div>
      {(builder.stepTwoAttempted && builder.stepTwoMissing?.length) || (builder.stepThreeAttempted && builder.stepThreeMissing?.length) ? (
        <p className="mb-6 border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-ivory" role="alert">
          {t("customBuild.continuous.incomplete")}
        </p>
      ) : null}

      <div>
        {sections.map((section) => {
          if (section.type === "heading") {
            return (
              <div key={`heading-${section.step}`} className="pt-5 first:pt-0">
                <p className="text-[11px] uppercase tracking-[0.22em] text-gold">
                  {t(`customBuild.steps.${section.key}`)}
                </p>
                {section.step === 4 ? (
                  <label className="mt-4 mb-2 flex cursor-pointer items-start gap-3 border border-white/10 bg-panel/60 px-4 py-4">
                    <input
                      type="checkbox"
                      checked={Boolean(builder.selections.customerSuppliedParts)}
                      onChange={(event) => builder.setCustomerSuppliedParts(event.target.checked)}
                      className="mt-1 size-4 shrink-0 accent-gold"
                    />
                    <span>
                      <span className="block text-[11px] uppercase tracking-[0.16em] text-ivory">
                        {t("customBuild.step4.customerSuppliedLabel")}
                      </span>
                      <span className="mt-2 block text-sm leading-relaxed text-muted">
                        {t("customBuild.step4.customerSuppliedHint")}
                      </span>
                    </span>
                  </label>
                ) : null}
              </div>
            );
          }
          const group = section.group;
          return (
            <ConfigAccordion
              key={group.key}
              group={group}
              expanded={expanded.has(group.key)}
              invalid={fieldInvalid(group)}
              onToggle={() => toggle(group.key)}
              onCollapse={() => collapseGroup(group.key)}
              builder={builder}
              t={t}
            />
          );
        })}
      </div>
    </div>
  );
}
