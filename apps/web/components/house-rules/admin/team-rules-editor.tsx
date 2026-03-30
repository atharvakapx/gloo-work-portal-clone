"use client";

import { Toggle } from "@gloo-work-portal/ui/components/toggle";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    Heading1,
    Heading2,
    Heading3,
    Heading4,
    Heading5,
    Highlighter,
    Italic,
    List,
    ListOrdered,
    Quote,
    Strikethrough,
    UnderlineIcon,
} from "lucide-react";

type TeamRulesEditorProps = {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
};

export function TeamRulesEditor({
    value,
    defaultValue,
    onChange,
}: TeamRulesEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                bulletList: {
                    HTMLAttributes: { class: "list-disc ml-3" },
                },
            }),
            Underline,
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            Highlight.configure({
                multicolor: false,
            }),
        ],
        immediatelyRender: false,
        content: value ?? defaultValue ?? "",
        editorProps: {
            attributes: {
                class: "min-h-[400px] w-full overflow-auto outline-none rounded-md border bg-transparent px-4 py-3 text-sm",
            },
        },
        onUpdate: ({ editor }) => {
            onChange?.(editor.getHTML());
        },
    });

    // Sync external value changes (e.g. form reset)
    useEffect(() => {
        if (editor && value !== undefined && editor.getHTML() !== value) {
            editor.commands.setContent(value);
        }
    }, [editor, value]);

    if (!editor) return null;

    const OPTIONS = [
        // Typography
        {
            icon: <Heading1 className="h-4 w-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 1 }).run(),
            pressed: editor.isActive("heading", { level: 1 }),
            title: "Heading 1",
        },
        {
            icon: <Heading2 className="h-4 w-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 2 }).run(),
            pressed: editor.isActive("heading", { level: 2 }),
            title: "Heading 2",
        },
        {
            icon: <Heading3 className="h-4 w-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 3 }).run(),
            pressed: editor.isActive("heading", { level: 3 }),
            title: "Heading 3",
        },
        {
            icon: <Heading4 className="h-4 w-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 4 }).run(),
            pressed: editor.isActive("heading", { level: 4 }),
            title: "Heading 4",
        },
        {
            icon: <Heading5 className="h-4 w-4" />,
            onClick: () =>
                editor.chain().focus().toggleHeading({ level: 5 }).run(),
            pressed: editor.isActive("heading", { level: 5 }),
            title: "Heading 5",
        },
        // Separator
        null,
        // Formatting
        {
            icon: <Bold className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleBold().run(),
            pressed: editor.isActive("bold"),
            title: "Bold",
        },
        {
            icon: <Italic className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleItalic().run(),
            pressed: editor.isActive("italic"),
            title: "Italic",
        },
        {
            icon: <UnderlineIcon className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleUnderline().run(),
            pressed: editor.isActive("underline"),
            title: "Underline",
        },
        {
            icon: <Strikethrough className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleStrike().run(),
            pressed: editor.isActive("strike"),
            title: "Strikethrough",
        },
        // Separator
        null,
        // Lists
        {
            icon: <List className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleBulletList().run(),
            pressed: editor.isActive("bulletList"),
            title: "Bullet List",
        },
        {
            icon: <ListOrdered className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleOrderedList().run(),
            pressed: editor.isActive("orderedList"),
            title: "Ordered List",
        },
        // Separator
        null,
        // Alignment
        {
            icon: <AlignLeft className="h-4 w-4" />,
            onClick: () => editor.chain().focus().setTextAlign("left").run(),
            pressed: editor.isActive({ textAlign: "left" }),
            title: "Align Left",
        },
        {
            icon: <AlignCenter className="h-4 w-4" />,
            onClick: () => editor.chain().focus().setTextAlign("center").run(),
            pressed: editor.isActive({ textAlign: "center" }),
            title: "Align Center",
        },
        {
            icon: <AlignRight className="h-4 w-4" />,
            onClick: () => editor.chain().focus().setTextAlign("right").run(),
            pressed: editor.isActive({ textAlign: "right" }),
            title: "Align Right",
        },
        // Separator
        null,
        // Highlight & Blockquote
        {
            icon: <Highlighter className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleHighlight().run(),
            pressed: editor.isActive("highlight"),
            title: "Highlight",
        },
        {
            icon: <Quote className="h-4 w-4" />,
            onClick: () => editor.chain().focus().toggleBlockquote().run(),
            pressed: editor.isActive("blockquote"),
            title: "Blockquote / Callout",
        },
    ];

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-1 rounded-xl border p-1">
                {OPTIONS.map((option, idx) => {
                    if (!option) {
                        return (
                            <div
                                key={`sep-${idx}`}
                                className="bg-border mx-1 w-px self-stretch"
                            />
                        );
                    }
                    return (
                        <Toggle
                            key={idx}
                            onClick={option.onClick}
                            pressed={option.pressed}
                            title={option.title}
                            size="sm"
                        >
                            {option.icon}
                        </Toggle>
                    );
                })}
            </div>

            <EditorContent editor={editor} className="tiptap" />
        </div>
    );
}
