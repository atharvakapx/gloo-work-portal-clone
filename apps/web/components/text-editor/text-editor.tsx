"use client";

import { BulletList } from "@tiptap/extension-list";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { MenuBar } from "./menu-bar";

type TextEditorProps = {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
};

export function TextEditor({ value, defaultValue, onChange }: TextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            BulletList.configure({
                HTMLAttributes: { class: "list-disc ml-3" },
            }),
        ],
        immediatelyRender: false,
        content: value ?? defaultValue ?? "",
        editorProps: {
            attributes: {
                class: "min-h-[150px] max-h-60 w-full overflow-auto outline-none rounded-md border bg-transparent px-3 py-2",
            },
        },
        onUpdate: ({ editor }) => {
            onChange?.(editor.getHTML());
        },
    });

    return (
        <>
            <MenuBar editor={editor} />

            <EditorContent editor={editor} className="tiptap" />
        </>
    );
}
