function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function textToMjml(text = "") {
  return escapeHtml(text).replace(/\n/g, "<br/>");
}

function normalizeLinkUrl(url = "") {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (/^(javascript|data):/i.test(raw)) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return raw;
  return `https://${raw}`;
}

function richTextToMjml(text = "") {
  const source = String(text || "");
  const pattern = /\[([^@\]\n]+?)@([^\]\s]+?)\]/g;
  let cursor = 0;
  let html = "";

  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0;
    html += escapeHtml(source.slice(cursor, index)).replace(/\n/g, "<br/>");

    const label = escapeHtml((match[1] || "").trim());
    const linkUrl = normalizeLinkUrl(match[2] || "");
    if (label && linkUrl) {
      html += `<a href="${escapeHtml(linkUrl)}" style="color:#2563eb;text-decoration:underline;">${label}</a>`;
    } else {
      html += escapeHtml(match[0]);
    }

    cursor = index + match[0].length;
  }

  html += escapeHtml(source.slice(cursor)).replace(/\n/g, "<br/>");
  return html;
}

function isWrappedImagePlacement(value = "") {
  return value === "left" || value === "right";
}

function bodyWithInlineImage(bodyHtml, hasImage, imagePlacement, imageUrl, imageAlt) {
  if (!hasImage || !isWrappedImagePlacement(imagePlacement)) {
    return bodyHtml;
  }

  const align = imagePlacement === "right" ? "right" : "left";
  const margin =
    imagePlacement === "right"
      ? "margin:0 0 10px 14px;"
      : "margin:0 14px 10px 0;";

  return `
    <img
      src="${imageUrl}"
      alt="${imageAlt}"
      align="${align}"
      hspace="0"
      vspace="0"
      style="width:45%;max-width:260px;height:auto;border-radius:10px;display:block;${margin}"
    />
    ${bodyHtml}
  `;
}

function blockMjml(block, index) {
  const rawTitle = String(block.title || "").trim();
  const hasTitle = rawTitle.length > 0;
  const title = richTextToMjml(rawTitle);
  const body = richTextToMjml(block.body || "");
  const highlight = richTextToMjml(block.highlight || "");
  const hasHighlight = block.hasHighlight && highlight.trim().length > 0;
  const hasImage = block.hasImage && String(block.imageUrl || "").trim().length > 0;
  const imagePlacement = block.imagePlacement === "outside" ? "outside" : "inside";
  const normalizedImagePlacement = ["inside", "outside", "left", "right"].includes(block.imagePlacement)
    ? block.imagePlacement
    : imagePlacement;
  const imageUrl = escapeHtml(block.imageUrl || "");
  const imageAlt = escapeHtml(block.imageAlt || "Imagen del bloque");
  const bodyContent = bodyWithInlineImage(body, hasImage, normalizedImagePlacement, imageUrl, imageAlt);

  if (hasHighlight && block.highlightMode === "side") {
    return `
      <mj-section padding="0 44px 12px 44px">
        <mj-column background-color="#ffffff" border="1px solid #e5e7eb" border-radius="14px" padding="0">
          <mj-table padding="0">
            <tr>
              <td width="68%" valign="top" style="padding:24px 20px 12px 24px;">
                ${hasTitle ? `<div style="font-size:21px;font-weight:800;line-height:1.3;color:#111827;padding:0 0 12px 0;">${title}</div>` : ""}
                <div style="font-size:16px;line-height:1.65;color:#1f2937;">${bodyContent}</div>
              </td>
              <td width="32%" valign="top" style="padding:20px 24px 12px 0;">
                <div style="background:#fff1f2;border-left:4px solid #d72638;border-radius:10px;padding:16px;">
                  <div style="font-family:Georgia, 'Times New Roman', serif;font-size:14px;line-height:1.45;font-style:italic;color:#1f2937;">${highlight}</div>
                  ${hasImage && normalizedImagePlacement === "inside" ? `<img src="${imageUrl}" alt="${imageAlt}" style="display:block;width:100%;height:auto;border-radius:10px;margin-top:12px;" />` : ""}
                </div>
              </td>
            </tr>
          </mj-table>
        </mj-column>
      </mj-section>
      ${hasImage && normalizedImagePlacement === "outside" ? `
      <mj-section padding="0 44px 12px 44px">
        <mj-column background-color="#ffffff" border="1px solid #e5e7eb" border-radius="14px" padding="16px 24px 24px 24px">
          <mj-image src="${imageUrl}" alt="${imageAlt}" padding="0" border-radius="10px" />
        </mj-column>
      </mj-section>` : ""}
    `;
  }

  return `
    <mj-section padding="0 44px 12px 44px">
      <mj-column background-color="#ffffff" border="1px solid #e5e7eb" border-radius="14px" padding="24px">
        ${hasTitle ? `<mj-text font-size="21px" font-weight="800" line-height="1.3" padding="0 0 12px 0">${title}</mj-text>` : ""}
        <mj-text padding="0 ${hasHighlight || hasImage ? "0 10px 0" : "0"}">${bodyContent}</mj-text>
        ${hasHighlight ? `
        <mj-table padding="6px 0 0 0">
          <tr>
            <td style="padding:0;">
              <div style="background:#fff1f2;border-left:4px solid #d72638;border-radius:10px;padding:16px;">
                <div style="font-family:Georgia, 'Times New Roman', serif;font-size:14px;line-height:1.45;font-style:italic;color:#1f2937;">${highlight}</div>
                ${hasImage && normalizedImagePlacement === "inside" ? `<img src="${imageUrl}" alt="${imageAlt}" style="display:block;width:100%;height:auto;border-radius:10px;margin-top:12px;" />` : ""}
              </div>
            </td>
          </tr>
        </mj-table>` : ""}
        ${hasImage && !isWrappedImagePlacement(normalizedImagePlacement) && (!hasHighlight || normalizedImagePlacement === "outside") ? `<mj-image src="${imageUrl}" alt="${imageAlt}" padding="4px 0 0 0" border-radius="10px" />` : ""}
      </mj-column>
    </mj-section>
  `;
}

function footerMjml(data) {
  const website = escapeHtml(data.website || "");
  const tiktok = escapeHtml(data.tiktok || "");
  const x = escapeHtml(data.x || "");
  const email = escapeHtml(data.email || "");
  const phone = textToMjml(data.phone || "");
  const footerNote = richTextToMjml(data.footerNote || "");

  return `
    <mj-section padding="8px 44px 4px 44px">
      <mj-column padding="0">
        <mj-text align="center" padding="0 0 6px 0" line-height="1">
          <a href="${website}" style="display:inline-block;width:39px;height:39px;background:#334155;border-radius:8px;text-align:center;line-height:39px;margin:0 1px;">
            <img src="https://img.icons8.com/ios/50/ffffff/globe--v1.png" alt="Web" width="22" height="22" style="display:inline-block;vertical-align:middle;border:0;" />
          </a>
          <a href="${tiktok}" style="display:inline-block;width:39px;height:39px;background:#334155;border-radius:8px;text-align:center;line-height:39px;margin:0 1px;">
            <img src="https://cdn.simpleicons.org/tiktok/ffffff" alt="TikTok" width="22" height="22" style="display:inline-block;vertical-align:middle;border:0;" />
          </a>
          <a href="${x}" style="display:inline-block;width:39px;height:39px;background:#334155;border-radius:8px;text-align:center;line-height:39px;margin:0 1px;">
            <img src="https://cdn.simpleicons.org/x/ffffff" alt="X" width="22" height="22" style="display:inline-block;vertical-align:middle;border:0;" />
          </a>
          <a href="${email.startsWith("mailto:") ? email : `mailto:${email}`}" style="display:inline-block;width:39px;height:39px;background:#334155;border-radius:8px;text-align:center;line-height:39px;margin:0 1px;">
            <img src="https://img.icons8.com/ios/50/ffffff/new-post--v1.png" alt="Email" width="22" height="22" style="display:inline-block;vertical-align:middle;border:0;" />
          </a>
        </mj-text>
        <mj-text align="center" color="#334155" font-size="15px" line-height="1.3" padding="0">
          <img src="https://img.icons8.com/ios/50/ffffff/phone--v1.png" alt="Teléfono" width="14" height="14" style="vertical-align:middle;display:inline-block;border:0;background:#334155;border-radius:3px;padding:3px;margin-right:6px;" />
          ${phone}
        </mj-text>
      </mj-column>
    </mj-section>
    <mj-section padding="0 44px 10px 44px">
      <mj-column padding="2px 4px 0 4px">
        <mj-text align="center" font-size="12px" line-height="1.3" color="#64748b" padding="0">${footerNote}</mj-text>
      </mj-column>
    </mj-section>
  `;
}

function buildNewsletterMjml(data) {
  const title = textToMjml(data.headerTitle || "Seccion Sindical CCOO CRTVE");
  const subtitle = textToMjml(data.headerSubtitle || "Comunicación interna · Áreas técnicas");
  const date = textToMjml(data.communicationDate || "");
  const heroImage = escapeHtml(data.heroImage || "");
  const rawIntro = String(data.introText || "");
  const hasIntro = rawIntro.trim().length > 0;
  const intro = richTextToMjml(rawIntro);
  const blocks = Array.isArray(data.blocks) ? data.blocks : [];
  const headerBg = escapeHtml(data.headerBgColor || "#e64530");
  const columnBg = escapeHtml(data.columnBgColor || "#d1d5db");
  const bodyBg = escapeHtml(data.bodyBgColor || "#e5e7eb");

  return `
  <mjml>
    <mj-head>
      <mj-title>Boletín CCOO RTVE</mj-title>
      <mj-preview>${hasIntro ? intro : "Boletín sindical"}</mj-preview>
      <mj-attributes>
        <mj-all font-family="Montserrat, Helvetica, Arial, sans-serif" color="#1f2937" />
        <mj-section padding="0" />
        <mj-text font-size="16px" line-height="1.65" />
      </mj-attributes>
    </mj-head>
    <mj-body background-color="${bodyBg}">
      <mj-wrapper padding="0" background-color="${columnBg}">
        <mj-section padding="0" background-color="${headerBg}">
          <mj-column padding="18px 24px 13px 24px">
            <mj-text align="center" color="#ffffff" font-family="'Trebuchet MS', Helvetica, Arial, sans-serif" font-size="18px" font-weight="700" letter-spacing=".03em" text-transform="uppercase" line-height="1.2" padding="0 0 2px 0">${title}</mj-text>
            <mj-text align="center" color="#ffe4df" font-size="13px" line-height="1.15" padding="0 0 4px 0">${subtitle}</mj-text>
            <mj-text align="center" color="#fff3f0" font-size="12px" font-weight="600" line-height="1.15" padding="0">${date}</mj-text>
          </mj-column>
        </mj-section>
        ${heroImage ? `
        <mj-section padding="10px 44px 0 44px" background-color="${headerBg}">
          <mj-column>
            <mj-image src="${heroImage}" alt="Cabecera" padding="0 0 15px 0" border-radius="14px" />
          </mj-column>
        </mj-section>` : ""}
        <mj-section padding="0" background-color="${headerBg}">
          <mj-column background-color="${columnBg}" border-radius="14px 14px 0 0" padding="0">
            <mj-spacer height="12px" />
          </mj-column>
        </mj-section>
        ${hasIntro ? `
        <mj-section padding="0 44px 16px 44px">
          <mj-column background-color="#ffffff" border="1px solid #e5e7eb" border-radius="14px" padding="24px">
            <mj-text font-style="italic" color="#4b5563" padding="0 0 4px 0">${intro}</mj-text>
          </mj-column>
        </mj-section>` : ""}
        ${blocks.map((block, index) => blockMjml(block, index)).join("\n")}
        ${footerMjml(data)}
      </mj-wrapper>
    </mj-body>
  </mjml>
  `;
}

module.exports = { buildNewsletterMjml };
