import { useState, type ReactNode } from "react";

import { Textarea } from "@shared/ui";
import { useAnnouncements } from "@/api/queries/announcements";
import type {
  CustomizationSectionId,
  Project,
  ProjectCustomization,
} from "@/domain";
import {
  moveItem,
  resolveSections,
  SECTION_LABEL,
} from "../../lib/customization";
import type { ProjectInfoDraft } from "../../lib/projectInfo";
import { PinnedAnnouncementPreview } from "../PinnedAnnouncementPreview";
import { ProjectGallery } from "../ProjectGallery";
import { EditableSection } from "./EditableSection";
import { GalleryEditor } from "./GalleryEditor";
import { NeedsEditor } from "./NeedsEditor";
import type { UploadImage } from "./types";

/**
 * Onglet Apercu de la fiche, modifiable en place : chaque section dans
 * l'ordre choisi, son contenu editable la ou il s'affiche (besoins, a propos,
 * galerie). Le porteur range et masque les sections depuis leur ligne de
 * titre ; un co-porteur ne voit que les sections affichees, sans ces
 * reglages, et la galerie en lecture.
 */
export function EditableOverview({
  project,
  info,
  onInfoChange,
  draft,
  onDraftChange,
  canCustomize,
  galleryIssues,
  onUpload,
  onDiscardImage,
}: {
  project: Project;
  info: ProjectInfoDraft;
  onInfoChange: (next: ProjectInfoDraft) => void;
  draft: ProjectCustomization;
  onDraftChange: (
    update: (draft: ProjectCustomization) => ProjectCustomization,
  ) => void;
  canCustomize: boolean;
  galleryIssues: Record<string, string>;
  onUpload: UploadImage;
  onDiscardImage: (imageId: string) => void;
}) {
  const [announcement, setAnnouncement] = useState("");
  const announcementsQuery = useAnnouncements(project.slug);
  const pinned = announcementsQuery.data?.find((item) => item.pinned);
  const sections = resolveSections(draft);

  const content: Record<CustomizationSectionId, ReactNode> = {
    pinned: pinned ? (
      <div inert>
        <PinnedAnnouncementPreview
          slug={project.slug}
          announcement={pinned}
          inheritAccent={draft.theme !== undefined}
        />
      </div>
    ) : (
      <p className="text-body-md text-muted-foreground">
        Aucune annonce épinglée pour le moment.
      </p>
    ),
    needs: (
      <NeedsEditor
        needs={info.needs}
        onChange={(needs) => onInfoChange({ ...info, needs })}
      />
    ),
    about: (
      <Textarea
        aria-label="Description"
        value={info.description}
        maxLength={5000}
        rows={6}
        placeholder="Description"
        className="min-h-40 bg-transparent text-body-lg leading-relaxed"
        onChange={(event) =>
          onInfoChange({ ...info, description: event.target.value })
        }
      />
    ),
    gallery: canCustomize ? (
      <GalleryEditor
        gallery={draft.gallery}
        issues={galleryIssues}
        onChange={(gallery) => onDraftChange((d) => ({ ...d, gallery }))}
        onUpload={onUpload}
        onDiscardImage={onDiscardImage}
      />
    ) : draft.gallery.length > 0 ? (
      <ProjectGallery gallery={draft.gallery} projectTitle={project.title} />
    ) : (
      <p className="text-body-md text-muted-foreground">
        Aucune image pour le moment.
      </p>
    ),
    comments: (
      <p className="text-body-md text-muted-foreground">
        Les commentaires s'affichent ici.
      </p>
    ),
  };

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    onDraftChange((d) => ({
      ...d,
      sections: moveItem(resolveSections(d), index, direction),
    }));
    setAnnouncement(
      `${SECTION_LABEL[sections[index].id]} déplacée en position ${target + 1} sur ${sections.length}.`,
    );
  }

  function toggle(index: number) {
    onDraftChange((d) => ({
      ...d,
      sections: resolveSections(d).map((section, i) =>
        i === index ? { ...section, visible: !section.visible } : section,
      ),
    }));
  }

  return (
    <div className="flex flex-col gap-8 pt-2">
      {sections.map((section, index) =>
        !canCustomize && !section.visible ? null : (
          <EditableSection
            key={section.id}
            title={SECTION_LABEL[section.id]}
            count={
              section.id === "gallery" && draft.gallery.length > 0
                ? draft.gallery.length
                : section.id === "needs" && info.needs.length > 0
                  ? info.needs.length
                  : undefined
            }
            visible={section.visible}
            controls={
              canCustomize
                ? {
                    canMoveUp: index > 0,
                    canMoveDown: index < sections.length - 1,
                    onMove: (direction) => move(index, direction),
                    onToggle: () => toggle(index),
                  }
                : undefined
            }
          >
            {content[section.id]}
          </EditableSection>
        ),
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
