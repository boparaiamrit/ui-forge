import * as React from 'react';
import { parseInlineMarkdown, parseMarkdown, type MdInlineNode } from '@ui-forge/contracts';

export interface MarkdownViewProps {
  content: string;
  className?: string;
}

function renderInlines(nodes: readonly MdInlineNode[]): React.ReactNode {
  return nodes.map((node, idx) => {
    if (node.type === 'strong') return <strong key={idx} className="font-semibold text-foreground">{node.value}</strong>;
    if (node.type === 'em') return <em key={idx} className="italic">{node.value}</em>;
    if (node.type === 'code') {
      return (
        <code key={idx} className="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
          {node.value}
        </code>
      );
    }
    if (node.type === 'link') {
      return (
        <a
          key={idx}
          href={node.href}
          target={node.href.startsWith('http') ? '_blank' : undefined}
          rel={node.href.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="font-medium text-primary underline underline-offset-2"
        >
          {node.label}
        </a>
      );
    }
    return <React.Fragment key={idx}>{node.value}</React.Fragment>;
  });
}

export function MarkdownView({ content, className = '' }: MarkdownViewProps) {
  const blocks = React.useMemo(() => parseMarkdown(content), [content]);

  return (
    <div data-slot="markdown-view" className={`space-y-2.5 text-xs leading-relaxed text-foreground ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) return <h2 key={idx} className="text-base font-bold">{renderInlines(block.inlines)}</h2>;
          if (block.level === 2) return <h3 key={idx} className="text-sm font-semibold">{renderInlines(block.inlines)}</h3>;
          return <h4 key={idx} className="text-xs font-semibold uppercase tracking-wide text-primary">{renderInlines(block.inlines)}</h4>;
        }
        if (block.type === 'paragraph') return <p key={idx} className="text-muted-foreground">{renderInlines(block.inlines)}</p>;
        if (block.type === 'quote') {
          return (
            <blockquote key={idx} className="border-s-2 border-primary bg-primary/5 px-3 py-1.5 text-xs text-foreground rounded-e">
              {renderInlines(block.inlines)}
            </blockquote>
          );
        }
        if (block.type === 'code') {
          return (
            <pre key={idx} className="overflow-x-auto rounded-md border border-border bg-surface-muted p-2.5 font-mono text-[11px] text-foreground">
              <code>{block.value}</code>
            </pre>
          );
        }
        if (block.type === 'list') {
          const Tag = block.ordered ? 'ol' : 'ul';
          return (
            <Tag key={idx} className={`${block.ordered ? 'list-decimal' : 'list-disc'} space-y-1 ps-5 text-muted-foreground`}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInlines(item)}</li>
              ))}
            </Tag>
          );
        }
        if (block.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-md border border-border">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-surface-muted/70 text-muted-foreground">
                  <tr className="border-b border-border">
                    {block.headers.map((h, hi) => (
                      <th key={hi} className="px-2.5 py-1.5 text-start font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {block.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-2.5 py-1.5 text-foreground">{renderInlines(parseInlineMarkdown(cell))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <hr key={idx} className="border-border" />;
      })}
    </div>
  );
}
