"""
ShasthoSetu AI — Clinical Knowledge Graph & Graph RAG Service
Implements entity-relation-entity knowledge graph traversal for multi-hop clinical reasoning
across all 6 core ShasthoSetu Bangladesh clinical domains.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class GraphEntity:
    id: str
    name_en: str
    name_bn: str
    entity_type: str  # SYMPTOM, CONDITION, GUIDELINE, DRUG, CONTRAINDICATION, DEPARTMENT, MODEL
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class GraphTriple:
    source: str
    relation: str
    target: str
    evidence_score: float = 1.0


# Authoritative Clinical Knowledge Graph Entities grounded in DGHS Bangladesh & WHO
CLINICAL_ENTITIES: dict[str, GraphEntity] = {
    # Conditions (6 core ShasthoSetu domains)
    "cond_dengue": GraphEntity(
        id="cond_dengue",
        name_en="Dengue Fever",
        name_bn="ডেঙ্গু জ্বর",
        entity_type="CONDITION",
        metadata={"icd11": "1D20", "warning_signs": ["persistent_vomiting", "severe_abdominal_pain", "mucosal_bleeding"]},
    ),
    "cond_ami": GraphEntity(
        id="cond_ami",
        name_en="Acute Myocardial Infarction",
        name_bn="তীব্র হৃদরোগ / হার্ট অ্যাটাক",
        entity_type="CONDITION",
        metadata={"icd11": "BA41", "emergency_level": "CODE_999"},
    ),
    "cond_pcos": GraphEntity(
        id="cond_pcos",
        name_en="Polycystic Ovary Syndrome (PCOS)",
        name_bn="পলিসিস্টিক ওভারি সিন্ড্রোম (পিসিওএস)",
        entity_type="CONDITION",
        metadata={"rotterdam_criteria": True, "department": "dept_gyn"},
    ),
    "cond_measles": GraphEntity(
        id="cond_measles",
        name_en="Measles (Viral Exanthem)",
        name_bn="হাম (ভাইরাল র‍্যাশ)",
        entity_type="CONDITION",
        metadata={"icd11": "1F03", "mcvsld_families": 755, "department": "dept_ped"},
    ),
    "cond_pediatric_skin": GraphEntity(
        id="cond_pediatric_skin",
        name_en="Pediatric Skin & Febrile Illness (Chickenpox / Viral Rash)",
        name_bn="শিশুদের চর্মরোগ ও তীব্র জ্বর (জলবসন্ত / র‍্যাশ)",
        entity_type="CONDITION",
        metadata={"pediatric_n22_caveat": True, "department": "dept_ped"},
    ),
    "cond_maternal_anc": GraphEntity(
        id="cond_maternal_anc",
        name_en="Maternal & Antenatal Care",
        name_bn="মাতৃত্বকালীন ও গর্ভকালীন সেবা",
        entity_type="CONDITION",
        metadata={"danger_signs": ["severe_headache", "blurred_vision", "vaginal_bleeding"], "department": "dept_gyn"},
    ),

    # Symptoms
    "sym_retro_orbital_pain": GraphEntity(
        id="sym_retro_orbital_pain",
        name_en="Retro-orbital Eye Pain & High Fever",
        name_bn="চোখের পেছনে তীব্র ব্যথা ও উচ্চ জ্বর",
        entity_type="SYMPTOM",
    ),
    "sym_chest_pressure": GraphEntity(
        id="sym_chest_pressure",
        name_en="Crushing Chest Pressure",
        name_bn="বুকে তীব্র ভারী চাপ ও ব্যথা",
        entity_type="SYMPTOM",
    ),
    "sym_irregular_menses": GraphEntity(
        id="sym_irregular_menses",
        name_en="Irregular Menstrual Cycles & Weight Gain",
        name_bn="অনিয়মিত মাসিক চক্র ও ওজন বৃদ্ধি",
        entity_type="SYMPTOM",
    ),
    "sym_viral_rash": GraphEntity(
        id="sym_viral_rash",
        name_en="Fever with Spreading Skin Rash",
        name_bn="জ্বর ও শরীরে ছড়িয়ে পড়া লাল র‍্যাশ / ফুসকুড়ি",
        entity_type="SYMPTOM",
    ),
    "sym_pregnancy_warning": GraphEntity(
        id="sym_pregnancy_warning",
        name_en="Antenatal Warning Symptoms",
        name_bn="গর্ভকালীন বিপদচিহ্ন",
        entity_type="SYMPTOM",
    ),

    # Guidelines
    "guide_dghs_dengue_2024": GraphEntity(
        id="guide_dghs_dengue_2024",
        name_en="DGHS National Dengue Clinical Management Guideline (6th Ed.)",
        name_bn="স্বাস্থ্য অধিদপ্তর জাতীয় ডেঙ্গু ক্লিনিক্যাল গাইডলাইন",
        entity_type="GUIDELINE",
    ),
    "guide_rotterdam_pcos": GraphEntity(
        id="guide_rotterdam_pcos",
        name_en="International Rotterdam PCOS Criteria & Endocrine Assessment",
        name_bn="রটারডাম পিসিওএস ক্লিনিক্যাল ও আল্ট্রাসাউন্ড নির্দেশিকা",
        entity_type="GUIDELINE",
    ),
    "guide_dghs_epi_measles": GraphEntity(
        id="guide_dghs_epi_measles",
        name_en="DGHS Bangladesh EPI Immunization & Measles Surveillance Guideline",
        name_bn="স্বাস্থ্য অধিদপ্তর ইপিআই টিকা ও হাম ব্যবস্থাপনা গাইডলাইন",
        entity_type="GUIDELINE",
    ),
    "guide_who_anc": GraphEntity(
        id="guide_who_anc",
        name_en="WHO / DGHS Antenatal & Maternal Danger-Sign Protocol",
        name_bn="ডব্লিউএইচও / স্বাস্থ্য অধিদপ্তর গর্ভকালীন সেবা নির্দেশিকা",
        entity_type="GUIDELINE",
    ),

    # Safe First-Line & Supportive Care References
    "drug_paracetamol": GraphEntity(
        id="drug_paracetamol",
        name_en="Paracetamol (Clinician-Guided Fever Relief)",
        name_bn="প্যারাসিটামল (চিকিৎসকের পরামর্শে জ্বর নিয়ন্ত্রণে)",
        entity_type="DRUG",
        metadata={"max_adult_daily_g": 4.0},
    ),
    "drug_ors": GraphEntity(
        id="drug_ors",
        name_en="Oral Rehydration Salt (ORS) & Fluids",
        name_bn="খাবার স্যালাইন (ওআরএস) ও পর্যাপ্ত তরল",
        entity_type="DRUG",
    ),
    "care_isolation_hydration": GraphEntity(
        id="care_isolation_hydration",
        name_en="Respiratory Isolation, Hydration & Physician Review",
        name_bn="রোগী আইসোলেশন, পর্যাপ্ত তরল ও চিকিৎসকের পর্যবেক্ষণ",
        entity_type="GUIDELINE",
    ),

    # Contraindications
    "contra_nsaids": GraphEntity(
        id="contra_nsaids",
        name_en="Aspirin and NSAIDs (Ibuprofen, Naproxen, Diclofenac)",
        name_bn="অ্যাসপিরিন ও এনএসএআইডি (রক্তক্ষরণের ঝুঁকি বাড়ায়)",
        entity_type="CONTRAINDICATION",
    ),
    "contra_self_prescribe": GraphEntity(
        id="contra_self_prescribe",
        name_en="Unverified Self-Medication / Autonomous AI Dosing",
        name_bn="চিকিৎসক ছাড়া নিজে ওষুধ বা ডোজ নির্ধারণ",
        entity_type="CONTRAINDICATION",
    ),

    # Departments
    "dept_cardio": GraphEntity(
        id="dept_cardio",
        name_en="Cardiology Department",
        name_bn="কার্ডিওলজি / হৃদরোগ বিভাগ",
        entity_type="DEPARTMENT",
    ),
    "dept_gyn": GraphEntity(
        id="dept_gyn",
        name_en="Gynecology & Obstetrics",
        name_bn="স্ত্রী ও প্রসূতিরোগ বিভাগ",
        entity_type="DEPARTMENT",
    ),
    "dept_ped": GraphEntity(
        id="dept_ped",
        name_en="Pediatrics & Child Care",
        name_bn="শিশু ও কিশোর রোগ বিভাগ",
        entity_type="DEPARTMENT",
    ),
    "dept_derm": GraphEntity(
        id="dept_derm",
        name_en="Dermatology Department",
        name_bn="চর্ম ও যৌনরোগ বিভাগ",
        entity_type="DEPARTMENT",
    ),
    "dept_med": GraphEntity(
        id="dept_med",
        name_en="Internal Medicine Department",
        name_bn="মেডিসিন বিভাগ",
        entity_type="DEPARTMENT",
    ),
}

CLINICAL_TRIPLES: list[GraphTriple] = [
    # Dengue Relations
    GraphTriple("sym_retro_orbital_pain", "INDICATES_POSSIBLE", "cond_dengue", 0.95),
    GraphTriple("cond_dengue", "MANAGED_UNDER", "guide_dghs_dengue_2024", 1.0),
    GraphTriple("cond_dengue", "FIRST_LINE_RECOMMENDED", "drug_paracetamol", 0.98),
    GraphTriple("cond_dengue", "HYDRATION_RECOMMENDED", "drug_ors", 0.95),
    GraphTriple("cond_dengue", "STRICTLY_CONTRAINDICATED", "contra_nsaids", 1.0),
    GraphTriple("cond_dengue", "REQUIRES_DEPARTMENT", "dept_med", 0.92),

    # Cardiac Emergency
    GraphTriple("sym_chest_pressure", "INDICATES_EMERGENCY", "cond_ami", 1.0),
    GraphTriple("cond_ami", "REQUIRES_DEPARTMENT", "dept_cardio", 1.0),

    # PCOS
    GraphTriple("sym_irregular_menses", "ASSOCIATED_WITH", "cond_pcos", 0.90),
    GraphTriple("cond_pcos", "MANAGED_UNDER", "guide_rotterdam_pcos", 1.0),
    GraphTriple("cond_pcos", "REQUIRES_DEPARTMENT", "dept_gyn", 0.96),
    GraphTriple("cond_pcos", "STRICTLY_CONTRAINDICATED", "contra_self_prescribe", 0.95),

    # Measles & Viral Rash
    GraphTriple("sym_viral_rash", "INDICATES_POSSIBLE", "cond_measles", 0.88),
    GraphTriple("cond_measles", "MANAGED_UNDER", "guide_dghs_epi_measles", 1.0),
    GraphTriple("cond_measles", "SUPPORTIVE_CARE", "care_isolation_hydration", 0.95),
    GraphTriple("cond_measles", "REQUIRES_DEPARTMENT", "dept_ped", 0.95),

    # Pediatric Skin & Fever
    GraphTriple("sym_viral_rash", "ASSOCIATED_WITH", "cond_pediatric_skin", 0.85),
    GraphTriple("cond_pediatric_skin", "REQUIRES_DEPARTMENT", "dept_ped", 0.96),
    GraphTriple("cond_pediatric_skin", "REQUIRES_DEPARTMENT", "dept_derm", 0.86),
    GraphTriple("cond_pediatric_skin", "STRICTLY_CONTRAINDICATED", "contra_nsaids", 0.98),

    # Maternal & Antenatal Care
    GraphTriple("sym_pregnancy_warning", "ASSOCIATED_WITH", "cond_maternal_anc", 0.94),
    GraphTriple("cond_maternal_anc", "MANAGED_UNDER", "guide_who_anc", 1.0),
    GraphTriple("cond_maternal_anc", "REQUIRES_DEPARTMENT", "dept_gyn", 1.0),
]

_QUERY_ENTITY_RULES: list[tuple[tuple[str, ...], tuple[str, ...]]] = [
    (
        ("চোখে ব্যথা", "চোখের পেছনে", "retro-orbital", "dengue", "ডেঙ্গু", "প্লেটলেট", "platelet", "ns1"),
        ("sym_retro_orbital_pain", "cond_dengue"),
    ),
    (
        ("বুকে চাপ", "বুকে ব্যথা", "chest pain", "chest pressure", "heart attack", "হার্ট", "buke byatha", "buke betha"),
        ("sym_chest_pressure", "cond_ami"),
    ),
    (
        ("মাসিক", "পিরিয়ড", "ঋতুস্রাব", "menses", "menstrual", "period", "pcos", "পিসিওএস", "ওভারি", "ovary", "lh/fsh", "rotterdam", "masik"),
        ("sym_irregular_menses", "cond_pcos"),
    ),
    (
        ("হাম", "measles", "র‍্যাশ", "র‌্যাশ", "ফুসকুড়ি", "rash", "ham", "জলবসন্ত", "chickenpox", "jolbosonto", "টিকা", "vaccine", "epi", "tika"),
        ("sym_viral_rash", "cond_measles", "cond_pediatric_skin"),
    ),
    (
        ("শিশু", "বাচ্চা", "child", "pediatric", "infant", "baccha", "shishu", "chulkani", "চুলকানি"),
        ("cond_pediatric_skin",),
    ),
    (
        ("গর্ভ", "গর্ভবতী", "মাতৃ", "pregnan", "maternal", "antenatal", "gorvo", "gorvoboti"),
        ("sym_pregnancy_warning", "cond_maternal_anc"),
    ),
    (
        ("জ্বর", "fever", "jor", "jhor"),
        ("cond_dengue",),
    ),
]


class ClinicalKnowledgeGraph:
    def __init__(self) -> None:
        self.entities = CLINICAL_ENTITIES
        self.triples = CLINICAL_TRIPLES

    def traverse_query(self, query: str) -> list[dict[str, Any]]:
        """
        Traverses the bilingual clinical knowledge graph for matching symptoms or conditions,
        returning 1-hop and 2-hop connected relations.
        """
        query_lower = (query or "").lower()
        matched_entity_ids: set[str] = set()

        for ent_id, ent in self.entities.items():
            if ent.name_en.lower() in query_lower or (ent.name_bn and ent.name_bn in query):
                matched_entity_ids.add(ent_id)

        for keywords, ent_ids in _QUERY_ENTITY_RULES:
            if any(term in query_lower for term in keywords):
                matched_entity_ids.update(ent_ids)

        results: list[dict[str, Any]] = []
        visited_triples: set[tuple[str, str, str]] = set()

        # 1-Hop expansion
        hop1_targets: set[str] = set()
        for t in self.triples:
            if t.source in matched_entity_ids or t.target in matched_entity_ids:
                triple_key = (t.source, t.relation, t.target)
                if triple_key not in visited_triples:
                    visited_triples.add(triple_key)
                    s_ent = self.entities.get(t.source)
                    tgt_ent = self.entities.get(t.target)
                    results.append({
                        "source_id": t.source,
                        "source_name": s_ent.name_en if s_ent else t.source,
                        "source_name_bn": s_ent.name_bn if s_ent else "",
                        "relation": t.relation,
                        "target_id": t.target,
                        "target_name": tgt_ent.name_en if tgt_ent else t.target,
                        "target_name_bn": tgt_ent.name_bn if tgt_ent else "",
                        "evidence_score": t.evidence_score,
                        "hop": 1,
                    })
                    hop1_targets.add(t.target)
                    hop1_targets.add(t.source)

        # 2-Hop expansion
        for t in self.triples:
            if t.source in hop1_targets and t.source not in matched_entity_ids:
                triple_key = (t.source, t.relation, t.target)
                if triple_key not in visited_triples:
                    visited_triples.add(triple_key)
                    s_ent = self.entities.get(t.source)
                    tgt_ent = self.entities.get(t.target)
                    results.append({
                        "source_id": t.source,
                        "source_name": s_ent.name_en if s_ent else t.source,
                        "source_name_bn": s_ent.name_bn if s_ent else "",
                        "relation": t.relation,
                        "target_id": t.target,
                        "target_name": tgt_ent.name_en if tgt_ent else t.target,
                        "target_name_bn": tgt_ent.name_bn if tgt_ent else "",
                        "evidence_score": round(t.evidence_score * 0.9, 3),
                        "hop": 2,
                    })

        return results


clinical_kg = ClinicalKnowledgeGraph()
