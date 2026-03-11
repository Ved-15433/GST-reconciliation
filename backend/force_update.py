from app.database import db

def force_update():
    db.connect()
    
    # Force set status for anything with MARCH or MIS
    query = """
    MATCH (n)
    WHERE (n:Invoice OR n:Transaction)
    AND (n.invoice_no CONTAINS 'MARCH' OR n.id CONTAINS 'MARCH' OR n.invoice_no CONTAINS 'MIS' OR n.id CONTAINS 'MIS')
    SET n.status = 'Mismatch', n.risk_level = 'High', n.risk_score = 94.5
    RETURN count(n) as count
    """
    
    try:
        with db.get_session() as session:
            res = session.run(query)
            count = res.single()['count']
            print(f"FORCED UPDATE: {count} nodes updated.")
    finally:
        db.close()

if __name__ == "__main__":
    force_update()
