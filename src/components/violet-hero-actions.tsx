"use client";

import Link from "next/link";
import { BorderBeam } from "@/components/motion/border-beam";
import {
  ACTION_BUTTON_MAX_TILT_DEG,
  applyTiltVariables,
  primeTiltRect,
  resetTiltVariables,
} from "@/lib/tilt-3d";

export interface VioletHeroActionsProps {
  downloadLabel: string;
  featuresLabel: string;
  docsLabel: string;
  docsHref: string;
}

export function VioletHeroActions({
  downloadLabel,
  featuresLabel,
  docsLabel,
  docsHref,
}: VioletHeroActionsProps) {
  return (
    <div className="vh-actions">
      <Link
        className="vh-primary"
        href="/download"
        onPointerEnter={(event) => primeTiltRect(event.currentTarget)}
        onPointerMove={(event) =>
          applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
        }
        onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
      >
        <BorderBeam variant="primary" />
        {downloadLabel}
        <span aria-hidden="true">↓</span>
      </Link>
      <Link
        className="vh-secondary vh-features-cta"
        href="/features"
        onPointerEnter={(event) => primeTiltRect(event.currentTarget)}
        onPointerMove={(event) =>
          applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
        }
        onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
      >
        <BorderBeam variant="warm" />
        {featuresLabel}
      </Link>
      <a
        className="vh-secondary"
        href={docsHref}
        onPointerEnter={(event) => primeTiltRect(event.currentTarget)}
        onPointerMove={(event) =>
          applyTiltVariables(event.currentTarget, event, ACTION_BUTTON_MAX_TILT_DEG)
        }
        onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
      >
        {docsLabel}
      </a>
    </div>
  );
}
