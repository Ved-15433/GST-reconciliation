from app.database import db

def check_data():
    db.connect()
    query = """
    MATCH (i:Invoice)
    RETURN i.id as id, i.invoice_no as invoice_no, i.status as status, i.risk_level as risk_level
    LIMIT 20
    """
    try:
        with db.get_session() as session:
            results = session.run(query)
            for record in results:
                print(f"ID: {record['id']}, No: {record['invoice_no']}, Status: {record['status']}, Risk: {record['risk_level']}")
    finally:
        db.close()

if __name__ == "__main__":
    check_data()
