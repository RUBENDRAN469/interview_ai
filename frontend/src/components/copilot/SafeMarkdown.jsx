import { parseSafeMarkdown } from '../../features/copilot/copilotHelpers'

function renderInlineTokens(tokens = []) {
  return tokens.map((token, idx) => {
    if (token.type === 'bold') {
      return (
        <strong key={idx} className="font-semibold text-[#F4F6FF]">
          {token.value}
        </strong>
      )
    }
    if (token.type === 'code') {
      return (
        <code
          key={idx}
          className="rounded bg-[#0B1020] px-1.5 py-0.5 font-mono text-[11px] text-[#32C5F4]"
        >
          {token.value}
        </code>
      )
    }
    return <span key={idx}>{token.value}</span>
  })
}

export function SafeMarkdown({ content }) {
  const blocks = parseSafeMarkdown(content)

  if (blocks.length === 0) {
    return null
  }

  return (
    <div className="space-y-2.5 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const sizeClass =
            block.level === 1
              ? 'text-sm font-bold text-[#F4F6FF] sm:text-base'
              : 'text-xs font-semibold uppercase tracking-wide text-[#32C5F4]'
          return (
            <h4 key={index} className={sizeClass}>
              {renderInlineTokens(block.tokens)}
            </h4>
          )
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-[#8157F5] bg-[#0B1020]/60 py-1.5 pl-3 text-xs text-[#9BA7C0]"
            >
              {renderInlineTokens(block.tokens)}
            </blockquote>
          )
        }

        if (block.type === 'codeblock') {
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-xl border border-[#F4F6FF]/10 bg-[#0B1020] p-3 font-mono text-[11px] leading-relaxed text-[#32C5F4]"
            >
              <code>{block.code}</code>
            </pre>
          )
        }

        if (block.type === 'ul') {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5 text-xs sm:text-sm">
              {block.items.map((itemTokens, i) => (
                <li key={i}>{renderInlineTokens(itemTokens)}</li>
              ))}
            </ul>
          )
        }

        if (block.type === 'ol') {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5 text-xs sm:text-sm">
              {block.items.map((itemTokens, i) => (
                <li key={i}>{renderInlineTokens(itemTokens)}</li>
              ))}
            </ol>
          )
        }

        return <p key={index}>{renderInlineTokens(block.tokens)}</p>
      })}
    </div>
  )
}
