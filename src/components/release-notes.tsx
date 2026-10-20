import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function ReleaseNotes({ text, language, className }: { text: string; language: string; className?: string }) {
  return <div className={className} lang={language} data-notes-language={language}>
    <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{ h1: 'h3', h2: 'h3' }}>{text}</Markdown>
  </div>;
}
