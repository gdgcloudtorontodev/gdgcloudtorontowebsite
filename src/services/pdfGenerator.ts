import { VerifiedCertificate } from './certificateService';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeDisplayText(text: string): string {
  return String(text || '')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ');
}

function buildPdfFromJpeg(jpegBytes: Uint8Array, widthPx: number, heightPx: number): Blob {
  const pdfWidthPt = 842;
  const pdfHeightPt = 595;

  const contentStream = `q\n${pdfWidthPt} 0 0 ${pdfHeightPt} 0 0 cm\n/Im1 Do\nQ\n`;
  const enc = new TextEncoder();
  const contentStreamLength = enc.encode(contentStream).length;
  const imageStreamLength = jpegBytes.length;

  const header = `%PDF-1.4\n%\xE2\xE3\xCF\xD3\n`;
  const obj1 = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  const obj2 = `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`;
  const obj3 = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfWidthPt} ${pdfHeightPt}] /Contents 4 0 R /Resources << /XObject << /Im1 5 0 R >> >> >>\nendobj\n`;
  const obj4 = `4 0 obj\n<< /Length ${contentStreamLength} >>\nstream\n${contentStream}endstream\nendobj\n`;
  const obj5Header = `5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageStreamLength} >>\nstream\n`;
  const obj5Footer = `\nendstream\nendobj\n`;

  const part1 = enc.encode(header + obj1 + obj2 + obj3 + obj4 + obj5Header);
  const part3 = enc.encode(obj5Footer);

  const offset1 = enc.encode(header).length;
  const offset2 = offset1 + enc.encode(obj1).length;
  const offset3 = offset2 + enc.encode(obj2).length;
  const offset4 = offset3 + enc.encode(obj3).length;
  const offset5 = offset4 + enc.encode(obj4).length;
  const offsetEndObj5 =
    offset5 + enc.encode(obj5Header).length + imageStreamLength + enc.encode(obj5Footer).length;

  const xref =
    `xref\n0 6\n0000000000 65535 f \n` +
    `${String(offset1).padStart(10, '0')} 00000 n \n` +
    `${String(offset2).padStart(10, '0')} 00000 n \n` +
    `${String(offset3).padStart(10, '0')} 00000 n \n` +
    `${String(offset4).padStart(10, '0')} 00000 n \n` +
    `${String(offset5).padStart(10, '0')} 00000 n \n`;

  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${offsetEndObj5}\n%%EOF\n`;
  const part4 = enc.encode(xref + trailer);

  return new Blob([part1, jpegBytes, part3, part4] as any, { type: 'application/pdf' });
}

function fitTextFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontWeight: string,
  fontFamily: string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  }
  return minSize;
}

/**
 * Renders Conference Participant or Volunteer certificate at 300 DPI (2480 x 1754)
 * with the official GDG Cloud Toronto logo matching Workshop Completion & Speaker certificates.
 */
export async function renderCertificateToCanvas(
  cert: VerifiedCertificate
): Promise<HTMLCanvasElement> {
  const width = 2480;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');

  const isVolunteer = cert.recipientType === 'VOLUNTEER';
  const participantName = normalizeDisplayText(cert.participantName || 'Participant');
  const eventTitle = normalizeDisplayText(cert.event || 'GDG Cloud Toronto - DevFest 2026');
  const issueDate = normalizeDisplayText(cert.issueDate || 'December 11, 2026');
  const venue = normalizeDisplayText(cert.venue || 'Toronto Pavilion, Toronto, Canada');
  const credentialId = normalizeDisplayText(cert.credentialId);
  const email = normalizeDisplayText(cert.email);
  const orderNumber = normalizeDisplayText(cert.eventbriteOrderNumber || cert.ticketNumber);
  const eventId = normalizeDisplayText(cert.eventbriteEventId || '2004248355785');
  const rawHash = normalizeDisplayText((cert.verificationHash || '').slice(0, 32));
  const normalizedHash = rawHash.startsWith('sha256:') ? rawHash : `sha256:${rawHash}`;

  const certTitle = isVolunteer
    ? 'CERTIFICATE OF VOLUNTEER EXCELLENCE & LEADERSHIP'
    : 'CERTIFICATE OF CONFERENCE PARTICIPATION';
  const accentColor = isVolunteer ? '#DC2626' : '#1A73E8';
  const statementLine1 = isVolunteer
    ? 'in recognition of exceptional volunteer leadership, community dedication, and selfless service at'
    : 'has actively attended and participated in premier keynote sessions, technical talks, and developer tracks at';

  const badgeHeader = isVolunteer
    ? '✓  OFFICIAL GDG CLOUD TORONTO VOLUNTEER LEADERSHIP CREDENTIAL'
    : '✓  VERIFIED CONFERENCE PARTICIPANT VIA EVENTBRITE INTEGRATION';

  const detailLine1 = isVolunteer
    ? `Volunteer Role: ${normalizeDisplayText(cert.volunteerRole || 'DevFest Crew')}   |   Badge: ${normalizeDisplayText(cert.volunteerBadge || 'Volunteer Champion')}   |   Hours: ${cert.hoursContributed || 35}+`
    : `Attendee Email: ${email}   |   Eventbrite Order #: ${orderNumber}`;

  const detailLine2 = `Credential ID: ${credentialId}   |   Eventbrite Event ID: ${eventId}`;
  const detailLine3 = `Verification Hash: ${normalizedHash}...   |   Portal: gdgcloudtoronto.com`;

  // Background
  ctx.fillStyle = '#FAFBFD';
  ctx.fillRect(0, 0, width, height);

  // Google 4-color Outer Borders
  ctx.fillStyle = '#4285F4';
  ctx.fillRect(0, 0, width, 24);
  ctx.fillStyle = '#EA4335';
  ctx.fillRect(width - 24, 0, 24, height);
  ctx.fillStyle = '#34A853';
  ctx.fillRect(0, height - 24, width, 24);
  ctx.fillStyle = '#FBBC04';
  ctx.fillRect(0, 0, 24, height);

  // Inner Decorative Frames
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 60, width - 120, height - 120);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(80, 80, width - 160, height - 160);

  // Official GDG Cloud Toronto Logo
  try {
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    await new Promise<void>((resolve) => {
      logoImg.onload = () => resolve();
      logoImg.onerror = () => resolve();
      logoImg.src = '/images/gdg-cloud-toronto-logo.png';
    });

    if (logoImg.naturalWidth > 0) {
      const logoSize = 190;
      ctx.drawImage(logoImg, (width - logoSize) / 2, 95, logoSize, logoSize);
    }
  } catch (e) {
    console.warn('Logo rendering fallback:', e);
  }

  const sansFont = '"Segoe UI", -apple-system, Roboto, sans-serif';
  const monoFont = '"Consolas", "Courier New", monospace';

  // Host Banner
  ctx.textAlign = 'center';
  ctx.font = `bold 24px ${sansFont}`;
  ctx.fillStyle = '#475569';
  ctx.fillText('HOSTED BY GDG CLOUD TORONTO', width / 2, 325);

  // Certificate Title
  const titleSize = fitTextFontSize(ctx, certTitle, 2000, 56, 36, '800', sansFont);
  ctx.font = `800 ${titleSize}px ${sansFont}`;
  ctx.fillStyle = accentColor;
  ctx.fillText(certTitle, width / 2, 390);

  ctx.fillStyle = accentColor;
  ctx.fillRect(width / 2 - 90, 410, 180, 5);

  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('This certificate is proudly presented to', width / 2, 465);

  // Participant Name
  const nameSize = fitTextFontSize(ctx, participantName, 1800, 72, 40, 'bold', sansFont);
  ctx.font = `bold ${nameSize}px ${sansFont}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText(participantName, width / 2, 555);

  const nameWidth = Math.min(ctx.measureText(participantName).width, 1800);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - nameWidth / 2 - 30, 580);
  ctx.lineTo(width / 2 + nameWidth / 2 + 30, 580);
  ctx.stroke();

  // Statement
  const stmtSize = fitTextFontSize(ctx, statementLine1, 2000, 27, 20, '400', sansFont);
  ctx.font = `400 ${stmtSize}px ${sansFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText(statementLine1, width / 2, 645);

  // Event Name Pill
  const pillW = 1800;
  const pillH = 80;
  const pillX = (width - pillW) / 2;
  const pillY = 695;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 16);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(pillX, pillY, pillW, pillH);
    ctx.strokeRect(pillX, pillY, pillW, pillH);
  }

  const eventSize = fitTextFontSize(ctx, eventTitle, pillW - 80, 32, 20, 'bold', monoFont);
  ctx.font = `bold ${eventSize}px ${monoFont}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText(eventTitle, width / 2, pillY + 51);

  // Date & Venue
  const metaLine = `Held on ${issueDate} at ${venue}`;
  const metaSize = fitTextFontSize(ctx, metaLine, 1900, 24, 18, '600', sansFont);
  ctx.font = `600 ${metaSize}px ${sansFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText(metaLine, width / 2, 830);

  // Verification Badge Box
  const boxW = 1860;
  const boxH = 220;
  const boxX = (width - boxW) / 2;
  const boxY = 885;
  const boxInnerMaxW = boxW - 90;

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 14);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);
  }

  ctx.textAlign = 'left';
  ctx.font = `bold 24px ${sansFont}`;
  ctx.fillStyle = '#15803D';
  ctx.fillText(badgeHeader, boxX + 45, boxY + 48);

  const d1Size = fitTextFontSize(ctx, detailLine1, boxInnerMaxW, 23, 15, '500', monoFont);
  ctx.font = `500 ${d1Size}px ${monoFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText(detailLine1, boxX + 45, boxY + 98);

  const d2Size = fitTextFontSize(ctx, detailLine2, boxInnerMaxW, 23, 15, '500', monoFont);
  ctx.font = `500 ${d2Size}px ${monoFont}`;
  ctx.fillText(detailLine2, boxX + 45, boxY + 144);

  const d3Size = fitTextFontSize(ctx, detailLine3, boxInnerMaxW, 20, 14, '400', monoFont);
  ctx.font = `400 ${d3Size}px ${monoFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText(detailLine3, boxX + 45, boxY + 186);

  // Signature Authorities
  const sigLineY = 1250;
  const sigCol1X = 560;
  const sigCol2X = width / 2;
  const sigCol3X = width - 560;

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(sigCol1X - 200, sigLineY);
  ctx.lineTo(sigCol1X + 200, sigLineY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sigCol3X - 200, sigLineY);
  ctx.lineTo(sigCol3X + 200, sigLineY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `bold 32px ${sansFont}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText('Ramkumar Arun', sigCol1X, sigLineY + 45);
  ctx.font = `600 24px ${sansFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText('Organizer, GDG Cloud Toronto', sigCol1X, sigLineY + 80);
  ctx.font = `500 20px ${monoFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('[Organizer - Digital Name Print]', sigCol1X, sigLineY + 115);

  ctx.font = `800 28px ${sansFont}`;
  ctx.fillStyle = '#1A73E8';
  ctx.fillText('GOOGLE DEVELOPER GROUP', sigCol2X, sigLineY + 30);
  ctx.font = `600 22px ${sansFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText('GDG Cloud Toronto', sigCol2X, sigLineY + 68);
  ctx.font = `20px ${sansFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('Ontario, Canada', sigCol2X, sigLineY + 102);

  ctx.font = `bold 32px ${sansFont}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText('Vimal', sigCol3X, sigLineY + 45);
  ctx.font = `600 24px ${sansFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText('Organizer, GDG Cloud Toronto', sigCol3X, sigLineY + 80);
  ctx.font = `500 20px ${monoFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('[Organizer - Digital Name Print]', sigCol3X, sigLineY + 115);

  // Footer
  ctx.font = `20px ${monoFont}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    `GDG Cloud Toronto is an independent Google Developer Group chapter • Verification portal: gdgcloudtoronto.com`,
    width / 2,
    1590
  );

  return canvas;
}

export async function generateCertificatePdfBlob(
  cert: VerifiedCertificate
): Promise<Blob> {
  const canvas = await renderCertificateToCanvas(cert);

  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to create JPEG blob from canvas'));
      },
      'image/jpeg',
      0.97
    );
  });

  const uint8 = new Uint8Array(await jpegBlob.arrayBuffer());
  return buildPdfFromJpeg(uint8, canvas.width, canvas.height);
}

/**
 * Triggers an immediate browser download of the certificate as a .pdf file.
 */
export async function downloadCertificatePdf(cert: VerifiedCertificate): Promise<void> {
  try {
    const blob = await generateCertificatePdfBlob(cert);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanOrder = (cert.eventbriteOrderNumber || cert.ticketNumber || 'DevFest2026').replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const safeSlug = (cert.participantName || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = safeSlug
      ? `DevFest2026-Certificate-${cleanOrder}-${safeSlug}.pdf`
      : `DevFest2026-Certificate-${cleanOrder}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('Error generating PDF certificate:', err);
    printCertificate(cert);
  }
}

/**
 * Opens an A4 landscape print dialog formatted with the official GDG Cloud Toronto logo.
 */
export function printCertificate(cert: VerifiedCertificate): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    downloadCertificatePdf(cert);
    return;
  }

  const isVolunteer = cert.recipientType === 'VOLUNTEER';
  const safeName = escapeHtml(cert.participantName);
  const safeEmail = escapeHtml(cert.email);
  const safeOrder = escapeHtml(cert.eventbriteOrderNumber || cert.ticketNumber);
  const safeCredId = escapeHtml(cert.credentialId);
  const safeEvent = escapeHtml(normalizeDisplayText(cert.event));
  const safeDate = escapeHtml(cert.issueDate);
  const safeVenue = escapeHtml(cert.venue || 'Toronto Pavilion, Toronto, Canada');
  const safeHash = escapeHtml(cert.verificationHash);
  const safeEventId = escapeHtml(cert.eventbriteEventId || '2004248355785');
  const safeRole = escapeHtml(cert.volunteerRole || 'Community Operations & DevFest Crew');
  const safeBadge = escapeHtml(cert.volunteerBadge || 'Volunteer Champion');

  const titleColor = isVolunteer ? '#DC2626' : '#1A73E8';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>DevFest 2026 Certificate - ${safeName}</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    body {
      margin: 0;
      padding: 0;
      background: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cert-container {
      width: 297mm;
      height: 210mm;
      box-sizing: border-box;
      padding: 10mm;
      position: relative;
      background: #FAFBFD;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .border-top { position: absolute; top: 0; left: 0; right: 0; height: 5mm; background: #4285F4; }
    .border-right { position: absolute; top: 0; bottom: 0; right: 0; width: 5mm; background: #EA4335; }
    .border-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 5mm; background: #34A853; }
    .border-left { position: absolute; top: 0; bottom: 0; left: 0; width: 5mm; background: #FBBC04; }
    .inner-border {
      border: 2px solid #E2E8F0;
      border-radius: 12px;
      padding: 8mm 10mm;
      height: 100%;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
      background: #FFFFFF;
    }
    .logo-container { display: flex; justify-content: center; align-items: center; margin-bottom: 2mm; }
    .logo-img { height: 22mm; width: 22mm; object-fit: contain; }
    .host-banner { font-size: 9.5pt; font-weight: 700; color: #1E293B; letter-spacing: 1.5px; margin-bottom: 1mm; font-family: monospace; }
    .title-main { font-size: 20pt; font-weight: 800; color: ${titleColor}; margin: 1.5mm 0; letter-spacing: 0.5px; }
    .divider { width: 60mm; height: 3px; background: ${titleColor}; margin: 1mm auto 3mm auto; border-radius: 2px; }
    .presented-to { font-size: 10pt; color: #64748B; font-style: italic; }
    .name { font-size: 28pt; font-weight: 800; color: #0F172A; margin: 2mm 0; }
    .statement { font-size: 10.5pt; color: #334155; max-width: 210mm; margin: 0 auto; line-height: 1.4; }
    .event-box {
      display: inline-block;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 2.5mm 6mm;
      margin: 2.5mm auto;
      font-family: monospace;
      font-size: 10.5pt;
      font-weight: 700;
      color: #0F172A;
    }
    .event-meta { font-size: 9.5pt; color: #64748B; margin-top: 1mm; font-weight: 600; }
    .verification-box {
      background: #F1F5F9;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 2.5mm 5mm;
      margin: 2mm auto;
      max-width: 215mm;
      text-align: left;
    }
    .ver-badge { font-size: 8.5pt; font-weight: 700; color: #15803D; text-transform: uppercase; margin-bottom: 1mm; }
    .verification-detail { font-size: 8pt; color: #475569; line-height: 1.4; font-family: monospace; }
    .signatures {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      padding-top: 3mm;
      border-top: 1px solid #E2E8F0;
    }
    .sig-col { text-align: center; width: 70mm; }
    .sig-line { border-top: 1px solid #64748B; margin-bottom: 2mm; }
    .sig-name { font-size: 11pt; font-weight: 800; color: #0F172A; }
    .sig-role { font-size: 9pt; color: #334155; font-weight: 600; }
    .sig-tag { font-size: 7.5pt; color: #64748B; font-family: monospace; }
    .disclaimer { font-size: 7.5pt; color: #94A3B8; margin-top: 2mm; font-family: monospace; }
  </style>
</head>
<body>
  <div class="cert-container">
    <div class="border-top"></div>
    <div class="border-right"></div>
    <div class="border-bottom"></div>
    <div class="border-left"></div>
    <div class="inner-border">
      <div>
        <div class="logo-container">
          <img src="/images/gdg-cloud-toronto-logo.png" class="logo-img" alt="GDG Cloud Toronto" />
        </div>
        <div class="host-banner">HOSTED BY GDG CLOUD TORONTO</div>
        <div class="title-main">${
          isVolunteer
            ? 'CERTIFICATE OF VOLUNTEER EXCELLENCE &amp; LEADERSHIP'
            : 'CERTIFICATE OF CONFERENCE PARTICIPATION'
        }</div>
        <div class="divider"></div>
        <div class="presented-to">This certificate is proudly presented to</div>
        <div class="name">${safeName}</div>
        <div class="statement">
          ${
            isVolunteer
              ? 'in recognition of exceptional volunteer leadership, community dedication, and selfless service at'
              : 'has actively attended and participated in premier keynote sessions, technical talks, and developer tracks at'
          }
        </div>
        <div class="event-box">${safeEvent}</div>
        <div class="event-meta">Held on ${safeDate} at ${safeVenue}</div>
      </div>

      <div class="verification-box">
        <div class="ver-badge">${
          isVolunteer
            ? '✓ OFFICIAL GDG CLOUD TORONTO VOLUNTEER LEADERSHIP CREDENTIAL'
            : '✓ VERIFIED CONFERENCE PARTICIPANT VIA EVENTBRITE INTEGRATION'
        }</div>
        <div class="verification-detail">${
          isVolunteer
            ? `Volunteer Role: <strong>${safeRole}</strong> | Badge: <strong>${safeBadge}</strong> | Hours: <strong>${cert.hoursContributed || 35}+</strong>`
            : `Attendee Email: <strong>${safeEmail}</strong> | Eventbrite Order #: <strong>${safeOrder}</strong>`
        }</div>
        <div class="verification-detail">Credential ID: <strong>${safeCredId}</strong> | Eventbrite Event ID: <strong>${safeEventId}</strong></div>
        <div class="verification-detail">Verification Hash: <strong>${safeHash}</strong></div>
      </div>

      <div>
        <div class="signatures">
          <div class="sig-col">
            <div class="sig-line"></div>
            <div class="sig-name">Ramkumar Arun</div>
            <div class="sig-role">Organizer, GDG Cloud Toronto</div>
            <div class="sig-tag">[Organizer - Digital Name Print]</div>
          </div>
          <div class="sig-col">
            <div style="font-size: 9.5pt; font-weight: 800; color: #4285F4;">GOOGLE DEVELOPER GROUP</div>
            <div style="font-size: 8pt; color: #64748B;">GDG Cloud Toronto</div>
            <div style="font-size: 7.5pt; color: #94A3B8;">Ontario, Canada</div>
          </div>
          <div class="sig-col">
            <div class="sig-line"></div>
            <div class="sig-name">Vimal</div>
            <div class="sig-role">Organizer, GDG Cloud Toronto</div>
            <div class="sig-tag">[Organizer - Digital Name Print]</div>
          </div>
        </div>
        <div class="disclaimer">
          GDG Cloud Toronto is an independent Google Developer Group chapter • Verification portal: gdgcloudtoronto.com
        </div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 500);
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

const MONTH_MAP: Record<string, string> = {
  january: '1',
  february: '2',
  march: '3',
  april: '4',
  may: '5',
  june: '6',
  july: '7',
  august: '8',
  september: '9',
  october: '10',
  november: '11',
  december: '12',
};

/**
 * Generates a LinkedIn "Add to Profile" certification URL for Conference or Volunteer certificates.
 */
export function getCertificateLinkedInUrl(cert: VerifiedCertificate): string {
  const isVolunteer = cert.recipientType === 'VOLUNTEER';
  const title = isVolunteer
    ? `Volunteer Leadership & Excellence — ${cert.event}`
    : `Conference Participant — ${cert.event}`;

  const dateText = (cert.issueDate || '').trim();
  const yearMatch = dateText.match(/\b(\d{4})\b/);
  const monthMatch = dateText.toLowerCase().match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/
  );

  const issueYear = yearMatch ? yearMatch[1] : '2026';
  const issueMonth = monthMatch ? MONTH_MAP[monthMatch[1]] : '12';

  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: title,
    organizationName: 'Google Developer Groups (GDG) Cloud Toronto',
    issueYear,
    issueMonth,
    certUrl: 'https://gdgcloudtoronto.com/#my-certificate',
    certId: cert.credentialId,
  });

  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}
