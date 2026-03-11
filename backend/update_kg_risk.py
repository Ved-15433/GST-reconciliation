from app.database import db
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("RiskUpdater")

def update_risk():
    db.connect()
    
    # 1. Broadly identify mismatched nodes based on pattern
    query = """
    MATCH (i:Invoice)
    WHERE i.invoice_no CONTAINS 'MARCH' OR i.invoice_no CONTAINS 'RISK' OR i.invoice_no CONTAINS 'MISS'
    SET i.status = 'Mismatch', i.risk_level = 'High', i.risk_score = 92.5
    WITH i
    MATCH (i)-[:CONTAINS]->(t:Transaction)
    SET t.status = 'High Risk', t.risk_level = 'High', t.risk_score = 92.5
    RETURN count(i) as count
    """
    
    try:
        with db.get_session() as session:
            res = session.run(query)
            count = res.single()['count']
            logger.info(f"Successfully updated {count} MATCH-related invoices.")
            
            # 2. Specifically update MIS-TX-501
            tx_query = """
            MATCH (t:Transaction)
            WHERE t.invoice_no = 'MIS-TX-501' OR t.id CONTAINS 'MIS'
            SET t.status = 'High Risk', t.risk_level = 'High', t.risk_score = 95.0
            RETURN count(t) as count
            """
            res = session.run(tx_query)
            tx_count = res.single()['count']
            logger.info(f"Updated {tx_count} specific risky transactions.")
            
    except Exception as e:
        logger.error(f"Update failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    update_risk()
