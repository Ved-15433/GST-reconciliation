import pandas as pd
import random
from typing import List

def generate_enhanced_sample(n: int = 15):
    """Generates detailed invoice data with tax line items."""
    suppliers = ['GSTIN_SUP_99', 'GSTIN_SUP_88', 'GSTIN_SUP_77']
    purchaser = 'GST_YOUR_COMPANY' # Simulated current user
    
    data = []
    for i in range(n):
        taxable = round(random.uniform(1000, 50000), 2)
        rate = 0.18 # 18% GST
        cgst = round((taxable * rate) / 2, 2)
        sgst = cgst
        igst = 0
        
        data.append({
            'invoice_no': f'INV-MARCH-{i:03}',
            'supplier_gstin': random.choice(suppliers),
            'purchaser_gstin': purchaser,
            'taxable_value': taxable,
            'cgst': cgst,
            'sgst': sgst,
            'igst': igst,
            'status': 'Clean',
            'date': '2024-03-15'
        })
    
    # Add some complex cases for the report
    # Case 1: High value mismatch (will be modified by ReconService's mock generator)
    data.append({
        'invoice_no': 'MIS-TX-501', 'supplier_gstin': 'GSTIN_SUP_99', 'purchaser_gstin': purchaser,
        'taxable_value': 100000, 'cgst': 9000, 'sgst': 9000, 'igst': 0, 'status': 'Clean', 'date': '2024-03-20'
    })
    
    df = pd.DataFrame(data)
    df.to_csv('backend/data/enhanced_invoices.csv', index=False)
    print("Success: Generated backend/data/enhanced_invoices.csv with line items.")

if __name__ == "__main__":
    generate_enhanced_sample()
