import { Toggle } from "@gloo-work-portal/ui/components/toggle";
import type { Editor } from "@tiptap/react";
import {
    Bold,
    Heading1,
    Heading2,
    Heading3,
    Italic,
    List,
    Strikethrough,
} from "lucide-react";

export function MenuBar({ editor }: { editor: Editor | null }) {
    if (!editor) return null;

    const OPTIONS = [
        {
            icon: <Heading1 />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 1 }).run(),
            pressed: editor.isActive("heading", { level: 1 }),
        },
        {
            icon: <Heading2 />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 2 }).run(),
            pressed: editor.isActive("heading", { level: 2 }),
        },
        {
            icon: <Heading3 />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 3 }).run(),
            pressed: editor.isActive("heading", { level: 3 }),
        },
        {
            icon: <Bold />,
            onClick: () => editor.chain().focus().toggleBold().run(),
            pressed: editor.isActive("bold"),
        },
        {
            icon: <Italic />,
            onClick: () => editor.chain().focus().toggleItalic().run(),
            pressed: editor.isActive("italic"),
        },
        {
            icon: <Strikethrough />,
            onClick: () => editor.chain().focus().toggleStrike().run(),
            pressed: editor.isActive("strike"),
        },
        {
            icon: <List />,
            onClick: () => editor.chain().focus().toggleBulletList().run(),
            pressed: editor.isActive("bulletList"),
        },
    ];

    return (
        <div className="mb-3 flex gap-2 rounded-xl border p-1">
            {OPTIONS.map((option, idx) => (
                <Toggle
                    key={idx}
                    onClick={option.onClick}
                    pressed={option.pressed}
                >
                    {option.icon}
                </Toggle>
            ))}
        </div>
    );
}
