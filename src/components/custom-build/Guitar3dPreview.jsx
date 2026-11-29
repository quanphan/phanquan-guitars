import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { GUITAR_PREVIEW_STUDIO } from "../../data/wizardGuitar3d.js";
import Guitar3dErrorBoundary from "./Guitar3dErrorBoundary.jsx";

const Guitar3dCanvas = lazy(() => import("./Guitar3dCanvas.jsx"));

function OverlayMessage({ title, body }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
      style={{ backgroundColor: GUITAR_PREVIEW_STUDIO }}
    >
      {title ? (
        <p className="text-[11px] uppercase tracking-[0.2em] text-gold">{title}</p>
      ) : null}
      {body ? <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{body}</p> : null}
    </div>
  );
}

export default function Guitar3dPreview({ scene, side, t, fallback, landscape = false }) {
  const resetRef = useRef(null);
  const [canReset, setCanReset] = useState(false);
  const onResetReady = useCallback((fn) => {
    resetRef.current = fn;
    setCanReset(typeof fn === "function");
  }, []);

  return (
    <div className="relative h-full w-full" style={{ backgroundColor: GUITAR_PREVIEW_STUDIO }}>
      <Guitar3dErrorBoundary
        resetKey={scene.model?.url}
        fallback={
          fallback || (
            <OverlayMessage
              title={t("customBuild.summary.preview3dErrorTitle")}
              body={t("customBuild.summary.preview3dError")}
            />
          )
        }
      >
        <Suspense fallback={<OverlayMessage title={t("customBuild.summary.preview3dLoading")} />}>
          <Guitar3dCanvas scene={scene} side={side} landscape={landscape} onResetReady={onResetReady} />
        </Suspense>
      </Guitar3dErrorBoundary>
      {canReset ? (
        <button
          type="button"
          onClick={() => resetRef.current?.()}
          className="absolute bottom-3 right-3 z-10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-[#3f3a34] hover:text-wood"
        >
          {t("customBuild.summary.preview3dReset")}
        </button>
      ) : null}
    </div>
  );
}
