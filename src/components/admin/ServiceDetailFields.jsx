import HtmlEditor from "./HtmlEditor.jsx";
import ImageUploadField from "./ImageUploadField.jsx";
import Field from "../auth/Field.jsx";
import { emptyProcessStep, SERVICE_GALLERY_MAX, SERVICE_PROCESS_MAX } from "../../data/services.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export default function ServiceDetailFields({ form, setField, canWrite, canUpload, upload }) {
  const { t } = useLanguage();
  const steps = Array.isArray(form.processSteps) ? form.processSteps : [];
  const gallery = Array.isArray(form.gallery) ? form.gallery : [];

  function patchStep(index, patch) {
    setField(
      "processSteps",
      steps.map((step, stepIndex) => (stepIndex === index ? { ...step, ...patch } : step)),
    );
  }

  function patchGallery(index, patch) {
    setField(
      "gallery",
      gallery.map((entry, entryIndex) => (entryIndex === index ? { ...entry, ...patch } : entry)),
    );
  }

  return (
    <div className="space-y-10 border-t border-white/10 pt-10">
      <p className="text-[11px] uppercase tracking-[0.22em] text-gold">{t("admin.services.detail.title")}</p>
      <p className="text-sm text-muted">{t("admin.services.detail.hint")}</p>
      <HtmlEditor id="enIntroduction" label={t("admin.services.fields.enIntroduction")} value={form.enIntroduction} onChange={(value) => setField("enIntroduction", value)} disabled={!canWrite} />
      <HtmlEditor id="viIntroduction" label={t("admin.services.fields.viIntroduction")} value={form.viIntroduction} onChange={(value) => setField("viIntroduction", value)} disabled={!canWrite} />
      <HtmlEditor id="enIncluded" label={t("admin.services.fields.enIncluded")} value={form.enIncluded} onChange={(value) => setField("enIncluded", value)} disabled={!canWrite} />
      <HtmlEditor id="viIncluded" label={t("admin.services.fields.viIncluded")} value={form.viIncluded} onChange={(value) => setField("viIncluded", value)} disabled={!canWrite} />
      <HtmlEditor id="enMaterials" label={t("admin.services.fields.enMaterials")} value={form.enMaterials} onChange={(value) => setField("enMaterials", value)} disabled={!canWrite} />
      <HtmlEditor id="viMaterials" label={t("admin.services.fields.viMaterials")} value={form.viMaterials} onChange={(value) => setField("viMaterials", value)} disabled={!canWrite} />
      <Field id="enDuration" label={t("admin.services.fields.enDuration")} value={form.enDuration} onChange={(value) => setField("enDuration", value)} disabled={!canWrite} />
      <Field id="viDuration" label={t("admin.services.fields.viDuration")} value={form.viDuration} onChange={(value) => setField("viDuration", value)} disabled={!canWrite} />
      <Field id="enNotes" label={t("admin.services.fields.enNotes")} value={form.enNotes} onChange={(value) => setField("enNotes", value)} disabled={!canWrite} />
      <Field id="viNotes" label={t("admin.services.fields.viNotes")} value={form.viNotes} onChange={(value) => setField("viNotes", value)} disabled={!canWrite} />

      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold">{t("admin.services.detail.process")}</p>
          {canWrite && steps.length < SERVICE_PROCESS_MAX ? (
            <button type="button" className="text-[11px] uppercase tracking-[0.16em] text-gold" onClick={() => setField("processSteps", [...steps, emptyProcessStep()])}>
              {t("admin.services.detail.addStep")}
            </button>
          ) : null}
        </div>
        {steps.map((step, index) => (
          <div key={step.id || index} className="space-y-4 border border-white/10 p-4">
            <div className="flex justify-between">
              <p className="text-sm text-ivory">{t("admin.services.detail.step")} {index + 1}</p>
              {canWrite ? (
                <button type="button" className="text-[11px] uppercase tracking-[0.16em] text-gold" onClick={() => setField("processSteps", steps.filter((_, stepIndex) => stepIndex !== index))}>
                  {t("admin.services.detail.removeStep")}
                </button>
              ) : null}
            </div>
            <Field id={`step-en-title-${index}`} label={t("admin.services.fields.enTitle")} value={step.enTitle} onChange={(value) => patchStep(index, { enTitle: value })} disabled={!canWrite} />
            <Field id={`step-vi-title-${index}`} label={t("admin.services.fields.viTitle")} value={step.viTitle} onChange={(value) => patchStep(index, { viTitle: value })} disabled={!canWrite} />
            <Field id={`step-en-body-${index}`} label={t("admin.services.detail.enStepBody")} value={step.enDescription} onChange={(value) => patchStep(index, { enDescription: value })} disabled={!canWrite} />
            <Field id={`step-vi-body-${index}`} label={t("admin.services.detail.viStepBody")} value={step.viDescription} onChange={(value) => patchStep(index, { viDescription: value })} disabled={!canWrite} />
            <ImageUploadField
              label={t("admin.services.fields.image")}
              storedPath={step.imagePath}
              onUploaded={(path) => patchStep(index, { imagePath: path })}
              onClear={() => patchStep(index, { imagePath: "" })}
              upload={upload}
              disabled={!canWrite}
              canUpload={canUpload}
            />
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold">{t("admin.services.detail.gallery")}</p>
          {canWrite && gallery.length < SERVICE_GALLERY_MAX ? (
            <button
              type="button"
              className="text-[11px] uppercase tracking-[0.16em] text-gold"
              onClick={() => setField("gallery", [...gallery, { path: "", enCaption: "", viCaption: "" }])}
            >
              {t("admin.services.detail.addImage")}
            </button>
          ) : null}
        </div>
        {gallery.map((entry, index) => (
          <div key={`${entry.path}-${index}`} className="space-y-4 border border-white/10 p-4">
            <div className="flex justify-end">
              {canWrite ? (
                <button type="button" className="text-[11px] uppercase tracking-[0.16em] text-gold" onClick={() => setField("gallery", gallery.filter((_, entryIndex) => entryIndex !== index))}>
                  {t("admin.services.detail.removeImage")}
                </button>
              ) : null}
            </div>
            <ImageUploadField
              label={t("admin.services.fields.image")}
              storedPath={entry.path}
              onUploaded={(path) => patchGallery(index, { path })}
              onClear={() => patchGallery(index, { path: "" })}
              upload={upload}
              disabled={!canWrite}
              canUpload={canUpload}
            />
            <Field id={`gal-en-${index}`} label={t("admin.services.detail.enCaption")} value={entry.enCaption} onChange={(value) => patchGallery(index, { enCaption: value })} disabled={!canWrite} />
            <Field id={`gal-vi-${index}`} label={t("admin.services.detail.viCaption")} value={entry.viCaption} onChange={(value) => patchGallery(index, { viCaption: value })} disabled={!canWrite} />
          </div>
        ))}
      </div>
    </div>
  );
}
