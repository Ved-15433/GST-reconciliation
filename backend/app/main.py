from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict
import pandas as pd
import io
import os
import json
import logging
from contextlib import asynccontextmanager

from .services.graph_service import GraphService
from .services.reconciliation_service import ReconService
from .services.ml_service import MLService
from .services.data_service import DataService
from .database import db
from .models.reconciliation import ReconciliationReport

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Connect to DB and set constraints
    db.connect()
    yield
    # Shutdown: Close driver
    db.close()

app = FastAPI(title="GraphRecon API", version="1.0.0", lifespan=lifespan)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

graph_service = GraphService()
recon_service = ReconService()
ml_service = MLService()

@app.get("/")
async def root():
    return {"message": "GraphRecon AI Engine is running"}

data_service = DataService()

@app.post("/api/upload-invoice", response_model=ReconciliationReport)
async def upload_invoice(
    file: UploadFile = File(...),
    manual_mapping: Optional[str] = Form(None) # JSON string
):
    if not file.filename.endswith('.csv'):
        logger.warning(f"Rejected file with invalid format: {file.filename}")
        raise HTTPException(status_code=400, detail="Invalid file format. Please upload a CSV.")
    
    logger.info(f"Processing invoice upload: {file.filename}. Manual mapping status: {manual_mapping is not None}")
    
    try:
        # 1. Read CSV Headers and Content
        content = await file.read()
        df = pd.read_csv(io.BytesIO(content))
        
        # Determine Mapping
        current_mapping = {}
        if manual_mapping:
            try:
                current_mapping = json.loads(manual_mapping)
            except Exception as me:
                logger.error(f"Failed to parse manual mapping: {me}")
                
        # If no manual mapping, attempt auto-map
        if not current_mapping:
            current_mapping = data_service.auto_map_columns(df.columns.tolist())
            
        # Check for missing required fields
        required_keys = list(data_service.REQUIRED_FIELDS.keys())
        missing_fields = [k for k in required_keys if k not in current_mapping]
        
        # If still missing required fields, return mapping_requirement
        if missing_fields:
            return {
                "status": "mapping_required",
                "filename": file.filename,
                "mapping_info": {
                    "headers": df.columns.tolist(),
                    "suggested_mapping": current_mapping,
                    "missing_fields": missing_fields
                }
            }

        # 2. Prepare and Process
        df = data_service.prepare_dataframe(df, current_mapping)
        
        # CLEANING: Drop rows with missing critical forensic IDs BEFORE string conversion
        initial_count = len(df)
        df = df.dropna(subset=['invoice_no', 'supplier_gstin', 'purchaser_gstin']).reset_index(drop=True)
        if len(df) < initial_count:
            logger.info(f"Filtered {initial_count - len(df)} malformed forensic rows.")

        # SANITIZATION: Force consistent keys (Strip spaces, Uppercase IDs)
        key_cols = ['invoice_no', 'supplier_gstin', 'purchaser_gstin']
        for col in key_cols:
            df[col] = df[col].astype(str).str.strip().str.upper()
            # Explicitly drop rows that might have become string 'NAN' or 'NONE'
            df = df[~df[col].isin(['NAN', 'NONE', 'NULL', ''])].reset_index(drop=True)

        # Dashboard Aggregation Layer: Intelligence to sum line items per unique Invoice Identity
        # We group by identity to show 'Total Tax' per bill on the dashboard
        group_keys = ['invoice_no', 'supplier_gstin', 'purchaser_gstin']
        
        # Calculate record density per invoice identity for fraud detection
        occurrence_map = df.groupby(['invoice_no', 'supplier_gstin']).size().to_dict()

        agg_logic = {
            'taxable_value': 'sum',
            'cgst': 'sum',
            'sgst': 'sum',
            'igst': 'sum'
        }
        # Metadata fallback to first occurrence (e.g., Date, Names)
        for col in ['date', 'company_name', 'purchaser_name', 'tax_rate']:
            if col in df.columns:
                agg_logic[col] = 'first'
                
        df = df.groupby(group_keys, as_index=False).agg(agg_logic)
        
        # Map detected duplicates back to the consolidated frame
        df['is_duplicate_risk'] = df.apply(
            lambda r: occurrence_map.get((r['invoice_no'], r['supplier_gstin']), 0) > 1, 
            axis=1
        )
        
        logger.info(f"Dashboard Pipeline: {len(df)} distinct forensic invoices identified and synced to graph.")

        # 3. Execute 3-Way Reconciliation Logic
        recon_report = await recon_service.perform_3way_reconciliation(df)
        
        # 4. Compute ML Risk Scores
        risk_scores = ml_service.predict_risk_scores(df, recon_report['mismatch_details'])
        global_risk = ml_service.get_global_risk_score(risk_scores)

        # Merge results & AI Insights
        # Build lookup for consolidated metadata
        consolidated_lookup = {r['invoice_no']: r for _, r in df.iterrows()}
        risk_map = {df.iloc[idx]['invoice_no']: risk_scores[idx] for idx in range(len(risk_scores))}
        
        for item in recon_report['mismatch_details']:
            item_inv = item['invoice_no']
            item['risk_score'] = risk_map.get(item_inv, 0)
            
            # Check for Duplicate Fraud Risk
            inv_meta = consolidated_lookup.get(item_inv)
            if inv_meta is not None and inv_meta.get('is_duplicate_risk'):
                item['flags'].append("DUPLICATE_INVOICE_DETECTION")
                item['status'] = "Mismatch" # Escalate to mismatch if duplicate detected
                item['risk_score'] = max(item['risk_score'], 92.5) # Elevate risk profile
                item['ai_analysis'] = "CRITICAL: Potential Duplicate Fraud. Multiple records detected for this reference from the same supplier. Risk of duplicate ITC claim detected."
            
            # Additional AI Insight Assignment
            elif item['risk_score'] > 80:
                item['ai_analysis'] = "High confidence fraud pattern detected (Circular Trading / Round Tripping)."
            elif "MISSING_IN_GSTR1" in item['flags']:
                item['ai_analysis'] = "Supplier filing gap. Tax block detected under Rule 36(4)."
            elif "VALUE_DISCREPANCY_G1" in item['flags']:
                item['ai_analysis'] = "Value mismatch. Discrepancy in taxable turn-over detected."
            elif item['status'].lower() == 'mismatch':
                item['ai_analysis'] = "Reconciliation error detected. Manual audit required."
            else:
                item['ai_analysis'] = "Transaction verified. Secure filing behavior patterns detected."

        # 5. SYNC TO KNOWLEDGE GRAPH (With Risk Metadata)
        try:
            # Map risk and mismatch status back to the raw dataframe for Neo4j ingestion
            invoice_risk_map = {m['invoice_no']: m for m in recon_report['mismatch_details']}
            
            def get_row_status(row):
                meta = invoice_risk_map.get(row['invoice_no'])
                if meta:
                    if meta.get('status') == 'Mismatch': return 'Mismatch'
                    if meta.get('risk_score', 0) > 70: return 'High Risk'
                return 'Clean'

            df['status'] = df.apply(get_row_status, axis=1)
            df['risk_level'] = df.apply(lambda r: 'High' if r['status'] in ['Mismatch', 'High Risk'] else 'Low', axis=1)
            df['risk_score'] = df.apply(lambda r: invoice_risk_map.get(r['invoice_no'], {}).get('risk_score', 0), axis=1)

            await graph_service.ingest_invoices(df)
            logger.info("Knowledge Graph successfully updated with risk-aware metadata.")
        except Exception as ge:
            logger.warning(f"Neo4j Knowledge Graph sync failed: {ge}")

        # 6. Generate Graph Visualization (Network Summary)
        nodes = []
        links = []
        node_registry = {} # gstin_upper -> label
        
        # Build COMPREHENSIVE Name Registry (Priority: explicit names > None)
        # We only use names if they are 100% provided in the data.
        name_map = {"GST_YOUR_COMPANY": "GraphRecon Corp (HQ)"}
        
        # Dynamic discovery of names from forensic audit
        if 'company_name' in df.columns or 'purchaser_name' in df.columns:
            for _, r in df.iterrows():
                s_gst = str(r['supplier_gstin']).upper()
                p_gst = str(r['purchaser_gstin']).upper()
                
                if 'company_name' in r and pd.notna(r['company_name']):
                    name_map[s_gst] = str(r['company_name'])
                if 'purchaser_name' in r and pd.notna(r['purchaser_name']):
                    name_map[p_gst] = str(r['purchaser_name'])

        # Aggregate relationships for cleaner graph links
        rel_summary = df.groupby(['supplier_gstin', 'purchaser_gstin']).agg({
            'invoice_no': 'count',
            'cgst': 'sum', 'sgst': 'sum', 'igst': 'sum'
        }).reset_index()

        for _, rel in rel_summary.iterrows():
            s = str(rel['supplier_gstin']).upper()
            p = str(rel['purchaser_gstin']).upper()
            
            # Ensure unique nodes in registry
            for gstin in [s, p]:
                if gstin not in node_registry:
                    # Priority Label: 1. CSV Name, 2. GST XXXX format
                    label = name_map.get(gstin)
                    if not label or label.strip() == "":
                        # Extract last 4 chars safely
                        suffix = gstin[-4:] if len(gstin) >= 4 else gstin
                        label = f"GST {suffix}"
                    
                    color = "#3b82f6" if gstin == s else "#6366f1"
                    nodes.append({"id": gstin, "label": label, "color": color})
                    node_registry[gstin] = label
            
            # Create aggregate link per relationship path
            total_itc = rel['cgst'] + rel['sgst'] + rel['igst']
            links.append({
                "source": s, 
                "target": p, 
                "value": rel['invoice_no'],
                "itc": float(total_itc)
            })

        recon_report['summary']['global_risk_score'] = global_risk
        logger.info(f"Report Summary: {len(nodes)} unique entities, {len(links)} paths.")
        
        return {
            "status": "success",
            "filename": file.filename,
            "rows_processed": len(df),
            "summary": recon_report["summary"],
            "mismatches": recon_report["mismatch_details"],
            "graph_visualization": {"nodes": nodes, "links": links},
            "csv_report": recon_report["export_csv"]
        }
        
    except Exception as e:
        logger.error(f"Fatal error during reconciliation: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Engine error: {str(e)}")

@app.get("/api/reconciliation-summary")
async def get_reconciliation_summary():
    """Retrieve summarized forensic data for the dashboard from Neo4j."""
    try:
        # 1. Fetch Summary Stats
        stats_query = """
        MATCH (i:Invoice)
        WITH count(i) as total_count,
             sum(CASE WHEN i.status = 'Mismatch' THEN 1 ELSE 0 END) as mismatches,
             avg(i.risk_score) as avg_risk,
             sum(CASE WHEN i.status = 'Mismatch' THEN i.amount ELSE 0 END) as itc_at_risk
        RETURN total_count, mismatches, avg_risk, itc_at_risk
        """
        stats_data = await graph_service.execute_query(stats_query)
        stats = stats_data[0] if stats_data else {"total_count": 0, "mismatches": 0, "avg_risk": 0, "itc_at_risk": 0}

        # 2. Fetch Detailed Mismatches (and some clean ones for the table)
        # We'll take top 50 invoices for the dashboard list
        mismatches_query = """
        MATCH (s:Taxpayer)-[:ISSUED]->(i:Invoice)
        RETURN s.name as supplier, i.invoice_no as invoice_no, i.amount as amount, 
               i.status as status, i.risk_score as risk_score, i.risk_level as risk_level
        ORDER BY i.risk_score DESC
        LIMIT 100
        """
        list_data = await graph_service.execute_query(mismatches_query)
        
        # Map to frontend expected format
        mismatches = []
        for item in list_data:
            mismatches.append({
                "supplier": item["supplier"] or "Unknown Supplier",
                "invoice_no": item["invoice_no"],
                "amount": item["amount"],
                "status": item["status"] or "Clean",
                "risk_score": item["risk_score"] or 0,
                "risk_level": item["risk_level"] or "Low",
                "ai_analysis": "Forensic audit record retrieved from secure database vault.",
                "flags": []
            })

        return {
            "status": "success",
            "summary": {
                "total_count": stats["total_count"],
                "mismatches": stats["mismatches"],
                "global_risk_score": round(stats["avg_risk"] or 0, 1),
                "itc_at_risk": stats["itc_at_risk"]
            },
            "mismatches": mismatches
        }
    except Exception as e:
        logger.error(f"Failed to retrieve summary: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve forensic summary from database.")

@app.get("/api/knowledge-graph")
async def get_knowledge_graph(limit: int = 500):
    """Retrieve full GST Knowledge Graph for visualization."""
    return await graph_service.get_full_graph(limit=limit)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
