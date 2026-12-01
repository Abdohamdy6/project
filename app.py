from collections import defaultdict
import base64
import io
import re

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd
from flask import Flask, render_template, request

app = Flask(__name__)

FIRST_FOUR_YEARS_MAX = 3630
FIFTH_YEAR_WORK_MAX = 538
FIFTH_YEAR_TOTAL_MAX = 1245
REMAINING_5TH_YEAR_MAX = FIFTH_YEAR_TOTAL_MAX - FIFTH_YEAR_WORK_MAX  # 707
CURRENT_TOTAL_MAX = FIRST_FOUR_YEARS_MAX + FIFTH_YEAR_WORK_MAX        # 4168
GRAND_TOTAL_MAX = FIRST_FOUR_YEARS_MAX + FIFTH_YEAR_TOTAL_MAX         # 4875

SUBJECT_DISPLAY_MAP = {
    'OB/GYN (امراض النسا والتوليد)':         'OB/GYN',
    'PEDIATRICS (الاطفال)':                  'Pediatrics',
    'PEDIATRIC SURGERY (جراحة الاطفال)':     'Pediatric Surgery',
    'ORTHOPEDICS (جراحة العظام)':            'Orthopedics',
    'ANESTHESIA & ICU (التخدير والطب الحرج)': 'Anesthesia & ICU',
    'OPHTHALMOLOGY (طب وجراحة العين)':       'Ophthalmology',
    'ENT (انف واذن)':                        'ENT',
    'EMERGENCY & TOX (طوارئ وسموم)':         'Emergency Medicine & Toxicology',
    'FAMILY MEDICINE (طب الاسرة)':           'Family Medicine',
}

sheet1_df = pd.read_excel("data.xlsx", sheet_name="Sheet1")
sheet2_df = pd.read_excel("data.xlsx", sheet_name="Sheet2")
sheet1_df['ID'] = sheet1_df['ID'].astype(str).str.strip()
sheet2_df['ID'] = sheet2_df['ID'].astype(str).str.strip()

# Load residency data
def _load_residency_excel(path, dtype=None):
    try:
        return pd.read_excel(path, dtype=dtype)
    except FileNotFoundError:
        return pd.DataFrame()


residency_24_df = _load_residency_excel("24.xlsx")
residency_25_df = _load_residency_excel("25.xlsx")
residency_26_df = _load_residency_excel("26.xlsx", dtype=str)
if not residency_26_df.empty:
    residency_26_df = residency_26_df.fillna('')

# ──────────────────────────────────────────────────────────────────
#  RESIDENCY PREDICTION HELPERS
# ──────────────────────────────────────────────────────────────────

DEFAULT_HOSPITAL = 'المستشفى الرئيسي – الإسكندرية'

HOSPITAL_MAP = {
    'الطلبة':                          'مستشفى الطلبة',
    'مستشفى الطلبة':                   'مستشفى الطلبة',
    'طلبة الجامعة':                    'مستشفى الطلبة',
    'برج العرب':                       'برج العرب',
    'معهد بحوث':                       'معهد البحوث الطبية',
    'معهد البحوث':                     'معهد البحوث الطبية',
    'معهد البحوث الطبية':              'معهد البحوث الطبية',
    'معهد البحوث الطبية لأبحاث':       'معهد البحوث الطبية',
    'سموحة':                           'مستشفى سموحة',
    'مستشفى سموحة':                    'مستشفى سموحة',
    'المعهد العالي للصحة العامة':      'المعهد العالي للصحة العامة',
    'الرئيسي الجامعي':                 DEFAULT_HOSPITAL,
    'الشاطبي':                         DEFAULT_HOSPITAL,
    'شاطبي':                           DEFAULT_HOSPITAL,
    'الحضرة':                          DEFAULT_HOSPITAL,
    'كلية الطب':                       DEFAULT_HOSPITAL,
}

UNIT_TO_SPECIALTY = {
    'وحدة الغدد الصماء':                      'باطنة غدد',
    'وحدة الأمراض الروماتيزمية':               'باطنة روماتيزم',
    'وحدة الجهاز الهضمي':                     'باطنة جهاز هضمي',
    'وحدة أمراض الكبد والمرارة والبنكرياس':    'باطنة كبد',
    'وحدة السكر والميتابوليزم':                'باطنة سكر',
    'وحدة أمراض وزراعة الكلى':                'باطنة كلى',
    'وحدة أمراض الدم':                        'باطنة دم',
    'وحدة طب المسنين':                        'باطنة مسنين',
    'وحدة الجهاز الهضمي العلوي والكبد ب':     'جراحة جهاز هضمي',
    'وحدة الجهاز الهضمي العلوي والكبد':       'جراحة جهاز هضمي',
    'وحدة جراحة الأورام':                     'جراحة أورام',
    'وحدة جراحة الأوعية الدموية':             'جراحة أوعية',
    'وحدة جراحة الرأس والعنق':                'جراحة رأس وعنق',
    'وحدة جراحة الشرج والقولون':              'جراحة شرج وقولون',
}

NON_HOSPITAL_MAP = {
    'باثولوجي':                                    'باثولوجي',
    'وراثة':                                        'وراثة',
    'قسم طب الأطفال':                              None,
    'ادارة المستشفيات':                             'ادارة مستشفيات',
    'الادارة والتخطيط والسياسة الصحية':            'ادارة صحية',
    'طب صناعات':                                    'طب صناعات',
    'صحة عامة':                                     'صحة عامة',
    'صحة الام والطفل':                              'صحة أم وطفل',
    'صحة المسنين':                                  'صحة مسنين',
}

SPECIALTY_NORM = {
    'القلب والأوعية الدموية':                       'قلب وأوعية دموية',
    'أمراض القلب والأوعية الدموية':                'قلب وأوعية دموية',
    'طب الأطفال':                                   'أطفال',
    'جراحة الأطفال':                                'جراحة أطفال',
    'العناية المركزة للأطفال بجراحة الأطفال':      'عناية جراحة أطفال',
    'العناية المركزة للأطفال بجراحة المخ والأعصاب': 'عناية مخ وأعصاب',
    'جراحة العظام والإصابات':                      'جراحة عظام',
    'جراحة العظام والاصابات':                      'جراحة عظام',
    'جراحة القلب والصدر':                          'جراحة قلب وصدر',
    'الجراحة العامة':                               'جراحة',
    'الجراحة التجريبية والاكلينيكية':              'جراحة',
    'الباطنة العامة':                               'باطنة',
    'الباطنة التجريبية والاكلينيكية':              'باطنة',
    'الباطنه التجريبية والاكلينيكية':              'باطنة',
    'الباطنة':                                      'باطنة',
    'أمراض الدم':                                   'باطنة دم',
    'أمراض النساء والتوليد':                       'نسا وتوليد',
    'الأمراض الجلدية والتناسلية وأمراض الذكورة':   'جلدية',
    'الأمراض الصدرية':                             'صدرية',
    'الأنف والأذن والحنجرة':                       'أنف وأذن وحنجرة',
    'الانف والاذن والحنجرة':                       'أنف وأذن وحنجرة',
    'الروماتيزم والتأهيل والطب الطبيعي':           'طب طبيعي',
    'التخدير والعناية المركزة الجراحية':           'تخدير وعناية',
    'التخدير وعلاج الألم':                         'تخدير',
    'التخدير وعلاج الالم':                         'تخدير',
    'أمراض المخ والأعصاب والطب النفسي':            'نفسية وعصبية',
    'جراحة المخ والاعصاب':                         'جراحة مخ وأعصاب',
    'الأشعة التشخيصية':                            'أشعة تشخيصية',
    'الاشعة التشخيصية':                            'أشعة تشخيصية',
    'الأشعة التشخيصية والتداخلية':                 'أشعة',
    'الاشعة التشخيصية والتداخلية':                 'أشعة',
    'علاج الأورام والطب النووى':                   'علاج الأورام والطب النووي',
    'علاج ابحاث الأورام':                          'علاج الأورام والطب النووي',
    'جراحة المسالك البولية':                       'جراحة مسالك',
    'جراحة المسالك':                               'جراحة مسالك',
    'جراحة التجميل':                               'جراحة تجميل',
    'الطب الشرعي':                                 'طب شرعي',
    'طب الطوارئ':                                  'طوارئ',
    'طب الطوارئ والاصابات':                        'طوارئ',
    'طب المجتمع':                                  'طب مجتمع',
    'الباثولوجيا':                                  'باثولوجي',
    'الباثولوجيا الإكلينيكية':                     'كلينيكال باثولوجي',
    'الباثولوجيا الاكلينيكية':                     'كلينيكال باثولوجي',
    'التشريح':                                      'اناتومي',
    'الفارماكولوجي':                                'فارما',
    'الفسيولوجيا':                                  'فسيولوجي',
    'الميكروبيولوجيا':                              'ميكروبيولوجي',
    'الاحياء الدقيقة':                              'ميكروبيولوجي',
    'الهستولوجيا':                                  'هستولوجي',
    'الكيمياء الحيوية':                             'بايوكيمستري',
    'الطفيليات':                                    'باراسيتولوجي',
    'الوراثة الانسانية':                            'وراثة',
    'المعلوماتية الحيوية الطبية والاحصاء الطبي':    'بيوانفورماتيكس',
    'الاحصاءات الحيوية':                            'احصاء حيوي',
    'الوبائيات':                                    'صحة عامة',
    'التغذية':                                      'تغذية',
    'التعليم الطبي':                                'تعليم طبي',
    'الادارة الصحية والعلوم السلوكية':              'ادارة مستشفيات',
    'صحة الاسرة':                                   'صحة الاسرة',
    'الأمراض الجلدية والتناسلية':                   'جلدية',
    'المخ والأعصاب والطب النفسي':                    'نفسية وعصبية',
    'باطنة عامة':                                    'باطنة',
    'باطنة عامة وحدة أمراض الدم':                    'باطنة دم',
    'وحدة أمراض الدم':                               'باطنة دم',
    'باطنة عامة وحدة الأمراض الروماتيزمية':           'باطنة روماتيزم',
    'باطنة عامة وحدة الجهاز الهضمي':                 'باطنة جهاز هضمي',
    'باطنة عامة وحدة السكر والميتابوليزم':           'باطنة سكر',
    'باطنة عامة وحدة الغدد':                         'باطنة غدد',
    'باطنة عامة وحدة الكبد والمرارة':                'باطنة كبد',
    'باطنة عامة وحدة الكلى':                         'باطنة كلى',
    'باطنة وحدة أمراض الكلى':                        'باطنة كلى',
    'وحدة أمراض الكلى':                              'باطنة كلى',
    'باطنة عامة وحدة طب المسنين':                    'باطنة مسنين',
    'تخدير وعناية مركزة جراحية':                     'تخدير وعناية',
    'تخدير وعناية مركزة جراحية وعلاج الألم':         'تخدير وعناية',
    'تشريح':                                         'اناتومي',
    'جراحة الأوعية الدموية':                         'جراحة أوعية',
    'جراحة العظام':                                  'جراحة عظام',
    'جراحة المخ والأعصاب':                           'جراحة مخ وأعصاب',
    'جراحة تجريبية':                                 'جراحة',
    'جراحة عامة':                                    'جراحة',
    'جراحة عامة وحدة الأوعية الدموية':               'جراحة أوعية',
    'جراحة عامة وحدة التجميل':                       'جراحة تجميل',
    'جراحة عامة وحدة جراحة التجميل':                 'جراحة تجميل',
    'جراحة عامة وحدة الجهاز الهضمي والكبد أ (Hepatobiliary)': 'جراحة كبد ومرارة',
    'جراحة عامة وحدة الجهاز الهضمي والكبد ب (GIT)':  'جراحة جهاز هضمي',
    'جراحة عامة وحدة الجهاز هضمي والكبد ب (GIT)':    'جراحة جهاز هضمي',
    'جراحة عامة وحدة الرأس والعنق':                  'جراحة رأس وعنق',
    'جراحة عامة وحدة الشرج والقولون':                'جراحة شرج وقولون',
    'جراحة عامة وحدة جراحة الأطفال':                 'جراحة أطفال',
    'جراحة عامة وحدة جراحة الأورام':                 'جراحة أورام',
    'طب الطوارئ والإصابات':                          'طوارئ',
    'طب المجتمع - الصحة العامة':                     'صحة عامة',
    'طب المجتمع - صحة عامة':                         'صحة عامة',
    'طب المجتمع - طب الصناعات':                       'طب صناعات',
    'طفيليات/باراسايتولوجي':                          'باراسيتولوجي',
    'طفيليات/باراسيتولوجي':                           'باراسيتولوجي',
    'علاج الأورام':                                  'علاج الأورام والطب النووي',
    'فارماكولوجي':                                   'فارما',
    'كيمياء حيوية':                                  'بايوكيمستري',
    'مايكروبايولوجي':                                'ميكروبيولوجي',
    'هيستولوجي':                                     'هستولوجي',
    'وحدة العناية المركزة بجراحة الأطفال':           'عناية جراحة أطفال',
    'وحدة العناية المركزة بجراحة المخ والأعصاب أطفال': 'عناية مخ وأعصاب',
    'وحدة العناية المركزة لجراحة المخ والأعصاب أطفال': 'عناية مخ وأعصاب',
    'باثولوجية كيميائية':                            'الباثولوجية الكيميائية',
}


def _normalize_specialty(raw: str) -> str:
    """Apply canonical name mapping to a specialty string."""
    cleaned = re.sub(r'\s+', ' ', str(raw).strip())
    return SPECIALTY_NORM.get(cleaned, cleaned)


def get_canonical_entry(raw_name: str, raw_hospital: str = None):
    """Convert any raw 2024, 2025, or 2026 residency entry to (canonical_specialty, canonical_hospital)."""
    raw = str(raw_name).strip()

    if raw_hospital is not None:
        hosp_clean = str(raw_hospital).strip()
        hospital = (
            DEFAULT_HOSPITAL
            if (not hosp_clean or hosp_clean == '-')
            else HOSPITAL_MAP.get(hosp_clean, hosp_clean)
        )
        return _normalize_specialty(raw), hospital

    unit_m = re.search(r'\(([^)]*وحدة[^)]*)\)', raw)
    if unit_m:
        unit_text = unit_m.group(1).strip()
        for key, canonical in UNIT_TO_SPECIALTY.items():
            if key in unit_text:
                return canonical, DEFAULT_HOSPITAL
        base = re.sub(r'\s*\([^)]+\)', '', raw).strip()
        return _normalize_specialty(base), DEFAULT_HOSPITAL

    paren_m = re.match(r'^(.*?)\s*\(([^)]+)\)\s*$', raw)
    if paren_m:
        base_part = paren_m.group(1).strip()
        paren_part = paren_m.group(2).strip()

        if paren_part in NON_HOSPITAL_MAP:
            override = NON_HOSPITAL_MAP[paren_part]
            if override is None:
                return _normalize_specialty(base_part), DEFAULT_HOSPITAL
            return override, DEFAULT_HOSPITAL

        hospital = HOSPITAL_MAP.get(paren_part, paren_part)
        return _normalize_specialty(base_part), hospital

    return _normalize_specialty(raw), DEFAULT_HOSPITAL


def _normalize_26_row(row):
    """Normalize a 2026 residency row into unified display and prediction fields."""
    rank_raw = str(row.get('RANK', '')).strip()
    if rank_raw.endswith('.0') and rank_raw[:-2].isdigit():
        rank_raw = rank_raw[:-2]
    res_raw = str(row.get('RESIDENCY', '')).strip()
    hosp_raw = str(row.get('HOSPITAL', '')).strip()
    status_raw = str(row.get('STATUS', '')).strip()
    waiting_raw = str(row.get('WAITING', '')).strip()
    notes_raw = str(row.get('NOTES', '')).strip()

    has_residency = bool(res_raw and res_raw != '-' and res_raw.lower() != 'nan')
    if status_raw == 'بوست':
        status = 'بوست'
        residency_display = res_raw if has_residency else '-'
    elif has_residency:
        status = 'بدون بوست'
        residency_display = res_raw
    elif waiting_raw == 'Waiting':
        status = 'ويتنج'
        residency_display = 'ويتنج'
    else:
        status = 'لم يحضر'
        residency_display = 'لم يحضر'

    hospital_display = hosp_raw if (hosp_raw and hosp_raw != '-' and hosp_raw.lower() != 'nan') else '-'
    notes_display = notes_raw if (notes_raw and notes_raw != '-' and notes_raw.lower() != 'nan') else ''

    return {
        'RANK': rank_raw if rank_raw else '-',
        'RESIDENCY': residency_display,
        'HOSPITAL': hospital_display,
        'STATUS': status,
        'NOTES': notes_display,
        '_raw_residency': res_raw if has_residency else '',
        '_raw_hospital': hosp_raw,
    }


def _build_records(df24, df25, df26=None):
    """Flatten residency dataframes into a list of dicts with numeric rank."""
    records = []
    for year, df in [('2024', df24), ('2025', df25)]:
        if df is None or df.empty:
            continue
        for _, row in df.iterrows():
            try:
                rank_num = int(str(row.get('RANK', '')).strip())
            except (ValueError, TypeError):
                continue
            residency = str(row.get('RESIDENCY', '')).strip()
            if not residency or residency.lower() == 'nan':
                continue
            status = str(row.get('STATUS', '')).strip()
            specialty, hospital = get_canonical_entry(residency)
            records.append({
                'year': year,
                'rank': rank_num,
                'specialty': specialty,
                'hospital': hospital,
                'is_post': status == 'بوست',
                'status': status,
            })

    if df26 is not None and not df26.empty:
        for _, row in df26.iterrows():
            norm = _normalize_26_row(row)
            try:
                rank_num = int(norm['RANK'])
            except (ValueError, TypeError):
                continue
            if not norm['_raw_residency']:
                continue
            specialty, hospital = get_canonical_entry(norm['_raw_residency'], norm['_raw_hospital'])
            status = norm['STATUS']
            records.append({
                'year': '2026',
                'rank': rank_num,
                'specialty': specialty,
                'hospital': hospital,
                'is_post': status == 'بوست',
                'status': status,
            })

    return records


def _calc_probability(student_rank, min_rank, max_rank):
    """Sigmoid-inspired probability that a student matches a residency."""
    if max_rank == 0:
        return 5
    if student_rank <= min_rank:
        return 95
    if student_rank > max_rank * 1.3:
        return 3
    if student_rank > max_rank:
        excess = student_rank - max_rank
        buffer = max_rank * 0.3
        return max(4, int(30 * (1 - excess / buffer)))
    span = max_rank - min_rank
    if span == 0:
        return 90
    pos = student_rank - min_rank
    return max(30, int(95 - 65 * pos / span))


def get_summary_top3(post_preds):
    """Pick the top 3 post specialties balancing match probability and competitiveness."""
    if not post_preds:
        return []
    max_min_rank = max(p['min_rank'] for p in post_preds) or 1
    scored = []
    for p in post_preds:
        prob_norm = p['probability'] / 100
        prestige = 0.15 + 0.85 * (1 - p['min_rank'] / max_min_rank)
        score = prob_norm * prestige
        scored.append((score, p))
    scored.sort(key=lambda x: -x[0])
    return [p for _, p in scored[:3]]


def get_residency_predictions(student_rank: int, df24, df25, df26=None):
    """Return (post_list, nopost_list) sorted by probability descending."""
    records = _build_records(df24, df25, df26)
    valid = [r for r in records if r['status'] in ('بوست', 'بدون بوست')]

    groups = defaultdict(list)
    for r in valid:
        groups[(r['specialty'], r['hospital'], r['is_post'])].append(r)

    post_list, nopost_list = [], []
    for (specialty, hospital, is_post), grp in groups.items():
        ranks = [r['rank'] for r in grp]
        min_rank = min(ranks)
        max_rank = max(ranks)
        years = sorted(set(r['year'] for r in grp))
        prob = _calc_probability(student_rank, min_rank, max_rank)

        entry = {
            'specialty': specialty,
            'hospital': hospital,
            'is_post': is_post,
            'probability': prob,
            'min_rank': min_rank,
            'max_rank': max_rank,
            'years': years,
            'sample_size': len(grp),
        }
        (post_list if is_post else nopost_list).append(entry)

    post_list.sort(key=lambda x: -x['probability'])
    nopost_list.sort(key=lambda x: -x['probability'])
    return post_list, nopost_list


# ──────────────────────────────────────────────────────────────────
#  MATPLOTLIB GRAPH HELPERS (PRESERVED UNCHANGED)
# ──────────────────────────────────────────────────────────────────

def _fig_to_base64():
    """Serialize the current matplotlib figure to a base64 PNG string."""
    buf = io.BytesIO()
    plt.savefig(buf, format='png', bbox_inches='tight', dpi=110)
    buf.seek(0)
    img_b64 = base64.b64encode(buf.getvalue()).decode('utf8')
    buf.close()
    plt.close()
    return img_b64


def build_remaining_5th_year_plot(fifth_year_work_score, current_total_score=None,
                                  required_remaining_score=None, target_percentage=None):
    """Render a 5th-year & overall remaining marks breakdown chart."""
    if pd.isna(fifth_year_work_score):
        return None

    work_earned = float(fifth_year_work_score)
    work_lost = max(0.0, FIFTH_YEAR_WORK_MAX - work_earned)

    has_total = current_total_score is not None and pd.notna(current_total_score)
    fig, axes = plt.subplots(
        2 if has_total else 1, 1,
        figsize=(9, 5.4 if has_total else 2.8),
        gridspec_kw={'hspace': 1.05} if has_total else None,
    )
    if not has_total:
        axes = [axes]

    ax1 = axes[0]
    y1 = 0
    ax1.barh(y1, work_earned, color='#26a69a', height=0.5, label=f'5th Year Work Earned: {work_earned:.2f}')
    ax1.barh(y1, work_lost, left=work_earned, color='#ef9a9a', height=0.5, label=f'5th Year Work Lost: {work_lost:.2f}')

    rem_left = FIFTH_YEAR_WORK_MAX
    if required_remaining_score is None:
        ax1.barh(y1, REMAINING_5TH_YEAR_MAX, left=rem_left, color='#42a5f5', height=0.5,
                 label=f'Remaining 5th Year: {REMAINING_5TH_YEAR_MAX}')
    elif required_remaining_score <= 0:
        ax1.barh(y1, REMAINING_5TH_YEAR_MAX, left=rem_left, color='#66bb6a', height=0.5,
                 label=f'Remaining 5th Year: {REMAINING_5TH_YEAR_MAX} (Target Met)')
    elif required_remaining_score <= REMAINING_5TH_YEAR_MAX:
        margin = REMAINING_5TH_YEAR_MAX - required_remaining_score
        ax1.barh(y1, required_remaining_score, left=rem_left, color='#ffa726', height=0.5,
                 label=f'Needed from Remaining: {required_remaining_score:.2f}')
        ax1.barh(y1, margin, left=rem_left + required_remaining_score, color='#90caf9', height=0.5,
                 label=f'Remaining Buffer: {margin:.2f}')
    else:
        ax1.barh(y1, REMAINING_5TH_YEAR_MAX, left=rem_left, color='#e53935', height=0.5,
                 label=f'Remaining Max: {REMAINING_5TH_YEAR_MAX} (Need {required_remaining_score:.2f})')

    pass_line = 0.60 * FIFTH_YEAR_TOTAL_MAX
    ax1.axvline(pass_line, color='#37474f', linestyle='--', linewidth=1.5, label=f'60% Pass ({pass_line:.0f})')
    ax1.set_xlim(0, FIFTH_YEAR_TOTAL_MAX)
    ax1.set_yticks([])
    ax1.set_xlabel('Marks (out of 1245)')
    ax1.set_title(
        f'5th Year Progress: {work_earned:.2f}/{FIFTH_YEAR_WORK_MAX} Earned | {REMAINING_5TH_YEAR_MAX} Remaining (Total {FIFTH_YEAR_TOTAL_MAX})',
        fontsize=11, fontweight='bold',
    )
    ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.28), ncol=2, fontsize=8.5, frameon=False)

    if has_total:
        ax2 = axes[1]
        tot_earned = float(current_total_score)
        tot_lost = max(0.0, CURRENT_TOTAL_MAX - tot_earned)
        max_possible = tot_earned + REMAINING_5TH_YEAR_MAX
        max_pct = (max_possible / GRAND_TOTAL_MAX) * 100

        ax2.barh(0, tot_earned, color='#4caf50', height=0.5, label=f'Current Total: {tot_earned:.2f}/{CURRENT_TOTAL_MAX}')
        ax2.barh(0, tot_lost, left=tot_earned, color='#ef9a9a', height=0.5, label=f'Lost So Far: {tot_lost:.2f}')
        ax2.barh(0, REMAINING_5TH_YEAR_MAX, left=CURRENT_TOTAL_MAX, color='#42a5f5', height=0.5,
                 label=f'Remaining 5th Year: {REMAINING_5TH_YEAR_MAX}')

        if target_percentage is not None:
            target_marks = (target_percentage / 100.0) * GRAND_TOTAL_MAX
            ax2.axvline(target_marks, color='#6a1b9a', linestyle='--', linewidth=1.8,
                        label=f'Target {target_percentage:.2f}% ({target_marks:.1f})')

        ax2.set_xlim(0, GRAND_TOTAL_MAX)
        ax2.set_yticks([])
        ax2.set_xlabel('Marks (out of 4875)')
        ax2.set_title(
            f'Overall Degree: Max Possible = {max_possible:.2f}/{GRAND_TOTAL_MAX} ({max_pct:.2f}%)',
            fontsize=11, fontweight='bold',
        )
        ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.28), ncol=2, fontsize=8.5, frameon=False)

    return _fig_to_base64()


# ──────────────────────────────────────────────────────────────────
#  ROUTES
# ──────────────────────────────────────────────────────────────────

@app.route('/', methods=['GET', 'POST'])
def main():
    mode = request.args.get('mode', 'search')
    if mode not in ('search', 'distance', 'need'):
        mode = 'search'

    result = None
    plot_url = None
    rank_progress_url = None
    remaining_plot_url = None
    percentile = None
    searched = False
    distance_result = None
    distance_searched = False
    need_result = None
    need_searched = False
    student_id = ''
    target_percentage_input = ''
    target_rank_input = ''

    if request.method == 'POST':
        if mode == 'need':
            student_id = (request.form.get('student_id') or '').strip()
            target_percentage_input = (request.form.get('target_percentage') or '').strip()
            need_searched = True

            try:
                target_percentage = float(target_percentage_input)
                student_match = sheet1_df[sheet1_df['ID'] == student_id]

                if not student_match.empty:
                    student_data = student_match.iloc[0]
                    student_name = student_data.get('NAME')
                    current_total_score = student_data.get('TOTAL')
                    fifth_year_work_score = student_data.get('FIFTH YEAR WORK')

                    if pd.notna(current_total_score) and pd.notna(fifth_year_work_score):
                        current_total_score = float(current_total_score)
                        fifth_year_work_score = float(fifth_year_work_score)

                        current_percentage = (current_total_score / CURRENT_TOTAL_MAX) * 100
                        first_four_years_score = current_total_score - fifth_year_work_score
                        required_total_score = (target_percentage / 100) * GRAND_TOTAL_MAX
                        required_5th_year_score = required_total_score - first_four_years_score
                        required_5th_year_percentage = (required_5th_year_score / FIFTH_YEAR_TOTAL_MAX) * 100
                        required_remaining_score = required_total_score - current_total_score
                        required_remaining_percentage = (required_remaining_score / REMAINING_5TH_YEAR_MAX) * 100
                        projected_5th_year_score = fifth_year_work_score + required_remaining_score
                        projected_5th_year_percentage = (projected_5th_year_score / FIFTH_YEAR_TOTAL_MAX) * 100
                        max_possible_percentage = ((current_total_score + REMAINING_5TH_YEAR_MAX) / GRAND_TOTAL_MAX) * 100

                        need_plot_url = build_remaining_5th_year_plot(
                            fifth_year_work_score=fifth_year_work_score,
                            current_total_score=current_total_score,
                            required_remaining_score=required_remaining_score,
                            target_percentage=target_percentage,
                        )

                        need_result = {
                            'student_name': student_name,
                            'first_four_years_score': round(first_four_years_score, 2),
                            'first_four_years_max': FIRST_FOUR_YEARS_MAX,
                            'current_total_score': round(current_total_score, 2),
                            'current_percentage': round(current_percentage, 2),
                            'target_percentage': target_percentage,
                            'required_total_score': round(required_total_score, 2),
                            'fifth_year_total_max': FIFTH_YEAR_TOTAL_MAX,
                            'required_5th_year_score': round(required_5th_year_score, 2),
                            'required_5th_year_percentage': round(required_5th_year_percentage, 2),
                            'fifth_year_work_score': round(fifth_year_work_score, 2),
                            'fifth_year_work_max': FIFTH_YEAR_WORK_MAX,
                            'remaining_5th_year_max': REMAINING_5TH_YEAR_MAX,
                            'required_remaining_score': round(required_remaining_score, 2),
                            'required_remaining_percentage': round(required_remaining_percentage, 2),
                            'projected_5th_year_score': round(projected_5th_year_score, 2),
                            'projected_5th_year_percentage': round(projected_5th_year_percentage, 2),
                            'max_possible_percentage': round(max_possible_percentage, 2),
                            'already_achieved': required_remaining_score <= 0,
                            'need_plot_url': need_plot_url,
                        }
            except (ValueError, TypeError):
                need_result = None

        elif mode == 'distance':
            student_id = (request.form.get('student_id') or '').strip()
            target_rank_input = (request.form.get('target_rank') or '').strip()
            distance_searched = True

            try:
                target_rank = int(target_rank_input)
                student_match = sheet1_df[sheet1_df['ID'] == student_id]

                if not student_match.empty:
                    student_data = student_match.iloc[0]
                    current_score = student_data.get('TOTAL')
                    student_name = student_data.get('NAME')

                    if pd.notna(current_score):
                        valid_scores = sheet1_df['TOTAL'].dropna()
                        current_rank = int((valid_scores > current_score).sum() + 1)
                        sorted_scores = valid_scores.sort_values(ascending=False)

                        if 1 <= target_rank <= len(sorted_scores):
                            target_score = sorted_scores.iloc[target_rank - 1]
                            points_needed = target_score - current_score

                            distance_result = {
                                'student_name': student_name,
                                'current_rank': current_rank,
                                'target_rank': target_rank,
                                'points_needed': round(points_needed, 2) if pd.notna(points_needed) else 0,
                            }
            except (ValueError, IndexError):
                distance_result = None

        else:
            student_id = (request.form.get('student_id') or '').strip()
            searched = True
            match = sheet1_df[sheet1_df['ID'] == student_id]
            if not match.empty:
                raw_result = match.iloc[0].to_dict()
                formatted_result = {}
                for key, val in raw_result.items():
                    clean_key = SUBJECT_DISPLAY_MAP.get(key, key.strip())
                    if pd.isna(val):
                        formatted_result[clean_key] = '-'
                    elif isinstance(val, float):
                        if '%' in clean_key.upper() or clean_key.upper() in ['%', 'PERCENTAGE']:
                            formatted_result[clean_key] = f"{round(val * 100, 2)}%" if val <= 1 else f"{round(val, 2)}%"
                        elif val.is_integer():
                            formatted_result[clean_key] = int(val)
                        else:
                            formatted_result[clean_key] = round(val, 2)
                    else:
                        formatted_result[clean_key] = val
                result = formatted_result

                total_scores = sheet1_df['TOTAL'].dropna()
                student_score = raw_result.get('TOTAL')
                fifth_year_work_score = raw_result.get('FIFTH YEAR WORK')

                if pd.notna(student_score):
                    percentile = round((total_scores < student_score).mean() * 100)
                    avg_score = total_scores.mean()
                    avg_percentage = (avg_score / CURRENT_TOTAL_MAX) * 100

                    plt.figure(figsize=(8, 5))
                    plt.hist(total_scores, bins=20, color='#66b3ff', edgecolor='black')
                    plt.axvline(student_score, color='orange', linestyle='solid', linewidth=2,
                                label=f'Student Score: {round(student_score, 2)}')
                    plt.axvline(avg_score, color='black', linestyle='dashed', linewidth=2,
                                label=f'Class Average ({round(avg_percentage, 2)}%)')

                    ymax = plt.gca().get_ylim()[1]
                    y_line = ymax * 0.7
                    plt.hlines(y_line, min(avg_score, student_score), max(avg_score, student_score),
                               colors='red', linestyles='dashed', linewidth=2)

                    diff_percent = round(abs(student_score - avg_score) / CURRENT_TOTAL_MAX * 100, 1)
                    mid_x = (student_score + avg_score) / 2
                    plt.text(mid_x, y_line + ymax * 0.03, f'{diff_percent}%', fontsize=10, fontweight='bold', ha='center', color='red')
                    plt.plot([], [], 'r--', label='% above/below average')
                    plt.xlabel('Scores')
                    plt.ylabel('Number of Students')
                    plt.title('Score Distribution with Student Highlighted')
                    plt.legend()
                    plot_url = _fig_to_base64()

                remaining_plot_url = build_remaining_5th_year_plot(
                    fifth_year_work_score=fifth_year_work_score,
                    current_total_score=student_score,
                )

                rank_match = sheet2_df[sheet2_df['ID'] == student_id]
                rank_data = rank_match.iloc[0].to_dict() if not rank_match.empty else {}

                rank_columns = {
                    "FIRST YEAR RANK": ("FIRST YEAR", "#e0f7fa"),
                    "SECOND YEAR RANK C": ("SECOND YEAR", "#fff3e0"),
                    "THIRD YEAR RANK C": ("THIRD YEAR", "#ede7f6"),
                    "FOURTH YEAR RANK C": ("FOURTH YEAR", "#d0e0ff"),
                    "FIFTH YEAR WORK RANK C": ("5TH YEAR WORK", "#e0f2f1"),
                }

                progress_labels = []
                rank_values = []
                colors = []
                for col, (label, color) in rank_columns.items():
                    rank = rank_data.get(col)
                    if pd.notna(rank):
                        progress_labels.append(label)
                        rank_values.append(rank)
                        colors.append(color)

                if progress_labels and rank_values:
                    plt.figure(figsize=(9, 5))
                    plt.plot(progress_labels, rank_values, marker='o', linestyle='-', color='black', linewidth=2)
                    for i in range(len(progress_labels)):
                        plt.plot(progress_labels[i], rank_values[i], '3', markersize=10, color=colors[i])
                        plt.text(progress_labels[i], rank_values[i] + 0.5, f'{int(rank_values[i])}',
                                 ha='center', va='top', fontsize=14, fontweight='bold', color='black',
                                 bbox=dict(boxstyle='round,pad=0.4', facecolor='white', edgecolor='black'))
                        if i > 0:
                            change = rank_values[i - 1] - rank_values[i]
                            color = 'green' if change > 0 else 'red'
                            sign = '+' if change > 0 else ''
                            arrow = '⬆' if change > 0 else '⬇'
                            mid_x = i - 0.5
                            mid_y = (rank_values[i - 1] + rank_values[i]) / 2
                            plt.text(mid_x, mid_y + 2.5, f'{arrow} {sign}{abs(int(change))}',
                                     fontsize=11, fontweight='bold', color=color, ha='center', va='top',
                                     bbox=dict(boxstyle='round,pad=0.2', facecolor='white', edgecolor=color))
                    plt.ylabel('Cumulative Rank')
                    plt.title('Cumulative Progress Based on Class Rank')
                    plt.gca().invert_yaxis()
                    plt.grid(True)
                    rank_progress_url = _fig_to_base64()

    valid_total_scores = sheet1_df['TOTAL'].dropna()
    cohort_stats = {
        'total_students': int(len(sheet1_df)),
        'ranked_students': int(len(valid_total_scores)),
        'top_total': round(float(valid_total_scores.max()), 2) if not valid_total_scores.empty else 0,
        'current_max': CURRENT_TOTAL_MAX,
        'work_max': FIFTH_YEAR_WORK_MAX,
        'remaining_max': REMAINING_5TH_YEAR_MAX,
        'grand_max': GRAND_TOTAL_MAX,
    }

    return render_template(
        'index.html',
        active_nav=mode,
        mode=mode,
        cohort_stats=cohort_stats,
        student_id=student_id,
        target_percentage_input=target_percentage_input,
        target_rank_input=target_rank_input,
        result=result,
        plot_url=plot_url,
        rank_progress_url=rank_progress_url,
        remaining_plot_url=remaining_plot_url,
        percentile=percentile,
        searched=searched,
        distance_result=distance_result,
        distance_searched=distance_searched,
        need_result=need_result,
        need_searched=need_searched,
    )


@app.route('/residency', methods=['GET'])
def residency_matching():
    year = request.args.get('year', '2026')
    if year not in ('2024', '2025', '2026'):
        year = '2026'

    results = []
    boast_count = 0
    no_boast_count = 0
    waiting_count = 0
    absent_count = 0

    if year == '2026':
        df = residency_26_df
        if not df.empty:
            for _, row in df.iterrows():
                norm = _normalize_26_row(row)
                results.append(norm)
                status = norm['STATUS']
                if status == 'بوست':
                    boast_count += 1
                elif status == 'بدون بوست':
                    no_boast_count += 1
                elif status == 'ويتنج':
                    waiting_count += 1
                elif status == 'لم يحضر':
                    absent_count += 1
    else:
        df = residency_25_df if year == '2025' else residency_24_df
        if not df.empty:
            results = df.to_dict('records')
            for row in results:
                status = str(row.get('STATUS', '')).strip()
                if status == 'بوست':
                    boast_count += 1
                elif status == 'بدون بوست':
                    no_boast_count += 1
                elif status == 'ويتنج':
                    waiting_count += 1
                elif status == 'لم يحضر':
                    absent_count += 1

    return render_template(
        'residency.html',
        active_nav='residency',
        year=year,
        results=results,
        df_empty=df.empty,
        boast_count=boast_count,
        no_boast_count=no_boast_count,
        waiting_count=waiting_count,
        absent_count=absent_count,
        has_hospital=(year == '2026'),
        has_notes=(year == '2026'),
    )


@app.route('/residency/predict', methods=['GET', 'POST'])
def residency_predict():
    post_preds = None
    nopost_preds = None
    student_name = None
    student_rank = None
    student_id = None
    error = None

    records = _build_records(residency_24_df, residency_25_df, residency_26_df)
    valid_records = [r for r in records if r['status'] in ('بوست', 'بدون بوست')]
    pred_dataset_stats = {
        'records_count': len(valid_records),
        'pairs_count': len(set((r['specialty'], r['hospital']) for r in valid_records)),
        'post_records': sum(1 for r in valid_records if r['is_post']),
        'nopost_records': sum(1 for r in valid_records if not r['is_post']),
    }

    if request.method == 'POST':
        student_id = (request.form.get('student_id') or '').strip()
        if not student_id:
            error = 'Please enter a Student ID.'
        else:
            match = sheet1_df[sheet1_df['ID'] == student_id]
            if match.empty:
                error = f'Student ID "{student_id}" was not found. Please check the ID and try again.'
            else:
                student_data = match.iloc[0]
                student_name = student_data.get('NAME', 'Unknown')
                total = student_data.get('TOTAL')
                if pd.isna(total):
                    error = 'Cannot determine rank because cumulative TOTAL score is missing.'
                else:
                    total_scores = sheet1_df['TOTAL'].dropna()
                    student_rank = int((total_scores > total).sum()) + 1
                    post_preds, nopost_preds = get_residency_predictions(
                        student_rank, residency_24_df, residency_25_df, residency_26_df
                    )

    summary_top3 = get_summary_top3(post_preds) if post_preds else []

    return render_template(
        'predict.html',
        active_nav='predict',
        pred_dataset_stats=pred_dataset_stats,
        post_preds=post_preds,
        nopost_preds=nopost_preds,
        summary_top3=summary_top3,
        student_name=student_name,
        student_rank=student_rank,
        student_id=student_id,
        error=error,
    )


if __name__ == '__main__':
    app.run(debug=True)
