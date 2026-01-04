'use client'

import { useState, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import rehypeSlug from 'rehype-slug'
import { 
  Copy, Check, ChevronDown, ChevronRight, ExternalLink, 
  Link as LinkIcon, Hash, AlertCircle, Info, AlertTriangle, 
  CheckCircle, Lightbulb, Quote
} from 'lucide-react'

// Code block with copy button
function CodeBlock({ children, className, ...props }: { children?: React.ReactNode, className?: string }) {
  const [copied, setCopied] = useState(false)
  const language = className?.replace('language-', '') || 'text'
  const code = String(children).replace(/\n$/, '')

  const copyCode = useCallback(async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [code])

  return (
    <div className="group relative my-4 rounded-xl overflow-hidden border border-border bg-[#0d1117]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-border">
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{language}</span>
        <button
          onClick={copyCode}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      {/* Code */}
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  )
}

// Inline code
function InlineCode({ children }: { children?: React.ReactNode }) {
  return (
    <code className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[0.9em] border border-primary/20">
      {children}
    </code>
  )
}

// Callout/Admonition component
function Callout({ type, children }: { type: 'note' | 'tip' | 'warning' | 'danger' | 'info', children: React.ReactNode }) {
  const config = {
    note: { icon: Info, bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', label: 'Note' },
    tip: { icon: Lightbulb, bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', label: 'Tip' },
    warning: { icon: AlertTriangle, bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', label: 'Warning' },
    danger: { icon: AlertCircle, bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', label: 'Danger' },
    info: { icon: Info, bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', label: 'Info' },
  }
  const { icon: Icon, bg, border, text, label } = config[type]
  
  return (
    <div className={`my-4 rounded-xl ${bg} border ${border} p-4`}>
      <div className={`flex items-center gap-2 ${text} font-semibold mb-2`}>
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <div className="text-foreground/80 text-sm">{children}</div>
    </div>
  )
}

// Collapsible section
function CollapsibleSection({ title, children }: { title: string, children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  
  return (
    <div className="my-4 rounded-xl border border-border overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-surface hover:bg-card-hover transition-colors text-left"
      >
        {isOpen ? <ChevronDown className="h-4 w-4 text-foreground-muted" /> : <ChevronRight className="h-4 w-4 text-foreground-muted" />}
        <span className="font-medium text-foreground">{title}</span>
      </button>
      {isOpen && (
        <div className="px-4 py-3 border-t border-border bg-card/50">
          {children}
        </div>
      )}
    </div>
  )
}

interface MarkdownRendererProps {
  content: string
  className?: string
  onNavigate?: (path: string) => void
}

export function MarkdownRenderer({ content, className = '', onNavigate }: MarkdownRendererProps) {
  // Process Obsidian-style wiki links [[path|label]] or [[path]]
  const processWikiLinks = (text: string): string => {
    return text.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (match, path, label) => {
      const displayText = label || path.split('/').pop()?.replace('.md', '') || path
      // Ensure .md extension
      const linkPath = path.endsWith('.md') ? path : `${path}.md`
      return `[${displayText}](wiki:${linkPath})`
    })
  }

  // Process content for callouts and wiki links
  const processedContent = processWikiLinks(content)
    .replace(/>\s*\[!NOTE\]/gi, ':::note')
    .replace(/>\s*\[!TIP\]/gi, ':::tip')
    .replace(/>\s*\[!WARNING\]/gi, ':::warning')
    .replace(/>\s*\[!DANGER\]/gi, ':::danger')
    .replace(/>\s*\[!INFO\]/gi, ':::info')

  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeSlug]}
        components={{
          // Headings with anchor links
          h1: ({ children, id }) => (
            <h1 id={id} className="group flex items-center gap-2 text-3xl font-bold text-foreground mt-8 mb-4 pb-2 border-b border-border">
              {children}
              {id && (
                <a href={`#${id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Hash className="h-5 w-5 text-foreground-muted hover:text-primary" />
                </a>
              )}
            </h1>
          ),
          h2: ({ children, id }) => (
            <h2 id={id} className="group flex items-center gap-2 text-2xl font-bold text-foreground mt-8 mb-3 pb-2 border-b border-border/50">
              {children}
              {id && (
                <a href={`#${id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Hash className="h-4 w-4 text-foreground-muted hover:text-primary" />
                </a>
              )}
            </h2>
          ),
          h3: ({ children, id }) => (
            <h3 id={id} className="group flex items-center gap-2 text-xl font-semibold text-foreground mt-6 mb-2">
              {children}
              {id && (
                <a href={`#${id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Hash className="h-4 w-4 text-foreground-muted hover:text-primary" />
                </a>
              )}
            </h3>
          ),
          h4: ({ children, id }) => (
            <h4 id={id} className="group flex items-center gap-2 text-lg font-semibold text-foreground mt-4 mb-2">
              {children}
              {id && (
                <a href={`#${id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Hash className="h-3 w-3 text-foreground-muted hover:text-primary" />
                </a>
              )}
            </h4>
          ),
          h5: ({ children }) => <h5 className="text-base font-semibold text-foreground mt-4 mb-2">{children}</h5>,
          h6: ({ children }) => <h6 className="text-sm font-semibold text-foreground-muted mt-4 mb-2">{children}</h6>,

          // Paragraphs
          p: ({ children }) => <p className="text-foreground/90 leading-7 mb-4">{children}</p>,

          // Links - including wiki links
          a: ({ href, children }) => {
            const isExternal = href?.startsWith('http')
            const isWikiLink = href?.startsWith('wiki:')
            
            if (isWikiLink) {
              const wikiPath = href!.replace('wiki:', '')
              return (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (onNavigate) onNavigate(wikiPath)
                  }}
                  className="inline-flex items-center gap-1 text-primary hover:text-primary/80 underline decoration-primary/30 hover:decoration-primary transition-colors font-medium cursor-pointer"
                >
                  <LinkIcon className="h-3 w-3 flex-shrink-0" />
                  {children}
                </button>
              )
            }
            
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="inline-flex items-center gap-1 text-primary hover:text-primary/80 underline decoration-primary/30 hover:decoration-primary transition-colors"
              >
                {children}
                {isExternal && <ExternalLink className="h-3 w-3" />}
              </a>
            )
          },

          // Lists
          ul: ({ children }) => <ul className="list-none space-y-2 mb-4 ml-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside space-y-2 mb-4 ml-1 marker:text-primary marker:font-semibold">{children}</ol>,
          li: ({ children, className }) => {
            const isOrdered = className?.includes('task-list-item') === false
            return (
              <li className="flex items-start gap-2 text-foreground/90">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                <span className="flex-1">{children}</span>
              </li>
            )
          },

          // Task lists
          input: ({ checked }) => (
            <span className={`inline-flex items-center justify-center h-4 w-4 rounded border mr-2 ${
              checked 
                ? 'bg-primary border-primary text-white' 
                : 'border-border bg-surface'
            }`}>
              {checked && <Check className="h-3 w-3" />}
            </span>
          ),

          // Blockquotes
          blockquote: ({ children }) => (
            <blockquote className="my-4 pl-4 border-l-4 border-primary/50 bg-primary/5 py-3 pr-4 rounded-r-xl">
              <div className="flex items-start gap-2">
                <Quote className="h-4 w-4 text-primary mt-1 flex-shrink-0" />
                <div className="text-foreground/80 italic">{children}</div>
              </div>
            </blockquote>
          ),

          // Code
          code: ({ className, children, ...props }) => {
            const isBlock = className?.includes('language-')
            if (isBlock) {
              return <CodeBlock className={className} {...props}>{children}</CodeBlock>
            }
            return <InlineCode>{children}</InlineCode>
          },
          pre: ({ children }) => <>{children}</>,

          // Tables
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-surface border-b border-border">{children}</thead>,
          tbody: ({ children }) => <tbody className="divide-y divide-border">{children}</tbody>,
          tr: ({ children }) => <tr className="hover:bg-card-hover transition-colors">{children}</tr>,
          th: ({ children }) => (
            <th className="px-4 py-3 text-left font-semibold text-foreground whitespace-nowrap">{children}</th>
          ),
          td: ({ children }) => <td className="px-4 py-3 text-foreground/80">{children}</td>,

          // Horizontal rule
          hr: () => <hr className="my-8 border-border" />,

          // Images
          img: ({ src, alt }) => (
            <figure className="my-6">
              <img 
                src={src} 
                alt={alt || ''} 
                className="rounded-xl border border-border max-w-full h-auto"
              />
              {alt && (
                <figcaption className="mt-2 text-center text-sm text-foreground-muted italic">
                  {alt}
                </figcaption>
              )}
            </figure>
          ),

          // Strong/Bold
          strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,

          // Emphasis/Italic
          em: ({ children }) => <em className="italic text-foreground/90">{children}</em>,

          // Strikethrough
          del: ({ children }) => <del className="text-foreground-muted line-through">{children}</del>,
        }}
      >
        {processedContent}
      </ReactMarkdown>

      {/* Syntax highlighting styles */}
      <style jsx global>{`
        /* GitHub Dark Theme for code blocks */
        .hljs {
          color: #c9d1d9;
          background: #0d1117;
        }
        .hljs-doctag,
        .hljs-keyword,
        .hljs-meta .hljs-keyword,
        .hljs-template-tag,
        .hljs-template-variable,
        .hljs-type,
        .hljs-variable.language_ {
          color: #ff7b72;
        }
        .hljs-title,
        .hljs-title.class_,
        .hljs-title.class_.inherited__,
        .hljs-title.function_ {
          color: #d2a8ff;
        }
        .hljs-attr,
        .hljs-attribute,
        .hljs-literal,
        .hljs-meta,
        .hljs-number,
        .hljs-operator,
        .hljs-variable,
        .hljs-selector-attr,
        .hljs-selector-class,
        .hljs-selector-id {
          color: #79c0ff;
        }
        .hljs-regexp,
        .hljs-string,
        .hljs-meta .hljs-string {
          color: #a5d6ff;
        }
        .hljs-built_in,
        .hljs-symbol {
          color: #ffa657;
        }
        .hljs-comment,
        .hljs-code,
        .hljs-formula {
          color: #8b949e;
        }
        .hljs-name,
        .hljs-quote,
        .hljs-selector-tag,
        .hljs-selector-pseudo {
          color: #7ee787;
        }
        .hljs-subst {
          color: #c9d1d9;
        }
        .hljs-section {
          color: #1f6feb;
          font-weight: bold;
        }
        .hljs-bullet {
          color: #f2cc60;
        }
        .hljs-emphasis {
          color: #c9d1d9;
          font-style: italic;
        }
        .hljs-strong {
          color: #c9d1d9;
          font-weight: bold;
        }
        .hljs-addition {
          color: #aff5b4;
          background-color: #033a16;
        }
        .hljs-deletion {
          color: #ffdcd7;
          background-color: #67060c;
        }

        /* Line numbers */
        .hljs-ln-numbers {
          user-select: none;
          text-align: right;
          color: #6e7681;
          border-right: 1px solid #30363d;
          padding-right: 12px !important;
        }
        .hljs-ln-code {
          padding-left: 12px !important;
        }
      `}</style>
    </div>
  )
}

export { Callout, CollapsibleSection }
