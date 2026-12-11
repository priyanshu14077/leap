import ReactMarkdown from "react-markdown";

/** Model text as Markdown. Raw HTML is never rendered; links must be https and open safely. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2 text-[14px] leading-[22px] text-ink [&_code]:rounded-[3px] [&_code]:bg-surface [&_code]:px-1 [&_code]:font-mono [&_code]:text-[12px] [&_li]:ml-4 [&_ol]:list-decimal [&_strong]:font-semibold [&_ul]:list-disc">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href, children }) =>
            href && /^https:\/\//i.test(href) ? (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-strong underline underline-offset-2">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          img: () => null,
          h1: ({ children }) => <p className="font-semibold">{children}</p>,
          h2: ({ children }) => <p className="font-semibold">{children}</p>,
          h3: ({ children }) => <p className="font-semibold">{children}</p>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
