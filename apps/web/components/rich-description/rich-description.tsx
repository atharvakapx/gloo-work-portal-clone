"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { useEffect, useState } from "react";
import { RichTextEditor } from "./rich-text-editor";
import { RichTextView } from "./rich-text-view";

type RichDescriptionProps = {
    value: string | null | undefined;
    canEdit: boolean;
    onSave: (html: string) => Promise<void>;
    onImageUpload?: (file: File) => Promise<string>;
    enableImageUpload?: boolean;
    enableTables?: boolean;
    title?: React.ReactNode;
    emptyState?: React.ReactNode;
    className?: string;
    editLabel?: string;
    saveLabel?: string;
};

export function RichDescription({
    value,
    canEdit,
    onSave,
    onImageUpload,
    enableImageUpload = false,
    enableTables = false,
    title,
    emptyState,
    className,
    editLabel = "Edit",
    saveLabel = "Save",
}: RichDescriptionProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(value ?? "");
    const [isSaving, setIsSaving] = useState(false);

    // Keep the draft in sync with the prop whenever we're not mid-edit so
    // refreshed task data (e.g. after a React Query refetch) propagates into
    // display mode. Never clobber an in-progress edit.
    useEffect(() => {
        if (!isEditing) setDraft(value ?? "");
    }, [value, isEditing]);

    async function handleSave() {
        setIsSaving(true);
        try {
            await onSave(draft);
            setIsEditing(false);
        } catch (e) {
            new ToastNotification("rich-description-save").error(
                "Failed to save",
                { description: getErrorMessage(e) }
            );
            // Stay in edit mode so the user can retry without losing their input.
        } finally {
            setIsSaving(false);
        }
    }

    const showHeaderRow = !!title || canEdit;

    return (
        <div className={cn("space-y-3", className)}>
            {showHeaderRow && (
                <div className="flex items-center justify-between">
                    <div>{title}</div>
                    {canEdit &&
                        (!isEditing ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsEditing(true)}
                            >
                                {editLabel}
                            </Button>
                        ) : (
                            <Button
                                variant="default"
                                size="sm"
                                isLoading={isSaving}
                                onClick={handleSave}
                            >
                                {saveLabel}
                            </Button>
                        ))}
                </div>
            )}

            <div className="rounded-lg border">
                <div className="p-4">
                    {isEditing ? (
                        <RichTextEditor
                            value={draft}
                            onChange={setDraft}
                            enableImageUpload={enableImageUpload}
                            enableTables={enableTables}
                            onImageUpload={onImageUpload}
                        />
                    ) : (
                        <RichTextView html={draft} emptyState={emptyState} />
                    )}
                </div>
            </div>
        </div>
    );
}
