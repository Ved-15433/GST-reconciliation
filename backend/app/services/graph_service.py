import pandas as pd
from typing import List, Dict
from ..database import db # Shared Singleton driver instance
import logging

logger = logging.getLogger("GraphService")

class GraphService:
    def __init__(self):
        # We assume db.connect() is handled by the FastAPI lifecycle
        pass

    async def ingest_invoices(self, df: pd.DataFrame):
        """Build deep Knowledge Graph: Taxpayer -> Invoice -> Transaction (Line Items)."""
        
        # We need to preserve line item granularity
        query = """
        UNWIND $batch AS row
        // 1. Taxpayer Entities
        MERGE (s:Taxpayer {gstin: row.supplier_gstin})
        ON CREATE SET s.name = row.company_name
        ON MATCH SET s.name = COALESCE(row.company_name, s.name)

        MERGE (p:Taxpayer {gstin: row.purchaser_gstin})
        ON CREATE SET p.name = row.purchaser_name
        ON MATCH SET p.name = COALESCE(row.purchaser_name, p.name)
        
        // 2. Invoice Document
        MERGE (i:Invoice {id: row.supplier_gstin + "_" + row.invoice_no})
        SET i.invoice_no = row.invoice_no,
            i.date = row.date,
            i.amount = toFloat(row.taxable_value),
            i.status = row.status

        // 3. Transaction Line Item (Unique per row)
        CREATE (t:Transaction {
            id: row.supplier_gstin + "_" + row.invoice_no + "_" + toString(row.line_idx),
            value: toFloat(row.taxable_value),
            cgst: toFloat(row.cgst),
            sgst: toFloat(row.sgst),
            igst: toFloat(row.igst),
            rate: row.tax_rate
        })
            
        // 4. Relationships
        MERGE (s)-[:ISSUED]->(i)
        MERGE (p)-[:RECIPIENT_OF]->(i)
        MERGE (i)-[:CONTAINS]->(t)
        
        // High-level relationship
        MERGE (s)-[rel:SUPPLIES_TO]->(p)
        SET rel.last_date = row.date
        """
        
        # Add a line index to ensure uniqueness of transaction nodes
        df_copy = df.copy()
        df_copy['line_idx'] = range(len(df_copy))
        batch = df_copy.to_dict('records')
        
        try:
            with db.get_session() as session:
                session.run(query, batch=batch)
                logger.info("Knowledge Graph ingestion complete.")
        except Exception as e:
            logger.error(f"KG Ingestion Error: {e}")
            raise e

    async def get_full_graph(self, limit: int = 500):
        """Retrieve full KG data structure for interactive map."""
        query = """
        MATCH (n)
        WHERE (n:Taxpayer OR n:Invoice OR n:Transaction)
        WITH n LIMIT $limit
        MATCH (n)-[r]->(m)
        WHERE (m:Taxpayer OR m:Invoice OR m:Transaction)
        RETURN n, r, m
        """
        try:
            with db.get_session() as session:
                result = session.run(query, limit=limit)
                nodes = {}
                links = []
                
                for record in result:
                    n = record["n"]
                    m = record["m"]
                    r = record["r"]
                    
                    # Safe ID Retrieval
                    def get_node_id(node):
                        try:
                            return str(node.id) if hasattr(node, 'id') else str(node.element_id)
                        except:
                            return str(node)

                    n_id = get_node_id(n)
                    m_id = get_node_id(m)
                    
                    # Process Node N
                    if n_id not in nodes:
                        label = n.get("gstin") or n.get("invoice_no")
                        if not label:
                            label = f"Item {n_id[-4:]}" if len(n_id) >= 4 else f"Item {n_id}"
                        
                        nodes[n_id] = {
                            "id": n_id,
                            "label": str(label),
                            "type": str(list(n.labels)[0]) if n.labels else "Unknown",
                            "properties": dict(n)
                        }
                    
                    # Process Node M
                    if m_id not in nodes:
                        label = m.get("gstin") or m.get("invoice_no")
                        if not label:
                            label = f"Item {m_id[-4:]}" if len(m_id) >= 4 else f"Item {m_id}"
                            
                        nodes[m_id] = {
                            "id": m_id,
                            "label": str(label),
                            "type": str(list(m.labels)[0]) if m.labels else "Unknown",
                            "properties": dict(m)
                        }
                        
                    # Process Link
                    links.append({
                        "id": f"{n_id}_{m_id}_{r.type}",
                        "source": n_id,
                        "target": m_id,
                        "type": str(r.type)
                    })
                    
                return {"nodes": list(nodes.values()), "links": links}
        except Exception as e:
            logger.error(f"KG Fetch Error: {e}")
            return {"nodes": [], "links": []}

    async def execute_query(self, query: str, parameters: Dict = None):
        """Centralized query execution."""
        try:
            with db.get_session() as session:
                result = session.run(query, parameters or {})
                return [record.data() for record in result]
        except Exception as e:
            logger.error(f"Query error: {e}")
            return []
