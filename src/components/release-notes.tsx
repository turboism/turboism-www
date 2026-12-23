import { memo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const REMARK_PLUGINS = [remarkGfm];
const MARKDOWN_COMPONENTS: Components = { h1: 'h3', h2: 'h3' };

export const ReleaseNotes = memo(function ReleaseNotes({
  text,
  language,
  className,
}: {
  text: string;
  language: string;
  className?: string;
}) {
  return (
    <div className={className} lang={language} data-notes-language={language}>
      <Markdown remarkPlugins={REMARK_PLUGINS} skipHtml components={MARKDOWN_COMPONENTS}>
        {text}
      </Markdown>
    </div>
  );
});
