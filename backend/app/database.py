import os
from neo4j import GraphDatabase
import logging
from dotenv import load_dotenv

# Load environment variables from .env file (located in backend/ directory)
env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'backend', '.env')
# If the above fails, you can manually verify path or run from within backend/
load_dotenv(dotenv_path=env_path)

# Configure logging for DB operations
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Neo4jDriver")

class Neo4jDriver:
    def __init__(self):
        self.uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
        self.user = os.getenv("NEO4J_USER", "neo4j")
        self.password = os.getenv("NEO4J_PASSWORD", "password") # Default back to 'password' or null
        self._driver = None

    def connect(self):
        """Initializes the database connection and sets up constraints."""
        try:
            self._driver = GraphDatabase.driver(self.uri, auth=(self.user, self.password))
            if self._driver:
                self._driver.verify_connectivity()
                
                # Setup Essential Constraints (Ensures DB performance and ID integrity)
                with self._driver.session() as session:
                    session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (t:Taxpayer) REQUIRE t.gstin IS UNIQUE")
                    session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (i:Invoice) REQUIRE i.invoice_no IS UNIQUE")
            
            logger.info(f"Connected to Neo4j at {self.uri}")
        except Exception as e:
            logger.error(f"Failed to connect to Neo4j: {e}")
            raise e

    def close(self):
        """Gracefully closes the driver connection."""
        if self._driver:
            self._driver.close()
            logger.info("Neo4j connection closed")

    def get_session(self):
        """Returns a new session object for executing queries."""
        if not self._driver:
            self.connect()
        return self._driver.session()

# Simple singleton instance
db = Neo4jDriver()
