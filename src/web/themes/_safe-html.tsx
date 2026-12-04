import React from "react";

export type AllowedHtmlTag =
  | "b"
  | "strong"
  | "i"
  | "em"
  | "u"
  | "s"
  | "small"
  | "code"
  | "mark"
  | "br"
  | "p"
  | "ul"
  | "ol"
  | "li"
  | "span"
  | "a";

const ALLOWED_TAGS = new Set<string>([
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "small",
  "code",
  "mark",
  "br",
  "p",
  "ul",
  "ol",
  "li",
  "span",
  "a",
]);

const VOID_HTML_TAGS = new Set<string>([
  "br",
  "img",
  "hr",
  "input",
  "meta",
  "link",
  "area",
  "base",
  "col",
  "embed",
  "param",
  "source",
  "track",
  "wbr",
]);

const DROP_CONTENT_TAGS = new Set<string>(["script", "style"]);
const BLOCK_TAGS = new Set<string>(["p", "ul", "ol", "li"]);
const LIST_TAGS = new Set<string>(["ul", "ol"]);

const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00A0",
};

export function decodeHtmlEntities(input: string): string {
  if (!input.includes("&")) return input;
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, body: string) => {
    if (body[0] === "#") {
      const isHex = body[1]?.toLowerCase() === "x";
      const numStr = isHex ? body.slice(2) : body.slice(1);
      const code = Number.parseInt(numStr, isHex ? 16 : 10);
      if (
        Number.isNaN(code) ||
        code <= 0 ||
        code > 0x10ffff ||
        (code >= 0xd800 && code <= 0xdfff) ||
        (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
        code === 0x7f
      ) {
        return full;
      }
      return String.fromCodePoint(code);
    }
    const mapped = NAMED_ENTITIES[body.toLowerCase()];
    return mapped !== undefined ? mapped : full;
  });
}

export function isGoogleMapsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host === "maps.app.goo.gl") return true;
    if (host === "goo.gl" && path.startsWith("/maps")) return true;
    if (host.startsWith("maps.google.")) return true;
    if (/^([a-z0-9-]+\.)*google\.[a-z]{2,}(\.[a-z]{2,})?$/.test(host) && path.startsWith("/maps")) return true;
    return false;
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(rawHref: string | undefined): string | null {
  if (!rawHref) return null;
  if (/[\u0000-\u001F\u007F]/.test(rawHref)) return null;
  const trimmed = rawHref.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return trimmed;
  } catch {
    return null;
  }
}

type TextSegment = { type: "text"; value: string } | { type: "url"; value: string };

function splitTextWithUrls(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, start) });
    }
    let url = match[0];
    let trailing = "";
    while (
      /[.,!?;:]$/.test(url) ||
      (url.endsWith(")") && (url.match(/\(/g)?.length ?? 0) < (url.match(/\)/g)?.length ?? 0))
    ) {
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }
    if (url) segments.push({ type: "url", value: url });
    if (trailing) segments.push({ type: "text", value: trailing });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }
  return segments;
}

type Token =
  | { type: "text"; value: string }
  | { type: "open"; tag: string; attrs: Record<string, string>; selfClosing: boolean }
  | { type: "close"; tag: string };

function tokenizeHtml(html: string): Token[] {
  const tokens: Token[] = [];
  const len = html.length;
  let i = 0;

  const pushText = (value: string) => {
    if (!value) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === "text") prev.value += value;
    else tokens.push({ type: "text", value });
  };

  while (i < len) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      pushText(html.slice(i));
      break;
    }
    if (lt > i) {
      pushText(html.slice(i, lt));
    }

    // HTML comment <!-- ... -->
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }

    // DOCTYPE / processing instruction
    if (html[lt + 1] === "!" || html[lt + 1] === "?") {
      const end = html.indexOf(">", lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Closing tag </tag>
    if (html[lt + 1] === "/") {
      const match = /^<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>/.exec(html.slice(lt));
      if (!match) {
        // Check if malformed closing tag with attributes/garbage up to '>'
        const nameMatch = /^<\/([a-zA-Z][a-zA-Z0-9-]*)(?=[\s>])/.exec(html.slice(lt));
        if (nameMatch) {
          const end = html.indexOf(">", lt + 2);
          if (end !== -1) {
            tokens.push({ type: "close", tag: nameMatch[1].toLowerCase() });
            i = end + 1;
            continue;
          }
        }
        pushText("<");
        i = lt + 1;
        continue;
      }
      tokens.push({ type: "close", tag: match[1].toLowerCase() });
      i = lt + match[0].length;
      continue;
    }

    // Opening tag <tag ...>
    const openMatch = /^<([a-zA-Z][a-zA-Z0-9-]*)(?=[\s/>]|$)/.exec(html.slice(lt));
    if (!openMatch) {
      pushText("<");
      i = lt + 1;
      continue;
    }

    const tag = openMatch[1].toLowerCase();
    let cursor = lt + 1 + openMatch[1].length;
    const attrs: Record<string, string> = {};
    let selfClosing = false;
    let closed = false;

    while (cursor < len) {
      while (cursor < len && /\s/.test(html[cursor])) cursor++;
      if (cursor >= len) break;

      if (html[cursor] === ">") {
        closed = true;
        cursor++;
        break;
      }
      if (html[cursor] === "/" && html[cursor + 1] === ">") {
        selfClosing = true;
        closed = true;
        cursor += 2;
        break;
      }
      if (html[cursor] === "/") {
        cursor++;
        continue;
      }

      // Attribute name
      const attrStart = cursor;
      while (cursor < len && !/[\s=/>]/.test(html[cursor])) cursor++;
      const attrName = html.slice(attrStart, cursor).toLowerCase();

      while (cursor < len && /\s/.test(html[cursor])) cursor++;

      let attrValue = "";
      if (html[cursor] === "=") {
        cursor++;
        while (cursor < len && /\s/.test(html[cursor])) cursor++;
        const quote = html[cursor];
        if (quote === '"' || quote === "'") {
          cursor++;
          const valStart = cursor;
          while (cursor < len && html[cursor] !== quote) cursor++;
          attrValue = html.slice(valStart, cursor);
          if (cursor < len && html[cursor] === quote) cursor++;
        } else {
          const valStart = cursor;
          while (cursor < len && !/[\s>]/.test(html[cursor])) cursor++;
          attrValue = html.slice(valStart, cursor);
        }
      }

      if (attrName) {
        attrs[attrName] = decodeHtmlEntities(attrValue);
      }
    }

    if (!closed) {
      // Unclosed '<tag ...' without '>' -> treat as literal text so trailing content is not swallowed
      pushText("<");
      i = lt + 1;
      continue;
    }

    i = cursor;

    // Drop <script>...</script> and <style>...</style> content completely
    if (DROP_CONTENT_TAGS.has(tag)) {
      if (!selfClosing) {
        const closeRegex = new RegExp(`</${tag}\\s*>`, "i");
        const rest = html.slice(i);
        const closeMatch = closeRegex.exec(rest);
        i = closeMatch ? i + closeMatch.index + closeMatch[0].length : len;
      }
      continue;
    }

    tokens.push({
      type: "open",
      tag,
      attrs,
      selfClosing: selfClosing || VOID_HTML_TAGS.has(tag),
    });
  }

  return tokens;
}

type AstNode =
  | { type: "text"; value: string }
  | {
      type: "element";
      tag: AllowedHtmlTag;
      href?: string;
      isBareUrl?: boolean;
      children: AstNode[];
    };

interface StackFrame {
  tag: string;
  node: Extract<AstNode, { type: "element" }> | null;
}

function buildSafeAst(html: string): AstNode[] {
  const tokens = tokenizeHtml(html);
  const root: AstNode[] = [];
  const stack: StackFrame[] = [];

  const getCurrentChildren = (): AstNode[] => {
    for (let idx = stack.length - 1; idx >= 0; idx--) {
      if (stack[idx].node) return stack[idx].node!.children;
    }
    return root;
  };

  const getCurrentAllowedTag = (): AllowedHtmlTag | null => {
    for (let idx = stack.length - 1; idx >= 0; idx--) {
      if (stack[idx].node) return stack[idx].node!.tag;
    }
    return null;
  };

  const hasAnchorAncestor = (): boolean => {
    return stack.some((f) => f.node?.tag === "a");
  };

  const appendText = (raw: string) => {
    const decoded = decodeHtmlEntities(raw);
    if (!decoded) return;
    const parentTag = getCurrentAllowedTag();
    if (parentTag && LIST_TAGS.has(parentTag) && !decoded.trim()) {
      return;
    }
    const target = getCurrentChildren();
    if (hasAnchorAncestor()) {
      target.push({ type: "text", value: decoded });
      return;
    }
    for (const seg of splitTextWithUrls(decoded)) {
      if (seg.type === "url") {
        const safeUrl = isSafeHttpUrl(seg.value);
        if (safeUrl) {
          target.push({
            type: "element",
            tag: "a",
            href: safeUrl,
            isBareUrl: true,
            children: [
              {
                type: "text",
                value: isGoogleMapsUrl(safeUrl) ? "Lihat di Google Maps" : safeUrl,
              },
            ],
          });
        } else {
          target.push({ type: "text", value: seg.value });
        }
      } else if (seg.value) {
        target.push({ type: "text", value: seg.value });
      }
    }
  };

  for (const token of tokens) {
    if (token.type === "text") {
      appendText(token.value);
      continue;
    }

    if (token.type === "close") {
      for (let idx = stack.length - 1; idx >= 0; idx--) {
        if (stack[idx].tag === token.tag) {
          stack.length = idx;
          break;
        }
      }
      continue;
    }

    const { tag, attrs, selfClosing } = token;

    // Auto-close unclosed <li> before next <li>, and unclosed <p> before block tags
    if (tag === "li") {
      const top = stack[stack.length - 1];
      if (top && top.tag === "li") stack.pop();
    } else if (BLOCK_TAGS.has(tag)) {
      const top = stack[stack.length - 1];
      if (top && top.tag === "p") stack.pop();
    }

    if (!ALLOWED_TAGS.has(tag)) {
      if (!selfClosing) {
        stack.push({ tag, node: null });
      }
      continue;
    }

    const allowedTag = tag as AllowedHtmlTag;

    if (allowedTag === "br") {
      getCurrentChildren().push({ type: "element", tag: "br", children: [] });
      continue;
    }

    if (allowedTag === "a") {
      const safeHref = !hasAnchorAncestor() ? isSafeHttpUrl(attrs.href) : null;
      if (!safeHref) {
        // Unsafe or missing href: unwrap children as plain text without <a>
        if (!selfClosing) {
          stack.push({ tag: "a", node: null });
        }
        continue;
      }
      const anchorNode: Extract<AstNode, { type: "element" }> = {
        type: "element",
        tag: "a",
        href: safeHref,
        children: [],
      };
      getCurrentChildren().push(anchorNode);
      if (!selfClosing) {
        stack.push({ tag: "a", node: anchorNode });
      }
      continue;
    }

    const elNode: Extract<AstNode, { type: "element" }> = {
      type: "element",
      tag: allowedTag,
      children: [],
    };
    getCurrentChildren().push(elNode);
    if (!selfClosing) {
      stack.push({ tag: allowedTag, node: elNode });
    }
  }

  return root;
}

function extractPlainText(nodes: AstNode[]): string {
  let out = "";
  for (const node of nodes) {
    if (node.type === "text") out += node.value;
    else if (node.tag === "br") out += " ";
    else out += extractPlainText(node.children);
  }
  return out;
}

function hasVisibleContent(nodes: AstNode[]): boolean {
  for (const node of nodes) {
    if (node.type === "text") {
      if (node.value.trim().length > 0) return true;
    } else if (node.tag !== "br" && hasVisibleContent(node.children)) {
      return true;
    }
  }
  return false;
}

function trimEdgeBreaksAndWhitespace(nodes: AstNode[]): AstNode[] {
  const result = [...nodes];

  const isEdgeEmpty = (node: AstNode): boolean => {
    if (node.type === "text") return node.value.trim().length === 0;
    if (node.tag === "br") return true;
    return !hasVisibleContent(node.children);
  };

  while (result.length > 0 && isEdgeEmpty(result[0])) {
    result.shift();
  }
  while (result.length > 0 && isEdgeEmpty(result[result.length - 1])) {
    result.pop();
  }

  if (result.length > 0) {
    const first = result[0];
    if (first.type === "text") {
      result[0] = { type: "text", value: first.value.replace(/^\s+/, "") };
    } else if (first.children.length > 0) {
      result[0] = { ...first, children: trimEdgeBreaksAndWhitespace(first.children) };
    }

    const lastIdx = result.length - 1;
    const last = result[lastIdx];
    if (last.type === "text") {
      result[lastIdx] = { type: "text", value: last.value.replace(/\s+$/, "") };
    } else if (last.children.length > 0) {
      result[lastIdx] = { ...last, children: trimEdgeBreaksAndWhitespace(last.children) };
    }
  }

  return result.filter((n) => !(n.type === "text" && n.value === ""));
}

export interface SafeHtmlOptions {
  tone?: "light" | "dark";
  anchorClassName?: string;
  codeClassName?: string;
  markClassName?: string;
}

interface RenderAstOptions extends SafeHtmlOptions {
  insideButton?: boolean;
}

const LIGHT_ANCHOR_CLASS =
  "font-bold text-indigo-800 underline hover:text-pink-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-indigo-700 [overflow-wrap:anywhere]";
const DARK_ANCHOR_CLASS =
  "font-bold text-amber-300 underline hover:text-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 [overflow-wrap:anywhere]";

const LIGHT_CODE_CLASS =
  "rounded-sm border border-[#1E1B4B]/20 bg-[#FEF9EF] px-1 py-0.5 font-mono text-[0.9em] text-[#1E1B4B]";
const DARK_CODE_CLASS =
  "rounded-sm border border-amber-400/30 bg-[#0B1020] px-1 py-0.5 font-mono text-[0.9em] text-amber-200";

const LIGHT_MARK_CLASS = "bg-amber-200 px-0.5 text-[#1E1B4B]";
const DARK_MARK_CLASS = "bg-amber-300 px-0.5 text-[#0B1020]";

function renderAstNode(node: AstNode, index: number, options: RenderAstOptions): React.ReactNode {
  if (node.type === "text") {
    return <React.Fragment key={index}>{node.value}</React.Fragment>;
  }

  if (node.tag === "br") {
    return <br key={index} />;
  }

  const children = renderAstNodes(node.children, options);
  const isDark = options.tone === "dark";

  if (node.tag === "a" && node.href) {
    const anchorClass = options.anchorClassName ?? (isDark ? DARK_ANCHOR_CLASS : LIGHT_ANCHOR_CLASS);
    return (
      <a
        key={index}
        href={node.href}
        target="_blank"
        rel="noopener noreferrer"
        className={anchorClass}
      >
        {children}
      </a>
    );
  }

  // Inside <button>, block elements (<p>, <ul>, <ol>, <li>) are not valid phrasing content;
  // render them as block-level <span> wrappers so button HTML stays valid.
  if (options.insideButton && BLOCK_TAGS.has(node.tag)) {
    if (node.tag === "li") {
      return (
        <span key={index} className="block pl-3">
          • {children}
        </span>
      );
    }
    return (
      <span key={index} className="block">
        {children}
      </span>
    );
  }

  switch (node.tag) {
    case "ul":
      return (
        <ul key={index} className="my-1 list-disc space-y-0.5 pl-5">
          {children}
        </ul>
      );
    case "ol":
      return (
        <ol key={index} className="my-1 list-decimal space-y-0.5 pl-5">
          {children}
        </ol>
      );
    case "p":
      return (
        <p key={index} className="my-1 first:mt-0 last:mb-0">
          {children}
        </p>
      );
    case "code":
      return (
        <code
          key={index}
          className={options.codeClassName ?? (isDark ? DARK_CODE_CLASS : LIGHT_CODE_CLASS)}
        >
          {children}
        </code>
      );
    case "mark":
      return (
        <mark
          key={index}
          className={options.markClassName ?? (isDark ? DARK_MARK_CLASS : LIGHT_MARK_CLASS)}
        >
          {children}
        </mark>
      );
    case "small":
      return (
        <small key={index} className="text-[0.85em]">
          {children}
        </small>
      );
    default: {
      const Tag = node.tag;
      return <Tag key={index}>{children}</Tag>;
    }
  }
}

function renderAstNodes(nodes: AstNode[], options: RenderAstOptions = {}): React.ReactNode {
  return nodes.map((node, index) => renderAstNode(node, index, options));
}

export interface ExtractedLink {
  href: string;
  label: string;
}

export interface SafeHtmlExtractionResult {
  nodesWithoutLinks: React.ReactNode;
  hasBodyContent: boolean;
  links: ExtractedLink[];
}

export function renderSafeHtml(html: string, options?: SafeHtmlOptions): React.ReactNode {
  if (!html) return null;
  const ast = buildSafeAst(html);
  return renderAstNodes(ast, options);
}

export function extractLinksFromSafeHtml(
  html: string,
  options?: SafeHtmlOptions,
): SafeHtmlExtractionResult {
  if (!html) {
    return { nodesWithoutLinks: null, hasBodyContent: false, links: [] };
  }

  const ast = buildSafeAst(html);
  const links: ExtractedLink[] = [];

  const stripLinks = (nodes: AstNode[]): AstNode[] => {
    const out: AstNode[] = [];
    for (const node of nodes) {
      if (node.type === "text") {
        out.push(node);
        continue;
      }
      if (node.tag === "a" && node.href) {
        const anchorText = extractPlainText(node.children).trim();
        const label = node.isBareUrl
          ? isGoogleMapsUrl(node.href)
            ? "Lihat di Google Maps"
            : node.href
          : anchorText || "Buka tautan";
        links.push({ href: node.href, label });
        continue;
      }
      if (node.tag === "br") {
        out.push(node);
        continue;
      }
      const nextChildren = stripLinks(node.children);
      if (hasVisibleContent(nextChildren)) {
        out.push({ ...node, children: nextChildren });
      }
    }
    return out;
  };

  const stripped = stripLinks(ast);
  const trimmedAst = trimEdgeBreaksAndWhitespace(stripped);
  const hasBodyContent = hasVisibleContent(trimmedAst);

  return {
    nodesWithoutLinks: hasBodyContent
      ? renderAstNodes(trimmedAst, { ...options, insideButton: true })
      : null,
    hasBodyContent,
    links,
  };
}
