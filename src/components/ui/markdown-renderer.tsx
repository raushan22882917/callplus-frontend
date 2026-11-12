"use client"

import React from "react"
import ReactMarkdown from "react-markdown"
import { cn } from "@/lib/utils"

interface MarkdownRendererProps {
  content: string
  className?: string
}

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <div className={cn("markdown-content text-xs leading-relaxed space-y-2.5", className)}>
      <ReactMarkdown
        components={{
          p: ({ children }) => (
            <p className="mb-2 last:mb-0 leading-relaxed text-inherit">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-stone-950">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-inherit">{children}</em>,
          ul: ({ children }) => (
            <ul className="list-disc list-outside pl-4 space-y-1 mb-2.5 text-inherit">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside pl-4 space-y-1.5 mb-2.5 text-inherit">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed pl-0.5">{children}</li>,
          h1: ({ children }) => (
            <h1 className="text-sm font-bold text-stone-950 mt-3 mb-1.5">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xs font-bold text-stone-950 mt-2.5 mb-1">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs font-semibold text-stone-900 mt-2 mb-1">{children}</h3>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-emerald-600/50 pl-3 py-1 my-2 text-stone-600 italic bg-stone-50 rounded-r">
              {children}
            </blockquote>
          ),
          code: ({ className: codeClassName, children, ...props }) => {
            const isInline = !codeClassName && typeof children === "string" && !children.includes("\n")
            if (isInline) {
              return (
                <code
                  className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-stone-200/70 text-stone-900 border border-stone-300/60"
                  {...props}
                >
                  {children}
                </code>
              )
            }
            return (
              <div className="my-2 rounded-lg bg-[#08080a] text-zinc-100 border border-stone-800 p-3 font-mono text-[11px] overflow-x-auto">
                <code {...props}>{children}</code>
              </div>
            )
          },
          hr: () => <hr className="my-3 border-stone-200" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
