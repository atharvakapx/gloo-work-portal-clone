"use client";

import { Image } from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { useCallback, useRef, useState } from "react";

function ResizableImageView({
    node,
    updateAttributes,
    selected,
}: NodeViewProps) {
    const imgRef = useRef<HTMLImageElement>(null);
    const [isResizing, setIsResizing] = useState(false);

    const startResize = useCallback(
        (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsResizing(true);

            const startX = e.clientX;
            const startWidth = imgRef.current?.offsetWidth ?? 200;

            function onMouseMove(ev: MouseEvent) {
                const diff = ev.clientX - startX;
                const newWidth = Math.max(100, startWidth + diff);
                if (imgRef.current) {
                    imgRef.current.style.width = `${newWidth}px`;
                }
            }

            function onMouseUp(ev: MouseEvent) {
                document.removeEventListener("mousemove", onMouseMove);
                document.removeEventListener("mouseup", onMouseUp);
                setIsResizing(false);

                const diff = ev.clientX - startX;
                const newWidth = Math.max(100, startWidth + diff);
                updateAttributes({ width: newWidth });
            }

            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
        },
        [updateAttributes]
    );

    return (
        <NodeViewWrapper className="relative inline-block">
            <div
                className="group relative inline-block"
                style={{
                    width: node.attrs.width
                        ? `${node.attrs.width}px`
                        : undefined,
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    ref={imgRef}
                    src={node.attrs.src}
                    alt={node.attrs.alt || ""}
                    title={node.attrs.title || undefined}
                    width={node.attrs.width || undefined}
                    className={`max-w-full rounded-lg ${selected ? "ring-primary ring-2 ring-offset-2" : ""}`}
                    draggable={false}
                />
                {selected && (
                    <div
                        className={`absolute bottom-0 right-0 top-0 flex w-3 cursor-col-resize items-center justify-center ${isResizing ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                        onMouseDown={startResize}
                    >
                        <div className="bg-primary h-8 w-1.5 rounded-full" />
                    </div>
                )}
            </div>
        </NodeViewWrapper>
    );
}

export const ResizableImage = Image.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            width: {
                default: null,
                renderHTML: (attributes) => {
                    if (!attributes.width) return {};
                    return { width: attributes.width };
                },
                parseHTML: (element) => {
                    return element.getAttribute("width") || null;
                },
            },
        };
    },

    addNodeView() {
        return ReactNodeViewRenderer(ResizableImageView);
    },
});
