'use client';

// The body of a blog post, written like Medium: select text for the format
// bar (bold, italic, link, headings, quote, code), press + on an empty line
// for images and blocks, and Markdown shortcuts work as you type (## , - ,
// 1. , > , ```, ---). Images upload to the app's storage (the same upload the
// media library uses, without saving them to a workspace) and need alt text.
// The document is stored as TipTap JSON and drawn by the landing site.
import React, { FC, useCallback, useMemo, useRef, useState } from 'react';
import {
  Editor,
  EditorContent,
  Node,
  NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  useEditor,
} from '@tiptap/react';
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { Icon, IconName, cn } from './ui';
import { BlogImage, BlogNode } from './admin.api';

// Uploads one image and reads its size; the URL is the storage's public one
export const useBlogImageUpload = () => {
  const fetch = useFetch();
  return useCallback(async (file: File): Promise<BlogImage> => {
    if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG, WebP or GIF).');
    const form = new FormData();
    form.append('file', file, file.name);
    form.append('preventSave', 'true');
    const res = await fetch('/media/upload-simple', { method: 'POST', body: form });
    if (!res.ok) throw new Error('The image didn’t upload. Try again.');
    const { path } = await res.json();
    const size = await new Promise<{ width?: number; height?: number }>((resolve) => {
      const img = new window.Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({});
      img.src = path;
    });
    return { url: path, alt: '', ...size };
  }, []);
};

// ── Image block: the picture, its caption, and the alt text search and
// screen readers use ──────────────────────────────────────────────────────
const ImageView: FC<NodeViewProps> = ({ node, updateAttributes, deleteNode, selected }) => {
  const { src, alt, caption } = node.attrs as { src: string; alt: string; caption: string };
  return (
    <NodeViewWrapper as="figure" className="tdw-blog-figure" data-drag-handle="" contentEditable={false}>
      <div className={cn('relative overflow-hidden rounded-[10px] outline outline-2 outline-offset-2', selected ? 'outline-adm-ring' : alt ? 'outline-transparent' : 'outline-[#d97706]/60')}>
        <img src={src} alt={alt} className="block w-full" draggable={false} />
        <span className="absolute end-[8px] top-[8px] flex gap-[4px]">
          <button type="button" onClick={deleteNode} className="inline-flex h-[28px] items-center gap-[4px] rounded-[6px] bg-black/60 px-[8px] text-[12px] text-white backdrop-blur hover:bg-black/75">
            <Icon name="trash-2" size={13} /> Remove
          </button>
        </span>
      </div>
      <input
        value={caption}
        onChange={(e) => updateAttributes({ caption: e.target.value })}
        placeholder="Caption (optional)"
        aria-label="Caption"
        dir="auto"
        className="tdw-blog-caption"
      />
      <label className={cn('tdw-blog-alt', !alt && 'is-missing')}>
        <Icon name={alt ? 'eye' : 'triangle-alert'} size={13} />
        <input
          value={alt}
          onChange={(e) => updateAttributes({ alt: e.target.value })}
          placeholder="Alt text: describe the image for search and screen readers"
          aria-label="Alt text"
          dir="auto"
        />
      </label>
    </NodeViewWrapper>
  );
};

const BlogImageNode = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      caption: { default: '' },
      width: { default: null },
      height: { default: null },
    };
  },
  parseHTML() {
    // Pasted images keep only https sources; data: images are dropped
    return [
      {
        tag: 'img[src]',
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute('src') || '';
          return /^https:\/\//.test(src) ? { src, alt: (el as HTMLElement).getAttribute('alt') || '' } : false;
        },
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['figure', ['img', mergeAttributes({ src: HTMLAttributes.src, alt: HTMLAttributes.alt })]];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});

// ── Menus ───────────────────────────────────────────────────────────────────
const BarButton: FC<{ icon: IconName; label: string; active?: boolean; onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={active}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={cn('inline-flex size-[30px] items-center justify-center rounded-[6px] text-[#f5f1e8] hover:bg-white/15', active && 'bg-white/20 text-white')}
  >
    <Icon name={icon} size={15} />
  </button>
);

const FormatBar: FC<{ editor: Editor }> = ({ editor }) => {
  const [link, setLink] = useState<string | null>(null);
  const applyLink = () => {
    const href = (link || '').trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href) chain.unsetLink().run();
    // same rule as the server: a Tidlly page (/pricing), a full link or mailto
    else chain.setLink({ href: /^(https?:|mailto:|\/(?![/\\]))/.test(href) ? href : `https://${href.replace(/^[/\\]+/, '')}` }).run();
    setLink(null);
  };
  return (
    <div className="lbox flex items-center gap-[2px] rounded-[10px] bg-[#1f2624] p-[4px] shadow-lg">
      {link !== null ? (
        <form
          className="flex items-center gap-[4px]"
          onSubmit={(e) => {
            e.preventDefault();
            applyLink();
          }}
        >
          <input
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setLink(null)}
            placeholder="Paste a link, or /pricing for a Tidlly page"
            className="h-[30px] w-[280px] rounded-[6px] bg-white/10 px-[8px] text-[13px] text-white outline-none placeholder:text-white/50"
          />
          <BarButton icon="check" label="Apply link" onClick={applyLink} />
        </form>
      ) : (
        <>
          <BarButton icon="bold" label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} />
          <BarButton icon="italic" label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} />
          <BarButton icon="link" label="Link" active={editor.isActive('link')} onClick={() => setLink(editor.getAttributes('link').href || '')} />
          <span className="mx-[3px] h-[18px] w-px bg-white/20" />
          <BarButton icon="heading" label="Heading" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
          <button
            type="button"
            title="Subheading"
            aria-label="Subheading"
            aria-pressed={editor.isActive('heading', { level: 3 })}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={cn('inline-flex h-[30px] items-center justify-center rounded-[6px] px-[6px] text-[12px] font-semibold text-[#f5f1e8] hover:bg-white/15', editor.isActive('heading', { level: 3 }) && 'bg-white/20')}
          >
            H3
          </button>
          <BarButton icon="quote" label="Quote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
          <BarButton icon="code" label="Code" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} />
        </>
      )}
    </div>
  );
};

const INSERTS: { icon: IconName; label: string; hint: string; run: (e: Editor) => void }[] = [
  { icon: 'heading', label: 'Heading', hint: '##', run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { icon: 'list', label: 'Bulleted list', hint: '-', run: (e) => e.chain().focus().toggleBulletList().run() },
  { icon: 'hash', label: 'Numbered list', hint: '1.', run: (e) => e.chain().focus().toggleOrderedList().run() },
  { icon: 'quote', label: 'Quote', hint: '>', run: (e) => e.chain().focus().setBlockquote().run() },
  { icon: 'terminal', label: 'Code block', hint: '```', run: (e) => e.chain().focus().setCodeBlock().run() },
  { icon: 'minus', label: 'Divider', hint: '---', run: (e) => e.chain().focus().setHorizontalRule().run() },
];

const InsertMenu: FC<{ editor: Editor; onImage: () => void }> = ({ editor, onImage }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="lbox flex items-start gap-[8px]">
      <button
        type="button"
        aria-label={open ? 'Close' : 'Add an image or block'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn('inline-flex size-[30px] items-center justify-center rounded-full border border-[#c9c1b0] bg-[#faf6ee] text-[#5b564c] transition-transform hover:border-[#8a8477] hover:text-[#0c1415]', open && 'rotate-45')}
      >
        <Icon name="plus" size={16} />
      </button>
      {open ? (
        <div className="grid min-w-[210px] gap-[1px] rounded-[10px] border border-[#e3dccb] bg-white p-[4px] shadow-lg">
          <InsertRow icon="image" label="Image" hint="or paste / drop" onClick={() => { setOpen(false); onImage(); }} />
          {INSERTS.map((i) => (
            <InsertRow key={i.label} icon={i.icon} label={i.label} hint={i.hint} onClick={() => { setOpen(false); i.run(editor); }} />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const InsertRow: FC<{ icon: IconName; label: string; hint: string; onClick: () => void }> = ({ icon, label, hint, onClick }) => (
  <button type="button" onClick={onClick} className="flex h-[32px] items-center gap-[10px] rounded-[6px] px-[8px] text-start text-[13px] text-[#0c1415] hover:bg-[#f3eee3]">
    <Icon name={icon} size={15} className="text-[#5b564c]" />
    <span className="flex-1">{label}</span>
    <span className="font-mono text-[11px] text-[#8a8477]">{hint}</span>
  </button>
);

// The format bar shows on a text selection, not on images or code blocks.
// Module-level so the menu plugin isn't re-registered on every render.
const showFormatBar = ({ editor, state }: { editor: Editor; state: Editor['state'] }) =>
  !state.selection.empty && !editor.isActive('image') && !editor.isActive('codeBlock');

export const BlogBodyEditor: FC<{
  value: BlogNode;
  onChange: (doc: BlogNode) => void;
  dir: 'ltr' | 'rtl';
  placeholder: string;
  shortHint: string;
}> = ({ value, onChange, dir, placeholder, shortHint }) => {
  const upload = useBlogImageUpload();
  const toast = useToaster();
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const hints = useRef({ placeholder, shortHint });
  hints.current = { placeholder, shortHint };

  const insertFiles = async (editor: Editor, files: File[], pos?: number) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return false;
    setUploading(true);
    try {
      for (const file of images) {
        const img = await upload(file);
        const content = { type: 'image', attrs: { src: img.url, alt: '', caption: '', width: img.width || null, height: img.height || null } };
        if (pos !== undefined) editor.chain().focus().insertContentAt(pos, content).run();
        else editor.chain().focus().insertContent(content).run();
      }
    } catch (e) {
      toast.show((e as Error).message, 'warning');
    } finally {
      setUploading(false);
    }
    return true;
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        underline: false,
        strike: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['http', 'https', 'mailto'] },
      }),
      // the long hint on an empty post, a short one on the line you're on; read
      // through a ref so switching the post's language changes them
      Placeholder.configure({ placeholder: ({ editor: e }) => (e.isEmpty ? hints.current.placeholder : hints.current.shortHint) }),
      BlogImageNode,
    ],
    content: value,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      // the direction comes from the canvas (langAttrs)
      attributes: { class: 'tdw-blog-prose' },
      handlePaste: (view, event) => {
        // a paste from Word or a page carries a picture of the text too: keep the text
        const types = Array.from(event.clipboardData?.types || []);
        if (types.includes('text/html') || types.includes('text/plain')) return false;
        const files = Array.from(event.clipboardData?.files || []);
        if (!files.length || !editorRef.current) return false;
        insertFiles(editorRef.current, files);
        return true;
      },
      handleDrop: (view, event) => {
        const files = Array.from((event as DragEvent).dataTransfer?.files || []);
        if (!files.length || !editorRef.current) return false;
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        insertFiles(editorRef.current, files, at?.pos);
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as BlogNode),
  });
  const editorRef = useRef<Editor | null>(null);
  editorRef.current = editor;
  const floating = useMemo(() => ({ placement: (dir === 'rtl' ? 'right' : 'left') as 'right' | 'left', offset: 12 }), [dir]);

  if (!editor) return <div className="tdw-blog-prose min-h-[240px]" />;

  return (
    <div className="relative">
      <BubbleMenu editor={editor} shouldShow={showFormatBar}>
        <FormatBar editor={editor} />
      </BubbleMenu>
      <FloatingMenu editor={editor} options={floating}>
        <InsertMenu editor={editor} onImage={() => picker.current?.click()} />
      </FloatingMenu>
      <EditorContent editor={editor} />
      <input
        ref={picker}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          if (files.length) insertFiles(editor, files);
        }}
      />
      {uploading ? (
        <p className="m-0 mt-[8px] inline-flex items-center gap-[6px] text-[13px] text-[#5b564c]">
          <Icon name="loader-circle" size={14} className="animate-spin" /> Uploading image…
        </p>
      ) : null}
    </div>
  );
};

// ── Reading the document: text, words, headings, images, links ─────────────
export const walkDoc = (node: BlogNode | undefined, visit: (n: BlogNode) => void) => {
  if (!node) return;
  visit(node);
  node.content?.forEach((c) => walkDoc(c, visit));
};

export const docText = (doc: BlogNode) => {
  const parts: string[] = [];
  walkDoc(doc, (n) => {
    if (n.type === 'text' && n.text) parts.push(n.text);
    else if (n.type !== 'text' && n.type !== 'doc') parts.push(' ');
  });
  return parts.join('').replace(/\s+/g, ' ').trim();
};

export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

export const emptyDoc = (): BlogNode => ({ type: 'doc', content: [{ type: 'paragraph' }] });
