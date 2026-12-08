import { SponsorCertificateData } from './sponsorCertificateService';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

export async function renderSponsorCertificateToCanvas(
  cert: SponsorCertificateData
): Promise<HTMLCanvasElement> {
  const width = 2480;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');

  const displayName = cert.preferredCertificateName || cert.organizationName || 'Valued Sponsor';
  const eventName = cert.eventName || 'GDG Cloud Toronto Event';
  const categoryShort = cert.sponsorshipCategoryShort || 'Event Sponsor & Partner';
  const formattedDate = cert.formattedEventDate || cert.eventDate;
  const credentialId = cert.credentialId;

  ctx.fillStyle = '#FAFBFD';
  ctx.fillRect(0, 0, width, height);

  // Google 4-color Outer Borders
  ctx.fillStyle = '#4285F4';
  ctx.fillRect(0, 0, width, 24);
  ctx.fillStyle = '#34A853';
  ctx.fillRect(width - 24, 0, 24, height);
  ctx.fillStyle = '#FBBC04';
  ctx.fillRect(0, height - 24, width, 24);
  ctx.fillStyle = '#EA4335';
  ctx.fillRect(0, 0, 24, height);

  // Inner Frames
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 60, width - 120, height - 120);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(80, 80, width - 160, height - 160);

  // Official Logo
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

  ctx.textAlign = 'center';
  ctx.font = `bold 24px ${sansFont}`;
  ctx.fillStyle = '#475569';
  ctx.fillText('HOSTED BY GDG CLOUD TORONTO', width / 2, 325);

  ctx.font = `800 54px ${sansFont}`;
  ctx.fillStyle = '#4338CA';
  ctx.fillText('CERTIFICATE OF APPRECIATION FOR SPONSORS', width / 2, 390);

  ctx.fillStyle = '#4338CA';
  ctx.fillRect(width / 2 - 90, 410, 180, 5);

  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('This certificate is proudly presented to', width / 2, 465);

  const nameSize = fitTextFontSize(ctx, displayName, 1850, 70, 38, 'bold', sansFont);
  ctx.font = `bold ${nameSize}px ${sansFont}`;
  ctx.fillStyle = '#0F172A';
  ctx.fillText(displayName, width / 2, 555);

  const nameWidth = Math.min(ctx.measureText(displayName).width, 1850);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - nameWidth / 2 - 30, 580);
  ctx.lineTo(width / 2 + nameWidth / 2 + 30, 580);
  ctx.stroke();

  const includesChapter = /gdg\s*cloud\s*toronto/i.test(eventName);
  const stmt1 = 'in sincere appreciation and gratitude for supporting';
  const stmt2 = includesChapter
    ? `${eventName} in the capacity of:`
    : `${eventName} hosted by Google Developer Groups (GDG) Cloud Toronto as a:`;
  ctx.font = `400 ${fitTextFontSize(ctx, stmt1, 2000, 26, 18, '400', sansFont)}px ${sansFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText(stmt1, width / 2, 636);
  ctx.font = `600 ${fitTextFontSize(ctx, stmt2, 2000, 27, 18, '600', sansFont)}px ${sansFont}`;
  ctx.fillStyle = '#1E293B';
  ctx.fillText(stmt2, width / 2, 678);

  // Sponsorship Category Pill Box
  const pillW = 1650;
  const pillH = 80;
  const pillX = (width - pillW) / 2;
  const pillY = 720;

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

  const catSize = fitTextFontSize(ctx, categoryShort, pillW - 80, 32, 20, 'bold', monoFont);
  ctx.font = `bold ${catSize}px ${monoFont}`;
  ctx.fillStyle = '#312E81';
  ctx.fillText(categoryShort, width / 2, pillY + 51);

  ctx.font = `600 23px ${sansFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText(`${eventName}  •  Event Date: ${formattedDate}`, width / 2, 845);

  // Verification Badge Box
  const boxW = 1840;
  const boxH = 220;
  const boxX = (width - boxW) / 2;
  const boxY = 895;
  const boxInnerW = boxW - 90;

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
  ctx.fillText(
    '✓  VERIFIED GDG CLOUD TORONTO SPONSOR APPRECIATION CREDENTIAL',
    boxX + 45,
    boxY + 48
  );

  const line1 = `Organization: ${displayName}   |   Category: ${categoryShort}`;
  const line2 = `Sponsored Event: ${eventName}   |   Credential ID: ${credentialId}`;
  const line3 = `Recipient Email: ${cert.email}   |   Verified by GDG Cloud Toronto`;

  ctx.font = `500 ${fitTextFontSize(ctx, line1, boxInnerW, 23, 15, '500', monoFont)}px ${monoFont}`;
  ctx.fillStyle = '#334155';
  ctx.fillText(line1, boxX + 45, boxY + 98);

  ctx.font = `500 ${fitTextFontSize(ctx, line2, boxInnerW, 23, 15, '500', monoFont)}px ${monoFont}`;
  ctx.fillText(line2, boxX + 45, boxY + 144);

  ctx.font = `400 ${fitTextFontSize(ctx, line3, boxInnerW, 20, 14, '400', monoFont)}px ${monoFont}`;
  ctx.fillStyle = '#64748B';
  ctx.fillText(line3, boxX + 45, boxY + 186);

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

  ctx.font = `20px ${monoFont}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    `Credential ${credentialId} • Issued by GDG Cloud Toronto (${formattedDate})`,
    width / 2,
    1590
  );

  return canvas;
}

export async function downloadSponsorCertificatePdf(
  cert: SponsorCertificateData
): Promise<void> {
  try {
    const canvas = await renderSponsorCertificateToCanvas(cert);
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
    const blob = buildPdfFromJpeg(uint8, canvas.width, canvas.height);

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (cert.preferredCertificateName || cert.organizationName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `GDG-Cloud-Toronto-Sponsor-Appreciation-${safeName || 'sponsor'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('Error generating sponsor PDF certificate:', err);
    printSponsorCertificate(cert);
  }
}

export function printSponsorCertificate(cert: SponsorCertificateData): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    downloadSponsorCertificatePdf(cert);
    return;
  }

  const safeOrg = escapeHtml(cert.preferredCertificateName || cert.organizationName);
  const safeEmail = escapeHtml(cert.email);
  const safeEvent = escapeHtml(cert.eventName || 'GDG Cloud Toronto Event');
  const safeCat = escapeHtml(cert.sponsorshipCategoryShort || cert.sponsorshipCategory);
  const safeDate = escapeHtml(cert.formattedEventDate || cert.eventDate);
  const safeCredId = escapeHtml(cert.credentialId);

  const includesChapter = /gdg\s*cloud\s*toronto/i.test(cert.eventName || '');
  const statementHtml = includesChapter
    ? `in sincere appreciation and gratitude for supporting <strong>${safeEvent}</strong> in the capacity of:`
    : `in sincere appreciation and gratitude for supporting <strong>${safeEvent}</strong> hosted by <strong>Google Developer Groups (GDG) Cloud Toronto</strong> as a:`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Certificate of Appreciation for Sponsors - ${safeOrg}</title>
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
    .border-right { position: absolute; top: 0; bottom: 0; right: 0; width: 5mm; background: #34A853; }
    .border-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 5mm; background: #FBBC04; }
    .border-left { position: absolute; top: 0; bottom: 0; left: 0; width: 5mm; background: #EA4335; }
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
    .title-main { font-size: 20pt; font-weight: 800; color: #4338CA; margin: 1.5mm 0; letter-spacing: 0.5px; }
    .divider { width: 60mm; height: 3px; background: #4338CA; margin: 1mm auto 3mm auto; border-radius: 2px; }
    .presented-to { font-size: 10pt; color: #64748B; font-style: italic; }
    .name { font-size: 28pt; font-weight: 800; color: #0F172A; margin: 2mm 0; }
    .statement { font-size: 10.5pt; color: #334155; max-width: 210mm; margin: 0 auto; line-height: 1.4; }
    .cat-box {
      display: inline-block;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 2.5mm 6mm;
      margin: 2.5mm auto;
      font-family: monospace;
      font-size: 10.5pt;
      font-weight: 700;
      color: #312E81;
      max-width: 230mm;
    }
    .meta-line { font-size: 9.5pt; color: #64748B; margin-top: 1mm; font-weight: 600; }
    .verification-box {
      background: #F1F5F9;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 2.5mm 5mm;
      margin: 2mm auto;
      max-width: 215mm;
      text-align: left;
    }
    .badge-label { font-size: 8.5pt; font-weight: 700; color: #15803D; text-transform: uppercase; margin-bottom: 1mm; }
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
    .sig-title { font-size: 9pt; color: #334155; font-weight: 600; }
    .sig-tag { font-size: 7.5pt; color: #64748B; font-family: monospace; }
    .footer-note { font-size: 7.5pt; color: #94A3B8; margin-top: 2mm; font-family: monospace; }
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
        <div class="title-main">CERTIFICATE OF APPRECIATION FOR SPONSORS</div>
        <div class="divider"></div>
        <div class="presented-to">This certificate is proudly presented to</div>
        <div class="name">${safeOrg}</div>
        <div class="statement">
          ${statementHtml}
        </div>
        <div class="cat-box">${safeCat}</div>
        <div class="meta-line">${safeEvent} • Event Date: ${safeDate}</div>
      </div>

      <div class="verification-box">
        <div class="badge-label">✓ VERIFIED GDG CLOUD TORONTO SPONSOR APPRECIATION CREDENTIAL</div>
        <div class="verification-detail">Organization: <strong>${safeOrg}</strong> | Category: <strong>${safeCat}</strong></div>
        <div class="verification-detail">Sponsored Event: <strong>${safeEvent}</strong> | Credential ID: <strong>${safeCredId}</strong></div>
        <div class="verification-detail">Recipient Email: <strong>${safeEmail}</strong> • Portal: <strong>gdgcloudtoronto.com</strong></div>
      </div>

      <div>
        <div class="signatures">
          <div class="sig-col">
            <div class="sig-line"></div>
            <div class="sig-name">Ramkumar Arun</div>
            <div class="sig-title">Organizer, GDG Cloud Toronto</div>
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
            <div class="sig-title">Organizer, GDG Cloud Toronto</div>
            <div class="sig-tag">[Organizer - Digital Name Print]</div>
          </div>
        </div>
        <div class="footer-note">
          Credential ${safeCredId} • Issued by GDG Cloud Toronto (${safeDate})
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

export function getSponsorLinkedInUrl(cert: SponsorCertificateData): string {
  const displayName = cert.preferredCertificateName || cert.organizationName;
  const eventName = cert.eventName || 'GDG Cloud Toronto Event';
  const cat = cert.sponsorshipCategoryShort || 'Event Sponsor';
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: `${cat} (${eventName}) — ${displayName}`,
    organizationName: 'Google Developer Groups (GDG) Cloud Toronto',
    issueYear: cert.issueYear,
    issueMonth: cert.issueMonth,
    certUrl: 'https://gdgcloudtoronto.com/#my-certificate',
    certId: cert.credentialId,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}
