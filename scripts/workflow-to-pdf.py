#!/usr/bin/env python3
"""Convert WORKFLOW.md to a styled PDF using reportlab."""

import os
import re
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm, cm
from reportlab.lib.colors import HexColor, black, white, Color
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, HRFlowable, KeepTogether, ListFlowable, ListItem,
)
from reportlab.lib.fonts import addMapping
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Colors
PRIMARY = HexColor('#6366f1')
ACCENT = HexColor('#06b6d4')
BG_DARK = HexColor('#0f172a')
SURFACE = HexColor('#1e293b')
SUCCESS = HexColor('#10b981')
DANGER = HexColor('#f43f5e')
WARNING = HexColor('#f59e0b')
TEXT_MAIN = HexColor('#1e293b')
TEXT_SECONDARY = HexColor('#475569')
TEXT_MUTED = HexColor('#64748b')
CODE_BG = HexColor('#f1f5f9')
CODE_BORDER = HexColor('#e2e8f0')
TABLE_HEADER_BG = HexColor('#6366f1')
TABLE_ALT_BG = HexColor('#f8fafc')
TABLE_BORDER = HexColor('#e2e8f0')

def create_styles():
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        'DocTitle', parent=styles['Title'],
        fontSize=28, leading=34, textColor=PRIMARY,
        spaceAfter=4, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'DocSubtitle', parent=styles['Normal'],
        fontSize=12, leading=16, textColor=TEXT_MUTED,
        spaceAfter=20, fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'H1', parent=styles['Heading1'],
        fontSize=22, leading=28, textColor=PRIMARY,
        spaceBefore=24, spaceAfter=10, fontName='Helvetica-Bold',
        borderWidth=0, borderPadding=0,
    ))
    styles.add(ParagraphStyle(
        'H2', parent=styles['Heading2'],
        fontSize=16, leading=22, textColor=TEXT_MAIN,
        spaceBefore=18, spaceAfter=8, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'H3', parent=styles['Heading3'],
        fontSize=13, leading=18, textColor=TEXT_SECONDARY,
        spaceBefore=14, spaceAfter=6, fontName='Helvetica-Bold',
    ))
    styles.add(ParagraphStyle(
        'BodyText2', parent=styles['Normal'],
        fontSize=10, leading=15, textColor=TEXT_MAIN,
        spaceAfter=6, fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'CodeBlock', parent=styles['Normal'],
        fontSize=8.5, leading=12, textColor=HexColor('#334155'),
        fontName='Courier', backColor=CODE_BG,
        borderWidth=0.5, borderColor=CODE_BORDER, borderPadding=8,
        spaceBefore=6, spaceAfter=8, leftIndent=8, rightIndent=8,
    ))
    styles.add(ParagraphStyle(
        'InlineCode', parent=styles['Normal'],
        fontSize=9, textColor=PRIMARY, fontName='Courier',
    ))
    styles.add(ParagraphStyle(
        'BulletItem', parent=styles['Normal'],
        fontSize=10, leading=14, textColor=TEXT_MAIN,
        leftIndent=20, bulletIndent=8, spaceAfter=3,
        fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'CheckItem', parent=styles['Normal'],
        fontSize=10, leading=14, textColor=TEXT_MAIN,
        leftIndent=20, bulletIndent=8, spaceAfter=3,
        fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'TableHeader', parent=styles['Normal'],
        fontSize=9, leading=12, textColor=white,
        fontName='Helvetica-Bold', alignment=TA_LEFT,
    ))
    styles.add(ParagraphStyle(
        'TableCell', parent=styles['Normal'],
        fontSize=9, leading=12, textColor=TEXT_MAIN,
        fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'TOCItem', parent=styles['Normal'],
        fontSize=11, leading=18, textColor=PRIMARY,
        leftIndent=12, fontName='Helvetica',
    ))
    styles.add(ParagraphStyle(
        'Footer', parent=styles['Normal'],
        fontSize=8, textColor=TEXT_MUTED, alignment=TA_CENTER,
    ))
    return styles


def escape_xml(text):
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def format_inline(text):
    """Convert inline markdown to reportlab XML."""
    # Bold
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    # Italic
    text = re.sub(r'\*(.+?)\*', r'<i>\1</i>', text)
    # Inline code - use font tag
    text = re.sub(r'`([^`]+)`', r'<font name="Courier" color="#6366f1">\1</font>', text)
    return text


def parse_md_table(lines):
    """Parse markdown table lines into header + rows."""
    rows = []
    for line in lines:
        line = line.strip()
        if line.startswith('|') and line.endswith('|'):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            # Skip separator row
            if all(set(c) <= set('-: ') for c in cells):
                continue
            rows.append(cells)
    if len(rows) < 2:
        return None, None
    return rows[0], rows[1:]


def build_table(header, rows, styles, col_widths=None):
    """Build a styled reportlab Table from parsed md table."""
    table_data = []
    # Header row
    table_data.append([Paragraph(format_inline(escape_xml(h)), styles['TableHeader']) for h in header])
    # Data rows
    for row in rows:
        table_data.append([Paragraph(format_inline(escape_xml(c)), styles['TableCell']) for c in row])

    # Compute widths
    num_cols = len(header)
    avail = 170 * mm
    if col_widths:
        widths = col_widths
    else:
        widths = [avail / num_cols] * num_cols

    t = Table(table_data, colWidths=widths, repeatRows=1)

    style_cmds = [
        ('BACKGROUND', (0, 0), (-1, 0), TABLE_HEADER_BG),
        ('TEXTCOLOR', (0, 0), (-1, 0), white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('TOPPADDING', (0, 0), (-1, 0), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, TABLE_BORDER),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('TOPPADDING', (0, 1), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [white, TABLE_ALT_BG]),
    ]
    t.setStyle(TableStyle(style_cmds))
    return t


def add_header_footer(canvas, doc):
    canvas.saveState()
    # Header line
    canvas.setStrokeColor(PRIMARY)
    canvas.setLineWidth(2)
    canvas.line(20 * mm, A4[1] - 15 * mm, A4[0] - 20 * mm, A4[1] - 15 * mm)
    # Header text
    canvas.setFont('Helvetica-Bold', 8)
    canvas.setFillColor(PRIMARY)
    canvas.drawString(20 * mm, A4[1] - 13 * mm, 'SkillWin')
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawRightString(A4[0] - 20 * mm, A4[1] - 13 * mm, 'Development Workflow')
    # Footer
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawCentredString(A4[0] / 2, 12 * mm, f'Page {doc.page}')
    canvas.setFont('Helvetica', 7)
    canvas.drawCentredString(A4[0] / 2, 8 * mm, 'Confidential - SkillWin Platform')
    canvas.restoreState()


def build_pdf():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    md_path = os.path.join(base_dir, 'WORKFLOW.md')
    pdf_path = os.path.join(base_dir, 'WORKFLOW.pdf')

    with open(md_path, 'r') as f:
        content = f.read()

    styles = create_styles()
    story = []

    # Title page
    story.append(Spacer(1, 60 * mm))
    story.append(Paragraph('SkillWin', styles['DocTitle']))
    story.append(Paragraph('Development Workflow Guide', ParagraphStyle(
        'SubTitle2', parent=styles['DocSubtitle'],
        fontSize=18, leading=24, textColor=TEXT_SECONDARY,
        fontName='Helvetica',
    )))
    story.append(Spacer(1, 10 * mm))
    story.append(HRFlowable(width='60%', thickness=2, color=PRIMARY))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph('Skill-Based Gaming Platform', ParagraphStyle(
        'TagLine', parent=styles['BodyText2'],
        fontSize=12, textColor=TEXT_MUTED, alignment=TA_CENTER,
    )))
    story.append(Paragraph('Next.js 14 + NestJS + PostgreSQL + Socket.io', ParagraphStyle(
        'TechLine', parent=styles['BodyText2'],
        fontSize=10, textColor=ACCENT, alignment=TA_CENTER, spaceAfter=4,
    )))
    story.append(Paragraph('100% Skill | Zero RNG | India Legal', ParagraphStyle(
        'LegalLine', parent=styles['BodyText2'],
        fontSize=10, textColor=SUCCESS, alignment=TA_CENTER,
    )))
    story.append(PageBreak())

    lines = content.split('\n')
    i = 0
    in_code_block = False
    code_lines = []

    while i < len(lines):
        line = lines[i]

        # Code blocks
        if line.strip().startswith('```'):
            if in_code_block:
                # End code block
                code_text = escape_xml('\n'.join(code_lines))
                code_text = code_text.replace('\n', '<br/>')
                if code_text.strip():
                    story.append(Paragraph(code_text, styles['CodeBlock']))
                code_lines = []
                in_code_block = False
            else:
                in_code_block = True
                code_lines = []
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        stripped = line.strip()

        # Skip main title (already on title page)
        if stripped.startswith('# ') and 'Development Workflow' in stripped:
            i += 1
            continue

        # Table of Contents header
        if stripped == '## Table of Contents':
            story.append(Paragraph('Table of Contents', styles['H1']))
            i += 1
            # Collect TOC items
            while i < len(lines) and lines[i].strip().startswith('- ['):
                toc_match = re.match(r'- \[(.+?)\]\((.+?)\)', lines[i].strip())
                if toc_match:
                    label = toc_match.group(1)
                    story.append(Paragraph(f'&#8226;  {escape_xml(label)}', styles['TOCItem']))
                i += 1
            story.append(PageBreak())
            continue

        # Horizontal rule
        if stripped == '---':
            story.append(Spacer(1, 4 * mm))
            story.append(HRFlowable(width='100%', thickness=0.5, color=TABLE_BORDER))
            story.append(Spacer(1, 4 * mm))
            i += 1
            continue

        # Headers
        if stripped.startswith('## '):
            text = stripped[3:].strip()
            story.append(Paragraph(escape_xml(text), styles['H1']))
            i += 1
            continue

        if stripped.startswith('### '):
            text = stripped[4:].strip()
            story.append(Paragraph(format_inline(escape_xml(text)), styles['H2']))
            i += 1
            continue

        if stripped.startswith('#### '):
            text = stripped[5:].strip()
            story.append(Paragraph(format_inline(escape_xml(text)), styles['H3']))
            i += 1
            continue

        # Tables
        if stripped.startswith('|') and '|' in stripped[1:]:
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                table_lines.append(lines[i])
                i += 1
            header, rows = parse_md_table(table_lines)
            if header and rows:
                story.append(Spacer(1, 2 * mm))
                story.append(build_table(header, rows, styles))
                story.append(Spacer(1, 4 * mm))
            continue

        # Checkbox items
        if stripped.startswith('- [x] ') or stripped.startswith('- [ ] '):
            checked = stripped.startswith('- [x]')
            text = stripped[6:].strip()
            mark = '<font color="#10b981">&#10003;</font>' if checked else '<font color="#94a3b8">&#9675;</font>'
            story.append(Paragraph(f'{mark}  {format_inline(escape_xml(text))}', styles['CheckItem']))
            i += 1
            continue

        # Bullet items
        if stripped.startswith('- ') or stripped.startswith('* '):
            text = stripped[2:].strip()
            story.append(Paragraph(f'&#8226;  {format_inline(escape_xml(text))}', styles['BulletItem']))
            i += 1
            continue

        # Numbered items
        num_match = re.match(r'^(\d+)\.\s+(.+)', stripped)
        if num_match:
            num = num_match.group(1)
            text = num_match.group(2)
            story.append(Paragraph(f'<b>{num}.</b>  {format_inline(escape_xml(text))}', styles['BulletItem']))
            i += 1
            continue

        # Regular paragraph
        if stripped:
            story.append(Paragraph(format_inline(escape_xml(stripped)), styles['BodyText2']))

        # Empty line = spacer
        if not stripped:
            story.append(Spacer(1, 2 * mm))

        i += 1

    # Build PDF
    doc = SimpleDocTemplate(
        pdf_path,
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=22 * mm,
        bottomMargin=20 * mm,
    )
    doc.build(story, onFirstPage=add_header_footer, onLaterPages=add_header_footer)
    print(f'PDF created: {pdf_path}')
    return pdf_path


if __name__ == '__main__':
    build_pdf()
