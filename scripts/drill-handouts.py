"""Run after node scripts/drill-frames.cjs. Requires ReportLab for offline authoring only."""
from pathlib import Path
import json
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

NAVY, TEAL, INK = '#10254a', '#006f66', '#283f60'
W, H = A4
EDGE = 30
RIGHT = W - EDGE
WIDTH = RIGHT - EDGE
STEP = (WIDTH + 12) / 3


def handout(source):
    data = json.loads(source.read_text(encoding='utf-8'))
    drill = data['activity']
    path = Path('assets/drills') / (drill['id'] + '.pdf')
    page = Canvas(str(path), pagesize=A4, invariant=1, pageCompression=1)
    page.setAuthor('CourtUmpire')
    page.setTitle(drill['title'] + ' | CourtUmpire')
    page.setSubject(drill['objective'])

    def label(x, y, text, size, colour=NAVY, bold=False, right=False, width=WIDTH):
        font = 'Helvetica-Bold' if bold else 'Helvetica'
        text = text.replace('→', 'to').replace('‑', '-')
        assert page.stringWidth(text, font, size) <= width + 0.1, (path, text)
        page.setFont(font, size)
        page.setFillColor(HexColor(colour))
        draw = page.drawRightString if right else page.drawString
        draw(x, H - y, text)

    def rule(y, colour='#b5c5d6', weight=.6):
        page.setLineWidth(weight)
        page.setStrokeColor(HexColor(colour))
        page.line(EDGE, H-y, RIGHT, H-y)

    def copy(x, y, text, size, width, max_lines):
        lines = simpleSplit(text.replace('→', 'to'), 'Helvetica', size, width)
        assert len(lines) <= max_lines, (path, lines)
        for i, line in enumerate(lines):
            label(x, y + i * (size+2.3), line, size, INK, width=width)

    label(EDGE, 37, 'Court', 22, bold=True)
    label(EDGE + page.stringWidth('Court', 'Helvetica-Bold', 22), 37, 'Umpire', 22, TEAL, True)
    people = '1 PLAYER' if drill['players'][0] == 1 else f"{drill['players'][0]} PLAYERS"
    label(RIGHT, 36, f"{people}    /    {drill['level'].upper()}    /    {drill['suggested']} MIN",
          10, TEAL, True, True)
    rule(51, TEAL, 1.4)
    label(EDGE, 80, drill['title'], 23, bold=True)
    label(EDGE, 102, data['summary'], 11.1, INK)
    assert len(data['panels']) == 6
    for i, (_, title, notes) in enumerate(data['panels']):
        x, y = EDGE + STEP * (i % 3), 129 + 280 * (i//3)
        label(x, y, f'{i+1:02}', 11.4, TEAL, True)
        label(x+19, y, title, 11.4, bold=True, width=STEP-30)
        iw = 161
        ih = 518 * iw/440
        image = source.with_name(f'{source.stem}-{i}.png')
        page.drawImage(str(image), x+(STEP-12-iw)/2, H-y-ih-8, iw, ih)
        copy(x, y+209, notes, 10.1, STEP-12, 4)
    rule(389)
    rule(672)
    label(EDGE, 692, 'HOW TO READ THE COURT', 9, TEAL, True)
    key = data.get('printKey', 'Arrow = ball path     /     Ring = bounce     /     Dashes = movement')
    if data.get('qr') and not data.get('printKey') and any(t[4] == 'T' for t in drill['diagram']['targets']):
        key = 'T = shaded target   /   Arrow = flight   /   Ring = bounce   /   Dashes = movement'
    label(179, 692, key, 9.8, INK, width=RIGHT-179)
    label(EDGE, 717, 'Scoring and rotation', 13.5, bold=True)
    copy(EDGE, 735, drill['scoring'] + ' ' + drill['rotation'], 10.5, WIDTH, 5)
    rule(800)
    if data.get('qr'):
        from reportlab.graphics.barcode import createBarcodeDrawing
        url = 'https://courtumpire.com/tennis-drills/' + drill['slug'] + '/'
        code = createBarcodeDrawing('QR', value=url, width=38, height=38)
        code.drawOn(page, 358, 2)
        page.linkURL(url, (358, 2, 396, 40))
    label(EDGE, 820, 'Leave room for the swing on both sides.' if data.get('ballFree') else 'Pause to clear loose balls before starting again.', 9.25, INK)
    label(RIGHT, 820, 'Full drill at courtumpire.com', 10, TEAL, True, True)
    page.linkURL('https://courtumpire.com/tennis-drills/' + drill['slug'] + '/', (RIGHT-136,H-823,RIGHT,H-809))
    page.showPage()
    page.save()
    print(path, path.stat().st_size)


if __name__ == '__main__':
    for source in sorted(Path('.local-review/panels').glob('*.json')):
        handout(source)
