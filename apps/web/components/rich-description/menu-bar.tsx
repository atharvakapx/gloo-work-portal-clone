import { Separator } from "@gloo-work-portal/ui/components/separator";
import { Toggle } from "@gloo-work-portal/ui/components/toggle";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { Editor } from "@tiptap/react";
import {
    Bold,
    Columns2,
    Heading1,
    Heading2,
    Heading3,
    ImagePlus,
    Italic,
    List,
    Minus,
    Rows2,
    Strikethrough,
    Table,
    Trash2,
    Undo2,
} from "lucide-react";
import { useRef } from "react";

type MenuBarProps = {
    editor: Editor | null;
    enableImageUpload?: boolean;
    enableTables?: boolean;
    onImageUpload?: (file: File) => Promise<string>;
};

export function MenuBar({
    editor,
    enableImageUpload = false,
    enableTables = false,
    onImageUpload,
}: MenuBarProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (!editor) return null;

    const showImageUpload = enableImageUpload && !!onImageUpload;
    const isInTable = enableTables && editor.isActive("table");

    async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file || !onImageUpload || !editor) return;

        const toast = new ToastNotification("editor-image-upload");

        try {
            toast.loading("Uploading image...");
            const url = await onImageUpload(file);
            editor.chain().focus().setImage({ src: url, alt: file.name }).run();
            toast.success("Image uploaded!");
        } catch (error) {
            toast.error("Failed to upload image", {
                description: getErrorMessage(error),
            });
        }

        // Reset input so the same file can be re-selected
        e.target.value = "";
    }

    const OPTIONS = [
        {
            icon: <Heading1 className="size-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 1 }).run(),
            pressed: editor.isActive("heading", { level: 1 }),
        },
        {
            icon: <Heading2 className="size-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 2 }).run(),
            pressed: editor.isActive("heading", { level: 2 }),
        },
        {
            icon: <Heading3 className="size-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 3 }).run(),
            pressed: editor.isActive("heading", { level: 3 }),
        },
        {
            icon: <Bold className="size-4" />,
            onClick: () => editor.chain().focus().toggleBold().run(),
            pressed: editor.isActive("bold"),
        },
        {
            icon: <Italic className="size-4" />,
            onClick: () => editor.chain().focus().toggleItalic().run(),
            pressed: editor.isActive("italic"),
        },
        {
            icon: <Strikethrough className="size-4" />,
            onClick: () => editor.chain().focus().toggleStrike().run(),
            pressed: editor.isActive("strike"),
        },
        {
            icon: <List className="size-4" />,
            onClick: () => editor.chain().focus().toggleBulletList().run(),
            pressed: editor.isActive("bulletList"),
        },
    ];

    return (
        <div className="mb-3 flex flex-wrap items-center gap-1 rounded-xl border p-1">
            {OPTIONS.map((option, idx) => (
                <Toggle
                    key={idx}
                    size="sm"
                    onClick={option.onClick}
                    pressed={option.pressed}
                >
                    {option.icon}
                </Toggle>
            ))}

            {enableTables && (
                <>
                    <Separator orientation="vertical" className="mx-1 h-6" />

                    <Toggle
                        size="sm"
                        onClick={() =>
                            editor
                                .chain()
                                .focus()
                                .insertTable({
                                    rows: 3,
                                    cols: 3,
                                    withHeaderRow: true,
                                })
                                .run()
                        }
                        pressed={false}
                        title="Insert table"
                    >
                        <Table className="size-4" />
                    </Toggle>

                    {isInTable && (
                        <>
                            <Toggle
                                size="sm"
                                onClick={() =>
                                    editor.chain().focus().addRowAfter().run()
                                }
                                pressed={false}
                                title="Add row"
                            >
                                <Rows2 className="size-4" />
                            </Toggle>
                            <Toggle
                                size="sm"
                                onClick={() =>
                                    editor
                                        .chain()
                                        .focus()
                                        .addColumnAfter()
                                        .run()
                                }
                                pressed={false}
                                title="Add column"
                            >
                                <Columns2 className="size-4" />
                            </Toggle>
                            <Toggle
                                size="sm"
                                onClick={() =>
                                    editor.chain().focus().deleteRow().run()
                                }
                                pressed={false}
                                title="Delete row"
                            >
                                <Minus className="size-4" />
                            </Toggle>
                            <Toggle
                                size="sm"
                                onClick={() =>
                                    editor.chain().focus().deleteColumn().run()
                                }
                                pressed={false}
                                title="Delete column"
                            >
                                <Minus className="size-4 rotate-90" />
                            </Toggle>
                            <Toggle
                                size="sm"
                                onClick={() =>
                                    editor.chain().focus().deleteTable().run()
                                }
                                pressed={false}
                                title="Delete table"
                            >
                                <Trash2 className="size-4" />
                            </Toggle>
                        </>
                    )}
                </>
            )}

            <Separator orientation="vertical" className="mx-1 h-6" />

            <Toggle
                size="sm"
                onClick={() => editor.chain().focus().undo().run()}
                pressed={false}
                disabled={!editor.can().undo()}
                title="Undo"
            >
                <Undo2 className="size-4" />
            </Toggle>

            {showImageUpload && (
                <>
                    <Separator orientation="vertical" className="mx-1 h-6" />
                    <Toggle
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        pressed={false}
                        title="Upload image"
                    >
                        <ImagePlus className="size-4" />
                    </Toggle>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageSelect}
                    />
                </>
            )}
        </div>
    );
}
