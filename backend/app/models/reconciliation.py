from pydantic import BaseModel
from typing import List, Optional

class InvoiceItem(BaseModel):
    invoice_no: str
    supplier: str
    purchaser: str
    status: str
    flags: List[str]
    amount: float
    tax_pr: float
    risk_score: float
    ai_analysis: Optional[str] = None

class ReconciliationSummary(BaseModel):
    total_count: int
    fully_matched: int
    mismatches: int
    itc_at_risk: float
    global_risk_score: int

class MappingInfo(BaseModel):
    headers: List[str]
    suggested_mapping: dict = {}
    missing_fields: List[str] = []

class ReconciliationReport(BaseModel):
    status: str # "success" or "mapping_required"
    filename: str
    rows_processed: Optional[int] = 0
    summary: Optional[ReconciliationSummary] = None
    mismatches: Optional[List[InvoiceItem]] = None
    graph_visualization: Optional[dict] = None
    csv_report: Optional[str] = None
    mapping_info: Optional[MappingInfo] = None
