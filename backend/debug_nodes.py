from app.database import db

def debug_nodes():
    db.connect()
    query = """
    MATCH (n)
    RETURN labels(n) as labels, keys(n) as keys, n.invoice_no as inv_no, n.id as id
    LIMIT 10
    """
    try:
        with db.get_session() as session:
            results = session.run(query)
            for record in results:
                print(f"Labels: {record['labels']}, Keys: {record['keys']}, InvNo: {record['inv_no']}, ID: {record['id']}")
    finally:
        db.close()

if __name__ == "__main__":
    debug_nodes()
