import { jsPDF } from 'jspdf';
import type { AppLang } from './i18n.ts';
import { ROLE_LABELS_UZ, type AuditLog, type UserRole } from '../types.ts';

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 72;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const PDF_COPY: Record<
  AppLang,
  {
    platform: string;
    subtitle: string;
    demoTag: string;
    docNumber: string;
    generatedAt: string;
    generatedBy: string;
    reportTitle: string;
    auditTitle: string;
    pageLabel: string;
    signatureLine: string;
    complianceNote: string;
    kpiStudents: string;
    kpiInquiries: string;
    kpiVerifications: string;
    kpiInstitutions: string;
    instSection: string;
    monthlySection: string;
    auditSummarySection: string;
    colInst: string;
    colType: string;
    colStudents: string;
    colInquiries: string;
    colDocs: string;
    colMonth: string;
    colReq: string;
    colVerified: string;
    colReview: string;
    colTime: string;
    colEvent: string;
    colActor: string;
    colDesc: string;
  }
> = {
  uz: {
    platform: 'QALQON KIDS',
    subtitle: 'Raqamli himoya va bolalar ma’lumotlarini muhofaza qilish platformasi',
    demoTag: 'DEMO NAMUNA BAYONNOMASI · HAQIQIY DAVLAT BAZALARI BILAN BOG‘LANMAGAN',
    docNumber: 'Bayonnoma raqami',
    generatedAt: 'Shakllantirilgan vaqt',
    generatedBy: 'Mas’ul xodim',
    reportTitle: 'TIZIM FAOLIYATI VA STATISTIKA BO‘YICHA RASMIY HISOBOT',
    auditTitle: 'AXBOROT XAVFSIZLIGI VA AUDIT JURNALI BAYONNOMASI',
    pageLabel: 'Sahifa',
    signatureLine: 'Mas’ul auditor / administrator imzosi: ________________________',
    complianceNote:
      'Ushbu hujjat QALQON KIDS ichki nazorat va audit moduli tomonidan avtomatik shakllantirildi.',
    kpiStudents: 'O‘quvchi profillari',
    kpiInquiries: 'Hodisa so‘rovlari',
    kpiVerifications: 'Hujjat tekshiruvlari',
    kpiInstitutions: 'Muassasalar soni',
    instSection: '1. Ta’lim va nazorat muassasalari kesimidagi ko‘rsatkichlar',
    monthlySection: '2. Oylik so‘rovlar va tekshiruvlar dinamikasi',
    auditSummarySection: '3. Audit hodisalari jamlanmasi',
    colInst: 'Muassasa nomi',
    colType: 'Turi',
    colStudents: 'O‘quvchilar',
    colInquiries: 'So‘rovlar',
    colDocs: 'Hujjatlar',
    colMonth: 'Davr (Oy)',
    colReq: 'Jami so‘rovlar',
    colVerified: 'Tasdiqlangan',
    colReview: 'Qo‘shimcha tekshiruv',
    colTime: 'Sana / Vaqt',
    colEvent: 'Hodisa turi',
    colActor: 'Ijrochi',
    colDesc: 'Tavsif va kirish maqsadi',
  },
  ru: {
    platform: 'QALQON KIDS',
    subtitle: 'Платформа цифровой защиты и верификации данных',
    demoTag: 'ДЕМО-ПРОТОКОЛ · НЕ СВЯЗАН С РЕАЛЬНЫМИ ГОСУДАРСТВЕННЫМИ БАЗАМИ ДАННЫХ',
    docNumber: 'Номер протокола',
    generatedAt: 'Дата формирования',
    generatedBy: 'Ответственный сотрудник',
    reportTitle: 'ОФИЦИАЛЬНЫЙ ОТЧЁТ ПО АНАЛИТИКЕ И СТАТИСТИКЕ СИСТЕМЫ',
    auditTitle: 'ОФИЦИАЛЬНЫЙ ПРОТОКОЛ ЖУРНАЛА АУДИТА И БЕЗОПАСНОСТИ',
    pageLabel: 'Страница',
    signatureLine: 'Подпись аудитора / администратора: ________________________',
    complianceNote:
      'Документ сформирован автоматически модулем внутреннего аудита и отчётности QALQON KIDS.',
    kpiStudents: 'Профили учащихся',
    kpiInquiries: 'Запросы по инцидентам',
    kpiVerifications: 'Проверки документов',
    kpiInstitutions: 'Учреждения',
    instSection: '1. Показатели по подключённым учреждениям',
    monthlySection: '2. Помесячная статистика запросов и проверок',
    auditSummarySection: '3. Сводка событий аудита',
    colInst: 'Учреждение',
    colType: 'Тип',
    colStudents: 'Учащиеся',
    colInquiries: 'Запросы',
    colDocs: 'Документы',
    colMonth: 'Период',
    colReq: 'Всего запросов',
    colVerified: 'Подтверждено',
    colReview: 'На доработке',
    colTime: 'Дата / Время',
    colEvent: 'Тип события',
    colActor: 'Сотрудник',
    colDesc: 'Описание и основание доступа',
  },
  en: {
    platform: 'QALQON KIDS',
    subtitle: 'Digital Identity Verification & Child Data Protection Platform',
    demoTag: 'DEMO PROTOCOL · NO CONNECTION TO REAL GOVERNMENT DATABASES',
    docNumber: 'Protocol Ref',
    generatedAt: 'Generated At',
    generatedBy: 'Authorized Officer',
    reportTitle: 'OFFICIAL PLATFORM ANALYTICS & COMPLIANCE REPORT',
    auditTitle: 'OFFICIAL SECURITY & AUDIT LOG PROTOCOL',
    pageLabel: 'Page',
    signatureLine: 'Authorized Auditor / Administrator Signature: ________________________',
    complianceNote:
      'This document was generated automatically by the QALQON KIDS audit and reporting engine.',
    kpiStudents: 'Student Profiles',
    kpiInquiries: 'Incident Inquiries',
    kpiVerifications: 'Document Verifications',
    kpiInstitutions: 'Institutions',
    instSection: '1. Activity Breakdown by Institution',
    monthlySection: '2. Monthly Request & Verification Summary',
    auditSummarySection: '3. Audit Event Summary',
    colInst: 'Institution',
    colType: 'Type',
    colStudents: 'Students',
    colInquiries: 'Inquiries',
    colDocs: 'Documents',
    colMonth: 'Month',
    colReq: 'Total Requests',
    colVerified: 'Verified',
    colReview: 'Review Required',
    colTime: 'Timestamp',
    colEvent: 'Event Type',
    colActor: 'Actor',
    colDesc: 'Description & Access Purpose',
  },
};

function createCanvasPage(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

function drawShieldLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2878C7';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size, size * 0.22);
  ctx.lineTo(size, size * 0.56);
  ctx.quadraticCurveTo(size * 0.96, size * 0.86, size * 0.5, size);
  ctx.quadraticCurveTo(size * 0.04, size * 0.86, 0, size * 0.56);
  ctx.lineTo(0, size * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(size * 0.28, size * 0.52);
  ctx.lineTo(size * 0.44, size * 0.68);
  ctx.lineTo(size * 0.74, size * 0.34);
  ctx.stroke();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let sliced = word;
        while (sliced.length > 3 && ctx.measureText(`${sliced}...`).width > maxWidth) {
          sliced = sliced.slice(0, -1);
        }
        current = `${sliced}...`;
      } else {
        current = word;
      }
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function drawPageHeader(
  ctx: CanvasRenderingContext2D,
  lang: AppLang,
  title: string,
  docRef: string,
  actorName: string,
  actorRole: UserRole | string,
): number {
  const copy = PDF_COPY[lang];
  // Top navy header band
  ctx.fillStyle = '#102C50';
  ctx.fillRect(0, 0, PAGE_W, 136);

  drawShieldLogo(ctx, MARGIN_X, 34, 52);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.platform, MARGIN_X + 68, 62);

  ctx.fillStyle = '#C7D9F0';
  ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText(copy.subtitle, MARGIN_X + 68, 88);

  // Right side doc ref
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8EB0D9';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`${copy.docNumber}: ${docRef}`, PAGE_W - MARGIN_X, 58);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 14px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `${copy.generatedAt}: ${new Date().toLocaleString(lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-US')}`,
    PAGE_W - MARGIN_X,
    84,
  );
  ctx.textAlign = 'left';

  // Demo bar
  ctx.fillStyle = '#EAF2FA';
  ctx.fillRect(MARGIN_X, 156, CONTENT_W, 38);
  ctx.strokeStyle = '#BFD6EE';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MARGIN_X, 156, CONTENT_W, 38);
  ctx.fillStyle = '#123B70';
  ctx.font = '700 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText(copy.demoTag, MARGIN_X + 16, 180);

  // Document title & officer line
  ctx.fillStyle = '#102C50';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, MARGIN_X, 236);

  const roleText =
    actorRole in ROLE_LABELS_UZ && lang === 'uz'
      ? ROLE_LABELS_UZ[actorRole as UserRole]
      : String(actorRole);
  ctx.fillStyle = '#4A607A';
  ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${copy.generatedBy}: ${actorName} (${roleText})`, MARGIN_X, 264);

  ctx.strokeStyle = '#DCE7F3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 282);
  ctx.lineTo(PAGE_W - MARGIN_X, 282);
  ctx.stroke();

  return 312;
}

function drawPageFooter(
  ctx: CanvasRenderingContext2D,
  lang: AppLang,
  pageNumber: number,
  totalPages: number,
  includeSignature: boolean,
) {
  const copy = PDF_COPY[lang];
  if (includeSignature) {
    ctx.fillStyle = '#F6F9FD';
    ctx.fillRect(MARGIN_X, PAGE_H - 170, CONTENT_W, 84);
    ctx.strokeStyle = '#DCE7F3';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(MARGIN_X, PAGE_H - 170, CONTENT_W, 84);

    ctx.fillStyle = '#102C50';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(copy.signatureLine, MARGIN_X + 20, PAGE_H - 130);

    ctx.fillStyle = '#4A607A';
    ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText(copy.complianceNote, MARGIN_X + 20, PAGE_H - 102);
  }

  ctx.strokeStyle = '#DCE7F3';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, PAGE_H - 64);
  ctx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 64);
  ctx.stroke();

  ctx.fillStyle = '#6B829E';
  ctx.font = '500 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText('QALQON KIDS · Official Institutional Export', MARGIN_X, PAGE_H - 36);
  ctx.textAlign = 'right';
  ctx.fillText(`${copy.pageLabel} ${pageNumber} / ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 36);
  ctx.textAlign = 'left';
}

function saveCanvasesAsPdf(canvases: HTMLCanvasElement[], lang: AppLang, fileName: string) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  canvases.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d')!;
    drawPageFooter(ctx, lang, idx + 1, canvases.length, idx === canvases.length - 1);
    if (idx > 0) pdf.addPage('a4', 'portrait');
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  });
  pdf.save(fileName);
}

export interface AnalyticsPdfSummaryInput {
  totals: {
    totalStudents: number;
    pendingStudentReviews: number;
    totalInquiries: number;
    openInquiries: number;
    totalVerifications: number;
    completedReviews: number;
    totalInstitutions: number;
    totalDocuments: number;
  };
  activityByInstitution: Array<{
    name: string;
    type: string;
    students: number;
    inquiries: number;
    documents: number;
  }>;
  auditStats: Array<{ eventType: string; count: number }>;
  monthlyActivity: Array<{
    month: string;
    requests: number;
    verified: number;
    reviewRequired: number;
  }>;
}

export function exportAnalyticsReportPdf(params: {
  lang: AppLang;
  actorName: string;
  actorRole: UserRole | string;
  summary: AnalyticsPdfSummaryInput;
}) {
  const { lang, actorName, actorRole, summary } = params;
  const copy = PDF_COPY[lang];
  const docRef = `QALQON-REP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const pages: HTMLCanvasElement[] = [];

  let { canvas, ctx } = createCanvasPage();
  pages.push(canvas);
  let y = drawPageHeader(ctx, lang, copy.reportTitle, docRef, actorName, actorRole);

  // KPI Grid (4 boxes)
  const kpis = [
    { label: copy.kpiStudents, val: String(summary.totals.totalStudents), color: '#102C50' },
    { label: copy.kpiInquiries, val: String(summary.totals.totalInquiries), color: '#2878C7' },
    { label: copy.kpiVerifications, val: String(summary.totals.totalVerifications), color: '#16A37A' },
    { label: copy.kpiInstitutions, val: String(summary.totals.totalInstitutions), color: '#123B70' },
  ];
  const boxGap = 18;
  const boxW = (CONTENT_W - boxGap * 3) / 4;
  kpis.forEach((k, i) => {
    const bx = MARGIN_X + i * (boxW + boxGap);
    ctx.fillStyle = '#F6F9FD';
    ctx.fillRect(bx, y, boxW, 96);
    ctx.strokeStyle = '#DCE7F3';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, y, boxW, 96);

    ctx.fillStyle = '#4A607A';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText(k.label, bx + 16, y + 32);

    ctx.fillStyle = k.color;
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText(k.val, bx + 16, y + 74);
  });
  y += 132;

  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - 190) {
      const next = createCanvasPage();
      canvas = next.canvas;
      ctx = next.ctx;
      pages.push(canvas);
      y = drawPageHeader(ctx, lang, copy.reportTitle, docRef, actorName, actorRole);
    }
  };

  // Section 1: Institutions Table
  ctx.fillStyle = '#102C50';
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.instSection, MARGIN_X, y);
  y += 18;

  const drawInstHeader = () => {
    ctx.fillStyle = '#123B70';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText(copy.colInst, MARGIN_X + 14, y + 25);
    ctx.fillText(copy.colType, MARGIN_X + 540, y + 25);
    ctx.textAlign = 'right';
    ctx.fillText(copy.colStudents, MARGIN_X + 790, y + 25);
    ctx.fillText(copy.colInquiries, MARGIN_X + 930, y + 25);
    ctx.fillText(copy.colDocs, MARGIN_X + CONTENT_W - 14, y + 25);
    ctx.textAlign = 'left';
    y += 40;
  };
  drawInstHeader();

  summary.activityByInstitution.forEach((row, idx) => {
    ensureSpace(44);
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F6F9FD';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 42);
    ctx.strokeStyle = '#EAF2FA';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, 42);

    ctx.fillStyle = '#172B45';
    ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
    const nameLines = wrapText(ctx, row.name, 510, 1);
    ctx.fillText(nameLines[0], MARGIN_X + 14, y + 26);

    ctx.fillStyle = '#4A607A';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(row.type, MARGIN_X + 540, y + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#102C50';
    ctx.fillText(String(row.students), MARGIN_X + 790, y + 26);
    ctx.fillText(String(row.inquiries), MARGIN_X + 930, y + 26);
    ctx.fillText(String(row.documents), MARGIN_X + CONTENT_W - 14, y + 26);
    ctx.textAlign = 'left';
    y += 42;
  });

  y += 42;
  ensureSpace(240);

  // Section 2: Monthly Activity
  ctx.fillStyle = '#102C50';
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.monthlySection, MARGIN_X, y);
  y += 18;

  ctx.fillStyle = '#123B70';
  ctx.fillRect(MARGIN_X, y, CONTENT_W, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 13px "DM Sans", system-ui, sans-serif';
  ctx.fillText(copy.colMonth, MARGIN_X + 14, y + 25);
  ctx.textAlign = 'right';
  ctx.fillText(copy.colReq, MARGIN_X + 620, y + 25);
  ctx.fillText(copy.colVerified, MARGIN_X + 860, y + 25);
  ctx.fillText(copy.colReview, MARGIN_X + CONTENT_W - 14, y + 25);
  ctx.textAlign = 'left';
  y += 40;

  summary.monthlyActivity.forEach((m, idx) => {
    ensureSpace(42);
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F6F9FD';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 40);
    ctx.strokeStyle = '#EAF2FA';
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, 40);

    ctx.fillStyle = '#102C50';
    ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(m.month, MARGIN_X + 14, y + 25);

    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#172B45';
    ctx.fillText(String(m.requests), MARGIN_X + 620, y + 25);
    ctx.fillStyle = '#127A5B';
    ctx.fillText(String(m.verified), MARGIN_X + 860, y + 25);
    ctx.fillStyle = '#A66C14';
    ctx.fillText(String(m.reviewRequired), MARGIN_X + CONTENT_W - 14, y + 25);
    ctx.textAlign = 'left';
    y += 40;
  });

  y += 42;
  ensureSpace(160);

  // Section 3: Audit Summary
  ctx.fillStyle = '#102C50';
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.auditSummarySection, MARGIN_X, y);
  y += 18;

  summary.auditStats.slice(0, 12).forEach((st, idx) => {
    ensureSpace(38);
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F6F9FD';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 36);
    ctx.strokeStyle = '#EAF2FA';
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, 36);

    ctx.fillStyle = '#123B70';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(st.eventType, MARGIN_X + 14, y + 23);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#172B45';
    ctx.fillText(String(st.count), MARGIN_X + CONTENT_W - 14, y + 23);
    ctx.textAlign = 'left';
    y += 36;
  });

  saveCanvasesAsPdf(pages, lang, `qalqon-kids-hisobot-${lang}.pdf`);
}

export function exportAuditLogsPdf(params: {
  lang: AppLang;
  actorName: string;
  actorRole: UserRole | string;
  logs: AuditLog[];
  filterSummary?: string;
}) {
  const { lang, actorName, actorRole, logs, filterSummary } = params;
  const copy = PDF_COPY[lang];
  const docRef = `QALQON-AUD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const pages: HTMLCanvasElement[] = [];

  let { canvas, ctx } = createCanvasPage();
  pages.push(canvas);
  let y = drawPageHeader(ctx, lang, copy.auditTitle, docRef, actorName, actorRole);

  if (filterSummary) {
    ctx.fillStyle = '#4A607A';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(filterSummary, MARGIN_X, y - 6);
    y += 22;
  }

  const drawAuditTableHeader = () => {
    ctx.fillStyle = '#123B70';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText(copy.colTime, MARGIN_X + 12, y + 26);
    ctx.fillText(copy.colEvent, MARGIN_X + 190, y + 26);
    ctx.fillText(copy.colActor, MARGIN_X + 410, y + 26);
    ctx.fillText(copy.colDesc, MARGIN_X + 610, y + 26);
    y += 42;
  };
  drawAuditTableHeader();

  const entries = logs.slice(0, 80);
  entries.forEach((log, idx) => {
    ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
    const descFull = log.accessPurpose
      ? `${log.description} (${log.accessPurpose})`
      : log.description;
    const descLines = wrapText(ctx, descFull, CONTENT_W - 624, 3);
    const actorLines = wrapText(ctx, log.actorName, 185, 2);
    const rowLines = Math.max(descLines.length, actorLines.length, 1);
    const rowH = Math.max(44, 18 + rowLines * 20);

    if (y + rowH > PAGE_H - 190) {
      const next = createCanvasPage();
      canvas = next.canvas;
      ctx = next.ctx;
      pages.push(canvas);
      y = drawPageHeader(ctx, lang, copy.auditTitle, docRef, actorName, actorRole);
      drawAuditTableHeader();
    }

    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F6F9FD';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
    ctx.strokeStyle = '#EAF2FA';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, rowH);

    ctx.fillStyle = '#4A607A';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(
      new Date(log.createdAt).toLocaleString(lang === 'uz' ? 'uz-UZ' : lang === 'ru' ? 'ru-RU' : 'en-US'),
      MARGIN_X + 12,
      y + 26,
    );

    ctx.fillStyle = '#123B70';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const evLines = wrapText(ctx, log.eventType, 208, 2);
    evLines.forEach((line, li) => {
      ctx.fillText(line, MARGIN_X + 190, y + 25 + li * 18);
    });

    ctx.fillStyle = '#172B45';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    actorLines.forEach((line, li) => {
      ctx.fillText(line, MARGIN_X + 410, y + 25 + li * 18);
    });

    ctx.fillStyle = '#172B45';
    ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
    descLines.forEach((line, li) => {
      ctx.fillText(line, MARGIN_X + 610, y + 25 + li * 19);
    });

    y += rowH;
  });

  saveCanvasesAsPdf(pages, lang, `qalqon-kids-audit-bayonnoma-${lang}.pdf`);
}
