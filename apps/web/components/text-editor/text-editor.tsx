"use client";

import { BulletList } from "@tiptap/extension-list";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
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
            Markdown.configure({
                transformPastedText: true,
            }),
        ],
        immediatelyRender: false,
        content: value ?? defaultValue ?? "",
        editorProps: {
            attributes: {
                class: "min-h-[150px] max-h-60 w-full overflow-auto outline-none rounded-md border bg-transparent px-3 py-2",
            },
            // When external apps (e.g. Discord) paste text/html, ProseMirror
            // uses it directly and skips tiptap-markdown. Re-dispatch as
            // plain-text-only so tiptap-markdown's clipboardTextParser runs.
            handlePaste: (view, event) => {
                const html = event.clipboardData?.getData("text/html");
                const text = event.clipboardData?.getData("text/plain");
                if (html && text) {
                    event.preventDefault();
                    const dt = new DataTransfer();
                    dt.setData("text/plain", text);
                    view.dom.dispatchEvent(
                        new ClipboardEvent("paste", { clipboardData: dt })
                    );
                    return true;
                }
                return false;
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
