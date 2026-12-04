import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { extractLinksFromSafeHtml, renderSafeHtml } from "../src/web/themes/_safe-html";

function renderToHtml(node: React.ReactNode): string {
  return renderToStaticMarkup(React.createElement(React.Fragment, null, node));
}

describe("safe-html renderer", () => {
  it("renders allowlisted HTML tags safely (case-insensitive)", () => {
    const input =
      "<B>Bold</B> <strong>Strong</strong> <i>Italic</i> <em>Em</em> <u>U</u> <s>S</s> " +
      "<small>Small</small> <code>Code</code> <mark>Mark</mark><span>Span</span><BR>" +
      "<p>Paragraph</p><UL><LI>One</LI><LI>Two</LI></UL><ol><li>First</li></ol>";
    const html = renderToHtml(renderSafeHtml(input));

    expect(html).toContain("<b>Bold</b>");
    expect(html).toContain("<strong>Strong</strong>");
    expect(html).toContain("<i>Italic</i>");
    expect(html).toContain("<em>Em</em>");
    expect(html).toContain("<u>U</u>");
    expect(html).toContain("<s>S</s>");
    expect(html).toContain("<small");
    expect(html).toContain(">Small</small>");
    expect(html).toContain("<code");
    expect(html).toContain(">Code</code>");
    expect(html).toContain("<mark");
    expect(html).toContain(">Mark</mark>");
    expect(html).toContain("<span>Span</span>");
    expect(html).toContain("<br/>");
    expect(html).toContain("<p");
    expect(html).toContain("<ul");
    expect(html).toContain("<li>One</li><li>Two</li>");
    expect(html).toContain("<ol");
    expect(html).toContain("<li>First</li>");
  });

  it("renders safe http/https links with target=_blank and rel=noopener noreferrer while stripping extra attributes", () => {
    const html = renderToHtml(
      renderSafeHtml(
        '<a href="https://example.com/date" onclick="alert(1)" style="color:red" class="evil">Visit</a>',
      ),
    );

    expect(html).toContain('<a href="https://example.com/date"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain(">Visit</a>");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("style=");
    expect(html).not.toContain("evil");
  });

  it("auto-links bare http/https URLs outside anchor tags and labels Google Maps URLs", () => {
    const html = renderToHtml(
      renderSafeHtml("Lokasi: https://maps.app.goo.gl/abc123 dan menu https://example.com/menu."),
    );

    expect(html).toContain('href="https://maps.app.goo.gl/abc123"');
    expect(html).toContain(">Lihat di Google Maps</a>");
    expect(html).toContain('href="https://example.com/menu"');
    expect(html).toContain(">https://example.com/menu</a>");
    expect(html.endsWith(".")).toBe(true);
  });

  it("decodes common HTML entities without re-parsing escaped tags", () => {
    const html = renderToHtml(renderSafeHtml("A &amp; B &lt;script&gt; &quot;hi&quot; &#39;yo&#39;&nbsp;!"));

    expect(html).toContain("A &amp; B &lt;script&gt; &quot;hi&quot; &#x27;yo&#x27;\u00A0!");
    expect(html).not.toContain("<script>");
  });

  it("preserves plain text comparisons containing < or >", () => {
    const html = renderToHtml(renderSafeHtml("3 < 5 and 10 > 2"));
    expect(html).toBe("3 &lt; 5 and 10 &gt; 2");
  });

  it("blocks XSS payloads: script, style, img onerror, iframe, svg, and event handlers", () => {
    const xss =
      '<script>alert(1)</script>' +
      '<SCRIPT src="https://evil.test/x.js">steal()</SCRIPT>' +
      '<style>body{display:none}</style>' +
      '<img src=x onerror=alert(1)>' +
      '<img src="x" onerror="alert(\'a>b\')">' +
      '<iframe src="https://evil.test">frame-body</iframe>' +
      '<svg onload="alert(1)"><circle cx="5"></circle></svg>' +
      '<b onclick="alert(1)" onmouseover="alert(2)" style="color:red">SafeText</b>';

    const html = renderToHtml(renderSafeHtml(xss));

    expect(html).not.toContain("<script");
    expect(html).not.toContain("alert(");
    expect(html).not.toContain("steal()");
    expect(html).not.toContain("<style");
    expect(html).not.toContain("display:none");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("<svg");
    expect(html).not.toContain("onload");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("onmouseover");
    expect(html).not.toContain("style=");
    expect(html).toContain("<b>SafeText</b>");
  });

  it("neutralizes javascript:, data:, vbscript:, and entity-obfuscated unsafe anchor hrefs", () => {
    const input =
      '<a href="javascript:alert(1)">JS</a> | ' +
      '<a href="  JAVASCRIPT:alert(1)">JSUpper</a> | ' +
      '<a href="javascript&#58;alert(1)">JSEntity</a> | ' +
      '<a href="data:text/html,<script>alert(1)</script>">Data</a> | ' +
      '<a href="vbscript:msgbox(1)">VB</a> | ' +
      "<a>NoHref</a>";

    const html = renderToHtml(renderSafeHtml(input));

    expect(html).not.toContain("<a");
    expect(html).not.toContain("href=");
    expect(html).toContain("JS | JSUpper | JSEntity | Data | VB | NoHref");
  });

  it("applies explicit dark text class (text-[#1E1B4B]) on <code> in default light mode", () => {
    const html = renderToHtml(renderSafeHtml("<code>light-code</code>"));

    expect(html).toContain("<code");
    expect(html).toContain("text-[#1E1B4B]");
    expect(html).toContain(">light-code</code>");
  });

  it("renders high-contrast amber classes for links, code, and mark when tone='dark'", () => {
    const html = renderToHtml(
      renderSafeHtml(
        '<a href="https://example.com/cinema">Jadwal</a> <code>19:30</code> <mark>VIP</mark>',
        { tone: "dark" },
      ),
    );

    expect(html).toContain("text-amber-300");
    expect(html).toContain("text-amber-200");
    expect(html).toContain("bg-amber-300");
    expect(html).toContain("text-[#0B1020]");
  });
});

describe("extractLinksFromSafeHtml", () => {
  it("extracts explicit anchor links and trims trailing <br> from button body", () => {
    const result = extractLinksFromSafeHtml(
      'Tempat cozy <b>banget</b><br><br><a href="https://maps.app.goo.gl/xyz">Lihat lokasi</a>',
    );

    expect(result.links).toEqual([
      { href: "https://maps.app.goo.gl/xyz", label: "Lihat lokasi" },
    ]);
    expect(result.hasBodyContent).toBe(true);
    const bodyHtml = renderToHtml(result.nodesWithoutLinks);
    expect(bodyHtml).toBe("Tempat cozy <b>banget</b>");
    expect(bodyHtml).not.toContain("<a");
    expect(bodyHtml).not.toContain("<br");
  });

  it("extracts bare Google Maps URL with 'Lihat di Google Maps' label and preserves middle <br>", () => {
    const result = extractLinksFromSafeHtml(
      "Kopi enak<br>Parkir luas<br>https://maps.app.goo.gl/abc",
    );

    expect(result.links).toEqual([
      { href: "https://maps.app.goo.gl/abc", label: "Lihat di Google Maps" },
    ]);
    expect(result.hasBodyContent).toBe(true);
    expect(renderToHtml(result.nodesWithoutLinks)).toBe("Kopi enak<br/>Parkir luas");
  });

  it("falls back to 'Buka tautan' when anchor has empty label and marks hasBodyContent=false when no body remains", () => {
    const result = extractLinksFromSafeHtml('<a href="https://example.com/menu">   </a>');

    expect(result.links).toEqual([
      { href: "https://example.com/menu", label: "Buka tautan" },
    ]);
    expect(result.hasBodyContent).toBe(false);
    expect(result.nodesWithoutLinks).toBeNull();
  });

  it("removes empty <p> wrappers that only contained links", () => {
    const result = extractLinksFromSafeHtml(
      '<p>Coffee &amp; pastry</p><p><a href="https://example.com/menu">Cek menu</a></p><p><a href="https://maps.google.com/?q=cafe">Peta</a></p>',
    );

    expect(result.links).toEqual([
      { href: "https://example.com/menu", label: "Cek menu" },
      { href: "https://maps.google.com/?q=cafe", label: "Peta" },
    ]);
    expect(result.hasBodyContent).toBe(true);
    const bodyHtml = renderToHtml(result.nodesWithoutLinks);
    expect(bodyHtml).toBe('<span class="block">Coffee &amp; pastry</span>');
  });

  it("does not extract unsafe javascript: links and keeps their text inside button safely", () => {
    const result = extractLinksFromSafeHtml('<a href="javascript:alert(1)">Klik aman</a>');

    expect(result.links).toEqual([]);
    expect(result.hasBodyContent).toBe(true);
    expect(renderToHtml(result.nodesWithoutLinks)).toBe("Klik aman");
  });

  it("applies dark mode amber classes inside nodesWithoutLinks when tone='dark'", () => {
    const result = extractLinksFromSafeHtml(
      'Paket <code>IMAX</code> <mark>Promo</mark> <a href="https://example.com/tickets">Beli</a>',
      { tone: "dark" },
    );

    expect(result.links).toEqual([{ href: "https://example.com/tickets", label: "Beli" }]);
    expect(result.hasBodyContent).toBe(true);
    const bodyHtml = renderToHtml(result.nodesWithoutLinks);
    expect(bodyHtml).toContain("text-amber-200");
    expect(bodyHtml).toContain("bg-amber-300");
    expect(bodyHtml).toContain("text-[#0B1020]");
    expect(bodyHtml).not.toContain("<a");
  });
});
