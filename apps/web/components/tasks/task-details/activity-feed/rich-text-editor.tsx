"use client";

import Quill from "quill";
import "quill/dist/quill.snow.css";
import { useEffect, useRef } from "react";
import "./quill-editor.css";

type RichTextEditorProps = {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
};

export function RichTextEditor({
    value,
    onChange,
    placeholder,
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const quillRef = useRef<Quill | null>(null);

    useEffect(() => {
        if (!editorRef.current || quillRef.current) {
            return;
        }

        const container = editorRef.current;
        container.innerHTML = "";

        const quill = new Quill(container, {
            theme: "snow",
            placeholder,
            modules: {
                toolbar: [
                    ["bold", "italic", "underline", "strike"],
                    [{ color: [] }, { background: [] }],
                    [{ list: "ordered" }, { list: "bullet" }],
                    [{ indent: "-1" }, { indent: "+1" }],
                    [{ align: [] }],
                    ["link", "blockquote", "code-block"],
                    ["clean"],
                ],
            },
        });

        quill.on("text-change", () => {
            onChange(quill.root.innerHTML);
        });

        if (value) {
            quill.clipboard.dangerouslyPasteHTML(value);
        }

        quillRef.current = quill;

        return () => {
            quill.off("text-change", () => undefined);
            quillRef.current = null;
        };
    }, [onChange, placeholder, value]);

    useEffect(() => {
        const quill = quillRef.current;
        if (!quill) {
            return;
        }

        const currentHtml = quill.root.innerHTML;

        if (value && value !== currentHtml) {
            const selection = quill.getSelection();
            quill.clipboard.dangerouslyPasteHTML(value);
            if (selection) {
                quill.setSelection(selection);
            }
        }

        if (!value) {
            quill.setText("");
        }
    }, [value]);

    return <div className="rich-text-editor" ref={editorRef} />;
}
