#!/usr/bin/env python3
"""
Generates a 60-second HD (1280x720) Khmer video tutorial + poster thumbnail for
BORINA PERSONAL FINANCE PRO using pure SVG vector backgrounds rasterized by ffmpeg,
ffmpeg libass (HarfBuzz complex Khmer shaping), and gentle synthesized chime audio.
"""

import math
import os
import struct
import subprocess
import tempfile
import wave

WIDTH = 1280
HEIGHT = 720
FPS = 25
CHAPTER_DURATION = 10.0  # seconds per chapter -> 60s total

BG_DARK = "#0B1220"
CARD_BG = "#131C31"
CARD_ALT = "#0F172A"
BORDER = "#26344F"
TEAL = "#0F766E"
TEAL_BRIGHT = "#14B8A6"
AMBER = "#FBBF24"
EMERALD = "#10B981"
ROSE = "#F43F5E"
SLATE_MUTED = "#334155"


def make_base_svg(chapter_idx: int) -> str:
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}">',
        f'<rect width="{WIDTH}" height="{HEIGHT}" fill="{BG_DARK}"/>',
        # Top subtle bar
        f'<rect x="0" y="0" width="{WIDTH}" height="76" fill="{CARD_ALT}"/>',
        f'<line x1="0" y1="76" x2="{WIDTH}" y2="76" stroke="{BORDER}" stroke-width="2"/>',
        # Brand mark square
        f'<rect x="48" y="18" width="40" height="40" rx="10" fill="{TEAL}"/>',
        f'<polyline points="58,44 66,36 72,40 80,28" fill="none" stroke="{AMBER}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    ]

    # Chapter progress bars top right
    for i in range(6):
        x0 = 960 + i * 44
        fill = AMBER if i == chapter_idx else (TEAL if i < chapter_idx else SLATE_MUTED)
        parts.append(f'<rect x="{x0}" y="34" width="32" height="8" rx="4" fill="{fill}"/>')

    # Left panel card
    parts.append(
        f'<rect x="48" y="108" width="620" height="530" rx="22" fill="{CARD_BG}" stroke="{BORDER}" stroke-width="2"/>'
    )
    for row in range(3):
        y0 = 266 + row * 116
        parts.append(
            f'<rect x="76" y="{y0}" width="564" height="96" rx="14" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(f'<rect x="94" y="{y0 + 24}" width="44" height="44" rx="12" fill="{TEAL}"/>')

    # Right panel visual UI mockup
    parts.append(
        f'<rect x="700" y="108" width="532" height="530" rx="22" fill="{CARD_BG}" stroke="{BORDER}" stroke-width="2"/>'
    )

    if chapter_idx == 0:
        parts.append(
            f'<rect x="732" y="146" width="468" height="104" rx="16" fill="{CARD_ALT}" stroke="{TEAL_BRIGHT}" stroke-width="2"/>'
        )
        parts.append(f'<rect x="752" y="168" width="52" height="52" rx="12" fill="{TEAL}"/>')
        parts.append(
            f'<rect x="732" y="274" width="224" height="126" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(
            f'<rect x="976" y="274" width="224" height="126" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(f'<rect x="732" y="424" width="468" height="90" rx="14" fill="{TEAL}"/>')
        parts.append(
            f'<rect x="732" y="536" width="468" height="70" rx="14" fill="{CARD_ALT}" stroke="{AMBER}" stroke-width="2"/>'
        )

    elif chapter_idx == 1:
        parts.append(f'<rect x="732" y="140" width="468" height="58" rx="12" fill="{CARD_ALT}"/>')
        parts.append(f'<rect x="738" y="146" width="150" height="46" rx="9" fill="{ROSE}"/>')
        parts.append(
            f'<rect x="732" y="218" width="468" height="108" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(
            f'<rect x="732" y="348" width="468" height="126" rx="16" fill="{CARD_ALT}" stroke="{AMBER}" stroke-width="2"/>'
        )
        parts.append(f'<rect x="756" y="426" width="420" height="20" rx="10" fill="{SLATE_MUTED}"/>')
        parts.append(f'<rect x="756" y="426" width="224" height="20" rx="10" fill="{TEAL_BRIGHT}"/>')
        parts.append(f'<rect x="732" y="496" width="468" height="108" rx="14" fill="{TEAL}"/>')

    elif chapter_idx == 2:
        parts.append(
            f'<rect x="732" y="140" width="468" height="132" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(f'<rect x="756" y="232" width="420" height="16" rx="8" fill="{SLATE_MUTED}"/>')
        parts.append(f'<rect x="756" y="232" width="264" height="16" rx="8" fill="{TEAL_BRIGHT}"/>')
        parts.append(
            f'<rect x="732" y="294" width="468" height="144" rx="16" fill="{CARD_ALT}" stroke="{EMERALD}" stroke-width="2"/>'
        )
        parts.append(
            f'<rect x="732" y="460" width="468" height="144" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )

    elif chapter_idx == 3:
        parts.append(
            f'<rect x="732" y="140" width="468" height="92" rx="16" fill="#452B0C" stroke="{AMBER}" stroke-width="2"/>'
        )
        bars = [(0.45, TEAL_BRIGHT), (0.85, AMBER), (1.0, ROSE)]
        for i, (ratio, col) in enumerate(bars):
            y0 = 256 + i * 114
            parts.append(
                f'<rect x="732" y="{y0}" width="468" height="96" rx="14" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
            )
            parts.append(f'<rect x="756" y="{y0 + 58}" width="420" height="18" rx="9" fill="{SLATE_MUTED}"/>')
            parts.append(
                f'<rect x="756" y="{y0 + 58}" width="{int(420 * ratio)}" height="18" rx="9" fill="{col}"/>'
            )

    elif chapter_idx == 4:
        parts.append(
            f'<rect x="732" y="140" width="468" height="142" rx="16" fill="{CARD_ALT}" stroke="{EMERALD}" stroke-width="2"/>'
        )
        parts.append(f'<rect x="756" y="238" width="420" height="18" rx="9" fill="{SLATE_MUTED}"/>')
        parts.append(f'<rect x="756" y="238" width="294" height="18" rx="9" fill="{EMERALD}"/>')
        parts.append(
            f'<rect x="732" y="304" width="468" height="140" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        parts.append(f'<rect x="1036" y="354" width="144" height="46" rx="10" fill="{TEAL}"/>')
        parts.append(
            f'<rect x="732" y="466" width="468" height="138" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )

    else:
        parts.append(
            f'<rect x="732" y="140" width="468" height="252" rx="16" fill="{CARD_ALT}" stroke="{BORDER}" stroke-width="1.5"/>'
        )
        heights = [(95, 62), (110, 74), (105, 86), (132, 68), (144, 78)]
        for i, (inc_h, exp_h) in enumerate(heights):
            bx = 772 + i * 80
            base_y = 356
            parts.append(
                f'<rect x="{bx}" y="{base_y - inc_h}" width="24" height="{inc_h}" rx="4" fill="{EMERALD}"/>'
            )
            parts.append(
                f'<rect x="{bx + 28}" y="{base_y - exp_h}" width="24" height="{exp_h}" rx="4" fill="{ROSE}"/>'
            )
        parts.append(f'<rect x="732" y="414" width="224" height="68" rx="12" fill="{TEAL}"/>')
        parts.append(
            f'<rect x="976" y="414" width="224" height="68" rx="12" fill="{CARD_ALT}" stroke="{AMBER}" stroke-width="2"/>'
        )
        parts.append(
            f'<rect x="732" y="504" width="468" height="100" rx="14" fill="{CARD_ALT}" stroke="{TEAL_BRIGHT}" stroke-width="2"/>'
        )

    # Bottom progress bar track
    parts.append(f'<rect x="0" y="668" width="{WIDTH}" height="52" fill="{CARD_ALT}"/>')
    parts.append(f'<line x1="0" y1="668" x2="{WIDTH}" y2="668" stroke="{BORDER}" stroke-width="2"/>')
    prog_w = int((chapter_idx + 1) / 6 * (WIDTH - 96))
    parts.append(f'<rect x="48" y="694" width="{WIDTH - 96}" height="10" rx="5" fill="{SLATE_MUTED}"/>')
    parts.append(f'<rect x="48" y="694" width="{prog_w}" height="10" rx="5" fill="{AMBER}"/>')

    parts.append("</svg>")
    return "\n".join(parts)


CHAPTERS = [
    {
        "kicker": "មេរៀនទី ១ / ៦ · ចាប់ផ្តើមប្រើប្រាស់",
        "title": "ចូលគណនី និងបង្កើតកាបូបលុយដំបូង",
        "steps": [
            ("១", "ចុះឈ្មោះ ឬចូលដោយ Google", "បង្កើតគណនីឯកជនផ្ទាល់ខ្លួន និងរក្សាទុកលើ Cloud"),
            ("២", "បន្ថែមកាបូបលុយ ឬធនាគារ", "បញ្ចូលសាច់ប្រាក់សុទ្ធ ABA អេស៊ីលីដា ឬវីង ($ និង ៛)"),
            ("៣", "កំណត់អត្រាប្តូរប្រាក់ និងរូបិយប័ណ្ណ", "ជ្រើសប្រាក់ដុល្លារ ($) ឬរៀល (៛) នៅក្នុងការកំណត់"),
        ],
        "ui_lines": [
            (820, 172, 22, "0x14B8A6", "កាបូបលុយសុទ្ធ និងធនាគារ"),
            (820, 202, 17, "0x94A3B8", "សមតុល្យគណនាដោយស្វ័យប្រវត្តិ"),
            (752, 294, 21, "0xFFFFFF", "កាបូបលុយសុទ្ធ"),
            (752, 334, 28, "0x34D399", "$250.00"),
            (752, 368, 17, "0x94A3B8", "៛400,000"),
            (996, 294, 21, "0xFFFFFF", "ធនាគារ ABA"),
            (996, 334, 28, "0xFBBF24", "$1,200.00"),
            (996, 368, 17, "0x94A3B8", "រូបិយប័ណ្ណ៖ USD"),
            (760, 454, 22, "0xFFFFFF", "+ បន្ថែមកាបូប / គណនីធនាគារ"),
            (760, 558, 21, "0xFBBF24", "បង្កើតកាបូបលុយសុទ្ធរហ័ស ($0)"),
        ],
    },
    {
        "kicker": "មេរៀនទី ២ / ៦ · កត់ត្រាប្រចាំថ្ងៃ",
        "title": "កត់ត្រាប្រតិបត្តិការរហ័ស និងថ្លៃសាំង",
        "steps": [
            ("១", "ចុចប៊ូតុង + កត់ត្រាប្រតិបត្តិការ", "ជ្រើសប្រភេទ ចំណាយ ចំណូល ឬផ្ទេរប្រាក់រវាងគណនី"),
            ("២", "បែងចែកសាំងឡាន និងសាំងម៉ូតូ", "កំណត់ថវិកាសាំងប្រចាំខែ ប្រព័ន្ធដកលុយដោយស្វ័យប្រវត្តិ"),
            ("៣", "ភ្ជាប់រូបភាពវិក្កយបត្រ", "ថត ឬជ្រើសរូបភាពវិក្កយបត្រដើម្បីរក្សាទុកជាភស្តុតាង"),
        ],
        "ui_lines": [
            (762, 156, 21, "0xFFFFFF", "ចំណាយ     |     ចំណូល     |     ផ្ទេរប្រាក់"),
            (756, 236, 21, "0xFFFFFF", "ប្រភេទ៖ ចំណាយថ្លៃសាំង (សាំងម៉ូតូ)"),
            (756, 276, 22, "0xFBBF24", "ទឹកប្រាក់៖ $5.00 · លុយសុទ្ធ"),
            (756, 364, 21, "0xFFFFFF", "ថវិកាថ្លៃសាំងប្រចាំខែ៖ $30.00"),
            (756, 392, 17, "0x34D399", "បានចំណាយ $15.00 · នៅសល់ $15.00"),
            (760, 534, 22, "0xFFFFFF", "រក្សាទុកប្រតិបត្តិការ និងភ្ជាប់វិក្កយបត្រ"),
        ],
    },
    {
        "kicker": "មេរៀនទី ៣ / ៦ · ដើរលេង ចំណូល និងប្រាក់ខែ",
        "title": "គ្រប់គ្រងដំណើរកម្សាន្ត និងប្រាក់ខែស្វ័យប្រវត្តិ",
        "steps": [
            ("១", "បង្កើតគម្រោងដើរលេងនីមួយៗ", "កំណត់ថវិកា សណ្ឋាគារ អាហារ ការធ្វើដំណើរ និងសំបុត្រ"),
            ("២", "កត់ត្រាចំណូលបន្ថែមគ្រប់ប្រភេទ", "ប្រាក់ចំណូលពីការលក់ កម្រៃជើងសារ និងការងារក្រៅម៉ោង"),
            ("៣", "កំណត់ថ្ងៃបើកប្រាក់ខែប្រចាំខែ", "បើកមុខងារស្វ័យប្រវត្តិ ដើម្បីបញ្ចូលប្រាក់ខែរាល់ខែ"),
        ],
        "ui_lines": [
            (756, 158, 21, "0xFFFFFF", "គម្រោង៖ ដំណើរកម្សាន្តសៀមរាប"),
            (756, 194, 18, "0x94A3B8", "ថវិកា៖ $250.00 · ចំណាយអស់៖ $165.00"),
            (756, 314, 21, "0x34D399", "ចំណូលបន្ថែមប្រចាំខែ"),
            (756, 352, 19, "0xFFFFFF", "ការលក់អនឡាញ៖ +$180.00"),
            (756, 386, 19, "0xFFFFFF", "ការងារក្រៅម៉ោង៖ +$120.00"),
            (756, 480, 21, "0xFBBF24", "ប្រាក់ខែស្វ័យប្រវត្តិ (ថ្ងៃទី ២៥)"),
            (756, 518, 25, "0x34D399", "+$650.00 / ខែ"),
            (756, 558, 17, "0x94A3B8", "កត់ត្រាចូលគណនីធនាគារដោយមិនស្ទួន"),
        ],
    },
    {
        "kicker": "មេរៀនទី ៤ / ៦ · គ្រប់គ្រងថវិកា",
        "title": "កំណត់ថវិកាប្រចាំខែ និងការជូនដំណឹង",
        "steps": [
            ("១", "កំណត់ថវិកាប្រចាំខែតាមប្រភេទ", "កំណត់ដែនកំណត់សម្រាប់ថវិកាសរុប ថ្លៃសាំង ឬប្រចាំថ្ងៃ"),
            ("២", "ជ្រើសរើស គ្មានដែនកំណត់ (Unlimited)", "សម្រាប់ប្រភេទចំណាយដែលមិនចាំបាច់កំណត់ចំនួនទឹកប្រាក់"),
            ("៣", "ទទួលការជូនដំណឹងពេលជិតអស់លុយ", "បង្ហាញសញ្ញាព្រមានពេលចំណាយដល់ ៨០% និងលើស ១០០%"),
        ],
        "ui_lines": [
            (756, 156, 21, "0xFBBF24", "ការជូនដំណឹង៖ ថវិកាចំណាយដល់ ៨៥%"),
            (756, 190, 17, "0xFDE68A", "បានប្រើ $170.00 ក្នុងចំណោម $200.00"),
            (756, 272, 20, "0xFFFFFF", "ថ្លៃសាំង — ៤៥% ($13.50 / $30.00)"),
            (756, 386, 20, "0xFBBF24", "អាហារ និងភេសជ្ជៈ — ៨៥% ($170 / $200)"),
            (756, 500, 20, "0xFB7185", "ទិញទំនិញ — ១០០% (ដល់ដែនកំណត់)"),
        ],
    },
    {
        "kicker": "មេរៀនទី ៥ / ៦ · សន្សំ វិក្កយបត្រ និងបំណុល",
        "title": "ប្រាក់សន្សំ វិក្កយបត្រទឹក/ភ្លើង និងបំណុល",
        "steps": [
            ("១", "បង្កើតគោលដៅប្រាក់សន្សំ និងបម្រុងបន្ទាន់", "ផ្ទេរលុយចូល-ដកចេញ និងតាមដានភាគរយនៃគោលដៅ"),
            ("២", "គ្រប់គ្រងវិក្កយបត្រប្រចាំខែ", "ទឹក ភ្លើង អ៊ីនធឺណិត ថ្លៃជួល — ចុច «បង់ប្រាក់រួច» ១ ដង"),
            ("៣", "កត់ត្រាបំណុលជំពាក់គេ និងគេជំពាក់យើង", "កត់ត្រាការសងរំលស់ជាដំណាក់កាល និងប្រវត្តិសង"),
        ],
        "ui_lines": [
            (756, 160, 21, "0x34D399", "គោលដៅ៖ ប្រាក់បម្រុងបន្ទាន់ (៧០%)"),
            (756, 196, 19, "0xFFFFFF", "$700.00 / $1,000.00"),
            (756, 324, 21, "0xFFFFFF", "វិក្កយបត្រអគ្គិសនី · ថ្ងៃទី ១០"),
            (756, 364, 23, "0xFBBF24", "៛120,000"),
            (1054, 366, 18, "0xFFFFFF", "បង់ប្រាក់រួច"),
            (756, 488, 21, "0xFFFFFF", "បំណុល៖ គេជំពាក់យើង / ជំពាក់គេ"),
            (756, 526, 19, "0x34D399", "សងបានខ្លះ · កត់ត្រារំលស់តាមកាលបរិច្ឆេទ"),
        ],
    },
    {
        "kicker": "មេរៀនទី ៦ / ៦ · របាយការណ៍ និងការដំឡើង",
        "title": "មើលរបាយការណ៍ និងដំឡើងជា App លើទូរសព្ទ",
        "steps": [
            ("១", "វិភាគរបាយការណ៍ប្រចាំថ្ងៃ ខែ និងឆ្នាំ", "មើលក្រាហ្វិកប្រៀបធៀបចំណូល ចំណាយ និងប្រាក់សន្សំ"),
            ("២", "នាំចេញឯកសារ CSV / Excel / PDF", "ទាញយកទិន្នន័យ ឬបោះពុម្ពរបាយការណ៍ទុកប្រើប្រាស់"),
            ("៣", "ដំឡើងជា App ពេញអេក្រង់លើ iOS និង Android", "ចុច «ដំឡើងកម្មវិធី» ឬ Add to Home Screen លើ Safari"),
        ],
        "ui_lines": [
            (756, 158, 20, "0xFFFFFF", "ក្រាហ្វិកចំណូល (បៃតង) និងចំណាយ (ក្រហម)"),
            (756, 434, 20, "0xFFFFFF", "នាំចេញ Excel (.xls)"),
            (1002, 434, 20, "0xFBBF24", "បោះពុម្ព PDF"),
            (756, 522, 21, "0x14B8A6", "ដំឡើងជា App លើ iPhone, iPad និង Android"),
            (756, 558, 17, "0x94A3B8", "បើកប្រើពេញអេក្រង់ គ្មានរបារកម្មវិធីរុករក"),
        ],
    },
]


def build_ass(ass_path: str):
    lines = [
        "[Script Info]",
        "ScriptType: v4.00+",
        f"PlayResX: {WIDTH}",
        f"PlayResY: {HEIGHT}",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        "Style: Brand,Noto Sans Khmer,22,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: Kicker,Noto Sans Khmer,21,&H0024BFFA,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: Title,Noto Sans Khmer,31,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: StepNum,Noto Sans Khmer,22,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1",
        "Style: StepHead,Noto Sans Khmer,20,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: StepDesc,Noto Sans Khmer,17,&H00CBD5E1,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: UI,Noto Sans Khmer,21,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "Style: Footer,Noto Sans Khmer,17,&H0094A3B8,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]

    def fmt_time(sec: float) -> str:
        h = int(sec // 3600)
        m = int((sec % 3600) // 60)
        s = sec % 60
        return f"{h}:{m:02d}:{s:05.2f}"

    def hex_to_ass_bgr(h: str) -> str:
        val = h.replace("0x", "")
        r, g, b = val[0:2], val[2:4], val[4:6]
        return f"&H{b}{g}{r}&"

    for idx, ch in enumerate(CHAPTERS):
        t0 = idx * CHAPTER_DURATION
        t1 = (idx + 1) * CHAPTER_DURATION
        s_t0 = fmt_time(t0)
        s_t1 = fmt_time(t1)

        lines.append(
            f"Dialogue: 0,{s_t0},{s_t1},Brand,,0,0,0,,{{\\pos(106,24)}}BORINA PERSONAL FINANCE PRO — វីដេអូណែនាំ"
        )
        lines.append(
            f"Dialogue: 1,{s_t0},{s_t1},Kicker,,0,0,0,,{{\\fad(250,250)\\pos(76,134)}}{ch['kicker']}"
        )
        lines.append(
            f"Dialogue: 1,{s_t0},{s_t1},Title,,0,0,0,,{{\\fad(250,250)\\pos(76,174)}}{ch['title']}"
        )

        for s_idx, (num_kh, s_title, s_desc) in enumerate(ch["steps"]):
            y0 = 266 + s_idx * 116
            step_start = fmt_time(t0 + 0.35 + s_idx * 1.0)
            lines.append(
                f"Dialogue: 2,{step_start},{s_t1},StepNum,,0,0,0,,{{\\fad(250,200)\\pos(116,{y0 + 46})}}{num_kh}"
            )
            lines.append(
                f"Dialogue: 2,{step_start},{s_t1},StepHead,,0,0,0,,{{\\fad(250,200)\\pos(156,{y0 + 18})}}{s_title}"
            )
            lines.append(
                f"Dialogue: 2,{step_start},{s_t1},StepDesc,,0,0,0,,{{\\fad(250,200)\\pos(156,{y0 + 54})}}{s_desc}"
            )

        ui_start = fmt_time(t0 + 0.25)
        for ux, uy, usize, ucol, utext in ch["ui_lines"]:
            bgr = hex_to_ass_bgr(ucol)
            lines.append(
                f"Dialogue: 2,{ui_start},{s_t1},UI,,0,0,0,,{{\\fad(250,200)\\fs{usize}\\c{bgr}\\pos({ux},{uy})}}{utext}"
            )

        lines.append(
            f"Dialogue: 1,{s_t0},{s_t1},Footer,,0,0,0,,{{\\pos(48,672)}}ជំពូកទី {idx + 1} នៃ ៦ · កម្មវិធីគ្រប់គ្រងហិរញ្ញវត្ថុផ្ទាល់ខ្លួនជាភាសាខ្មែរ"
        )

    with open(ass_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def build_chime_audio(wav_path: str, total_seconds: float):
    sample_rate = 44100
    total_samples = int(total_seconds * sample_rate)
    samples = [0.0] * total_samples

    chords = [
        [523.25, 659.25, 783.99],
        [587.33, 739.99, 880.00],
        [659.25, 783.99, 987.77],
        [523.25, 659.25, 1046.50],
        [587.33, 783.99, 880.00],
        [523.25, 659.25, 783.99, 1046.50],
    ]

    for idx, notes in enumerate(chords):
        start_s = idx * CHAPTER_DURATION
        for n_idx, freq in enumerate(notes):
            note_start = start_s + n_idx * 0.14
            start_sample = int(note_start * sample_rate)
            dur_samples = int(1.6 * sample_rate)
            for i in range(dur_samples):
                pos = start_sample + i
                if pos >= total_samples:
                    break
                t = i / sample_rate
                env = min(1.0, t / 0.02) * math.exp(-3.2 * t)
                samples[pos] += 0.08 * env * math.sin(2.0 * math.pi * freq * t)

    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for s in samples:
            clamped = max(-0.95, min(0.95, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))


def main():
    out_dir = os.path.join("public", "tutorials")
    os.makedirs(out_dir, exist_ok=True)
    mp4_out = os.path.join(out_dir, "borina-finance-guide-km.mp4")
    poster_out = os.path.join(out_dir, "tutorial-poster.png")

    with tempfile.TemporaryDirectory() as tmp:
        concat_txt = os.path.join(tmp, "concat.txt")
        ass_path = os.path.join(tmp, "subtitles.ass")
        wav_path = os.path.join(tmp, "chimes.wav")

        concat_lines = []
        for idx in range(len(CHAPTERS)):
            svg_path = os.path.join(tmp, f"slide_{idx}.svg")
            png_path = os.path.join(tmp, f"slide_{idx}.png")
            with open(svg_path, "w", encoding="utf-8") as sf:
                sf.write(make_base_svg(idx))
            subprocess.run(
                ["ffmpeg", "-y", "-i", svg_path, "-frames:v", "1", png_path],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            concat_lines.append(f"file '{png_path}'")
            concat_lines.append(f"duration {CHAPTER_DURATION}")
        last_slide = os.path.join(tmp, f"slide_{len(CHAPTERS) - 1}.png")
        concat_lines.append(f"file '{last_slide}'")
        with open(concat_txt, "w", encoding="utf-8") as f:
            f.write("\n".join(concat_lines))

        build_ass(ass_path)
        build_chime_audio(wav_path, len(CHAPTERS) * CHAPTER_DURATION)

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                concat_txt,
                "-i",
                wav_path,
                "-vf",
                f"fps={FPS},format=yuv420p,ass={ass_path}",
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-crf",
                "23",
                "-c:a",
                "aac",
                "-b:a",
                "96k",
                "-movflags",
                "+faststart",
                "-shortest",
                mp4_out,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                "3.2",
                "-i",
                mp4_out,
                "-frames:v",
                "1",
                poster_out,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

    print(
        f"Generated {mp4_out} ({os.path.getsize(mp4_out) / 1024:.1f} KB) and {poster_out} ({os.path.getsize(poster_out) / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()
