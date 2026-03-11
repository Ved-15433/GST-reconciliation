from app.database import db

def check_keys():
    db.connect()
    query = """
    MATCH (i:Invoice)
    RETURN keys(i) as keys
    LIMIT 1
    """
    try:
        with db.get_session() as session:
            results = session.run(query)
            for record in results:
                print(f"Keys: {record['keys']}")
    finally:
        db.close()

if __name__ == "__main__":
    check_keys()
